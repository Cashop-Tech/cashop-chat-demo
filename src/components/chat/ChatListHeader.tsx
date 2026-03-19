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

  return (
    <>
      {quickReplies.length > 0 && (
        <QuickReplies replies={quickReplies} onPress={onQuickReply} />
      )}
      {showWelcomeTyping && <TypingIndicator />}
    </>
  )
})
