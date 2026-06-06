import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AuctionStatus } from '../../../common/enums/auction-status.enum';

export class AuctionResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  description!: string;

  @ApiProperty({ enum: AuctionStatus })
  status!: AuctionStatus;

  @ApiProperty()
  startingPrice!: number;

  @ApiProperty()
  currentPrice!: number;

  @ApiProperty({
    example: '2026-06-10T18:25:00.000-03:00',
    description: 'Fecha/hora en Argentina (ART)',
  })
  startsAt!: string;

  @ApiProperty({
    example: '2026-06-10T20:00:00.000-03:00',
    description: 'Fecha/hora en Argentina (ART)',
  })
  endsAt!: string;

  @ApiPropertyOptional()
  winnerId!: string | null;

  @ApiProperty()
  createdById!: string;

  @ApiProperty({
    example: '2026-06-10T15:00:00.000-03:00',
    description: 'Fecha/hora en Argentina (ART)',
  })
  createdAt!: string;

  @ApiProperty({
    example: '2026-06-10T15:00:00.000-03:00',
    description: 'Fecha/hora en Argentina (ART)',
  })
  updatedAt!: string;
}
