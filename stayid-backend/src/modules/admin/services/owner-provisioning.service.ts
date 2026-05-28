import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../../database/prisma.service';
import { AdminOwnersRepository } from '../repositories/admin-owners.repository';
import { CreateOwnerAccountDto } from '../dto/create-owner-account.dto';
import { UpdateOwnerAccountDto } from '../dto/update-owner-account.dto';

@Injectable()
export class OwnerProvisioningService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: AdminOwnersRepository,
  ) {}

  async list() {
    const owners = await this.repo.listOwners();
    const rows = await Promise.all(
      owners.map(async (owner) => {
        const auth = await this.repo.findAuthByOwnerId(owner.ownerId);
        return this.toOwnerAccountDto(owner, auth);
      }),
    );
    return rows;
  }

  async provision(dto: CreateOwnerAccountDto, actorAuthUserId?: string) {
    const existing = await this.repo.findAuthByEmail(dto.email);
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const ownerRole = await this.repo.findOwnerRoleId();
    if (!ownerRole) throw new NotFoundException('OWNER role is not configured');

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const result = await this.prisma.$transaction(async (tx) => {
      const owner = await tx.owner.create({
        data: {
          fullName: dto.fullName,
          phone: dto.phone,
          email: dto.email,
          businessName: dto.businessName,
          gstNumber: dto.gstNumber,
          isVerified: false,
        },
      });

      const auth = await tx.usersAuth.create({
        data: {
          email: dto.email,
          phone: dto.phone,
          passwordHash,
          ownerId: owner.ownerId,
          isActive: true,
        },
      });

      await tx.userRole.create({
        data: { authUserId: auth.authUserId, roleId: ownerRole.roleId },
      });

      await tx.auditLog.create({
        data: {
          actorAuthUserId,
          action: 'admin.owner_provisioned',
          resourceType: 'property.owners',
          resourceId: owner.ownerId,
          afterState: { ownerId: owner.ownerId, email: dto.email },
        },
      });

      return { owner, auth };
    });

    return {
      owner_id: result.owner.ownerId,
      full_name: result.owner.fullName,
      email: dto.email,
      phone: result.owner.phone,
      business_name: result.owner.businessName,
      is_active: true,
      login_email: dto.email,
      temporary_password: dto.password,
    };
  }

  async update(ownerId: string, dto: UpdateOwnerAccountDto, actorAuthUserId?: string) {
    const owner = await this.prisma.owner.findUnique({ where: { ownerId } });
    if (!owner) throw new NotFoundException('Owner not found');

    const auth = await this.repo.findAuthByOwnerId(ownerId);
    if (!auth) throw new NotFoundException('Owner login account not found');

    await this.prisma.$transaction(async (tx) => {
      await tx.owner.update({
        where: { ownerId },
        data: {
          fullName: dto.fullName,
          businessName: dto.businessName,
        },
      });

      const authUpdate: { isActive?: boolean; passwordHash?: string } = {};
      if (dto.isActive !== undefined) authUpdate.isActive = dto.isActive;
      if (dto.password) authUpdate.passwordHash = await bcrypt.hash(dto.password, 12);

      if (Object.keys(authUpdate).length > 0) {
        await tx.usersAuth.update({
          where: { authUserId: auth.authUserId },
          data: authUpdate,
        });
      }

      await tx.auditLog.create({
        data: {
          actorAuthUserId,
          action: 'admin.owner_updated',
          resourceType: 'property.owners',
          resourceId: ownerId,
          afterState: { ...dto, password: dto.password ? '[redacted]' : undefined },
        },
      });
    });

    const updated = await this.repo.listOwners().then((list) => list.find((o) => o.ownerId === ownerId));
    const authRow = await this.repo.findAuthByOwnerId(ownerId);
    if (!updated) throw new NotFoundException('Owner not found after update');
    return this.toOwnerAccountDto(updated, authRow);
  }

  private toOwnerAccountDto(
    owner: {
      ownerId: string;
      fullName: string;
      phone: string;
      email: string | null;
      businessName: string | null;
      isVerified: boolean;
      createdAt: Date;
      properties: { propertyId: string; propertyName: string; isActive: boolean }[];
    },
    auth: { isActive: boolean; email: string | null } | null,
  ) {
    return {
      owner_id: owner.ownerId,
      full_name: owner.fullName,
      phone: owner.phone,
      email: owner.email ?? auth?.email,
      business_name: owner.businessName,
      is_verified: owner.isVerified,
      is_active: auth?.isActive ?? false,
      property_count: owner.properties.filter((p) => p.isActive).length,
      properties: owner.properties.map((p) => ({
        property_id: p.propertyId,
        property_name: p.propertyName,
      })),
      created_at: owner.createdAt,
    };
  }
}
