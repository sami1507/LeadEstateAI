export interface AIMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export interface AIProvider {
  generateChatCompletion(messages: AIMessage[], options?: any): Promise<string>
  generateStructuredOutput<T>(messages: AIMessage[], schema: any, options?: any): Promise<T>
}
