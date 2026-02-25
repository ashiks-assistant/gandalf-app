export interface Config {
  gatewayUrl: string;
  gatewayToken: string;
  agentId: string;
  basicAuth?: {
    username: string;
    password: string;
  };
}

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  tool_calls?: ToolCall[];
}

export interface ToolCall {
  function?: {
    name: string;
    arguments: Record<string, unknown>;
  };
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: number;
}

export interface ChatResponse {
  choices?: {
    message: Message;
  }[];
}
