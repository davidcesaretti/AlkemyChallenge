import { Module, forwardRef } from '@nestjs/common';
import { AuctionEventsModule } from '../auction-events/auction-events.module';
import { AuctionsModule } from '../auctions/auctions.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { BidsController } from './bids.controller';
import { BidsService } from './bids.service';

@Module({
  imports: [
    AuctionEventsModule,
    NotificationsModule,
    forwardRef(() => AuctionsModule),
  ],
  controllers: [BidsController],
  providers: [BidsService],
})
export class BidsModule {}
