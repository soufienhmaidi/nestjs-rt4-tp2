import { Injectable, UnauthorizedException } from '@nestjs/common';
import { compare } from 'bcryptjs';
import { sign } from 'jsonwebtoken';
import { UserService } from '../user/user.service';
import { jwtSecret } from '../common/jwt-secret';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
@Injectable()
export class AuthService {
  constructor(private readonly users: UserService) {}
  register(dto: RegisterDto) {
    return this.users.create(dto);
  }
  async login(dto: LoginDto) {
    const user = await this.users.findByUsernameWithPassword(dto.username);
    if (!user || !(await compare(dto.password, user.password)))
      throw new UnauthorizedException('Identifiants incorrects');
    return {
      access_token: sign({ userId: user.id }, jwtSecret(), {
        expiresIn: '1h',
        algorithm: 'HS256',
      }),
      token_type: 'Bearer',
      expires_in: 3600,
    };
  }
}
