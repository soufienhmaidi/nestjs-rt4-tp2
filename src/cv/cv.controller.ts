import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuthenticatedRequest } from '../auth/interfaces/authenticated-request.interface';
import { CvService } from './cv.service';
import { CreateCvDto } from './dto/create-cv.dto';
import { UpdateCvDto } from './dto/update-cv.dto';
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('cvs')
export class CvController {
  constructor(private readonly cvs: CvService) {}
  @Get() findAll(@Req() req: AuthenticatedRequest) {
    return this.cvs.findAll(req.user);
  }
  @Get(':id') findOne(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.cvs.findVisible(id, req.user);
  }
  @Post() create(@Body() dto: CreateCvDto, @Req() req: AuthenticatedRequest) {
    return this.cvs.create(dto, req.userId);
  }
  @Patch(':id') update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCvDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.cvs.update(id, dto, req.userId);
  }
  @Delete(':id') remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.cvs.remove(id, req.userId);
  }
}
