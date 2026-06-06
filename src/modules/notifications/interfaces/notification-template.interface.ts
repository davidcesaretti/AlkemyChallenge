import { NotificationType } from '../../../common/enums/notification-type.enum';

export interface NotificationTemplate {
  key: string;
  type: NotificationType;
  title: string;
  body: string;
}
