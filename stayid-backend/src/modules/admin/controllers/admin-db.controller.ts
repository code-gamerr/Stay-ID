import { Controller, Get, Param, Query } from '@nestjs/common';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { BrowseTableQueryDto } from '../dto/browse-table-query.dto';
import { AdminDbService } from '../services/admin-db.service';

@Controller('admin/db')
export class AdminDbController {
  constructor(private readonly db: AdminDbService) {}

  @Get('tables')
  @Permissions('admin:owners')
  listTables() {
    return this.db.listTables();
  }

  @Get(':tableKey')
  @Permissions('admin:owners')
  browse(@Param('tableKey') tableKey: string, @Query() query: BrowseTableQueryDto) {
    return this.db.browseTable(tableKey, query.search, query.page ?? 1, query.limit ?? 25);
  }
}
