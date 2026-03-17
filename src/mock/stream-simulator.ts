import type { ChatContent, QuickReply } from '@/types/chat'
import { conversationRules, defaultContents, defaultQuickReplies } from './conversations'

type StreamCallbacks = {
  onTextDelta: (delta: string) => void
  onContentBlock: (block: ChatContent) => void
  onQuickReplies: (replies: QuickReply[]) => void
  onDone: (messageId: string) => void
}

export function simulateStream(
  userText: string,
  callbacks: StreamCallbacks,
): () => void {
  let cancelled = false
  const cancel = () => { cancelled = true }

  const matched = conversationRules.find(r => r.trigger.test(userText))
  const contents = matched?.contents ?? defaultContents
  const quickReplies = matched?.quickReplies ?? defaultQuickReplies
  const messageId = `ai_${Date.now()}`

  ;(async () => {
    // Thinking delay
    await sleep(400)
    if (cancelled) return

    for (const block of contents) {
      if (cancelled) return

      if (block.type === 'text') {
        // Stream text character by character
        for (const char of block.text) {
          if (cancelled) return
          callbacks.onTextDelta(char)
          const delay = /[\s\n]/.test(char) ? 10 : /[a-zA-Z0-9]/.test(char) ? 20 : 30
          await sleep(delay)
        }
        await sleep(100)
      } else {
        // Non-text blocks arrive whole
        await sleep(200)
        if (cancelled) return
        callbacks.onContentBlock(block)
      }
    }

    if (cancelled) return

    if (quickReplies.length > 0) {
      await sleep(150)
      if (cancelled) return
      callbacks.onQuickReplies(quickReplies)
    }

    if (!cancelled) {
      callbacks.onDone(messageId)
    }
  })()

  return cancel
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}
