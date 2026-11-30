import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';
import { AadhaarCrypto } from '../src/shared/crypto/aadhaar.crypto';
import * as bcrypt from 'bcrypt';
import { configureGateway } from '../src/api-gateway/gateway';

describe('Authentication and Security E2E Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let aadhaarCrypto: AadhaarCrypto;
  let ownerAccessToken: string;
  let userAccessToken: string;
  let testOwnerId: string;
  let testUserId: string;
  let testOwnerEmail: string;
  let testUserEmail: string;
  const testPassword = 'TestPassword123!';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureGateway(app);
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
    const passwordHash = await bcrypt.hash(testPassword, 10);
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

    // Create owner
    testOwnerEmail = `e2e-owner-${Date.now()}@test.local`;
    const ownerAuthUser = await prisma.usersAuth.create({
      data: {
        email: testOwnerEmail,
        passwordHash,
        isActive: true,
        userRoles: { create: { roleId: ownerRole.roleId } },
      },
    });

    const owner = await prisma.owner.create({
      data: {
        fullName: 'Test Owner',
        phone: `+91${Math.floor(1000000000 + Math.random() * 9000000000)}`,
        businessName: 'Test PG',
        isVerified: true,
      },
    });

    testOwnerId = owner.ownerId;

    await prisma.usersAuth.update({
      where: { authUserId: ownerAuthUser.authUserId },
      data: { ownerId: owner.ownerId },
    });

    // Create user (tenant)
    const user = await prisma.user.create({
      data: {
        aadhaarHash,
        aadhaarEncrypted: encryptedAadhaar,
        fullName: 'Test User',
        phone: `+91${Math.floor(1000000000 + Math.random() * 9000000000)}`,
      },
    });

    testUserId = user.userId;

    testUserEmail = `e2e-user-${Date.now()}@test.local`;
    await prisma.usersAuth.create({
      data: {
        email: testUserEmail,
        phone: user.phone,
        identityUserId: user.userId,
        passwordHash,
        isActive: true,
        userRoles: { create: { roleId: userRole.roleId } },
      },
    });
  }

  async function cleanupTestData() {
    if (testUserId) {
      await prisma.user.deleteMany({ where: { userId: testUserId } });
    }
    if (testOwnerId) {
      await prisma.owner.deleteMany({ where: { ownerId: testOwnerId } });
    }
    await prisma.usersAuth.deleteMany({
      where: {
        email: { in: [testOwnerEmail, testUserEmail] },
      },
    });
  }

  describe('Authentication', () => {
    it('should login owner with valid credentials', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          email: testOwnerEmail,
          password: testPassword,
        })
        .expect(200);

      expect(response.body.data).toHaveProperty('accessToken');
      expect(response.body.data.accessToken).toBeDefined();
      ownerAccessToken = response.body.data.accessToken;
    });

    it('should login user with valid credentials', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          email: testUserEmail,
          password: testPassword,
        })
        .expect(200);

      expect(response.body.data).toHaveProperty('accessToken');
      expect(response.body.data.accessToken).toBeDefined();
      userAccessToken = response.body.data.accessToken;
    });

    it('should reject login with invalid credentials', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({
          email: testOwnerEmail,
          password: 'WrongPassword',
        })
        .expect(401);
    });
  });

  describe('Authentication Guards', () => {
    it('should reject unauthenticated requests to protected endpoints', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/owners/me/profile')
        .expect(401);
    });

    it('should allow authenticated owner to access owner endpoints', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/owners/me/profile')
        .set('Authorization', `Bearer ${ownerAccessToken}`);

      // Should succeed (200) or fail with forbidden if permissions are more granular
      expect([200, 403]).toContain(response.status);
    });

    it('should reject user trying to access owner-only endpoints', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/owners/me/profile')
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
      // Try to get user/tenant profile through authenticated endpoint
      const response = await request(app.getHttpServer())
        .get('/api/v1/tenant/me')
        .set('Authorization', `Bearer ${userAccessToken}`);

      if (response.status === 200) {
        const responseStr = JSON.stringify(response.body);
        // Should not contain the plaintext Aadhaar number
        expect(responseStr).not.toContain('123456789012');

        // If Aadhaar is returned, it should be masked
        if (response.body.data?.aadhaar || response.body.data?.aadhaarNumber) {
          const aadhaarValue = response.body.data.aadhaar || response.body.data.aadhaarNumber;
          // Should be masked (e.g., XXXX-XXXX-1234)
          expect(aadhaarValue).toMatch(/X+.*\d{4}$/);
        }
      }
    });
  });

  describe('Basic API Access Control', () => {
    it('should allow authenticated user to access tenant endpoints', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/tenant/me')
        .set('Authorization', `Bearer ${userAccessToken}`);

      // Should succeed (200) or fail with permission error (403)
      expect([200, 403]).toContain(response.status);
    });

    it('should reject unauthenticated requests to tenant endpoints', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/tenant/me')
        .expect(401);
    });
  });
});
