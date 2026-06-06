export const NotificationType = {
  BELL: 'BELL',
  SMS: 'SMS',
  EMAIL: 'EMAIL',
} as const;

export type NotificationType =
  (typeof NotificationType)[keyof typeof NotificationType];
