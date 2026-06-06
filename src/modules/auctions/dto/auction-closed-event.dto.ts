import { AuctionStatus } from '../../../common/enums/auction-status.enum';

export class AuctionClosedEventDto {
  auctionId!: string;
  status!: AuctionStatus;
  winnerId!: string | null;
  finalPrice!: number;
}
