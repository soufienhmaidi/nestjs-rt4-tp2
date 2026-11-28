import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { jwtSecret } from '../../common/jwt-secret';
import { UserService } from '../../user/user.service';
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly users: UserService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: jwtSecret(),
      algorithms: ['HS256'],
    });
  }

  async validate(payload: { userId?: number }) {
    if (!Number.isInteger(payload.userId) || payload.userId! < 1)
      throw new UnauthorizedException();
    try {
      return await this.users.findOne(payload.userId!);
    } catch {
      throw new UnauthorizedException('Compte inexistant');
    }
  }
}
