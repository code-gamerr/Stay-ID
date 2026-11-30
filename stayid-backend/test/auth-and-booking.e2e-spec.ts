import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';
import { AadhaarCrypto } from '../src/shared/crypto/aadhaar.crypto';
import * as bcrypt from 'bcrypt';

describe('Authentication and Booking E2E Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let aadhaarCrypto: AadhaarCrypto;
  let ownerAccessToken: string;
  let tenantAccessToken: string;
  let testOwnerId: string;
  let testTenantId: string;
  let testPropertyId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();

    prisma = app.get(PrismaService);
    aadhaarCrypto = app.get(AadhaarCrypto);

    await setupTestData();
  });

  afterAll(async () => {
    await cleanupTestData();
    await app.close();
  });

  async function setupTestData() {
    const passwordHash = await bcrypt.hash('TestPassword123!', 10);
    const aadhaarTest = '123456789012';
    const encryptedAadhaar = aadhaarCrypto.encrypt(aadhaarTest);
    const aadhaarHash = aadhaarCrypto.hash(aadhaarTest);

    const ownerRole = await prisma.role.upsert({
      where: { roleKey: 'OWNER' },
      update: {},
      create: { roleKey: 'OWNER', displayName: 'Property Owner' },
    });

    const tenantRole = await prisma.role.upsert({
      where: { roleKey: 'TENANT' },
      update: {},
      create: { roleKey: 'TENANT', displayName: 'Tenant' },
    });

    const ownerUser = await prisma.authUser.create({
      data: {
        email: 'e2e-owner@test.local',
        passwordHash,
        isActive: true,
        userRoles: { create: { roleId: ownerRole.roleId } },
      },
    });

    const owner = await prisma.owner.create({
      data: {
        authUserId: ownerUser.authUserId,
        fullName: 'Test Owner',
        phoneNumber: '+919876543210',
        businessName: 'Test PG',
        isVerified: true,
      },
    });

    testOwnerId = owner.ownerId;

    await prisma.authUser.update({
      where: { authUserId: ownerUser.authUserId },
      data: { ownerId: owner.ownerId },
    });

    const tenantUser = await prisma.authUser.create({
      data: {
        email: 'e2e-tenant@test.local',
        passwordHash,
        isActive: true,
        userRoles: { create: { roleId: tenantRole.roleId } },
      },
    });

    const tenant = await prisma.tenant.create({
      data: {
        authUserId: tenantUser.authUserId,
        fullName: 'Test Tenant',
        phoneNumber: '+919876543211',
        aadhaarEncrypted: encryptedAadhaar,
        aadhaarHash,
        isVerified: true,
      },
    });

    testTenantId = tenant.tenantId;

    const property = await prisma.property.create({
      data: {
        ownerId: owner.ownerId,
        propertyName: 'Test PG Property',
        addressLine1: '123 Test Street',
        city: 'Test City',
        state: 'Test State',
        pincode: '123456',
        isActive: true,
        totalRooms: 10,
      },
    });

    testPropertyId = property.propertyId;

    await prisma.room.create({
      data: {
        propertyId: property.propertyId,
        roomNumber: '101',
        roomType: 'SINGLE',
        rentAmount: 5000,
        depositAmount: 10000,
        isAvailable: true,
      },
    });
  }

  async function cleanupTestData() {
    await prisma.$transaction([
      prisma.stay.deleteMany({ where: { tenantId: testTenantId } }),
      prisma.room.deleteMany({ where: { propertyId: testPropertyId } }),
      prisma.property.deleteMany({ where: { ownerId: testOwnerId } }),
      prisma.tenant.deleteMany({ where: { tenantId: testTenantId } }),
      prisma.owner.deleteMany({ where: { ownerId: testOwnerId } }),
      prisma.authUser.deleteMany({
        where: {
          email: { in: ['e2e-owner@test.local', 'e2e-tenant@test.local'] },
        },
      }),
    ]);
  }

  describe('Authentication', () => {
    it('should login owner with valid credentials', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'e2e-owner@test.local',
          password: 'TestPassword123!',
        })
        .expect(201);

      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
      expect(response.body.email).toBe('e2e-owner@test.local');
      expect(response.body.roles).toContain('OWNER');

      ownerAccessToken = response.body.accessToken;
    });

    it('should login tenant with valid credentials', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'e2e-tenant@test.local',
          password: 'TestPassword123!',
        })
        .expect(201);

      expect(response.body).toHaveProperty('accessToken');
      expect(response.body.roles).toContain('TENANT');

      tenantAccessToken = response.body.accessToken;
    });

    it('should reject login with invalid credentials', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'e2e-owner@test.local',
          password: 'WrongPassword',
        })
        .expect(401);
    });

    it('should reject login with non-existent user', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'nonexistent@test.local',
          password: 'SomePassword',
        })
        .expect(401);
    });
  });

  describe('Auth Guards - Unauthenticated Requests', () => {
    it('should reject unauthenticated request to protected owner endpoint', async () => {
      await request(app.getHttpServer())
        .get('/owner/properties')
        .expect(401);
    });

    it('should reject unauthenticated request to protected tenant endpoint', async () => {
      await request(app.getHttpServer())
        .get('/tenant/profile')
        .expect(401);
    });

    it('should reject request with invalid token', async () => {
      await request(app.getHttpServer())
        .get('/owner/properties')
        .set('Authorization', 'Bearer invalid.token.here')
        .expect(401);
    });
  });

  describe('Auth Guards - Wrong Role Requests', () => {
    it('should reject tenant accessing owner-only endpoint', async () => {
      await request(app.getHttpServer())
        .get('/owner/properties')
        .set('Authorization', `Bearer ${tenantAccessToken}`)
        .expect(403);
    });

    it('should reject owner accessing tenant-only endpoint', async () => {
      await request(app.getHttpServer())
        .get('/tenant/profile')
        .set('Authorization', `Bearer ${ownerAccessToken}`)
        .expect(403);
    });
  });

  describe('Aadhaar Encryption Verification', () => {
    it('should never return plaintext Aadhaar in tenant profile', async () => {
      const response = await request(app.getHttpServer())
        .get('/tenant/profile')
        .set('Authorization', `Bearer ${tenantAccessToken}`)
        .expect(200);

      const responseStr = JSON.stringify(response.body);
      
      expect(responseStr).not.toContain('123456789012');
      
      if (response.body.aadhaar || response.body.aadhaarNumber) {
        const aadhaarValue = response.body.aadhaar || response.body.aadhaarNumber;
        expect(aadhaarValue).toMatch(/X+.*\d{4}$/);
      }
    });

    it('should store Aadhaar encrypted in database', async () => {
      const tenant = await prisma.tenant.findUnique({
        where: { tenantId: testTenantId },
        select: { aadhaarEncrypted: true },
      });

      expect(tenant?.aadhaarEncrypted).toBeTruthy();
      
      expect(tenant?.aadhaarEncrypted).not.toBe('123456789012');
      
      const decrypted = aadhaarCrypto.decrypt(tenant!.aadhaarEncrypted);
      expect(decrypted).toBe('123456789012');
    });

    it('should reject tampered Aadhaar ciphertext', () => {
      const encrypted = aadhaarCrypto.encrypt('123456789012');
      const buffer = Buffer.from(encrypted, 'base64');
      
      buffer[buffer.length - 1] ^= 0xFF;
      const tampered = buffer.toString('base64');

      expect(() => aadhaarCrypto.decrypt(tampered)).toThrow();
    });
  });

  describe('Booking/Check-in Flow', () => {
    let roomId: string;

    beforeAll(async () => {
      const room = await prisma.room.findFirst({
        where: { propertyId: testPropertyId },
      });
      roomId = room!.roomId;
    });

    it('should allow owner to view available rooms', async () => {
      const response = await request(app.getHttpServer())
        .get(`/owner/properties/${testPropertyId}/rooms`)
        .set('Authorization', `Bearer ${ownerAccessToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
      expect(response.body[0]).toHaveProperty('roomNumber');
      expect(response.body[0]).toHaveProperty('isAvailable');
    });

    it('should create a stay/check-in for tenant', async () => {
      const checkInDate = new Date();
      const response = await request(app.getHttpServer())
        .post('/owner/stays')
        .set('Authorization', `Bearer ${ownerAccessToken}`)
        .send({
          tenantId: testTenantId,
          roomId,
          checkInDate: checkInDate.toISOString(),
          rentAmount: 5000,
          depositAmount: 10000,
        })
        .expect(201);

      expect(response.body).toHaveProperty('stayId');
      expect(response.body.tenantId).toBe(testTenantId);
      expect(response.body.roomId).toBe(roomId);
      expect(response.body.status).toBe('ACTIVE');
    });

    it('should mark room as unavailable after check-in', async () => {
      const room = await prisma.room.findUnique({
        where: { roomId },
        select: { isAvailable: true },
      });

      expect(room?.isAvailable).toBe(false);
    });

    it('should allow tenant to view their active stays', async () => {
      const response = await request(app.getHttpServer())
        .get('/tenant/stays')
        .set('Authorization', `Bearer ${tenantAccessToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
      expect(response.body[0]).toHaveProperty('stayId');
      expect(response.body[0].tenantId).toBe(testTenantId);
    });

    it('should not expose Aadhaar in stay details', async () => {
      const response = await request(app.getHttpServer())
        .get('/owner/stays')
        .set('Authorization', `Bearer ${ownerAccessToken}`)
        .expect(200);

      const responseStr = JSON.stringify(response.body);
      expect(responseStr).not.toContain('123456789012');
    });
  });
});
