import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const allowed = await super.canActivate(context);
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    req.userId = req.user.id;
    return Boolean(allowed);
  }
}
