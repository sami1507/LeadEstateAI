import type { AIMessage, AIProvider } from '@/types/ai'
import { OpenAIProvider } from './openai'

let provider: AIProvider | null = null

export function getAIProvider(): AIProvider {
  if (!provider) {
    provider = new OpenAIProvider()
  }
  return provider
}

export async function generateChatCompletion(messages: AIMessage[]): Promise<string> {
  const provider = getAIProvider()
  return provider.generateChatCompletion(messages)
}

export async function generateStructuredOutput<T>(
  messages: AIMessage[],
  schema: any
): Promise<T> {
  const provider = getAIProvider()
  return provider.generateStructuredOutput<T>(messages, schema)
}
