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
} from '@nestjs/common';
import { UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TodoService } from './todo.service';
import { CreateTodoDto } from './dto/create-todo.dto';
import { UpdateTodoDto } from './dto/update-todo.dto';
import { TodoRequest } from './interfaces/todo-request.interface';
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('todos')
export class TodoController {
  constructor(private readonly todos: TodoService) {}

  @Get()
  findAll(@Req() req: TodoRequest) {
    return this.todos.findAll(req.userId);
  }

  @Post()
  create(@Body() dto: CreateTodoDto, @Req() req: TodoRequest) {
    return this.todos.create(dto, req.userId);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateTodoDto,
    @Req() req: TodoRequest,
  ) {
    return this.todos.update(id, dto, req.userId);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @Req() req: TodoRequest) {
    return this.todos.remove(id, req.userId);
  }
}
