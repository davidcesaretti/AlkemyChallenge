import { Transform } from 'class-transformer';
import { parseAppDateTime } from '../datetime/datetime.util';

export function AppDateTime(): PropertyDecorator {
  return Transform(({ value }) => parseAppDateTime(value));
}
