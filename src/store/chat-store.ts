import { create } from 'zustand'
import i18next from 'i18next'
import type { ChatMessage, ChatContent, QuickReply, ChatContext } from '@/types/chat'
import { simulateStream } from '@/mock/stream-simulator'

// C1 fix: unique message IDs with sequence counter
let _msgSeq = 0
const nextId = (prefix: string) => `${prefix}_${Date.now()}_${++_msgSeq}`

type ChatStore = {
  messages: ChatMessage[]
  isStreaming: boolean
  streamingText: string
  streamingContents: ChatContent[]
  quickReplies: QuickReply[]
  context: ChatContext | null
  _cancelStream: (() => void) | null

  sendMessage: (text: string) => void
  sendImage: (uri: string) => void
  cancelStream: () => void
  setContext: (ctx: ChatContext) => void
  clearContext: () => void
  clearQuickReplies: () => void
  handleQuickReply: (reply: QuickReply) => void
  confirmAction: (actionId: string) => void
  cancelAction: (actionId: string) => void
}

export const useChatStore = create<ChatStore>((set, get) => ({
  messages: [],
  isStreaming: false,
  streamingText: '',
  streamingContents: [],
  quickReplies: [],
  context: null,
  _cancelStream: null,

  sendMessage: (text: string) => {
    // If streaming, cancel current stream first (ChatGPT-style)
    if (get().isStreaming) {
      get().cancelStream()
    }

    const userMessage: ChatMessage = {
      id: nextId('user'),
      role: 'user',
      content: [{ type: 'text', text }],
      timestamp: Date.now(),
    }

    set({
      messages: [...get().messages, userMessage],
      isStreaming: true,
      streamingText: '',
      streamingContents: [],
      quickReplies: [],
    })

    let textBuffer = ''
    let flushTimer: ReturnType<typeof setTimeout> | null = null

    const flushBuffer = () => {
      if (flushTimer) { clearTimeout(flushTimer); flushTimer = null }
      if (textBuffer) {
        set((s) => ({ streamingText: s.streamingText + textBuffer }))
        textBuffer = ''
      }
    }

    const cancel = simulateStream(text, {
      onTextDelta: (delta) => {
        textBuffer += delta
        if (!flushTimer) {
          flushTimer = setTimeout(flushBuffer, 32)
        }
      },
      onContentBlock: (block) => {
        flushBuffer()
        set((s) => ({ streamingContents: [...s.streamingContents, block] }))
      },
      onQuickReplies: (replies) => {
        set({ quickReplies: replies })
      },
      onDone: (_messageId) => {
        flushBuffer()
        const { streamingText, streamingContents, context } = get()

        const assistantMessage: ChatMessage = {
          id: _messageId,
          role: 'assistant',
          content: [
            ...(streamingText ? [{ type: 'text' as const, text: streamingText }] : []),
            ...streamingContents,
          ],
          timestamp: Date.now(),
        }

        set((s) => ({
          messages: [...s.messages, assistantMessage],
          isStreaming: false,
          streamingText: '',
          streamingContents: [],
          _cancelStream: null,
        }))

        // Clear context after first message
        if (context) set({ context: null })
      },
    })

    set({ _cancelStream: () => { cancel(); flushBuffer() } })
  },

  sendImage: (uri: string) => {
    if (get().isStreaming) return

    const userMessage: ChatMessage = {
      id: nextId('user'),
      role: 'user',
      content: [{ type: 'image', uri }],
      timestamp: Date.now(),
    }

    set({
      messages: [...get().messages, userMessage],
      isStreaming: true,
      streamingText: '',
      streamingContents: [],
      quickReplies: [],
    })

    const t = i18next.t.bind(i18next)
    const responseKeys = [
      'chat.imageResponses.sneakers',
      'chat.imageResponses.skincare',
      'chat.imageResponses.general',
      'chat.imageResponses.price',
    ]
    const responseText = t(responseKeys[Math.floor(Math.random() * responseKeys.length)])

    let index = 0
    let textBuffer = ''
    let flushTimer: ReturnType<typeof setTimeout> | null = null

    const flushBuffer = () => {
      if (flushTimer) { clearTimeout(flushTimer); flushTimer = null }
      if (textBuffer) {
        set((s) => ({ streamingText: s.streamingText + textBuffer }))
        textBuffer = ''
      }
    }

    const interval = setInterval(() => {
      if (index < responseText.length) {
        textBuffer += responseText[index]
        index++
        if (!flushTimer) {
          flushTimer = setTimeout(flushBuffer, 32)
        }
      } else {
        clearInterval(interval)
        flushBuffer()

        const { streamingText } = get()
        const assistantMessage: ChatMessage = {
          id: nextId('assistant'),
          role: 'assistant',
          content: [{ type: 'text', text: streamingText || responseText }],
          timestamp: Date.now(),
        }

        set((s) => ({
          messages: [...s.messages, assistantMessage],
          isStreaming: false,
          streamingText: '',
          streamingContents: [],
          _cancelStream: null,
          quickReplies: [
            { text: t('chat.imageReplies.findSame'), style: 'primary' as const },
            { text: t('chat.imageReplies.calcPrice'), style: 'secondary' as const },
            { text: t('chat.welcomeReplies.noThanks'), style: 'secondary' as const },
          ],
        }))
      }
    }, 30)

    set({ _cancelStream: () => { clearInterval(interval); flushBuffer() } })
  },

  cancelStream: () => {
    get()._cancelStream?.()
    const { streamingText, streamingContents } = get()

    // Preserve already-streamed content as a message
    if (streamingText || streamingContents.length > 0) {
      const partialMessage: ChatMessage = {
        id: nextId('ai_cancelled'),
        role: 'assistant',
        content: [
          ...(streamingText ? [{ type: 'text' as const, text: streamingText }] : []),
          ...streamingContents,
        ],
        timestamp: Date.now(),
      }
      set((s) => ({
        messages: [...s.messages, partialMessage],
        isStreaming: false,
        streamingText: '',
        streamingContents: [],
        _cancelStream: null,
      }))
    } else {
      set({
        isStreaming: false,
        streamingText: '',
        streamingContents: [],
        _cancelStream: null,
      })
    }
  },

  setContext: (ctx) => set({ context: ctx }),
  clearContext: () => set({ context: null }),
  clearQuickReplies: () => set({ quickReplies: [] }),

  handleQuickReply: (reply) => {
    get().clearQuickReplies()
    get().sendMessage(reply.action ?? reply.text)
  },

  confirmAction: (_actionId) => {
    const t = i18next.t.bind(i18next)
    const msg: ChatMessage = {
      id: nextId('sys'),
      role: 'system',
      content: [{ type: 'text', text: t('action.confirmed') }],
      timestamp: Date.now(),
    }
    set((s) => ({ messages: [...s.messages, msg] }))
  },

  cancelAction: (_actionId) => {
    const t = i18next.t.bind(i18next)
    const msg: ChatMessage = {
      id: nextId('sys'),
      role: 'system',
      content: [{ type: 'text', text: t('action.cancelled') }],
      timestamp: Date.now(),
    }
    set((s) => ({ messages: [...s.messages, msg] }))
  },
}))
