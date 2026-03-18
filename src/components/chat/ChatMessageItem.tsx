import React, { useState, useEffect, useRef, useCallback } from 'react'
import { View, Text, Pressable } from 'react-native'
import Animated, { useSharedValue, useAnimatedStyle, withTiming, Easing } from 'react-native-reanimated'
import { Ionicons } from '@expo/vector-icons'
import type { ChatMessage, ChatContent } from '@/types/chat'
import { StreamingText } from './StreamingText'
import { ContentRenderer } from '../cards/ContentRenderer'
import { ImageBubble } from './ImageBubble'
import { FeedbackButtons } from './FeedbackButtons'
import { useTranslation } from 'react-i18next'

const TEXT_COLLAPSE_THRESHOLD = 200

type Props = {
  message: ChatMessage
  isStreaming?: boolean
  streamingText?: string
  streamingContents?: ChatContent[]
  onProductPress?: (productId: string) => void
  onActionConfirm?: (actionId: string) => void
  onActionCancel?: (actionId: string) => void
  onRetry?: (messageId: string) => void
  onFeedback?: (messageId: string, feedback: 'positive' | 'negative', reason?: string) => void
  onLongPress?: (messageId: string, role: 'user' | 'assistant' | 'system', position: { top: number; right?: number; left?: number }) => void
  showTimestamp?: boolean
}

const ENTER_DURATION = 250
const ENTER_EASING = Easing.out(Easing.cubic)

export const ChatMessageItem = React.memo(function ChatMessageItem({
  message,
  isStreaming = false,
  streamingText,
  streamingContents,
  onProductPress,
  onActionConfirm,
  onActionCancel,
  onRetry,
  onFeedback,
  onLongPress,
  showTimestamp,
}: Props) {
  const { t } = useTranslation()
  const isUser = message.role === 'user'
  const isSystem = message.role === 'system'
  const [expanded, setExpanded] = useState(false)

  // Entry animation: direction based on role
  const isRecent = Date.now() - message.timestamp < 2000

  const opacity = useSharedValue(isRecent ? 0 : 1)
  const translateX = useSharedValue(
    isRecent ? (isUser ? 30 : isSystem ? 0 : -30) : 0
  )
  const translateY = useSharedValue(
    isRecent && isSystem ? -8 : 0
  )

  useEffect(() => {
    if (!isRecent) return
    opacity.value = withTiming(1, { duration: ENTER_DURATION, easing: ENTER_EASING })
    translateX.value = withTiming(0, { duration: ENTER_DURATION, easing: ENTER_EASING })
    translateY.value = withTiming(0, { duration: ENTER_DURATION, easing: ENTER_EASING })
  }, [])

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: translateX.value }, { translateY: translateY.value }],
  }))

  const viewRef = useRef<View>(null)

  const handleLongPress = useCallback(() => {
    viewRef.current?.measure((_x, _y, _w, _h, _pageX, pageY) => {
      const pos = isUser
        ? { top: pageY - 8, right: 16 }
        : { top: pageY - 8, left: 16 }
      onLongPress?.(message.id, message.role, pos)
    })
  }, [message.id, message.role, isUser, onLongPress])

  if (isSystem) {
    return (
      <Animated.View style={animatedStyle} className="items-center py-2">
        <View className="bg-gray-100 rounded-full px-3 py-1">
          <Text className="text-xs text-gray-500">
            {message.content[0]?.type === 'text' ? message.content[0].text : ''}
          </Text>
        </View>
      </Animated.View>
    )
  }

  return (
    <Pressable onLongPress={handleLongPress} delayLongPress={400}>
    <Animated.View
      ref={viewRef}
      style={animatedStyle}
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
                      <Pressable onPress={() => setExpanded(e => !e)} className="mt-1">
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
              status={message.status}
              onRetry={() => onRetry?.(message.id)}
            />
          ))}

        {/* Streaming text (only for active streaming) */}
        {isStreaming && streamingText && (
          <View className="bg-chat-ai rounded-2xl rounded-bl-sm px-4 py-3 mt-1">
            <StreamingText text={streamingText} isStreaming />
          </View>
        )}

        {/* Content blocks (cards) */}
        {message.content
          .filter(c => c.type !== 'text' && c.type !== 'image' && c.type !== 'quick_replies' && c.type !== 'feedback_request')
          .map((block, i) => (
            <ContentRenderer
              key={i}
              content={block}
              onProductPress={onProductPress}
              onActionConfirm={onActionConfirm}
              onActionCancel={onActionCancel}
            />
          ))}

        {/* Streaming content blocks */}
        {isStreaming && streamingContents?.map((block, i) => (
          <ContentRenderer
            key={`s-${i}`}
            content={block}
            onProductPress={onProductPress}
            onActionConfirm={onActionConfirm}
            onActionCancel={onActionCancel}
          />
        ))}

        {/* Feedback buttons for assistant messages */}
        {!isUser && !isStreaming && message.role === 'assistant' && (
          <FeedbackButtons messageId={message.id} onFeedback={onFeedback} />
        )}

        {/* Timestamp */}
        {showTimestamp && (
          <Text className={`text-[10px] text-gray-400 mt-0.5 ${isUser ? 'text-right' : 'text-left'}`}>
            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        )}
      </View>
    </Animated.View>
    </Pressable>
  )
})
