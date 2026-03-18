import React, { useEffect, useState } from 'react'
import { ScrollView, Pressable, Text } from 'react-native'
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, withDelay, withSpring, Easing,
} from 'react-native-reanimated'
import type { QuickReply } from '@/types/chat'

type Props = {
  replies: QuickReply[]
  onPress: (reply: QuickReply) => void
}

const SLIDE_DURATION = 250
const STAGGER_DELAY = 50
const EASING = Easing.out(Easing.cubic)

function AnimatedReply({
  reply, index, onPress, isSelected, isDimmed,
}: {
  reply: QuickReply; index: number; onPress: () => void
  isSelected?: boolean; isDimmed?: boolean
}) {
  const opacity = useSharedValue(0)
  const translateX = useSharedValue(30)
  const btnScale = useSharedValue(1)
  const btnOpacity = useSharedValue(1)

  useEffect(() => {
    const delay = index * STAGGER_DELAY
    opacity.value = withDelay(delay, withTiming(1, { duration: SLIDE_DURATION, easing: EASING }))
    translateX.value = withDelay(delay, withTiming(0, { duration: SLIDE_DURATION, easing: EASING }))
  }, [])

  useEffect(() => {
    if (isSelected) {
      btnScale.value = withSpring(1.05, { damping: 10, stiffness: 400 })
    }
    if (isDimmed) {
      btnOpacity.value = withTiming(0.3, { duration: 150 })
    }
  }, [isSelected, isDimmed])

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value * btnOpacity.value,
    transform: [{ translateX: translateX.value }, { scale: btnScale.value }],
  }))

  return (
    <Animated.View style={style}>
      <Pressable
        onPress={onPress}
        className={`rounded-full px-4 py-2 border ${
          isSelected
            ? 'bg-chat-user border-chat-user'
            : reply.style === 'primary'
            ? 'bg-chat-user border-chat-user'
            : reply.style === 'destructive'
            ? 'bg-white border-chat-error'
            : 'bg-white border-chat-border'
        }`}
      >
        <Text
          className={`text-sm font-medium ${
            isSelected || reply.style === 'primary'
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
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const groupOpacity = useSharedValue(1)

  if (replies.length === 0) return null

  const handlePress = (reply: QuickReply, index: number) => {
    if (selectedIndex !== null) return // prevent double tap
    setSelectedIndex(index)
    groupOpacity.value = withTiming(0, { duration: 250 })
    setTimeout(() => onPress(reply), 300)
  }

  const groupStyle = useAnimatedStyle(() => ({
    opacity: groupOpacity.value,
  }))

  return (
    <Animated.View style={groupStyle}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, gap: 8 }}
      >
        {replies.map((reply, index) => (
          <AnimatedReply
            key={reply.text}
            reply={reply}
            index={index}
            onPress={() => handlePress(reply, index)}
            isSelected={selectedIndex === index}
            isDimmed={selectedIndex !== null && selectedIndex !== index}
          />
        ))}
      </ScrollView>
    </Animated.View>
  )
}
