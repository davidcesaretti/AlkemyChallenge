import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { AuctionEventType } from '../../common/enums/auction-event-type.enum';
import { AuctionStatus } from '../../common/enums/auction-status.enum';
import type { AuctionIdRef } from '../../common/interfaces/auction-id-ref.interface';
import { DateTimeService } from '../../common/datetime/datetime.service';
import { AuctionEventsRepository } from '../../database/auction-event/auction-events.repository';
import { AuctionsRepository } from '../../database/auction/auctions.repository';
import { PrismaTransactionService } from '../../database/prisma/prisma-transaction.service';
import { PrismaService } from '../../database/prisma/prisma.service';
import {
  AUCTION_CLOSER,
  type AuctionCloserPort,
} from '../auctions/ports/auction-closer.port';

@Injectable()
export class AuctionClosingScheduler {
  private readonly logger = new Logger(AuctionClosingScheduler.name);
  private isProcessing = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly auctionsRepository: AuctionsRepository,
    private readonly auctionEventsRepository: AuctionEventsRepository,
    private readonly transactionService: PrismaTransactionService,
    private readonly dateTimeService: DateTimeService,
    @Inject(AUCTION_CLOSER)
    private readonly auctionCloser: AuctionCloserPort,
  ) {}

  private findReadyToStart(now: Date): Promise<AuctionIdRef[]> {
    return this.prisma.auction.findMany({
      where: {
        status: AuctionStatus.DRAFT,
        startsAt: { lte: now },
      },
      select: { id: true },
    });
  }

  private findExpiredActive(now: Date): Promise<AuctionIdRef[]> {
    return this.prisma.auction.findMany({
      where: {
        status: AuctionStatus.ACTIVE,
        endsAt: { lte: now },
      },
      select: { id: true },
    });
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async processAuctionLifecycle(): Promise<void> {
    if (this.isProcessing) {
      return;
    }

    this.isProcessing = true;

    try {
      const now: Date = this.dateTimeService.now();
      const readyToStart: AuctionIdRef[] = await this.findReadyToStart(now);

      const activatedIds: string[] = [];

      for (const auction of readyToStart) {
        try {
          await this.activateScheduledAuction(auction.id);
          activatedIds.push(auction.id);
          this.logger.log(`Activated scheduled auction ${auction.id}`);
        } catch (error: unknown) {
          const message =
            error instanceof Error ? error.message : 'Unknown error';
          this.logger.error(
            `Failed to activate auction ${auction.id}: ${message}`,
          );
        }
      }

      const expiredAuctions: AuctionIdRef[] = await this.findExpiredActive(now);

      for (const auction of expiredAuctions) {
        if (activatedIds.includes(auction.id)) {
          continue;
        }
        try {
          await this.auctionCloser.closeAuction(auction.id);
          this.logger.log(`Closed expired auction ${auction.id}`);
        } catch (error: unknown) {
          const message =
            error instanceof Error ? error.message : 'Unknown error';
          this.logger.error(
            `Failed to close auction ${auction.id}: ${message}`,
          );
        }
      }
    } finally {
      this.isProcessing = false;
    }
  }

  private async activateScheduledAuction(id: string): Promise<void> {
    await this.transactionService.run(async (tx) => {
      const auction = await this.auctionsRepository.lockForUpdate(id, tx);

      if (!auction || auction.status !== AuctionStatus.DRAFT) {
        return null;
      }

      const now = this.dateTimeService.now();

      if (auction.startsAt > now) {
        return null;
      }

      await this.auctionsRepository.updateStatus(id, AuctionStatus.ACTIVE, tx);

      await this.auctionEventsRepository.create(
        {
          auctionId: id,
          actorId: null,
          type: AuctionEventType.AUCTION_STARTED,
          metadata: {
            startedAt: now.toISOString(),
            source: 'scheduler',
          },
        },
        tx,
      );

      return true;
    });
  }
}
