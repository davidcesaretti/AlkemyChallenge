import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  Bid,
  NotificationType,
  Prisma,
} from '../../database/prisma/prisma-client';
import { PrismaTransactionService } from '../../database/prisma/prisma-transaction.service';
import { AuctionEventType } from '../../common/enums/auction-event-type.enum';
import { AuctionStatus } from '../../common/enums/auction-status.enum';
import { AuctionEventsRepository } from '../../database/auction-event/auction-events.repository';
import { AuctionsRepository } from '../../database/auction/auctions.repository';
import { BidsRepository } from '../../database/bid/bids.repository';
import { DateTimeService } from '../../common/datetime/datetime.service';
import { AuctionsGateway } from '../auctions/auctions.gateway';
import { NotificationKey } from '../notifications/constants/notification-keys.constant';
import { NotificationsService } from '../notifications/notifications.service';
import { BidResponseDto } from './dto/bid-response.dto';
import { PlaceBidDto } from './dto/place-bid.dto';

type PlaceBidResult =
  | {
      ok: true;
      bid: Bid;
      auctionTitle: string;
      previousHighestBidderId: string | null;
    }
  | { ok: false; message: string; notFound?: boolean };

@Injectable()
export class BidsService {
  constructor(
    private readonly bidsRepository: BidsRepository,
    private readonly auctionsRepository: AuctionsRepository,
    private readonly auctionEventsRepository: AuctionEventsRepository,
    private readonly transactionService: PrismaTransactionService,
    private readonly auctionsGateway: AuctionsGateway,
    private readonly notificationsService: NotificationsService,
    private readonly dateTimeService: DateTimeService,
  ) {}

  async placeBid(
    auctionId: string,
    userId: string,
    dto: PlaceBidDto,
  ): Promise<BidResponseDto> {
    const result = await this.transactionService.run((tx) =>
      this.executePlaceBid(tx, auctionId, userId, dto),
    );

    if (!result.ok) {
      if (result.notFound) {
        throw new NotFoundException(result.message);
      }
      throw new BadRequestException(result.message);
    }

    this.auctionsGateway.emitAuctionUpdated({
      auctionId,
      currentPrice: dto.amount,
      highestBidderId: userId,
    });

    if (
      result.previousHighestBidderId &&
      result.previousHighestBidderId !== userId
    ) {
      await this.notificationsService.send(
        NotificationKey.OUTBID,
        NotificationType.BELL,
        result.previousHighestBidderId,
        {
          auctionTitle: result.auctionTitle,
          newPrice: dto.amount,
        },
        { auctionId, newBidderId: userId },
      );
    }

    return this.toResponse(result.bid);
  }

  async findByAuction(auctionId: string): Promise<BidResponseDto[]> {
    const auction = await this.auctionsRepository.findById(auctionId);

    if (!auction) {
      throw new NotFoundException('Auction not found');
    }

    const bids = await this.bidsRepository.findByAuction(auctionId);
    return bids.map((bid) => this.toResponse(bid));
  }

  private async executePlaceBid(
    tx: Prisma.TransactionClient,
    auctionId: string,
    userId: string,
    dto: PlaceBidDto,
  ): Promise<PlaceBidResult> {
    const auction = await this.auctionsRepository.lockForUpdate(auctionId, tx);

    if (!auction) {
      return {
        ok: false,
        notFound: true,
        message: 'Auction not found',
      };
    }

    const now = this.dateTimeService.now();

    if (auction.status !== AuctionStatus.ACTIVE) {
      await this.recordRejectedBid(tx, auctionId, userId, dto.amount, {
        reason: 'AUCTION_NOT_ACTIVE',
        status: auction.status,
      });
      return { ok: false, message: 'Auction is not active' };
    }

    if (now >= auction.endsAt) {
      await this.recordRejectedBid(tx, auctionId, userId, dto.amount, {
        reason: 'AUCTION_EXPIRED',
        endsAt: auction.endsAt.toISOString(),
      });
      return { ok: false, message: 'Auction has ended' };
    }

    const currentPrice = Number(auction.currentPrice);

    if (dto.amount <= currentPrice) {
      await this.recordRejectedBid(tx, auctionId, userId, dto.amount, {
        reason: 'AMOUNT_TOO_LOW',
        currentPrice,
        offeredAmount: dto.amount,
      });
      return {
        ok: false,
        message: 'Bid amount must be greater than current price',
      };
    }

    const previousHighestBid =
      await this.bidsRepository.findHighestByAuction(auctionId, tx);

    const createdBid = await this.bidsRepository.create(
      {
        auctionId,
        userId,
        amount: new Prisma.Decimal(dto.amount),
      },
      tx,
    );

    await this.auctionsRepository.updateCurrentPrice(
      auctionId,
      new Prisma.Decimal(dto.amount),
      tx,
    );

    await this.auctionEventsRepository.create(
      {
        auctionId,
        actorId: userId,
        type: AuctionEventType.BID_PLACED,
        metadata: {
          bidId: createdBid.id,
          amount: dto.amount,
          previousPrice: currentPrice,
        },
      },
      tx,
    );

    return {
      ok: true,
      bid: createdBid,
      auctionTitle: auction.title,
      previousHighestBidderId: previousHighestBid?.userId ?? null,
    };
  }

  private async recordRejectedBid(
    tx: Prisma.TransactionClient,
    auctionId: string,
    userId: string,
    amount: number,
    metadata: Record<string, unknown>,
  ): Promise<void> {
    await this.auctionEventsRepository.create(
      {
        auctionId,
        actorId: userId,
        type: AuctionEventType.BID_REJECTED,
        metadata: { amount, ...metadata },
      },
      tx,
    );
  }

  private toResponse(bid: {
    id: string;
    auctionId: string;
    userId: string;
    amount: Prisma.Decimal;
    createdAt: Date;
  }): BidResponseDto {
    return {
      id: bid.id,
      auctionId: bid.auctionId,
      userId: bid.userId,
      amount: Number(bid.amount),
      createdAt: bid.createdAt,
    };
  }
}
