import { create } from 'zustand'
import { LayoutAnimation } from 'react-native'
import i18next from 'i18next'
import type { ChatMessage, QuickReply, ChatContext } from '@/types/chat'
import { simulateStream } from '@/mock/stream-simulator'
import { chatStorage } from '@/services/chat-storage'

const PAGE_SIZE = 15

// C1 fix: unique message IDs with sequence counter
let _msgSeq = 0
const nextId = (prefix: string) => `${prefix}_${Date.now()}_${++_msgSeq}`

let _streamingMsgId: string | null = null

type ChatStore = {
  messages: ChatMessage[]
  isStreaming: boolean
  quickReplies: QuickReply[]
  context: ChatContext | null
  _cancelStream: (() => void) | null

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
  quickReplies: [],
  context: null,
  _cancelStream: null,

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

    const assistantId = nextId('assistant')
    _streamingMsgId = assistantId
    const assistantPlaceholder: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: [],
      timestamp: Date.now(),
      status: 'streaming',
    }

    // 一次性插入用户消息 + AI 占位消息
    set(s => ({
      messages: [...s.messages, userMessage, assistantPlaceholder],
      isStreaming: true,
      quickReplies: [],
    }))

    persist(userMessage)

    let textBuffer = ''
    let flushTimer: ReturnType<typeof setTimeout> | null = null
    let userMsgMarkedSent = false

    const flushBuffer = () => {
      if (flushTimer) { clearTimeout(flushTimer); flushTimer = null }
      if (!textBuffer) return
      const buffered = textBuffer
      textBuffer = ''
      set((s) => ({
        messages: s.messages.map(m => {
          if (m.id !== _streamingMsgId) return m
          const existingText = m.content.find(c => c.type === 'text')
          if (existingText && existingText.type === 'text') {
            return {
              ...m,
              content: m.content.map(c =>
                c.type === 'text' ? { ...c, text: c.text + buffered } : c
              ),
            }
          }
          return { ...m, content: [{ type: 'text' as const, text: buffered }, ...m.content] }
        }),
      }))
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
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut)
        set((s) => ({
          messages: s.messages.map(m =>
            m.id === _streamingMsgId
              ? { ...m, content: [...m.content, block] }
              : m
          ),
        }))
      },
      onQuickReplies: (replies) => {
        set({ quickReplies: replies })
      },
      onDone: () => {
        flushBuffer()
        const doneId = _streamingMsgId
        // 原地更新：只改 status，不改 id，避免 FlatList key 变化导致组件重建
        set((s) => ({
          messages: s.messages.map(m =>
            m.id === doneId
              ? { ...m, status: undefined }
              : m
          ),
          isStreaming: false,
          _cancelStream: null,
        }))

        // 用原 id 持久化
        const finalMsg = get().messages.find(m => m.id === doneId)
        if (finalMsg) persist(finalMsg)
        _streamingMsgId = null

        // Clear context after first message
        if (get().context) set({ context: null })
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

    const assistantId = nextId('assistant')
    _streamingMsgId = assistantId
    const assistantPlaceholder: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: [],
      timestamp: Date.now(),
      status: 'streaming',
    }

    set(s => ({
      messages: [...s.messages, userMessage, assistantPlaceholder],
      isStreaming: true,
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
      if (!textBuffer) return
      const buffered = textBuffer
      textBuffer = ''
      set((s) => ({
        messages: s.messages.map(m => {
          if (m.id !== _streamingMsgId) return m
          const existingText = m.content.find(c => c.type === 'text')
          if (existingText && existingText.type === 'text') {
            return {
              ...m,
              content: m.content.map(c =>
                c.type === 'text' ? { ...c, text: c.text + buffered } : c
              ),
            }
          }
          return { ...m, content: [{ type: 'text' as const, text: buffered }, ...m.content] }
        }),
      }))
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

        const doneId = _streamingMsgId
        set((s) => ({
          messages: s.messages.map(m =>
            m.id === doneId
              ? { ...m, status: undefined }
              : m
          ),
          isStreaming: false,
          _cancelStream: null,
          quickReplies: [
            { text: t('chat.imageReplies.findSame'), style: 'primary' as const },
            { text: t('chat.imageReplies.calcPrice'), style: 'secondary' as const },
            { text: t('chat.welcomeReplies.noThanks'), style: 'secondary' as const },
          ],
        }))

        const finalMsg = get().messages.find(m => m.id === doneId)
        if (finalMsg) persist(finalMsg)
        _streamingMsgId = null
      }
    }, 30)

    set({ _cancelStream: () => { clearInterval(interval); flushBuffer() } })
  },

  cancelStream: () => {
    get()._cancelStream?.()

    if (_streamingMsgId) {
      const streamingMsg = get().messages.find(m => m.id === _streamingMsgId)
      if (streamingMsg && streamingMsg.content.length > 0) {
        // 有内容：保留消息，改 status
        const cancelledId = _streamingMsgId
        set((s) => ({
          messages: s.messages.map(m =>
            m.id === cancelledId
              ? { ...m, status: undefined }
              : m
          ),
          isStreaming: false,
          _cancelStream: null,
        }))
        const finalMsg = get().messages.find(m => m.id === cancelledId)
        if (finalMsg) persist(finalMsg)
      } else {
        // 无内容：移除占位消息
        set((s) => ({
          messages: s.messages.filter(m => m.id !== _streamingMsgId),
          isStreaming: false,
          _cancelStream: null,
        }))
      }
      _streamingMsgId = null
    } else {
      set({ isStreaming: false, _cancelStream: null })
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
