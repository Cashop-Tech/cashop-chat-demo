import { create } from 'zustand'
import type { ChatMessage, ChatContent, QuickReply, ChatContext } from '@/types/chat'
import { simulateStream } from '@/mock/stream-simulator'

type ChatStore = {
  messages: ChatMessage[]
  isStreaming: boolean
  streamingText: string
  streamingContents: ChatContent[]
  quickReplies: QuickReply[]
  context: ChatContext | null
  _cancelStream: (() => void) | null

  sendMessage: (text: string) => void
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
    if (get().isStreaming) return

    const userMessage: ChatMessage = {
      id: `user_${Date.now()}`,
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
      if (textBuffer) {
        set((s) => ({ streamingText: s.streamingText + textBuffer }))
        textBuffer = ''
      }
      flushTimer = null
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

    set({ _cancelStream: cancel })
  },

  cancelStream: () => {
    get()._cancelStream?.()
    set({
      isStreaming: false,
      streamingText: '',
      streamingContents: [],
      _cancelStream: null,
    })
  },

  setContext: (ctx) => set({ context: ctx }),
  clearContext: () => set({ context: null }),
  clearQuickReplies: () => set({ quickReplies: [] }),

  handleQuickReply: (reply) => {
    get().clearQuickReplies()
    get().sendMessage(reply.action ?? reply.text)
  },

  confirmAction: (_actionId) => {
    const msg: ChatMessage = {
      id: `sys_${Date.now()}`,
      role: 'system',
      content: [{ type: 'text', text: '✅ 操作已确认' }],
      timestamp: Date.now(),
    }
    set((s) => ({ messages: [...s.messages, msg] }))
  },

  cancelAction: (_actionId) => {
    const msg: ChatMessage = {
      id: `sys_${Date.now()}`,
      role: 'system',
      content: [{ type: 'text', text: '已取消' }],
      timestamp: Date.now(),
    }
    set((s) => ({ messages: [...s.messages, msg] }))
  },
}))
