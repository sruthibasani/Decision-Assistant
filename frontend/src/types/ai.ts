export interface ChatMessage {
  id?: number;
  role: 'user' | 'assistant';
  message: string;
  intent?: string;
  created_at?: string;
}

export interface ChatConversation {
  id: number;
  title: string;
  created_at: string;
  updated_at: string;
  messages?: ChatMessage[];
}

export interface AIChatResponse {
  success: boolean;
  intent: string;
  response: string;
  conversation_id: number;
}
