import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { CvService } from './cv.service';
import { CreateCvDto } from './dto/create-cv.dto';
import { UpdateCvDto } from './dto/update-cv.dto';
@Controller('cvs')
export class CvController {
  constructor(private readonly cvs: CvService) {}
  @Get() findAll() {
    return this.cvs.findAll();
  }
  @Get(':id') findOne(@Param('id', ParseIntPipe) id: number) {
    return this.cvs.findOne(id);
  }
  @Post() create(@Body() dto: CreateCvDto) {
    return this.cvs.create(dto);
  }
  @Patch(':id') update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCvDto) {
    return this.cvs.update(id, dto);
  }
  @Delete(':id') remove(@Param('id', ParseIntPipe) id: number) {
    return this.cvs.remove(id);
  }
}
