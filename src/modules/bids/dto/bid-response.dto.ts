import { ApiProperty } from '@nestjs/swagger';

export class BidResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  auctionId!: string;

  @ApiProperty()
  userId!: string;

  @ApiProperty()
  amount!: number;

  @ApiProperty()
  createdAt!: Date;
}
