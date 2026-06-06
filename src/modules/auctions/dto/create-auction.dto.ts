import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDate,
  IsNumber,
  IsPositive,
  IsString,
  MinLength,
} from 'class-validator';
import { AppDateTime } from '../../../common/decorators/app-datetime.decorator';

export class CreateAuctionDto {
  @ApiProperty({ example: 'Vintage Watch' })
  @IsString()
  @MinLength(3)
  title!: string;

  @ApiProperty({ example: 'A rare vintage watch in excellent condition.' })
  @IsString()
  @MinLength(10)
  description!: string;

  @ApiProperty({ example: 100 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  startingPrice!: number;

  @ApiProperty({
    example: '2026-06-10T18:25:00',
    description:
      'Hora de inicio en Argentina (ART). Sin zona horaria se interpreta como America/Argentina/Buenos_Aires.',
  })
  @AppDateTime()
  @IsDate()
  startsAt!: Date;

  @ApiProperty({
    example: '2026-06-10T20:00:00',
    description:
      'Hora de cierre en Argentina (ART). Sin zona horaria se interpreta como America/Argentina/Buenos_Aires.',
  })
  @AppDateTime()
  @IsDate()
  endsAt!: Date;
}
