
import { Injectable } from '@nestjs/common';
import { ChatOllama } from '@langchain/ollama';

@Injectable()
export class IntentService {
  private llm = new ChatOllama({
    model: 'tinyllama', //phi, tinyllama
    temperature: 0,
    baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434'
  });

  async detectIntent(query: string) {
    const prompt = `
                You are an intent classification system.

                Classify the following user query into exactly one of these intents:
                - rag_query → asking for facts, explanations, or general knowledge
                - calendar_action → requesting to view, create, update, or manage calendar events or meetings
                - unknown → anything that does not match the above

                User query:
                "${query}"

                Respond with ONLY one word from this list:
                rag_query | calendar_action | unknown

                Do not include punctuation, explanations, or extra text.
                `;


   process.stdout.write("Start to get intent...\n");

    const result = await this.llm.invoke(prompt);

     process.stdout.write("Finished to get intent...\n");

    // ✅ Safely handle both string or structured output
    const text =
      typeof result.content === 'string'
        ? result.content
        : Array.isArray(result.content)
        ? result.content.map((c) => (c as any).text ?? '').join(' ')
        : String(result.content ?? '');

    return text.trim().toLowerCase();
  }
}
