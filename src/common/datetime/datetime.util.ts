import { BadRequestException } from '@nestjs/common';
import { DateTime } from 'luxon';

export const DEFAULT_APP_TIMEZONE = 'America/Argentina/Buenos_Aires';

export function parseAppDateTime(
  value: unknown,
  timezone: string = DEFAULT_APP_TIMEZONE,
): Date {
  if (value instanceof Date) {
    // Fallback: reinterpretar componentes como hora local de la app (evita doble parseo de class-transformer)
    const reinterpreted = DateTime.fromObject(
      {
        year: value.getUTCFullYear(),
        month: value.getUTCMonth() + 1,
        day: value.getUTCDate(),
        hour: value.getUTCHours(),
        minute: value.getUTCMinutes(),
        second: value.getUTCSeconds(),
        millisecond: value.getUTCMilliseconds(),
      },
      { zone: timezone },
    );

    if (!reinterpreted.isValid) {
      throw new BadRequestException('Invalid date format');
    }

    return reinterpreted.toUTC().toJSDate();
  }

  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new BadRequestException('Invalid date format');
  }

  const raw = value.trim();
  const hasExplicitZone = raw.endsWith('Z') || /[+-]\d{2}:\d{2}$/.test(raw);

  const parsed = hasExplicitZone
    ? DateTime.fromISO(raw, { setZone: true })
    : DateTime.fromISO(raw, { zone: timezone });

  if (!parsed.isValid) {
    throw new BadRequestException(
      `Invalid date "${raw}" for timezone ${timezone}`,
    );
  }

  return parsed.toUTC().toJSDate();
}

export function formatAppDateTime(
  date: Date,
  timezone: string = DEFAULT_APP_TIMEZONE,
): string {
  return (
    DateTime.fromJSDate(date, { zone: 'utc' })
      .setZone(timezone)
      .toISO({ includeOffset: true }) ?? date.toISOString()
  );
}
