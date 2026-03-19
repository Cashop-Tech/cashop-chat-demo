import React, { useState, useEffect } from 'react'
import { View, Text, Pressable, Keyboard } from 'react-native'
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated'
import { Ionicons } from '@expo/vector-icons'
import type { ChatMessage, ChatContent } from '@/types/chat'
import { StreamingText } from './StreamingText'
import { ContentRenderer } from '../cards/ContentRenderer'
import { ImageBubble } from './ImageBubble'
import { FeedbackButtons } from './FeedbackButtons'
import { TypingIndicator } from './TypingIndicator'
import { useTranslation } from 'react-i18next'

const TEXT_COLLAPSE_THRESHOLD = 200

type Props = {
  message: ChatMessage
  onProductPress?: (productId: string) => void
  onAddToCart?: (productName: string) => void
  onActionConfirm?: (actionId: string) => void
  onActionCancel?: (actionId: string) => void
  onRetry?: (messageId: string) => void
  onFeedback?: (messageId: string, feedback: 'positive' | 'negative', reason?: string) => void
  onDismiss?: () => void
  showTimestamp?: boolean
  isNew?: boolean
}


export const ChatMessageItem = React.memo(function ChatMessageItem({
  message,
  onProductPress,
  onAddToCart,
  onActionConfirm,
  onActionCancel,
  onRetry,
  onFeedback,
  onDismiss,
  showTimestamp,
  isNew = false,
}: Props) {
  const { t } = useTranslation()
  const isUser = message.role === 'user'
  const isSystem = message.role === 'system'
  const [expanded, setExpanded] = useState(false)
  const isStreamingMsg = message.status === 'streaming'

  const opacity = useSharedValue(isNew ? 0 : 1)
  useEffect(() => {
    if (isNew) {
      opacity.value = withTiming(1, { duration: 300 })
    }
  }, [isNew, opacity])
  const fadeStyle = useAnimatedStyle(() => ({ opacity: opacity.value }))

  // 流式消息 content 为空时，在消息 cell 内显示打字动画（而非 ListHeader 中）
  const hasVisibleContent = message.content.length > 0 && message.content.some(
    c => c.type !== 'quick_replies' && c.type !== 'feedback_request'
  )
  if (!isSystem && !hasVisibleContent && !isStreamingMsg) return null
  if (!isSystem && !hasVisibleContent && isStreamingMsg) {
    return (
      <Animated.View style={fadeStyle}>
        <TypingIndicator />
      </Animated.View>
    )
  }

  if (isSystem) {
    return (
      <View className="items-center py-2">
        <View className="bg-gray-100 rounded-full px-3 py-1">
          <Text className="text-xs text-gray-500">
            {message.content[0]?.type === 'text' ? message.content[0].text : ''}
          </Text>
        </View>
      </View>
    )
  }

  return (
    <Animated.View style={fadeStyle}>
    <Pressable onPress={() => { Keyboard.dismiss(); onDismiss?.() }}>
    <View
      className={`flex-row ${isUser ? 'justify-end' : 'justify-start'} px-4 mb-3`}
    >
      {/* Failed retry icon (left of user bubble) */}
      {isUser && message.status === 'failed' && (
        <Pressable
          onPress={() => onRetry?.(message.id)}
          className="self-center mr-2"
        >
          <Ionicons name="alert-circle" size={20} color="#EF4444" />
        </Pressable>
      )}

      <View className={`max-w-[85%] ${isUser ? 'items-end' : 'items-start'}`}>
        {/* Text bubble */}
        {message.content.some(c => c.type === 'text') && (
          <View
            className={`rounded-2xl px-4 py-3 ${
              isUser
                ? 'bg-chat-user rounded-br-sm'
                : 'bg-chat-ai rounded-bl-sm'
            }`}
            style={isUser && message.status === 'failed' ? { opacity: 0.6 } : undefined}
          >
            {message.content
              .filter((c): c is Extract<ChatContent, { type: 'text' }> => c.type === 'text')
              .map((block, i) => {
                if (isStreamingMsg) {
                  return <StreamingText key={i} text={block.text} isStreaming />
                }
                const needsCollapse = !isUser && block.text.length > TEXT_COLLAPSE_THRESHOLD
                const displayText = needsCollapse && !expanded
                  ? block.text.slice(0, TEXT_COLLAPSE_THRESHOLD) + '...'
                  : block.text
                return (
                  <React.Fragment key={i}>
                    <Text
                      className={`text-sm leading-6 ${isUser ? 'text-white' : 'text-gray-900'}`}
                    >
                      {displayText}
                    </Text>
                    {needsCollapse && (
                      <Pressable testID="message-expand-btn" onPress={() => setExpanded(e => !e)} className="mt-1">
                        <Text className="text-xs text-blue-500">
                          {expanded ? t('chat.collapseText') : t('chat.expandText')}
                        </Text>
                      </Pressable>
                    )}
                  </React.Fragment>
                )
              })}
          </View>
        )}

        {/* Image bubbles */}
        {message.content
          .filter((c): c is Extract<ChatContent, { type: 'image' }> => c.type === 'image')
          .map((block, i) => (
            <ImageBubble
              key={`img-${i}`}
              uri={block.uri}
              status={message.status === 'streaming' ? undefined : message.status}
              onRetry={() => onRetry?.(message.id)}
            />
          ))}

        {/* Content blocks (cards) */}
        {message.content
          .filter(c => c.type !== 'text' && c.type !== 'image' && c.type !== 'quick_replies' && c.type !== 'feedback_request')
          .map((block, i) => (
            <ContentRenderer
              key={i}
              content={block}
              onProductPress={onProductPress}
              onAddToCart={onAddToCart}
              onActionConfirm={onActionConfirm}
              onActionCancel={onActionCancel}
            />
          ))}

        {/* Feedback buttons for assistant messages */}
        {!isUser && !isStreamingMsg && message.role === 'assistant' && (
          <FeedbackButtons messageId={message.id} onFeedback={onFeedback} />
        )}

        {/* Timestamp */}
        {showTimestamp && (
          <Text className={`text-[10px] text-gray-400 mt-0.5 ${isUser ? 'text-right' : 'text-left'}`}>
            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        )}
      </View>
    </View>
    </Pressable>
    </Animated.View>
  )
})
