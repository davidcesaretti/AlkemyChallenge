import { Injectable } from '@nestjs/common';
import {
  AuctionEvent,
  AuctionEventType,
  Prisma,
} from '../prisma/prisma-client';
import { PrismaService } from '../prisma/prisma.service';

export interface CreateAuctionEventData {
  auctionId: string;
  actorId?: string | null;
  type: AuctionEventType;
  metadata: Record<string, unknown>;
}

@Injectable()
export class AuctionEventsRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(
    data: CreateAuctionEventData,
    tx?: Prisma.TransactionClient,
  ): Promise<AuctionEvent> {
    return this.getClient(tx).auctionEvent.create({
      data: {
        auctionId: data.auctionId,
        actorId: data.actorId ?? null,
        type: data.type,
        metadata: data.metadata as Prisma.InputJsonValue,
      },
    });
  }

  findByAuction(auctionId: string): Promise<AuctionEvent[]> {
    return this.prisma.auctionEvent.findMany({
      where: { auctionId },
      orderBy: { createdAt: 'asc' },
    });
  }

  private getClient(tx?: Prisma.TransactionClient): Prisma.TransactionClient {
    return tx ?? this.prisma;
  }
}
