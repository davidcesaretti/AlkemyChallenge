import {
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import {
  Notification,
  NotificationType,
} from '../../database/prisma/prisma-client';
import { NotificationsRepository } from '../../database/notification/notifications.repository';
import { NotificationKeyType } from './constants/notification-keys.constant';
import { NotificationResponseDto } from './dto/notification-response.dto';
import { NotificationTemplate } from './interfaces/notification-template.interface';
import { loadNotificationTemplates } from './notifications-template.loader';

@Injectable()
export class NotificationsService implements OnModuleInit {
  private templates: NotificationTemplate[] = [];

  constructor(
    private readonly notificationsRepository: NotificationsRepository,
  ) {}

  onModuleInit(): void {
    this.templates = loadNotificationTemplates();
  }

  async send(
    key: NotificationKeyType,
    type: NotificationType,
    userId: string,
    variables: Record<string, string | number>,
    metadata: Record<string, unknown> = {},
  ): Promise<NotificationResponseDto> {
    const template = this.findTemplate(key, type);
    const title = this.interpolate(template.title, variables);
    const body = this.interpolate(template.body, variables);

    const notification = await this.dispatch(type, {
      userId,
      key,
      type,
      title,
      body,
      metadata: { ...metadata, variables },
    });

    return this.toResponse(notification);
  }

  async findByUser(userId: string): Promise<NotificationResponseDto[]> {
    const notifications =
      await this.notificationsRepository.findByUser(userId);
    return notifications.map((n) => this.toResponse(n));
  }

  async countUnread(userId: string): Promise<number> {
    return this.notificationsRepository.countUnread(userId);
  }

  async markAsRead(
    id: string,
    userId: string,
  ): Promise<NotificationResponseDto> {
    const notification = await this.notificationsRepository.findByIdForUser(
      id,
      userId,
    );

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    const updated = await this.notificationsRepository.markAsRead(id);
    return this.toResponse(updated);
  }

  async markAllAsRead(userId: string): Promise<void> {
    await this.notificationsRepository.markAllAsRead(userId);
  }

  private findTemplate(
    key: NotificationKeyType,
    type: NotificationType,
  ): NotificationTemplate {
    const template = this.templates.find(
      (item) => item.key === key && item.type === type,
    );

    if (!template) {
      throw new NotFoundException(
        `Notification template not found for key "${key}" and type "${type}"`,
      );
    }

    return template;
  }

  private interpolate(
    text: string,
    variables: Record<string, string | number>,
  ): string {
    return text.replace(/\{\{(\w+)\}\}/g, (_match, variableName: string) => {
      const value = variables[variableName];
      return value !== undefined ? String(value) : '';
    });
  }

  private async dispatch(
    type: NotificationType,
    data: {
      userId: string;
      key: string;
      type: NotificationType;
      title: string;
      body: string;
      metadata: Record<string, unknown>;
    },
  ): Promise<Notification> {
    switch (type) {
      case NotificationType.BELL:
        return this.notificationsRepository.create(data);
      case NotificationType.SMS:
      case NotificationType.EMAIL:
        // Persistimos el registro; el canal externo se integra aquí en el futuro.
        return this.notificationsRepository.create(data);
      default:
        return this.notificationsRepository.create(data);
    }
  }

  private toResponse(notification: Notification): NotificationResponseDto {
    return {
      id: notification.id,
      userId: notification.userId,
      key: notification.key,
      type: notification.type,
      title: notification.title,
      body: notification.body,
      metadata: notification.metadata as Record<string, unknown>,
      read: notification.read,
      createdAt: notification.createdAt,
    };
  }
}
