import 'dotenv/config';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../user/entities/user.entity';
import { Cv } from '../cv/entities/cv.entity';
import { Skill } from '../skill/entities/skill.entity';
import { Todo } from '../todo/entities/todo.entity';
@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'sqljs',
      location: process.env.DB_PATH || 'tp2.sqlite',
      autoSave: process.env.DB_MEMORY !== 'true',
      synchronize: true,
      entities: [User, Cv, Skill, Todo],
    }),
  ],
})
export class DatabaseModule {}
