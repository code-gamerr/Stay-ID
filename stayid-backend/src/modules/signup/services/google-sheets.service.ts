import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type SheetRow = Record<string, string | number | boolean | null | undefined>;

@Injectable()
export class GoogleSheetsService {
  private readonly logger = new Logger(GoogleSheetsService.name);

  constructor(private readonly config: ConfigService) {}

  async appendRow(sheet: 'sales' | 'signup', row: SheetRow): Promise<boolean> {
    const webhook = this.config.get<string>('GOOGLE_SHEETS_WEBHOOK_URL');
    if (!webhook) {
      this.logger.warn(`GOOGLE_SHEETS_WEBHOOK_URL not set; skipped ${sheet} row`);
      return false;
    }

    try {
      const res = await fetch(webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          secret: this.config.get<string>('GOOGLE_SHEETS_WEBHOOK_SECRET') ?? '',
          sheet,
          row,
          timestamp: new Date().toISOString(),
        }),
      });
      if (!res.ok) {
        this.logger.warn(`Sheets webhook failed (${res.status}): ${await res.text()}`);
        return false;
      }
      return true;
    } catch (err) {
      this.logger.warn(`Sheets webhook error: ${err instanceof Error ? err.message : err}`);
      return false;
    }
  }
}
