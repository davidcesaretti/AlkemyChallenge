import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DateTimeModule } from './common/datetime/datetime.module';
import { envValidationSchema } from './config/env.validation';
import { PrismaModule } from './database/prisma/prisma.module';
import { AuctionEventsModule } from './modules/auction-events/auction-events.module';
import { AuctionsModule } from './modules/auctions/auctions.module';
import { AuthModule } from './modules/auth/auth.module';
import { BidsModule } from './modules/bids/bids.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { SchedulerModule } from './modules/scheduler/scheduler.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: envValidationSchema,
    }),
    DateTimeModule,
    PrismaModule,
    AuthModule,
    UsersModule,
    AuctionsModule,
    BidsModule,
    AuctionEventsModule,
    NotificationsModule,
    SchedulerModule,
  ],
})
export class AppModule {}
