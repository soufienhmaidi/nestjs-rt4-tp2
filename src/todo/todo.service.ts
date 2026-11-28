import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Todo } from './entities/todo.entity';
import { CreateTodoDto } from './dto/create-todo.dto';
import { UpdateTodoDto } from './dto/update-todo.dto';
import { UserService } from '../user/user.service';
import { ownerOnly } from '../common/owner-only';
@Injectable()
export class TodoService {
  constructor(
    @InjectRepository(Todo) private readonly todos: Repository<Todo>,
    private readonly users: UserService,
  ) {}

  findAll(userId: number): Promise<Todo[]> {
    return this.todos.find({ where: { user: { id: userId } } });
  }

  async create(dto: CreateTodoDto, userId: number): Promise<Todo> {
    const user = await this.users.findOne(userId);
    return this.todos.save(this.todos.create({ ...dto, user }));
  }
  private async ownedTodo(id: number, userId: number): Promise<Todo> {
    const todo = await this.todos.findOne({ where: { id }, relations: { user: true } });
    if (!todo) throw new NotFoundException('Todo introuvable');
    ownerOnly(todo.user.id, userId);
    return todo;
  }

  async update(id: number, dto: UpdateTodoDto, userId: number): Promise<Todo> {
    const todo = await this.ownedTodo(id, userId);
    return this.todos.save(Object.assign(todo, dto));
  }

  async remove(id: number, userId: number): Promise<{ deleted: boolean }> {
    await this.todos.remove(await this.ownedTodo(id, userId));
    return { deleted: true };
  }
}
