import { Injectable, UnauthorizedException } from '@nestjs/common';
import { compare } from 'bcryptjs';
import { JwtService } from '@nestjs/jwt';
import { UserService } from '../user/user.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
@Injectable()
export class AuthService {
  constructor(
    private readonly users: UserService,
    private readonly jwt: JwtService,
  ) {}

  register(dto: RegisterDto) {
    return this.users.create(dto);
  }

  async login(dto: LoginDto) {
    const user = await this.users.findByUsernameWithPassword(dto.username);
    if (!user || !(await compare(dto.password, user.password)))
      throw new UnauthorizedException('Identifiants incorrects');
    return {
      access_token: await this.jwt.signAsync({ userId: user.id }),
      token_type: 'Bearer',
      expires_in: 3600,
    };
  }
}
