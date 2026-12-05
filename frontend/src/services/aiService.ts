import { api } from './api';

export const aiService = {
  sendMessage: async (message: string, decisionId?: number, conversationId?: number) => {
    const response = await api.post('/api/ai/chat/', {
      message,
      decision_id: decisionId || null,
      conversation_id: conversationId || null
    });
    return response.data;
  },

  getConversations: async () => {
    try {
      const response = await api.get('/api/ai/conversations/');
      return response.data;
    } catch (error) {
      return [];
    }
  },

  getConversationDetails: async (id: number) => {
    const response = await api.get(`/api/ai/conversations/${id}/`);
    return response.data;
  },

  deleteConversation: async (id: number) => {
    const response = await api.delete(`/api/ai/conversations/${id}/`);
    return response.data;
  }
};
