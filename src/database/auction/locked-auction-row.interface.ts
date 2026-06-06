import { AuctionStatus } from '../../common/enums/auction-status.enum';

export interface LockedAuctionRow {
  id: string;
  title: string;
  description: string;
  status: AuctionStatus;
  startingPrice: string;
  currentPrice: string;
  startsAt: Date;
  endsAt: Date;
  winnerId: string | null;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
}
