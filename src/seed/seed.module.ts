import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { UserModule } from '../user/user.module';
import { SkillModule } from '../skill/skill.module';
import { CvModule } from '../cv/cv.module';
import { SeedService } from './seed.service';
@Module({
  imports: [DatabaseModule, UserModule, SkillModule, CvModule],
  providers: [SeedService],
})
export class SeedModule {}
