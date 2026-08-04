import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { existsSync } from 'node:fs';
import { PrismaService } from '../../database/prisma.service';
import { MediaAccessScope, MediaTokenService } from './media-token.service';
import { resolveUploadAbsolutePath, tenantUserIdFromRelativePath } from './media-path.util';

@Injectable()
export class MediaAccessService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: MediaTokenService,
  ) {}

  issueClientUrl(storageUrl: string | null | undefined, scope: MediaAccessScope): string | null {
    if (!storageUrl?.trim()) return null;
    if (storageUrl.startsWith('http://') || storageUrl.startsWith('https://')) {
      return storageUrl;
    }
    if (storageUrl.startsWith('/media/')) return storageUrl;
    const token = this.tokens.issue(storageUrl, scope);
    return `/media/access?token=${encodeURIComponent(token)}`;
  }

  async resolveForToken(token: string): Promise<{ absolutePath: string; mimeType: string | null }> {
    const { relativePath, scope } = this.tokens.verify(token);
    await this.assertScopeAccess(relativePath, scope);

    const absolutePath = resolveUploadAbsolutePath(relativePath);
    if (!existsSync(absolutePath)) {
      throw new NotFoundException('File not found');
    }

    const tenantUserId = tenantUserIdFromRelativePath(relativePath);
    const doc = await this.prisma.document.findFirst({
      where: { userId: tenantUserId, storageUrl: { contains: relativePath.split('/').pop() ?? '' } },
      select: { mimeType: true },
      orderBy: { createdAt: 'desc' },
    });

    return { absolutePath, mimeType: doc?.mimeType ?? null };
  }

  private async assertScopeAccess(relativePath: string, scope: MediaAccessScope) {
    const tenantUserId = tenantUserIdFromRelativePath(relativePath);
    if (scope.kind === 'admin') return;

    if (scope.kind === 'tenant') {
      if (scope.tenantUserId !== tenantUserId) {
        throw new ForbiddenException('Access denied');
      }
      return;
    }

    if (scope.tenantUserId !== tenantUserId) {
      throw new ForbiddenException('Access denied');
    }

    const link = await this.prisma.stay.findFirst({
      where: { userId: tenantUserId, property: { ownerId: scope.ownerId } },
      select: { stayId: true },
    });
    if (!link) throw new ForbiddenException('Access denied');
  }
}
