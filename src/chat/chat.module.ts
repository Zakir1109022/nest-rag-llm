import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { RagService } from './service/rag.service.js';
import { LlamaService } from './service/llama.service.js';
import { IntentService } from './service/intent.service.js';

@Module({
  imports: [HttpModule],
  providers: [LlamaService,IntentService,RagService],
  exports: [LlamaService,IntentService,RagService],
})
export class ChatModule {}