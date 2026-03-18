import { create } from 'zustand'
import i18next from 'i18next'
import type { ChatMessage, ChatContent, QuickReply, ChatContext } from '@/types/chat'
import { simulateStream } from '@/mock/stream-simulator'
import { chatStorage } from '@/services/chat-storage'

const PAGE_SIZE = 15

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
  streamingFinishing: boolean

  // History loading
  isLoadingHistory: boolean
  hasMoreHistory: boolean
  isInitialized: boolean

  initMessages: () => Promise<void>
  loadMoreHistory: () => Promise<void>
  sendMessage: (text: string) => void
  sendImage: (uri: string) => void
  retryMessage: (messageId: string) => void
  deleteMessage: (messageId: string) => void
  regenerateMessage: (messageId: string) => void
  submitFeedback: (messageId: string, type: 'positive' | 'negative', reason?: string) => void
  cancelStream: () => void
  setContext: (ctx: ChatContext) => void
  clearContext: () => void
  clearQuickReplies: () => void
  handleQuickReply: (reply: QuickReply) => void
  confirmAction: (actionId: string) => void
  cancelAction: (actionId: string) => void
}

/** Fire-and-forget persist — errors are silently swallowed */
const persist = (msg: ChatMessage) => {
  chatStorage.saveMessage(msg).catch(() => {})
}

export const useChatStore = create<ChatStore>((set, get) => ({
  messages: [],
  isStreaming: false,
  streamingText: '',
  streamingContents: [],
  quickReplies: [],
  context: null,
  _cancelStream: null,
  streamingFinishing: false,

  // History loading
  isLoadingHistory: false,
  hasMoreHistory: false,
  isInitialized: false,

  initMessages: async () => {
    try {
      const messages = await chatStorage.getRecentMessages(PAGE_SIZE)
      const hasMore = messages.length === PAGE_SIZE
        ? await chatStorage.hasMoreBefore(messages[0].timestamp, messages[0].id)
        : false
      set({ messages, hasMoreHistory: hasMore, isInitialized: true })
    } catch {
      // DB init failed — start with empty state
      set({ isInitialized: true })
    }
  },

  loadMoreHistory: async () => {
    const { isLoadingHistory, hasMoreHistory, messages } = get()
    if (isLoadingHistory || !hasMoreHistory || messages.length === 0) return

    set({ isLoadingHistory: true })

    try {
      const oldest = messages[0] // messages is chronological, first = oldest
      const olderMessages = await chatStorage.getMessagesBefore(oldest.timestamp, oldest.id, PAGE_SIZE)

      set(s => ({
        messages: [...olderMessages, ...s.messages], // prepend older messages
        hasMoreHistory: olderMessages.length === PAGE_SIZE,
      }))
    } finally {
      set({ isLoadingHistory: false })
    }
  },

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
      status: 'sending',
    }

    set(s => ({
      messages: [...s.messages, userMessage],
      isStreaming: true,
      streamingText: '',
      streamingContents: [],
      quickReplies: [],
    }))

    persist(userMessage)

    let textBuffer = ''
    let flushTimer: ReturnType<typeof setTimeout> | null = null
    let userMsgMarkedSent = false

    const flushBuffer = () => {
      if (flushTimer) { clearTimeout(flushTimer); flushTimer = null }
      if (textBuffer) {
        set((s) => ({ streamingText: s.streamingText + textBuffer }))
        textBuffer = ''
      }
    }

    const cancel = simulateStream(text, {
      onTextDelta: (delta) => {
        if (!userMsgMarkedSent) {
          userMsgMarkedSent = true
          set((s) => ({
            messages: s.messages.map(m =>
              m.id === userMessage.id ? { ...m, status: 'sent' } : m
            ),
          }))
        }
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

        // Phase 1: add message to list, mark finishing
        set((s) => ({
          messages: [...s.messages, assistantMessage],
          streamingFinishing: true,
          isStreaming: false,
          _cancelStream: null,
        }))

        persist(assistantMessage)

        // Phase 2: clear streaming state after crossfade
        setTimeout(() => {
          set({
            streamingFinishing: false,
            streamingText: '',
            streamingContents: [],
          })
        }, 250)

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
      status: 'sending',
    }

    set(s => ({
      messages: [...s.messages, userMessage],
      isStreaming: true,
      streamingText: '',
      streamingContents: [],
      quickReplies: [],
    }))

    persist(userMessage)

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

        // Mark image message as sent
        set((s) => ({
          messages: s.messages.map(m =>
            m.id === userMessage.id ? { ...m, status: 'sent' as const } : m
          ),
        }))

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

        persist(assistantMessage)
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

      persist(partialMessage)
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
    persist(msg)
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
    persist(msg)
  },

  deleteMessage: (messageId: string) => {
    set((s) => ({
      messages: s.messages.filter(m => m.id !== messageId),
    }))
    chatStorage.deleteMessage(messageId).catch(() => {})
  },

  regenerateMessage: (messageId: string) => {
    const { messages } = get()
    const msgIndex = messages.findIndex(m => m.id === messageId)
    if (msgIndex < 0) return

    let userText = ''
    for (let i = msgIndex - 1; i >= 0; i--) {
      const m = messages[i]
      if (m.role === 'user') {
        const textContent = m.content.find(c => c.type === 'text')
        if (textContent && textContent.type === 'text') {
          userText = textContent.text
        }
        break
      }
    }
    if (!userText) return

    set((s) => ({
      messages: s.messages.filter(m => m.id !== messageId),
    }))
    chatStorage.deleteMessage(messageId).catch(() => {})
    get().sendMessage(userText)
  },

  submitFeedback: (messageId, type, reason) => {
    chatStorage.saveFeedback(messageId, type, reason).catch(() => {})
  },

  retryMessage: (messageId: string) => {
    const { messages } = get()
    const failedMsg = messages.find(m => m.id === messageId)
    if (!failedMsg || failedMsg.status !== 'failed') return

    const textContent = failedMsg.content.find(c => c.type === 'text')
    if (!textContent || textContent.type !== 'text') return

    set((s) => ({
      messages: s.messages.filter(m => m.id !== messageId),
    }))

    get().sendMessage(textContent.text)
  },
}))
