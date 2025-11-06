
import { Injectable } from '@nestjs/common';
import { ChatOllama, OllamaEmbeddings } from '@langchain/ollama';
import { Document } from 'langchain/document';
import { MemoryVectorStore } from 'langchain/vectorstores/memory';



@Injectable()
export class RagService {
  private llm = new ChatOllama({
    model: 'tinyllama',  //phi, tinyllama
    temperature: 0,
    baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434'
  });

  private retriever;

  constructor() {
    this.init();
  }

  async init() {
    // Small set of local documents
    const docs = [
      new Document({ pageContent: 'Remote work policy: Employees may work from home two days per week.' }),
      new Document({ pageContent: 'Meetings must be scheduled at least 24 hours in advance.' }),
    ];

     process.stdout.write("Start to embed relevant documents...\n");

    // Use local Ollama embeddings instead of OpenAI
    const embeddings = new OllamaEmbeddings({ model: 'nomic-embed-text' });

    // Create a simple in-memory vector store
    const store = await MemoryVectorStore.fromDocuments(docs, embeddings);

     process.stdout.write("Finished to embed relevant documents...\n");

    // Create retriever from the store
    this.retriever = store.asRetriever();
  }

  async answer(query: string) {
    if (!this.retriever) {
      throw new Error('Retriever not initialized yet');
    }

     process.stdout.write("Start to retrieve relevant documents...\n");

    const relevantDocs = await this.retriever.getRelevantDocuments(query);
    const context = relevantDocs.map(d => d.pageContent).join('\n');

    const prompt = `
                    Context:
                    ${context}
                    Question: ${query}
                    Answer briefly and factually.
                        `;

    // const result = await this.llm.invoke(prompt);
    const stream = await this.llm.stream(prompt);
    for await (const chunk of stream) {
        process.stdout.write(chunk.content.toString());
    }

    return null;
  }
}
