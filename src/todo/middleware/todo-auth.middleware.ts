import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { verify } from 'jsonwebtoken';
import { UserService } from '../../user/user.service';
import { jwtSecret } from '../../common/jwt-secret';
import { TodoRequest } from '../interfaces/todo-request.interface';
@Injectable()
export class TodoAuthMiddleware implements NestMiddleware {
  constructor(private readonly users: UserService) {}

  async use(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const token = req.headers['auth-user'];
      if (typeof token !== 'string') throw new Error('Header absent');
      const payload = verify(token, jwtSecret(), { algorithms: ['HS256'] });
      if (
        typeof payload === 'string' ||
        !Number.isInteger(payload.userId) ||
        payload.userId < 1
      ) {
        throw new Error('userId absent ou invalide');
      }
      await this.users.findOne(payload.userId);
      // L'énoncé demande explicitement l'injection de userId dans request.
      (req as TodoRequest)['userId'] = payload.userId;
    } catch {
      res.status(401).json({
        statusCode: 401,
        message: 'Accès refusé : token auth-user valide avec userId requis.',
      });
      return;
    }
    next();
  }
}
