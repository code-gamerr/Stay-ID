import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../../database/prisma.service';
import { SubOwnerRepository } from '../repositories/sub-owner.repository';
import { CreateSubOwnerDto } from '../dto/create-sub-owner.dto';
import { UpdateSubOwnerDto } from '../dto/update-sub-owner.dto';
import {
  SUB_OWNER_NAV_MODULES,
  assertValidNavKeys,
  resolveSubOwnerPermissions,
} from '../sub-owner-access';

@Injectable()
export class SubOwnerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: SubOwnerRepository,
  ) {}

  listAccessModules() {
    return SUB_OWNER_NAV_MODULES.map((m) => ({
      key: m.key,
      label: m.label,
      description: m.description,
    }));
  }

  async assertPrimaryOwner(authUserId: string) {
    const sub = await this.repo.findByAuthUserId(authUserId);
    if (sub) {
      throw new ForbiddenException('Sub-owners cannot manage team access');
    }
  }

  async listForOwner(ownerId: string) {
    const rows = await this.repo.listByOwnerId(ownerId);
    return rows.map((row) => this.toDto(row));
  }

  async createForOwner(ownerId: string, dto: CreateSubOwnerDto, actorAuthUserId?: string) {
    try {
      assertValidNavKeys(dto.navKeys);
    } catch (err) {
      throw new BadRequestException(err instanceof Error ? err.message : 'Invalid access modules');
    }

    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.usersAuth.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const owner = await this.prisma.owner.findUnique({ where: { ownerId } });
    if (!owner) throw new NotFoundException('Owner not found');

    const subOwnerRole = await this.prisma.role.findUnique({ where: { roleKey: 'SUB_OWNER' } });
    if (!subOwnerRole) throw new NotFoundException('SUB_OWNER role is not configured');

    const permissionKeys = resolveSubOwnerPermissions(dto.navKeys);
    const passwordHash = await bcrypt.hash(dto.password, 12);

    if (dto.propertyIds?.length) {
      const owned = await this.prisma.property.count({
        where: { ownerId, propertyId: { in: dto.propertyIds } },
      });
      if (owned !== dto.propertyIds.length) {
        throw new BadRequestException('One or more properties do not belong to this owner');
      }
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const auth = await tx.usersAuth.create({
        data: {
          email,
          passwordHash,
          ownerId,
          isActive: true,
        },
      });

      await tx.userRole.create({
        data: { authUserId: auth.authUserId, roleId: subOwnerRole.roleId },
      });

      const subOwner = await tx.subOwner.create({
        data: {
          ownerId,
          authUserId: auth.authUserId,
          fullName: dto.fullName.trim(),
          navKeys: dto.navKeys,
          permissionKeys,
          propertyIds: dto.propertyIds ?? [],
        },
      });

      await tx.auditLog.create({
        data: {
          actorAuthUserId,
          action: 'owner.sub_owner_created',
          resourceType: 'property.sub_owners',
          resourceId: subOwner.subOwnerId,
          afterState: { ownerId, email, navKeys: dto.navKeys },
        },
      });

      return { subOwner, auth };
    });

    return {
      ...this.toDto({ ...result.subOwner, auth: result.auth }),
      temporary_password: dto.password,
    };
  }

  async updateForOwner(
    ownerId: string,
    subOwnerId: string,
    dto: UpdateSubOwnerDto,
    actorAuthUserId?: string,
  ) {
    const row = await this.repo.findByIdForOwner(subOwnerId, ownerId);
    if (!row) throw new NotFoundException('Sub-owner not found');

    if (dto.navKeys) {
      try {
        assertValidNavKeys(dto.navKeys);
      } catch (err) {
        throw new BadRequestException(err instanceof Error ? err.message : 'Invalid access modules');
      }
    }

    await this.prisma.$transaction(async (tx) => {
      const subUpdate: {
        fullName?: string;
        navKeys?: string[];
        permissionKeys?: string[];
        propertyIds?: string[];
        isActive?: boolean;
      } = {};

      if (dto.fullName !== undefined) subUpdate.fullName = dto.fullName.trim();
      if (dto.navKeys) {
        subUpdate.navKeys = dto.navKeys;
        subUpdate.permissionKeys = resolveSubOwnerPermissions(dto.navKeys);
      }
      if (dto.propertyIds) {
        const owned = await this.prisma.property.count({
          where: { ownerId, propertyId: { in: dto.propertyIds } },
        });
        if (owned !== dto.propertyIds.length) {
          throw new BadRequestException('One or more properties do not belong to this owner');
        }
        subUpdate.propertyIds = dto.propertyIds;
      }
      if (dto.isActive !== undefined) subUpdate.isActive = dto.isActive;

      if (Object.keys(subUpdate).length) {
        await tx.subOwner.update({ where: { subOwnerId }, data: subUpdate });
      }

      const authUpdate: { isActive?: boolean; passwordHash?: string } = {};
      if (dto.isActive !== undefined) authUpdate.isActive = dto.isActive;
      if (dto.password) authUpdate.passwordHash = await bcrypt.hash(dto.password, 12);

      if (Object.keys(authUpdate).length) {
        await tx.usersAuth.update({
          where: { authUserId: row.authUserId },
          data: authUpdate,
        });
      }

      await tx.auditLog.create({
        data: {
          actorAuthUserId,
          action: 'owner.sub_owner_updated',
          resourceType: 'property.sub_owners',
          resourceId: subOwnerId,
          afterState: {
            fullName: dto.fullName,
            navKeys: dto.navKeys,
            isActive: dto.isActive,
            password: dto.password ? '[redacted]' : undefined,
          },
        },
      });
    });

    const updated = await this.repo.findByIdForOwner(subOwnerId, ownerId);
    if (!updated) throw new NotFoundException('Sub-owner not found after update');
    return this.toDto(updated);
  }

  private toDto(row: {
    subOwnerId: string;
    fullName: string;
    navKeys: string[];
    propertyIds: string[];
    isActive: boolean;
    createdAt: Date;
    auth: { email: string | null; isActive: boolean };
  }) {
    return {
      sub_owner_id: row.subOwnerId,
      full_name: row.fullName,
      email: row.auth.email,
      nav_keys: row.navKeys,
      property_ids: row.propertyIds,
      is_active: row.isActive && row.auth.isActive,
      created_at: row.createdAt,
    };
  }
}
