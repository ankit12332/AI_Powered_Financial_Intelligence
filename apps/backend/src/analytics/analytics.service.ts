import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getSummary(userId: string) {
    const transactions = await this.prisma.transaction.findMany({
      where: { userId },
    });

    const totalSpending = transactions
      .filter((t) => t.type === 'DEBIT')
      .reduce((sum, t) => sum + t.amount, 0);

    const totalIncome = transactions
      .filter((t) => t.type === 'CREDIT')
      .reduce((sum, t) => sum + t.amount, 0);

    const categoryMap = new Map<string, number>();
    for (const t of transactions.filter((t) => t.type === 'DEBIT')) {
      categoryMap.set(t.category, (categoryMap.get(t.category) || 0) + t.amount);
    }

    const spendingByCategory = Array.from(categoryMap.entries())
      .map(([category, amount]) => ({ category, amount: Math.round(amount * 100) / 100 }))
      .sort((a, b) => b.amount - a.amount);

    const recentTransactions = await this.prisma.transaction.findMany({
      where: { userId },
      orderBy: { date: 'desc' },
      take: 10,
    });

    const monthlySpending = this.groupByMonth(
      transactions.filter((t) => t.type === 'DEBIT'),
    );

    return {
      totalSpending: Math.round(totalSpending * 100) / 100,
      totalIncome: Math.round(totalIncome * 100) / 100,
      netBalance: Math.round((totalIncome - totalSpending) * 100) / 100,
      transactionCount: transactions.length,
      spendingByCategory,
      monthlySpending,
      recentTransactions,
    };
  }

  private groupByMonth(transactions: { date: Date; amount: number }[]) {
    const map = new Map<string, number>();
    for (const t of transactions) {
      const key = `${t.date.getFullYear()}-${String(t.date.getMonth() + 1).padStart(2, '0')}`;
      map.set(key, (map.get(key) || 0) + t.amount);
    }
    return Array.from(map.entries())
      .map(([month, amount]) => ({ month, amount: Math.round(amount * 100) / 100 }))
      .sort((a, b) => a.month.localeCompare(b.month));
  }
}
