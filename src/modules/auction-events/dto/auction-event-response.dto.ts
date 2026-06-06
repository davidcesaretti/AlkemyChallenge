import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AuctionEventType } from '../../../common/enums/auction-event-type.enum';

export class AuctionEventResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  auctionId!: string;

  @ApiPropertyOptional()
  actorId!: string | null;

  @ApiProperty({ enum: AuctionEventType })
  type!: AuctionEventType;

  @ApiProperty()
  metadata!: Record<string, unknown>;

  @ApiProperty()
  createdAt!: Date;
}
