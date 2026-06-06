import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NotificationTemplate } from './interfaces/notification-template.interface';

const TEMPLATE_FILENAME = 'notifications.templates.json';

export function loadNotificationTemplates(): NotificationTemplate[] {
  const candidates = [
    join(__dirname, TEMPLATE_FILENAME),
    join(process.cwd(), 'src', 'modules', 'notifications', TEMPLATE_FILENAME),
    join(process.cwd(), 'dist', 'src', 'modules', 'notifications', TEMPLATE_FILENAME),
  ];

  for (const filePath of candidates) {
    if (existsSync(filePath)) {
      const raw = readFileSync(filePath, 'utf-8');
      return JSON.parse(raw) as NotificationTemplate[];
    }
  }

  throw new Error(
    `Notification templates file not found. Tried: ${candidates.join(', ')}`,
  );
}
