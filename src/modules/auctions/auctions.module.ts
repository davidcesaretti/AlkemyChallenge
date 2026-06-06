import { Module, forwardRef } from '@nestjs/common';
import { AuctionEventsModule } from '../auction-events/auction-events.module';
import { BidsModule } from '../bids/bids.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { AuctionsController } from './auctions.controller';
import { AuctionsGateway } from './auctions.gateway';
import { AUCTION_CLOSER } from './ports/auction-closer.port';
import { AuctionsService } from './auctions.service';

@Module({
  imports: [
    AuctionEventsModule,
    NotificationsModule,
    forwardRef(() => BidsModule),
  ],
  controllers: [AuctionsController],
  providers: [
    AuctionsService,
    AuctionsGateway,
    { provide: AUCTION_CLOSER, useExisting: AuctionsService },
  ],
  exports: [AuctionsService, AuctionsGateway, AUCTION_CLOSER],
})
export class AuctionsModule {}
