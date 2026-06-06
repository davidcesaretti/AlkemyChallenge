import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  DEFAULT_APP_TIMEZONE,
  formatAppDateTime,
  parseAppDateTime,
} from './datetime.util';

@Injectable()
export class DateTimeService {
  constructor(private readonly configService: ConfigService) {}

  get timezone(): string {
    return this.configService.get<string>(
      'APP_TIMEZONE',
      DEFAULT_APP_TIMEZONE,
    );
  }

  parse(value: unknown): Date {
    return parseAppDateTime(value, this.timezone);
  }

  format(date: Date): string {
    return formatAppDateTime(date, this.timezone);
  }

  now(): Date {
    return new Date();
  }
}
