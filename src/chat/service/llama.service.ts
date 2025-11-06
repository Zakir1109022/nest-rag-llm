import { Injectable } from '@nestjs/common';
import { firstValueFrom } from 'rxjs';
import * as dotenv from 'dotenv';
import { HttpService } from '@nestjs/axios';
import axios from 'axios';
import * as readline from 'readline';
import { v4 as uuidv4 } from 'uuid';
import {   MCPToolParams } from 'src/utility.js';

dotenv.config();

@Injectable()
export class LlamaService {
  private readonly hfApiUrl =
    'https://api-inference.huggingface.co/models/TinyLlama/TinyLlama-1.1B-Chat-v1.0';

  private readonly ollamaUrl = 'http://localhost:11434/api/generate';
  private readonly mcpUrl = "http://localhost:4000/mcp";

  constructor(private readonly httpService: HttpService) {}

   async chat(prompt: string): Promise<string> {
    try {
      const response = await axios.post(this.ollamaUrl, {
      model: 'tinyllama', //phi, tinyllama
      prompt,
      stream: false,
    });

    const output = response.data.response?.trim() || "";
    console.log("Olama LLm Prompt received:", output);

     // Simple tool routing based on keywords
    let toolParams: MCPToolParams | null = null;
    let toolName: string | null = null;

    console.log("Prompt received:", prompt);

    if (prompt.toLowerCase().includes('calculate') || prompt.toLowerCase().includes('add')) {
      toolName = 'calculator';
      // Example: extract numbers from prompt (simple regex)
      const numbers = prompt.match(/\d+/g)?.map(Number) || [0, 0];
      toolParams = { operation: 'add', operands: numbers };
    } else if (prompt.toLowerCase().includes('calendar')) {
      toolName = 'getMyCalendarDataByDate';
      const dateMatch = prompt.match(/\d{4}-\d{2}-\d{2}/);
      toolParams = { date: dateMatch ? dateMatch[0] : new Date().toISOString().split('T')[0] };
    }
    else if (prompt.toLowerCase().includes('schedule')) {
      toolName = 'createCalendarEvent';
      const dateMatch = prompt.match(/\d{4}-\d{2}-\d{2}/);
      toolParams = { summary : prompt, date: (dateMatch ? dateMatch[0] : new Date().toISOString().split('T')[0]) };
    }
    
    console.log("ToolName:", toolName);
     console.log("toolParams:", JSON.stringify(toolParams));

    // Step 3: Call your MCP server
    
      const mcpResponse = await axios.post(`${this.mcpUrl}`, {
      jsonrpc: '2.0',
      id: uuidv4(),
      method: toolName,
      params: toolParams 
    },
      {
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream',
      }
  });

        process.stdout.write(`Go to ollama for final response...\n ${JSON.stringify(
          mcpResponse.data
        )}`);

        // Step 4: Send the result back to TinyLLM to continue reasoning
      const finalRes = await axios.post(this.ollamaUrl, {
        model: 'tinyllama', //phi, tinyllama
        prompt: `The result from mcp query was: ${JSON.stringify(
          mcpResponse.data
        )}. Please respond to the user accordingly.`,
        stream: true,
      }, { responseType: 'stream' });

    finalRes.data.on('data', chunk => {
      process.stdout.write(chunk.toString());
    });

    return finalRes.data.response;

    } catch (error) {
      console.error('Ollama API error:', error.response?.data || error.message);
      throw error;
    }
  }

  async generateResponse(prompt: string): Promise<string> {
    try {
      const response = await firstValueFrom(
        this.httpService.post(
          this.hfApiUrl,
          { 
            inputs: prompt,
            parameters: { max_new_tokens: 100, temperature: 0.8 }
           },
          {
            headers: {
              Authorization: `Bearer ${process.env.HF_ACCESS_TOKEN}`,
              'Content-Type': 'application/json',
            },
          },
        ),
      );

      // HF returns an array of generated texts
      if (Array.isArray(response.data) && response.data[0]?.generated_text) {
        return response.data[0].generated_text;
      }

      return JSON.stringify(response.data, null, 2);
    } catch (error) {
      console.error('Hugging Face API error:', error.message);
      throw new Error('Failed to generate response from TinyLlama');
    }
  }


  async streamChat(prompt: string, onData: (text: string) => void): Promise<void> {
    const response = await axios.post(
      this.ollamaUrl,
      {
        model: 'tinyllama', //phi, tinyllama
        prompt,
        stream: true,
      },
      {
        responseType: 'stream',
      },
    );

    const rl = readline.createInterface({
      input: response.data,
      crlfDelay: Infinity,
    });

    for await (const line of rl) {
      if (!line.trim()) continue;
      try {
        const data = JSON.parse(line);
        if (data.response) onData(data.response);
      } catch (err) {
        console.error('Stream parse error:', err);
      }
    }
  }


}
