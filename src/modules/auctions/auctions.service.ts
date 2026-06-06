import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  Auction,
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
import { UsersRepository } from '../../database/user/users.repository';
import { NotificationKey } from '../notifications/constants/notification-keys.constant';
import { NotificationsService } from '../notifications/notifications.service';
import { DateTimeService } from '../../common/datetime/datetime.service';
import { AuctionsGateway } from './auctions.gateway';
import { AuctionResponseDto } from './dto/auction-response.dto';
import { CreateAuctionDto } from './dto/create-auction.dto';

@Injectable()
export class AuctionsService {
  constructor(
    private readonly auctionsRepository: AuctionsRepository,
    private readonly auctionEventsRepository: AuctionEventsRepository,
    private readonly bidsRepository: BidsRepository,
    private readonly transactionService: PrismaTransactionService,
    private readonly auctionsGateway: AuctionsGateway,
    private readonly notificationsService: NotificationsService,
    private readonly usersRepository: UsersRepository,
    private readonly dateTimeService: DateTimeService,
  ) {}

  async create(
    dto: CreateAuctionDto,
    createdById: string,
  ): Promise<AuctionResponseDto> {
    if (dto.endsAt <= dto.startsAt) {
      throw new BadRequestException('endsAt must be after startsAt');
    }

    const auction = await this.transactionService.run(async (tx) => {
      const created = await this.auctionsRepository.create(
        {
          title: dto.title,
          description: dto.description,
          status: AuctionStatus.DRAFT,
          startingPrice: new Prisma.Decimal(dto.startingPrice),
          currentPrice: new Prisma.Decimal(dto.startingPrice),
          startsAt: dto.startsAt,
          endsAt: dto.endsAt,
          createdById,
        },
        tx,
      );

      await this.auctionEventsRepository.create(
        {
          auctionId: created.id,
          actorId: createdById,
          type: AuctionEventType.AUCTION_CREATED,
          metadata: {
            title: created.title,
            startingPrice: dto.startingPrice,
          },
        },
        tx,
      );

      return created;
    });

    return this.toResponse(auction);
  }

  async findAll(): Promise<AuctionResponseDto[]> {
    const auctions = await this.auctionsRepository.findAll();
    return auctions.map((auction) => this.toResponse(auction));
  }

  async findOne(id: string): Promise<AuctionResponseDto> {
    const auction = await this.auctionsRepository.findById(id);

    if (!auction) {
      throw new NotFoundException('Auction not found');
    }

    return this.toResponse(auction);
  }

  async start(id: string, actorId: string): Promise<AuctionResponseDto> {
    const auction = await this.auctionsRepository.findById(id);

    if (!auction) {
      throw new NotFoundException('Auction not found');
    }

    if (auction.status !== AuctionStatus.DRAFT) {
      throw new BadRequestException('Only draft auctions can be started');
    }

    const updated = await this.transactionService.run(async (tx) => {
      const started = await this.auctionsRepository.updateStatus(
        id,
        AuctionStatus.ACTIVE,
        tx,
      );

      await this.auctionEventsRepository.create(
        {
          auctionId: id,
          actorId,
          type: AuctionEventType.AUCTION_STARTED,
          metadata: { startedAt: new Date().toISOString() },
        },
        tx,
      );

      return started;
    });

    return this.toResponse(updated);
  }

  async closeAuction(
    id: string,
    actorId: string | null = null,
  ): Promise<AuctionResponseDto> {
    const result = await this.transactionService.run(async (tx) => {
      const auction = await this.auctionsRepository.lockForUpdate(id, tx);

      if (!auction) {
        throw new NotFoundException('Auction not found');
      }

      if (auction.status !== AuctionStatus.ACTIVE) {
        return null;
      }

      const highestBid = await this.bidsRepository.findHighestByAuction(id, tx);

      const closed = await this.auctionsRepository.close(
        id,
        highestBid?.userId ?? null,
        tx,
      );

      await this.auctionEventsRepository.create(
        {
          auctionId: id,
          actorId,
          type: AuctionEventType.AUCTION_CLOSED,
          metadata: {
            finalPrice: closed.currentPrice.toString(),
            closedAt: new Date().toISOString(),
          },
        },
        tx,
      );

      if (highestBid) {
        await this.auctionEventsRepository.create(
          {
            auctionId: id,
            actorId: highestBid.userId,
            type: AuctionEventType.WINNER_ASSIGNED,
            metadata: {
              winnerId: highestBid.userId,
              winningAmount: highestBid.amount.toString(),
            },
          },
          tx,
        );
      }

      return { closed, highestBid };
    });

    if (!result) {
      const auction = await this.auctionsRepository.findByIdOrThrow(id);
      return this.toResponse(auction);
    }

    this.auctionsGateway.emitAuctionClosed({
      auctionId: id,
      status: AuctionStatus.CLOSED,
      winnerId: result.closed.winnerId,
      finalPrice: Number(result.closed.currentPrice),
    });

    await this.sendCloseNotifications(result.closed, result.highestBid);

    return this.toResponse(result.closed);
  }

  private async sendCloseNotifications(
    auction: Auction,
    highestBid: Bid | null,
  ): Promise<void> {
    const auctionTitle = auction.title;
    const finalPrice = Number(auction.currentPrice);

    if (highestBid) {
      await this.notificationsService.send(
        NotificationKey.AUCTION_WON,
        NotificationType.BELL,
        highestBid.userId,
        { auctionTitle, finalPrice },
        { auctionId: auction.id },
      );

      const winner = await this.usersRepository.findById(highestBid.userId);

      if (winner) {
        await this.notificationsService.send(
          NotificationKey.AUCTION_ENDED_OWNER,
          NotificationType.BELL,
          auction.createdById,
          {
            auctionTitle,
            winnerName: winner.name,
            winnerEmail: winner.email,
            finalPrice,
          },
          { auctionId: auction.id, winnerId: winner.id },
        );
      }

      return;
    }

    await this.notificationsService.send(
      NotificationKey.AUCTION_ENDED_NO_BIDS_OWNER,
      NotificationType.BELL,
      auction.createdById,
      { auctionTitle },
      { auctionId: auction.id },
    );
  }

  private toResponse(auction: Auction): AuctionResponseDto {
    return {
      id: auction.id,
      title: auction.title,
      description: auction.description,
      status: auction.status as AuctionStatus,
      startingPrice: Number(auction.startingPrice),
      currentPrice: Number(auction.currentPrice),
      startsAt: this.dateTimeService.format(auction.startsAt),
      endsAt: this.dateTimeService.format(auction.endsAt),
      winnerId: auction.winnerId,
      createdById: auction.createdById,
      createdAt: this.dateTimeService.format(auction.createdAt),
      updatedAt: this.dateTimeService.format(auction.updatedAt),
    };
  }
}
