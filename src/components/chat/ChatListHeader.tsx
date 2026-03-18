import React from 'react'
import { useChatStore } from '@/store/chat-store'
import { QuickReplies } from './QuickReplies'
import { TypingIndicator } from './TypingIndicator'
import type { QuickReply } from '@/types/chat'

type Props = {
  showWelcomeTyping: boolean
  onQuickReply: (reply: QuickReply) => void
}

export const ChatListHeader = React.memo(function ChatListHeader({
  showWelcomeTyping,
  onQuickReply,
}: Props) {
  const quickReplies = useChatStore(s => s.quickReplies)
  const showTyping = useChatStore(s => {
    if (!s.isStreaming) return false
    const msg = s.messages.find(m => m.status === 'streaming')
    return msg ? msg.content.length === 0 : false
  })

  return (
    <>
      {quickReplies.length > 0 && (
        <QuickReplies replies={quickReplies} onPress={onQuickReply} />
      )}
      {showTyping && <TypingIndicator />}
      {showWelcomeTyping && <TypingIndicator />}
    </>
  )
})
