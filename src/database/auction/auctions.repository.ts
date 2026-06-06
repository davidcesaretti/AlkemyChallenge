import { Injectable } from '@nestjs/common';
import { Auction, AuctionStatus, Prisma } from '../prisma/prisma-client';
import type { AuctionIdRef } from '../../common/interfaces/auction-id-ref.interface';
import { PrismaService } from '../prisma/prisma.service';
import type { LockedAuctionRow } from './locked-auction-row.interface';

export interface CreateAuctionData {
  title: string;
  description: string;
  status: AuctionStatus;
  startingPrice: Prisma.Decimal;
  currentPrice: Prisma.Decimal;
  startsAt: Date;
  endsAt: Date;
  createdById: string;
}

@Injectable()
export class AuctionsRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(
    data: CreateAuctionData,
    tx?: Prisma.TransactionClient,
  ): Promise<Auction> {
    return this.getClient(tx).auction.create({ data });
  }

  findAll(): Promise<Auction[]> {
    return this.prisma.auction.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  findById(
    id: string,
    tx?: Prisma.TransactionClient,
  ): Promise<Auction | null> {
    return this.getClient(tx).auction.findUnique({ where: { id } });
  }

  findByIdOrThrow(
    id: string,
    tx?: Prisma.TransactionClient,
  ): Promise<Auction> {
    return this.getClient(tx).auction.findUniqueOrThrow({ where: { id } });
  }

  updateStatus(
    id: string,
    status: AuctionStatus,
    tx?: Prisma.TransactionClient,
  ): Promise<Auction> {
    return this.getClient(tx).auction.update({
      where: { id },
      data: { status },
    });
  }

  updateCurrentPrice(
    id: string,
    currentPrice: Prisma.Decimal,
    tx?: Prisma.TransactionClient,
  ): Promise<Auction> {
    return this.getClient(tx).auction.update({
      where: { id },
      data: { currentPrice },
    });
  }

  close(
    id: string,
    winnerId: string | null,
    tx?: Prisma.TransactionClient,
  ): Promise<Auction> {
    return this.getClient(tx).auction.update({
      where: { id },
      data: {
        status: AuctionStatus.CLOSED,
        winnerId,
      },
    });
  }

  async findReadyToStartDraftIds(now: Date): Promise<AuctionIdRef[]> {
    const rows: AuctionIdRef[] = await this.prisma.auction.findMany({
      where: {
        status: AuctionStatus.DRAFT,
        startsAt: { lte: now },
      },
      select: { id: true },
    });
    return rows;
  }

  async findExpiredActiveIds(now: Date): Promise<AuctionIdRef[]> {
    const rows: AuctionIdRef[] = await this.prisma.auction.findMany({
      where: {
        status: AuctionStatus.ACTIVE,
        endsAt: { lte: now },
      },
      select: { id: true },
    });
    return rows;
  }

  lockForUpdate(
    id: string,
    tx: Prisma.TransactionClient,
  ): Promise<LockedAuctionRow | null> {
    return tx
      .$queryRaw<LockedAuctionRow[]>`
        SELECT *
        FROM "Auction"
        WHERE id = ${id}
        FOR UPDATE
      `
      .then((rows) => rows[0] ?? null);
  }

  private getClient(tx?: Prisma.TransactionClient): Prisma.TransactionClient {
    return tx ?? this.prisma;
  }
}
