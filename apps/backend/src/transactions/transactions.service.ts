import { Injectable, BadRequestException } from '@nestjs/common';
import { parse } from 'csv-parse/sync';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TransactionsService {
  constructor(private prisma: PrismaService) {}

  async processCSV(userId: string, file: Express.Multer.File) {
    const content = file.buffer.toString('utf-8');

    let records: Record<string, string>[];
    try {
      records = parse(content, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      });
    } catch {
      throw new BadRequestException('Invalid CSV format');
    }

    if (records.length === 0) {
      throw new BadRequestException('CSV file is empty');
    }

    // Validate that it looks like financial data
    const headers = Object.keys(records[0]).map((h) => h.toLowerCase());
    const hasAmount = headers.some((h) =>
      ['amount', 'sum', 'total', 'value', 'price'].includes(h),
    );
    const hasDescription = headers.some((h) =>
      ['description', 'desc', 'memo', 'narration', 'details', 'name'].includes(
        h,
      ),
    );

    if (!hasAmount || !hasDescription) {
      throw new BadRequestException(
        'This file does not appear to contain financial transaction data. ' +
          'Please upload a CSV with at least "date", "amount", and "description" columns.',
      );
    }

    const upload = await this.prisma.upload.create({
      data: {
        userId,
        filename: file.originalname,
        status: 'PROCESSING',
      },
    });

    const amountKey = this.findKey(headers, [
      'amount',
      'sum',
      'total',
      'value',
      'price',
    ])!;
    const descKey = this.findKey(headers, [
      'description',
      'desc',
      'memo',
      'narration',
      'details',
      'name',
    ])!;
    const dateKey = this.findKey(headers, ['date', 'transaction_date', 'txn_date', 'posted']);
    const categoryKey = this.findKey(headers, [
      'category',
      'type',
      'tag',
      'group',
    ]);
    const typeKey = this.findKey(headers, [
      'transaction_type',
      'txn_type',
      'cr_dr',
    ]);

    const originalKeys = Object.keys(records[0]);

    try {
      const transactions = records.map((row) => {
        const rawAmount = parseFloat(
          row[originalKeys[headers.indexOf(amountKey)]]
            ?.replace(/[^0-9.\-]/g, '') || '0',
        );
        const amount = Math.abs(rawAmount);

        let type: 'CREDIT' | 'DEBIT' = rawAmount >= 0 ? 'DEBIT' : 'CREDIT';
        if (typeKey) {
          const rawType =
            row[originalKeys[headers.indexOf(typeKey)]]?.toLowerCase() || '';
          if (rawType.includes('credit') || rawType.includes('cr')) {
            type = 'CREDIT';
          } else if (rawType.includes('debit') || rawType.includes('dr')) {
            type = 'DEBIT';
          }
        }

        const dateStr = dateKey
          ? row[originalKeys[headers.indexOf(dateKey)]]
          : null;
        let date: Date;
        try {
          date = dateStr ? new Date(dateStr) : new Date();
          if (isNaN(date.getTime())) date = new Date();
        } catch {
          date = new Date();
        }

        return {
          userId,
          uploadId: upload.id,
          date,
          description:
            row[originalKeys[headers.indexOf(descKey)]] || 'Unknown',
          amount,
          category: categoryKey
            ? (row[originalKeys[headers.indexOf(categoryKey)]] ||
              'Uncategorized')
            : 'Uncategorized',
          type,
        };
      });

      await this.prisma.transaction.createMany({ data: transactions });

      await this.prisma.upload.update({
        where: { id: upload.id },
        data: { status: 'COMPLETED', rowCount: transactions.length },
      });

      return {
        uploadId: upload.id,
        rowCount: transactions.length,
        status: 'COMPLETED',
      };
    } catch (error) {
      await this.prisma.upload.update({
        where: { id: upload.id },
        data: { status: 'FAILED' },
      });
      throw new BadRequestException(
        'Failed to process CSV: ' + (error as Error).message,
      );
    }
  }

  async getTransactions(
    userId: string,
    page = 1,
    limit = 20,
  ) {
    const skip = (page - 1) * limit;
    const [transactions, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where: { userId },
        orderBy: { date: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.transaction.count({ where: { userId } }),
    ]);

    return { transactions, total, page, limit };
  }

  async getUploads(userId: string) {
    return this.prisma.upload.findMany({
      where: { userId },
      orderBy: { uploadedAt: 'desc' },
    });
  }

  private findKey(headers: string[], candidates: string[]): string | null {
    return headers.find((h) => candidates.includes(h)) || null;
  }
}
