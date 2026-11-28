import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';
export class CreateSkillDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  designation!: string;
}
