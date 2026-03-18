import React from 'react'
import { View } from 'react-native'
import { useChatStore } from '@/store/chat-store'
import { ChatMessageItem } from './ChatMessageItem'
import { QuickReplies } from './QuickReplies'
import { TypingIndicator } from './TypingIndicator'
import type { ChatMessage, QuickReply } from '@/types/chat'

type Props = {
  showWelcomeTyping: boolean
  onProductPress: (productId: string) => void
  onQuickReply: (reply: QuickReply) => void
  streamingMsgRef: React.MutableRefObject<ChatMessage>
}

export const ChatListHeader = React.memo(function ChatListHeader({
  showWelcomeTyping,
  onProductPress,
  onQuickReply,
  streamingMsgRef,
}: Props) {
  const isStreaming = useChatStore(s => s.isStreaming)
  const streamingText = useChatStore(s => s.streamingText)
  const streamingContents = useChatStore(s => s.streamingContents)
  const streamingFinishing = useChatStore(s => s.streamingFinishing)
  const quickReplies = useChatStore(s => s.quickReplies)
  const confirmAction = useChatStore(s => s.confirmAction)
  const cancelAction = useChatStore(s => s.cancelAction)

  return (
    <>
      {quickReplies.length > 0 && (
        <QuickReplies replies={quickReplies} onPress={onQuickReply} />
      )}
      {(isStreaming || streamingFinishing) && (streamingText || streamingContents.length > 0) && (
        <View style={{ opacity: streamingFinishing ? 0 : 1 }}>
          <ChatMessageItem
            message={streamingMsgRef.current}
            isStreaming
            streamingText={streamingText}
            streamingContents={streamingContents}
            onProductPress={onProductPress}
            onActionConfirm={confirmAction}
            onActionCancel={cancelAction}
          />
        </View>
      )}
      {isStreaming && !streamingFinishing && !streamingText && streamingContents.length === 0 && (
        <TypingIndicator />
      )}
      {showWelcomeTyping && <TypingIndicator />}
    </>
  )
})
