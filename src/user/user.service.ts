import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { hash } from 'bcryptjs';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { rethrowUniqueConflict } from '../common/repository-errors';
@Injectable()
export class UserService {
  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}

  findByUsernameWithPassword(username: string): Promise<User | null> {
    return this.users
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.username = :username', { username })
      .getOne();
  }
  findAll(): Promise<User[]> {
    return this.users.find();
  }

  async findOne(id: number): Promise<User> {
    const user = await this.users.findOneBy({ id });
    if (!user) throw new NotFoundException('Utilisateur introuvable');
    return user;
  }

  async create(dto: CreateUserDto, role = 'user'): Promise<User> {
    const user = this.users.create({
      ...dto,
      role,
      password: await hash(dto.password, 12),
    });
    try {
      await this.users.save(user);
    } catch (error) {
      rethrowUniqueConflict(error, 'Username ou email déjà utilisé');
    }
    return this.findOne(user.id);
  }

  async update(id: number, dto: UpdateUserDto): Promise<User> {
    const user = await this.findOne(id);
    const data = { ...dto };
    if (data.password) data.password = await hash(data.password, 12);
    try {
      await this.users.save(Object.assign(user, data));
    } catch (error) {
      rethrowUniqueConflict(error, 'Username ou email déjà utilisé');
    }
    return this.findOne(id);
  }

  async remove(id: number): Promise<{ deleted: boolean }> {
    await this.users.remove(await this.findOne(id));
    return { deleted: true };
  }

  async ensureSeedUser(dto: CreateUserDto, role = 'user'): Promise<User> {
    const existing = await this.users.findOneBy({ username: dto.username });
    return existing ?? this.create(dto, role);
  }
}
