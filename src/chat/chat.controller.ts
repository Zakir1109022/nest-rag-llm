import { Body, Controller,MessageEvent, Post, Sse } from '@nestjs/common';
import { IntentService } from './service/intent.service.js';
import { RagService } from './service/rag.service.js';
import { LlamaService } from './service/llama.service.js';

@Controller('chat')
export class ChatController  {
  constructor(private readonly llamaService: LlamaService,
    private readonly rag: RagService,
    private readonly intent: IntentService
  ) {}
 
  @Post()
  async chat(@Body('message') message: string) {
    const reply = await this.llamaService.chat(message);
    return { reply };
  }

  @Post('handleQuery')
  async handleQuery(@Body('query') query: string) {
    const intent = await this.intent.detectIntent(query);
    let response: any = { intent };

     process.stdout.write(`Intent: ${intent} \n`);

      if(intent.includes("rag_query")){ 
        process.stdout.write("Start to get answer from rag...\n");
        response.answer = await this.rag.answer(query);
      }
      else if(intent.includes("calendar_action")){
        process.stdout.write("Start to get calendar_action from rag...\n");
        response.context = await this.rag.answer(query);

        process.stdout.write("Start to create calendar event from mcp...\n");
        response.action = await this.llamaService.chat(query);
      }
      else{
        response.message = "Sorry, I couldn't understand your request.";
      }

    return response;
  }


  // @Post()
  // async generate(@Body('message') message: string) {
  //   const reply = await this.llamaService.generateResponse(message);
  //   return { reply };
  // }

  //   @Sse('stream')
  // streamChat(@Body('message') message: string): Observable<MessageEvent> {
  //   return new Observable<MessageEvent>((observer) => {
  //     this.llamaService.streamChat(message, (token) => {
  //       observer.next({ data: token });
  //     }).then(() => observer.complete());
  //   });
  // }

}
