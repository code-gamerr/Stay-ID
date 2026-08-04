import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class AdminModerationService {
  constructor(private readonly prisma: PrismaService) {}

  async listPropertyHouseFeedback() {
    const rows = await this.prisma.propertyHouseFeedback.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        complaint: {
          select: {
            title: true,
            status: true,
            property: { select: { propertyName: true, city: true } },
          },
        },
      },
    });

    const userIds = [...new Set(rows.map((r) => r.userId))];
    const ownerIds = [...new Set(rows.map((r) => r.ownerId))];
    const [tenants, owners] = await Promise.all([
      this.prisma.user.findMany({
        where: { userId: { in: userIds } },
        select: { userId: true, fullName: true, phone: true },
      }),
      this.prisma.owner.findMany({
        where: { ownerId: { in: ownerIds } },
        select: { ownerId: true, businessName: true, fullName: true },
      }),
    ]);
    const tenantById = new Map(tenants.map((t) => [t.userId, t]));
    const ownerById = new Map(owners.map((o) => [o.ownerId, o]));

    return rows.map((row) => ({
      feedback_id: row.feedbackId,
      complaint_id: row.complaintId,
      complaint_title: row.complaint.title,
      complaint_status: row.complaint.status,
      property_name: row.complaint.property.propertyName,
      property_city: row.complaint.property.city,
      tenant_name: tenantById.get(row.userId)?.fullName ?? null,
      tenant_phone: tenantById.get(row.userId)?.phone ?? null,
      owner_name: ownerById.get(row.ownerId)?.businessName ?? ownerById.get(row.ownerId)?.fullName ?? null,
      rating: row.rating,
      comments: row.comments,
      tags: row.tags,
      created_at: row.createdAt,
    }));
  }

  async listPropertyCheckoutFeedback() {
    const rows = await this.prisma.propertyCheckoutFeedback.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        stay: {
          select: {
            checkinAt: true,
            checkoutCompletedAt: true,
            property: { select: { propertyName: true, city: true } },
            room: { select: { roomNumber: true } },
          },
        },
      },
    });

    const userIds = [...new Set(rows.map((r) => r.userId))];
    const ownerIds = [...new Set(rows.map((r) => r.ownerId))];
    const [tenants, owners] = await Promise.all([
      this.prisma.user.findMany({
        where: { userId: { in: userIds } },
        select: { userId: true, fullName: true, phone: true },
      }),
      this.prisma.owner.findMany({
        where: { ownerId: { in: ownerIds } },
        select: { ownerId: true, businessName: true, fullName: true },
      }),
    ]);
    const tenantById = new Map(tenants.map((t) => [t.userId, t]));
    const ownerById = new Map(owners.map((o) => [o.ownerId, o]));

    return rows.map((row) => ({
      feedback_id: row.feedbackId,
      stay_id: row.stayId,
      property_id: row.propertyId,
      property_name: row.stay.property.propertyName,
      property_city: row.stay.property.city,
      room_number: row.stay.room?.roomNumber ?? null,
      tenant_name: tenantById.get(row.userId)?.fullName ?? null,
      tenant_phone: tenantById.get(row.userId)?.phone ?? null,
      owner_id: row.ownerId,
      owner_name: ownerById.get(row.ownerId)?.businessName ?? ownerById.get(row.ownerId)?.fullName ?? null,
      overall_rating: row.overallRating,
      cleanliness_rating: row.cleanlinessRating,
      management_rating: row.managementRating,
      would_recommend_rating: row.wouldRecommendRating,
      comments: row.comments,
      checkin_at: row.stay.checkinAt,
      checkout_completed_at: row.stay.checkoutCompletedAt,
      created_at: row.createdAt,
    }));
  }

  async listOwnerQualityScores() {
    const checkoutRows = await this.prisma.propertyCheckoutFeedback.findMany({
      select: {
        ownerId: true,
        overallRating: true,
        cleanlinessRating: true,
        managementRating: true,
        wouldRecommendRating: true,
      },
    });
    const houseRows = await this.prisma.propertyHouseFeedback.findMany({
      select: { ownerId: true, rating: true },
    });
    const openComplaints = await this.prisma.complaint.groupBy({
      by: ['ownerId'],
      where: { status: { in: ['OPEN', 'IN_PROGRESS'] } },
      _count: { complaintId: true },
    });
    const resolvedComplaints = await this.prisma.complaint.groupBy({
      by: ['ownerId'],
      where: { status: { in: ['RESOLVED', 'CLOSED'] } },
      _count: { complaintId: true },
    });

    const ownerIds = new Set<string>();
    for (const r of checkoutRows) ownerIds.add(r.ownerId);
    for (const r of houseRows) ownerIds.add(r.ownerId);
    for (const r of openComplaints) ownerIds.add(r.ownerId);

    const owners = await this.prisma.owner.findMany({
      where: { ownerId: { in: [...ownerIds] } },
      select: { ownerId: true, businessName: true, fullName: true, city: true },
    });

    const avg = (values: number[]) =>
      values.length ? values.reduce((s, v) => s + v, 0) / values.length : null;

    return owners.map((owner) => {
      const checkout = checkoutRows.filter((r) => r.ownerId === owner.ownerId);
      const house = houseRows.filter((r) => r.ownerId === owner.ownerId);
      const open = openComplaints.find((c) => c.ownerId === owner.ownerId)?._count.complaintId ?? 0;
      const resolved =
        resolvedComplaints.find((c) => c.ownerId === owner.ownerId)?._count.complaintId ?? 0;
      const checkoutOverall = avg(checkout.map((r) => r.overallRating));
      const houseAvg = avg(house.map((r) => r.rating));
      const qualityScore =
        checkoutOverall != null && houseAvg != null
          ? Math.round(((checkoutOverall / 10) * 0.6 + (houseAvg / 5) * 0.4) * 100)
          : checkoutOverall != null
            ? Math.round((checkoutOverall / 10) * 100)
            : houseAvg != null
              ? Math.round((houseAvg / 5) * 100)
              : null;

      return {
        owner_id: owner.ownerId,
        owner_name: owner.businessName ?? owner.fullName,
        city: owner.city,
        checkout_feedback_count: checkout.length,
        checkout_avg_overall: checkoutOverall,
        house_feedback_count: house.length,
        house_avg_rating: houseAvg,
        open_complaints: open,
        resolved_complaints: resolved,
        quality_score: qualityScore,
      };
    }).sort((a, b) => (b.quality_score ?? 0) - (a.quality_score ?? 0));
  }
}
