//export const LLM_MODEL ="tinyllama";  // 'tinyllama, phi3:mini'"


export interface CalculatorParams {
  operation: 'add' | 'subtract' | 'multiply' | 'divide' | 'power';
  operands: number[];
}

export interface CalendarParams {
  date: string;
}

export interface CreateEventParams {
  summary: string;
   date: string;
}

export type MCPToolParams = CalculatorParams | CalendarParams | CreateEventParams;

