import { Injectable } from '@nestjs/common';
import { Bid, Prisma } from '../prisma/prisma-client';
import { PrismaService } from '../prisma/prisma.service';

export interface CreateBidData {
  auctionId: string;
  userId: string;
  amount: Prisma.Decimal;
}

@Injectable()
export class BidsRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: CreateBidData, tx?: Prisma.TransactionClient): Promise<Bid> {
    return this.getClient(tx).bid.create({ data });
  }

  findByAuction(auctionId: string): Promise<Bid[]> {
    return this.prisma.bid.findMany({
      where: { auctionId },
      orderBy: { createdAt: 'desc' },
    });
  }

  findHighestByAuction(
    auctionId: string,
    tx?: Prisma.TransactionClient,
  ): Promise<Bid | null> {
    return this.getClient(tx).bid.findFirst({
      where: { auctionId },
      orderBy: { amount: 'desc' },
    });
  }

  private getClient(tx?: Prisma.TransactionClient): Prisma.TransactionClient {
    return tx ?? this.prisma;
  }
}
