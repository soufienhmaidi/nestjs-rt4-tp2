import { ConflictException } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
export function rethrowUniqueConflict(error: unknown, message: string): never {
  if (error instanceof QueryFailedError && /UNIQUE/i.test(error.message)) {
    throw new ConflictException(message);
  }
  throw error;
}
