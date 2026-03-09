import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AnalyticsService } from '../analytics/analytics.service';

@Injectable()
export class AiService {
  private apiKey: string;
  private model: string;

  constructor(
    private config: ConfigService,
    private analyticsService: AnalyticsService,
  ) {
    this.apiKey = this.config.get('OPENROUTER_API_KEY') || '';
    this.model =
      this.config.get('OPENROUTER_MODEL') ||
      'meta-llama/llama-3.1-8b-instruct';
  }

  async chat(userId: string, message: string) {
    const summary = await this.analyticsService.getSummary(userId);

    const systemPrompt = `You are a helpful financial analyst assistant. You help users understand their spending patterns and financial data.

Here is the user's financial summary:
- Total Spending: $${summary.totalSpending}
- Total Income: $${summary.totalIncome}
- Net Balance: $${summary.netBalance}
- Total Transactions: ${summary.transactionCount}

Spending by Category:
${summary.spendingByCategory.map((c) => `  - ${c.category}: $${c.amount}`).join('\n')}

Monthly Spending:
${summary.monthlySpending.map((m) => `  - ${m.month}: $${m.amount}`).join('\n')}

Recent Transactions:
${summary.recentTransactions.map((t) => `  - ${t.date.toISOString().split('T')[0]} | ${t.description} | $${t.amount} (${t.type})`).join('\n')}

Answer the user's question based on this data. Be concise and specific. If the question is not related to their financial data, politely redirect them to ask about their finances.`;

    const response = await fetch(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: message },
          ],
          max_tokens: 1024,
        }),
      },
    );

    const data = await response.json();

    if (data.error) {
      return {
        reply:
          'AI service is currently unavailable. Please check your API key configuration.',
        error: data.error.message,
      };
    }

    return {
      reply: data.choices?.[0]?.message?.content || 'No response from AI.',
    };
  }
}
