import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { ADMIN_DB_TABLES } from '../admin-db.tables';
import { AdminDbRepository } from '../repositories/admin-db.repository';

@Injectable()
export class AdminDbService {
  constructor(private readonly repo: AdminDbRepository) {}

  private assertBrowserEnabled() {
    if (process.env.NODE_ENV === 'production' && process.env.ADMIN_DB_BROWSER_ENABLED !== 'true') {
      throw new ForbiddenException('Database browser is disabled in production');
    }
  }

  listTables() {
    this.assertBrowserEnabled();
    return Object.entries(ADMIN_DB_TABLES).map(([key, config]) => ({
      key,
      label: config.label,
      group: config.group,
    }));
  }

  async browseTable(tableKey: string, search: string | undefined, page: number, limit: number) {
    this.assertBrowserEnabled();
    const config = ADMIN_DB_TABLES[tableKey];
    if (!config) {
      throw new BadRequestException(`Unknown table: ${tableKey}`);
    }

    const { rows, total } = await this.repo.browse(tableKey, search, page, limit);
    const serialized = rows.map((row) => this.serializeRow(row, config.redactFields ?? []));

    const columns =
      serialized.length > 0
        ? Object.keys(serialized[0])
        : config.searchFields.length > 0
          ? config.searchFields
          : [];

    return {
      key: tableKey,
      label: config.label,
      group: config.group,
      columns,
      rows: serialized,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  private serializeRow(row: Record<string, unknown>, redactFields: string[]): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(row)) {
      if (redactFields.includes(key)) {
        out[key] = '[REDACTED]';
        continue;
      }
      out[key] = this.serializeValue(value);
    }
    return out;
  }

  private serializeValue(value: unknown): unknown {
    if (value === null || value === undefined) return value;
    if (value instanceof Date) return value.toISOString();
    if (typeof value === 'object' && value !== null && 'toJSON' in value) {
      return (value as { toJSON: () => unknown }).toJSON();
    }
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      return JSON.parse(JSON.stringify(value));
    }
    if (Array.isArray(value)) {
      return value.map((v) => this.serializeValue(v));
    }
    return value;
  }
}
