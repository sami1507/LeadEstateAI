import OpenAI from 'openai'
import type { AIMessage, AIProvider } from '@/types/ai'

export class OpenAIProvider implements AIProvider {
  private client: OpenAI

  constructor() {
    this.client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    })
  }

  async generateChatCompletion(messages: AIMessage[], options?: any): Promise<string> {
    const response = await this.client.chat.completions.create({
      model: options?.model || 'gpt-4o-mini',
      messages: messages.map(msg => ({
        role: msg.role,
        content: msg.content,
      })),
      temperature: options?.temperature || 0.7,
      max_tokens: options?.max_tokens || 500,
    })

    return response.choices[0]?.message?.content || ''
  }

  async generateStructuredOutput<T>(
    messages: AIMessage[],
    schema: any,
    options?: any
  ): Promise<T> {
    const response = await this.client.chat.completions.create({
      model: options?.model || 'gpt-4o-mini',
      messages: messages.map(msg => ({
        role: msg.role,
        content: msg.content,
      })),
      response_format: { type: 'json_object' },
      temperature: options?.temperature || 0.3,
      max_tokens: options?.max_tokens || 1000,
    })

    const content = response.choices[0]?.message?.content || '{}'
    return JSON.parse(content) as T
  }
}
