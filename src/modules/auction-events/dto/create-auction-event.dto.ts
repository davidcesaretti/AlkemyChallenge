import { AuctionEventType } from '../../../common/enums/auction-event-type.enum';

export class CreateAuctionEventDto {
  auctionId!: string;
  actorId?: string | null;
  type!: AuctionEventType;
  metadata!: Record<string, unknown>;
}
