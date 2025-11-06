import { Module } from '@nestjs/common';
import { ChatModule } from './chat/chat.module.js';
import { AppController } from './app.controller.js';
import { ChatController } from './chat/chat.controller.js';
import { AppService } from './app.service.js';


@Module({
  imports: [ChatModule],
  controllers: [AppController,ChatController],
  providers: [AppService],
})
export class AppModule {}
