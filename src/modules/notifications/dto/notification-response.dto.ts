import { ApiProperty } from '@nestjs/swagger';
import { NotificationType } from '../../../common/enums/notification-type.enum';

export class NotificationResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  userId!: string;

  @ApiProperty()
  key!: string;

  @ApiProperty({
    enum: ['BELL', 'SMS', 'EMAIL'],
    enumName: 'NotificationType',
  })
  type!: NotificationType;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  body!: string;

  @ApiProperty()
  metadata!: Record<string, unknown>;

  @ApiProperty()
  read!: boolean;

  @ApiProperty()
  createdAt!: Date;
}
