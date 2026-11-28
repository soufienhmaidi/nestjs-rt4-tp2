import { Request } from 'express';
export interface TodoRequest extends Request {
  userId: number;
}
