import React, { useState, useEffect } from 'react'
import { View, Pressable, Text } from 'react-native'
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, withDelay, Easing,
} from 'react-native-reanimated'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'

type Props = {
  messageId: string
  onFeedback?: (messageId: string, feedback: 'positive' | 'negative', reason?: string) => void
}

const NEGATIVE_REASONS = [
  'inaccurate',
  'wrongPrice',
  'misunderstood',
  'other',
] as const

const REASON_HEIGHT = 32
const REASON_GAP = 4

export function FeedbackButtons({ messageId, onFeedback }: Props) {
  const [state, setState] = useState<'idle' | 'positive' | 'negative' | 'expanded'>('idle')
  const { t } = useTranslation()

  const expandHeight = useSharedValue(0)
  const expandOpacity = useSharedValue(0)

  useEffect(() => {
    if (state === 'expanded') {
      const totalHeight = NEGATIVE_REASONS.length * REASON_HEIGHT + (NEGATIVE_REASONS.length - 1) * REASON_GAP + 8
      expandHeight.value = withTiming(totalHeight, { duration: 200, easing: Easing.out(Easing.cubic) })
      expandOpacity.value = withTiming(1, { duration: 200 })
    } else if (state === 'negative') {
      expandHeight.value = withTiming(0, { duration: 150 })
      expandOpacity.value = withTiming(0, { duration: 150 })
    }
  }, [state])

  const expandStyle = useAnimatedStyle(() => ({
    height: expandHeight.value,
    opacity: expandOpacity.value,
    overflow: 'hidden' as const,
  }))

  if (state === 'positive') {
    return (
      <View className="flex-row items-center gap-x-1 mt-1">
        <Ionicons name="thumbs-up" size={12} color="#22C55E" />
        <Text className="text-xs text-chat-success">{t('chat.feedback.helpful')}</Text>
      </View>
    )
  }

  if (state === 'negative') {
    return (
      <View className="flex-row items-center gap-x-1 mt-1">
        <Ionicons name="thumbs-down" size={12} color="#9CA3AF" />
        <Text className="text-xs text-gray-400">{t('chat.feedback.notHelpful')}</Text>
      </View>
    )
  }

  if (state === 'expanded') {
    return (
      <Animated.View testID="feedback-reason-modal" style={[{ marginTop: 8, gap: 4 }, expandStyle]}>
        {NEGATIVE_REASONS.map((reason, index) => (
          <Animated.View
            key={reason}
            style={{
              opacity: withDelay(index * 50, withTiming(1, { duration: 150 })),
            }}
          >
            <Pressable
              onPress={() => {
                onFeedback?.(messageId, 'negative', reason)
                setState('negative')
              }}
              className="bg-gray-50 rounded-lg px-3 py-1.5"
            >
              <Text className="text-xs text-gray-600">
                {t(`chat.feedback.reasons.${reason}`)}
              </Text>
            </Pressable>
          </Animated.View>
        ))}
      </Animated.View>
    )
  }

  return (
    <View className="flex-row items-center gap-x-3 mt-1">
      <Pressable
        testID="feedback-like-btn"
        onPress={() => {
          onFeedback?.(messageId, 'positive')
          setState('positive')
        }}
      >
        <Ionicons name="thumbs-up-outline" size={14} color="#D1D5DB" />
      </Pressable>
      <Pressable testID="feedback-dislike-btn" onPress={() => setState('expanded')}>
        <Ionicons name="thumbs-down-outline" size={14} color="#D1D5DB" />
      </Pressable>
    </View>
  )
}
