import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { DatabaseModule } from './database/database.module';
import { UserModule } from './user/user.module';
import { SkillModule } from './skill/skill.module';
import { CvModule } from './cv/cv.module';
import { TodoModule } from './todo/todo.module';
@Module({
  imports: [DatabaseModule, UserModule, SkillModule, CvModule, TodoModule, AuthModule],
})
export class AppModule {}
