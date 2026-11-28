import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Todo } from './entities/todo.entity';
import { TodoService } from './todo.service';
import { TodoController } from './todo.controller';
import { TodoAuthMiddleware } from './middleware/todo-auth.middleware';
import { UserModule } from '../user/user.module';
@Module({
  imports: [TypeOrmModule.forFeature([Todo]), UserModule],
  controllers: [TodoController],
  providers: [TodoService, TodoAuthMiddleware],
})
export class TodoModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(TodoAuthMiddleware).forRoutes(TodoController);
  }
}
