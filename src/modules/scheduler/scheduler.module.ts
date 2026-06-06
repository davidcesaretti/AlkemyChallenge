import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AuctionsModule } from '../auctions/auctions.module';
import { AuctionClosingScheduler } from './auction-closing.scheduler';

@Module({
  imports: [ScheduleModule.forRoot(), AuctionsModule],
  providers: [AuctionClosingScheduler],
})
export class SchedulerModule {}
