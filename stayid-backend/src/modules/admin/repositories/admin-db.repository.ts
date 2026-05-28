import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import { ADMIN_DB_TABLES, AdminDbTableConfig } from '../admin-db.tables';

type PrismaDelegate = {
  findMany: (args: {
    where?: unknown;
    orderBy?: unknown;
    take?: number;
    skip?: number;
  }) => Promise<Record<string, unknown>[]>;
  count: (args: { where?: unknown }) => Promise<number>;
};

@Injectable()
export class AdminDbRepository {
  constructor(private readonly prisma: PrismaService) {}

  private delegate(config: AdminDbTableConfig): PrismaDelegate {
    const client = this.prisma as unknown as Record<string, PrismaDelegate>;
    const delegate = client[config.delegate];
    if (!delegate?.findMany) {
      throw new Error(`Prisma delegate not found: ${config.delegate}`);
    }
    return delegate;
  }

  private buildWhere(config: AdminDbTableConfig, search?: string): Record<string, unknown> | undefined {
    const term = search?.trim();
    if (!term) return undefined;

    const uuidLike =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(term);

    const or: Record<string, unknown>[] = [];
    for (const field of config.searchFields) {
      if (field.endsWith('Id') && uuidLike) {
        or.push({ [field]: term });
        continue;
      }
      if (field.endsWith('Id') && !uuidLike) {
        continue;
      }
      or.push({
        [field]: {
          contains: term,
          mode: Prisma.QueryMode.insensitive,
        },
      });
    }

    if (!or.length) return undefined;
    return { OR: or };
  }

  async browse(
    tableKey: string,
    search: string | undefined,
    page: number,
    limit: number,
  ): Promise<{ rows: Record<string, unknown>[]; total: number }> {
    const config = ADMIN_DB_TABLES[tableKey];
    const delegate = this.delegate(config);
    const where = this.buildWhere(config, search);
    const skip = (page - 1) * limit;

    const [rows, total] = await Promise.all([
      delegate.findMany({
        where,
        ...(config.orderBy ? { orderBy: config.orderBy } : {}),
        take: limit,
        skip,
      }),
      delegate.count({ where }),
    ]);

    return { rows, total };
  }
}
