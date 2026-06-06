import 'dotenv/config';
import * as bcrypt from 'bcrypt';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { Prisma, PrismaClient } from './prisma/prisma-client';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main(): Promise<void> {
  const passwordHash = await bcrypt.hash('password123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@challengealkemy.com' },
    update: {},
    create: {
      name: 'Admin User',
      email: 'admin@challengealkemy.com',
      passwordHash,
      role: 'ADMIN',
    },
  });

  const bidder1 = await prisma.user.upsert({
    where: { email: 'bidder1@challengealkemy.com' },
    update: {},
    create: {
      name: 'Alice Bidder',
      email: 'bidder1@challengealkemy.com',
      passwordHash,
      role: 'BIDDER',
    },
  });

  const bidder2 = await prisma.user.upsert({
    where: { email: 'bidder2@challengealkemy.com' },
    update: {},
    create: {
      name: 'Bob Bidder',
      email: 'bidder2@challengealkemy.com',
      passwordHash,
      role: 'BIDDER',
    },
  });

  const now = new Date();
  const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000);
  const twoHoursFromNow = new Date(now.getTime() + 2 * 60 * 60 * 1000);
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const activeAuction = await prisma.auction.upsert({
    where: { id: '00000000-0000-4000-8000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-4000-8000-000000000001',
      title: 'Vintage Camera',
      description: 'Classic 35mm film camera in working condition.',
      status: 'ACTIVE',
      startingPrice: new Prisma.Decimal(500),
      currentPrice: new Prisma.Decimal(500),
      startsAt: yesterday,
      endsAt: oneHourFromNow,
      createdById: admin.id,
    },
  });

  await prisma.auction.upsert({
    where: { id: '00000000-0000-4000-8000-000000000002' },
    update: {},
    create: {
      id: '00000000-0000-4000-8000-000000000002',
      title: 'Signed Football Jersey',
      description: 'Match-worn jersey with certificate of authenticity.',
      status: 'DRAFT',
      startingPrice: new Prisma.Decimal(200),
      currentPrice: new Prisma.Decimal(200),
      startsAt: tomorrow,
      endsAt: twoHoursFromNow,
      createdById: admin.id,
    },
  });

  await prisma.auctionEvent.createMany({
    data: [
      {
        auctionId: activeAuction.id,
        actorId: admin.id,
        type: 'AUCTION_CREATED',
        metadata: { title: activeAuction.title, startingPrice: 500 },
      },
      {
        auctionId: activeAuction.id,
        actorId: admin.id,
        type: 'AUCTION_STARTED',
        metadata: { startedAt: yesterday.toISOString() },
      },
    ],
    skipDuplicates: true,
  });

  console.log('Seed completed:');
  console.log(`- Admin: ${admin.email} / password123`);
  console.log(`- Bidder 1: ${bidder1.email} / password123`);
  console.log(`- Bidder 2: ${bidder2.email} / password123`);
  console.log(`- Active auction: ${activeAuction.title}`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
