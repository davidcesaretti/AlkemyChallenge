import { Global, Module } from '@nestjs/common';
import { AuctionEventsRepository } from '../auction-event/auction-events.repository';
import { AuctionsRepository } from '../auction/auctions.repository';
import { BidsRepository } from '../bid/bids.repository';
import { NotificationsRepository } from '../notification/notifications.repository';
import { UsersRepository } from '../user/users.repository';
import { PrismaTransactionService } from './prisma-transaction.service';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  providers: [
    PrismaService,
    PrismaTransactionService,
    UsersRepository,
    AuctionsRepository,
    BidsRepository,
    AuctionEventsRepository,
    NotificationsRepository,
  ],
  exports: [
    PrismaService,
    PrismaTransactionService,
    UsersRepository,
    AuctionsRepository,
    BidsRepository,
    AuctionEventsRepository,
    NotificationsRepository,
  ],
})
export class PrismaModule {}
