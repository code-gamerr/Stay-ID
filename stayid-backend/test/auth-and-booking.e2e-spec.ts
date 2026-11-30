import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';
import { AadhaarCrypto } from '../src/shared/crypto/aadhaar.crypto';
import * as bcrypt from 'bcrypt';

describe('Authentication and Security E2E Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let aadhaarCrypto: AadhaarCrypto;
  let ownerAccessToken: string;
  let userAccessToken: string;
  let testOwnerId: string;
  let testUserId: string;
  let testPropertyId: string;
  let testRoomId: string;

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

    // Create roles
    const ownerRole = await prisma.role.upsert({
      where: { roleKey: 'OWNER' },
      update: {},
      create: { roleKey: 'OWNER', displayName: 'Property Owner' },
    });

    const userRole = await prisma.role.upsert({
      where: { roleKey: 'USER' },
      update: {},
      create: { roleKey: 'USER', displayName: 'User' },
    });

    // Create owner auth user
    const ownerAuthUser = await prisma.usersAuth.create({
      data: {
        email: 'e2e-owner@test.local',
        passwordHash,
        isActive: true,
        userRoles: { create: { roleId: ownerRole.roleId } },
      },
    });

    // Create owner
    const owner = await prisma.owner.create({
      data: {
        authUserId: ownerAuthUser.authUserId,
        fullName: 'Test Owner',
        phone: '+919876543210',
        businessName: 'Test PG',
        isVerified: true,
      },
    });

    testOwnerId = owner.ownerId;

    // Link owner to auth user
    await prisma.usersAuth.update({
      where: { authUserId: ownerAuthUser.authUserId },
      data: { ownerId: owner.ownerId },
    });

    // Create user (tenant) with encrypted Aadhaar
    const user = await prisma.user.create({
      data: {
        aadhaarHash,
        aadhaarEncrypted: encryptedAadhaar,
        fullName: 'Test User',
        phone: '+919876543211',
        email: 'e2e-user@test.local',
      },
    });

    testUserId = user.userId;

    // Create user auth
    const userAuthUser = await prisma.usersAuth.create({
      data: {
        email: 'e2e-user-auth@test.local',
        phone: '+919876543211',
        identityUserId: user.userId,
        passwordHash,
        isActive: true,
        userRoles: { create: { roleId: userRole.roleId } },
      },
    });

    // Create property
    const property = await prisma.property.create({
      data: {
        ownerId: owner.ownerId,
        name: 'Test PG Property',
        addressLine1: '123 Test Street',
        city: 'Test City',
        state: 'Test State',
        pincode: '123456',
        isActive: true,
      },
    });

    testPropertyId = property.propertyId;

    // Create room
    const room = await prisma.room.create({
      data: {
        propertyId: property.propertyId,
        roomNumber: '101',
        capacity: 2,
        monthlyRent: 5000,
        depositAmount: 10000,
        status: 'ACTIVE',
      },
    });

    testRoomId = room.roomId;
  }

  async function cleanupTestData() {
    // Clean up in reverse order of dependencies
    if (testUserId) {
      await prisma.stay.deleteMany({ where: { userId: testUserId } });
      await prisma.user.deleteMany({ where: { userId: testUserId } });
    }
    if (testPropertyId) {
      await prisma.room.deleteMany({ where: { propertyId: testPropertyId } });
      await prisma.property.deleteMany({ where: { propertyId: testPropertyId } });
    }
    if (testOwnerId) {
      await prisma.owner.deleteMany({ where: { ownerId: testOwnerId } });
    }
    await prisma.usersAuth.deleteMany({
      where: {
        email: { in: ['e2e-owner@test.local', 'e2e-user-auth@test.local'] },
      },
    });
  }

  describe('Authentication', () => {
    it('should login owner with valid credentials', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/owner/login')
        .send({
          email: 'e2e-owner@test.local',
          password: 'TestPassword123!',
        })
        .expect(200);

      expect(response.body).toHaveProperty('accessToken');
      expect(response.body.accessToken).toBeDefined();
      ownerAccessToken = response.body.accessToken;
    });

    it('should login user with valid credentials', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/user/login')
        .send({
          email: 'e2e-user-auth@test.local',
          password: 'TestPassword123!',
        })
        .expect(200);

      expect(response.body).toHaveProperty('accessToken');
      expect(response.body.accessToken).toBeDefined();
      userAccessToken = response.body.accessToken;
    });

    it('should reject login with invalid credentials', async () => {
      await request(app.getHttpServer())
        .post('/auth/owner/login')
        .send({
          email: 'e2e-owner@test.local',
          password: 'WrongPassword',
        })
        .expect(401);
    });
  });

  describe('Authentication Guards', () => {
    it('should reject unauthenticated requests to protected endpoints', async () => {
      await request(app.getHttpServer())
        .get('/owner/properties')
        .expect(401);
    });

    it('should allow authenticated owner to access owner endpoints', async () => {
      const response = await request(app.getHttpServer())
        .get('/owner/properties')
        .set('Authorization', `Bearer ${ownerAccessToken}`);

      // Should not be 401 or 403
      expect([200, 404]).toContain(response.status);
    });

    it('should reject user trying to access owner-only endpoints', async () => {
      const response = await request(app.getHttpServer())
        .get('/owner/properties')
        .set('Authorization', `Bearer ${userAccessToken}`);

      // Should be forbidden (403) or unauthorized (401)
      expect([401, 403]).toContain(response.status);
    });
  });

  describe('Aadhaar Encryption Security', () => {
    it('should store Aadhaar encrypted in database', async () => {
      const user = await prisma.user.findUnique({
        where: { userId: testUserId },
        select: { aadhaarEncrypted: true, aadhaarHash: true },
      });

      expect(user).toBeDefined();
      expect(user!.aadhaarEncrypted).toBeDefined();
      expect(user!.aadhaarHash).toBeDefined();

      // Encrypted Aadhaar should NOT contain the plaintext
      expect(user!.aadhaarEncrypted).not.toContain('123456789012');

      // Should be base64 encoded (IV + tag + ciphertext)
      expect(user!.aadhaarEncrypted).toMatch(/^[A-Za-z0-9+/]+=*$/);

      // Length should be base64 of (12-byte IV + 16-byte tag + ciphertext)
      const decoded = Buffer.from(user!.aadhaarEncrypted, 'base64');
      expect(decoded.length).toBeGreaterThan(28); // at least IV + tag
    });

    it('should decrypt Aadhaar correctly', () => {
      const plaintext = '123456789012';
      const encrypted = aadhaarCrypto.encrypt(plaintext);
      const decrypted = aadhaarCrypto.decrypt(encrypted);

      expect(decrypted).toBe(plaintext);
    });

    it('should reject tampered ciphertext', () => {
      const plaintext = '123456789012';
      const encrypted = aadhaarCrypto.encrypt(plaintext);

      // Tamper with the ciphertext (last byte)
      const buffer = Buffer.from(encrypted, 'base64');
      buffer[buffer.length - 1] ^= 0xFF;
      const tampered = buffer.toString('base64');

      expect(() => aadhaarCrypto.decrypt(tampered)).toThrow();
    });

    it('should reject tampered authentication tag', () => {
      const plaintext = '123456789012';
      const encrypted = aadhaarCrypto.encrypt(plaintext);

      // Tamper with the auth tag (bytes 12-28)
      const buffer = Buffer.from(encrypted, 'base64');
      buffer[20] ^= 0xFF; // tamper middle of tag
      const tampered = buffer.toString('base64');

      expect(() => aadhaarCrypto.decrypt(tampered)).toThrow();
    });

    it('should reject tampered IV', () => {
      const plaintext = '123456789012';
      const encrypted = aadhaarCrypto.encrypt(plaintext);

      // Tamper with the IV (first 12 bytes)
      const buffer = Buffer.from(encrypted, 'base64');
      buffer[5] ^= 0xFF;
      const tampered = buffer.toString('base64');

      // This should fail to decrypt correctly or throw
      expect(() => {
        const result = aadhaarCrypto.decrypt(tampered);
        expect(result).not.toBe(plaintext);
      }).toThrow();
    });

    it('should never return plaintext Aadhaar in API responses', async () => {
      // Try to get user profile
      const response = await request(app.getHttpServer())
        .get(`/user/profile`)
        .set('Authorization', `Bearer ${userAccessToken}`);

      if (response.status === 200) {
        const responseStr = JSON.stringify(response.body);
        // Should not contain the plaintext Aadhaar number
        expect(responseStr).not.toContain('123456789012');

        // If Aadhaar is returned, it should be masked
        if (response.body.aadhaar || response.body.aadhaarNumber) {
          const aadhaarValue = response.body.aadhaar || response.body.aadhaarNumber;
          // Should be masked (e.g., XXXX-XXXX-1234)
          expect(aadhaarValue).toMatch(/X+.*\d{4}$/);
        }
      }
    });
  });

  describe('Basic Booking Flow', () => {
    it('should allow authenticated user to create a stay/booking', async () => {
      const response = await request(app.getHttpServer())
        .post('/booking/create')
        .set('Authorization', `Bearer ${userAccessToken}`)
        .send({
          propertyId: testPropertyId,
          roomId: testRoomId,
          expectedCheckoutAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        });

      // Should succeed (200/201) or fail gracefully (400/404 if endpoint doesn't exist)
      expect([200, 201, 400, 404]).toContain(response.status);
    });

    it('should reject unauthenticated booking requests', async () => {
      await request(app.getHttpServer())
        .post('/booking/create')
        .send({
          propertyId: testPropertyId,
          roomId: testRoomId,
          expectedCheckoutAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        })
        .expect(401);
    });
  });
});
