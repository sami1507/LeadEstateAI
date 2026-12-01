'use client'

import { useEffect, useRef, useState } from 'react'
import { ChatMessage } from './ChatMessage'
import { Button } from '@/components/ui/button'
import { Send, Loader2 } from 'lucide-react'

interface Message {
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp?: string
}

interface ChatWindowProps {
  companySlug: string
  openingHook?: string
  strings: {
    placeholder: string
    privacyNote: string
    genericError: string
    rateLimited: string
    send: string
  }
}

const MAX_MESSAGE_LENGTH = 1000

function createSessionId(): string {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}_${Math.random().toString(36).substring(2, 15)}`
  return `session_${random}`
}

export function ChatWindow({ companySlug, openingHook, strings }: ChatWindowProps) {
  // The greeting is part of the first render, so it is on screen before the
  // page's JavaScript loads. A returning visitor's history replaces it below.
  const [messages, setMessages] = useState<Message[]>(() =>
    openingHook ? [{ role: 'assistant', content: openingHook }] : []
  )
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [sessionId, setSessionId] = useState<string>('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let cancelled = false
    const storageKey = `session_${companySlug}`

    let stored: string | null = null
    try {
      stored = localStorage.getItem(storageKey)
    } catch {
      // Private browsing can block storage; the chat still works for this visit.
    }

    if (!stored) {
      const fresh = createSessionId()
      try {
        localStorage.setItem(storageKey, fresh)
      } catch {
        // See above.
      }
      setSessionId(fresh)
      return
    }

    setSessionId(stored)

    async function loadExistingConversation(id: string) {
      try {
        const query = new URLSearchParams({ companySlug, sessionId: id })
        const response = await fetch(`/api/chat/history?${query.toString()}`)
        const data = response.ok ? await response.json() : null

        if (!cancelled && Array.isArray(data?.messages) && data.messages.length > 0) {
          setMessages(data.messages)
        }
      } catch {
        // The greeting stays on screen and the visitor can keep chatting.
      }
    }

    loadExistingConversation(stored)

    return () => {
      cancelled = true
    }
  }, [companySlug])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const text = input.trim()
    if (!text || isLoading || !sessionId) return

    setMessages((prev) => [...prev, { role: 'user', content: text }])
    setInput('')
    setIsLoading(true)

    let reply = strings.genericError
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companySlug, sessionId, message: text }),
      })

      if (response.status === 429) {
        reply = strings.rateLimited
      } else if (response.ok) {
        const data = await response.json()
        if (typeof data.reply === 'string' && data.reply) {
          reply = data.reply
        }
      }
    } catch {
      // Network failure: the generic error below is shown.
    } finally {
      setMessages((prev) => [...prev, { role: 'assistant', content: reply }])
      setIsLoading(false)
      inputRef.current?.focus()
    }
  }

  return (
    <div className="flex flex-col h-full bg-gradient-to-b from-gray-50 to-white">
      <div className="flex-1 overflow-y-auto px-4 py-6" aria-live="polite">
        <div className="max-w-3xl mx-auto">
          {messages.map((message, index) => (
            <ChatMessage
              key={index}
              role={message.role}
              content={message.content}
              timestamp={message.timestamp}
            />
          ))}
          {isLoading && (
            <div className="flex justify-end mb-4">
              <div className="bg-primary/10 rounded-2xl px-4 py-3">
                <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden="true" />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      <div className="border-t bg-white p-4">
        <div className="max-w-3xl mx-auto">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={strings.placeholder}
              aria-label={strings.placeholder}
              maxLength={MAX_MESSAGE_LENGTH}
              enterKeyHint="send"
              autoComplete="off"
              className="min-w-0 flex-1 rounded-full border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              disabled={isLoading}
            />
            <Button
              type="submit"
              size="icon"
              className="rounded-full h-12 w-12 shrink-0"
              disabled={isLoading || !input.trim() || !sessionId}
              aria-label={strings.send}
            >
              <Send className="h-5 w-5" aria-hidden="true" />
            </Button>
          </form>
          <p className="text-xs text-center text-gray-500 mt-2">{strings.privacyNote}</p>
        </div>
      </div>
    </div>
  )
}
