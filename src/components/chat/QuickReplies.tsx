import React, { useEffect } from 'react'
import { ScrollView, Pressable, Text } from 'react-native'
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withDelay, Easing } from 'react-native-reanimated'
import type { QuickReply } from '@/types/chat'

type Props = {
  replies: QuickReply[]
  onPress: (reply: QuickReply) => void
}

const SLIDE_DURATION = 250
const STAGGER_DELAY = 50
const EASING = Easing.out(Easing.cubic)

function AnimatedReply({ reply, index, onPress }: { reply: QuickReply; index: number; onPress: (r: QuickReply) => void }) {
  const opacity = useSharedValue(0)
  const translateX = useSharedValue(30)

  useEffect(() => {
    const delay = index * STAGGER_DELAY
    opacity.value = withDelay(delay, withTiming(1, { duration: SLIDE_DURATION, easing: EASING }))
    translateX.value = withDelay(delay, withTiming(0, { duration: SLIDE_DURATION, easing: EASING }))
  }, [])

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: translateX.value }],
  }))

  return (
    <Animated.View style={style}>
      <Pressable
        onPress={() => onPress(reply)}
        className={`rounded-full px-4 py-2 border ${
          reply.style === 'primary'
            ? 'bg-chat-user border-chat-user'
            : reply.style === 'destructive'
            ? 'bg-white border-chat-error'
            : 'bg-white border-chat-border'
        }`}
      >
        <Text
          className={`text-sm font-medium ${
            reply.style === 'primary'
              ? 'text-white'
              : reply.style === 'destructive'
              ? 'text-chat-error'
              : 'text-gray-700'
          }`}
        >
          {reply.text}
        </Text>
      </Pressable>
    </Animated.View>
  )
}

export function QuickReplies({ replies, onPress }: Props) {
  if (replies.length === 0) return null

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, gap: 8 }}
    >
      {replies.map((reply, index) => (
        <AnimatedReply key={reply.text} reply={reply} index={index} onPress={onPress} />
      ))}
    </ScrollView>
  )
}
