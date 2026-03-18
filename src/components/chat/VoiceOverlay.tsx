import React, { useEffect, useState } from 'react'
import { View, Text } from 'react-native'
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
} from 'react-native-reanimated'
import { useTranslation } from 'react-i18next'
import { Ionicons } from '@expo/vector-icons'

type Props = {
  isRecording: boolean
  isCancelling: boolean
}

export function VoiceOverlay({ isRecording, isCancelling }: Props) {
  const { t } = useTranslation()
  const opacity = useSharedValue(0)
  const scale = useSharedValue(0.8)
  const ringScale = useSharedValue(1)
  const ringOpacity = useSharedValue(0.4)

  useEffect(() => {
    if (isRecording) {
      opacity.value = withTiming(1, { duration: 200 })
      scale.value = withTiming(1, { duration: 200, easing: Easing.out(Easing.cubic) })
      ringScale.value = withRepeat(
        withSequence(
          withTiming(1.3, { duration: 800, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 800, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
      )
      ringOpacity.value = withRepeat(
        withSequence(
          withTiming(0.1, { duration: 800 }),
          withTiming(0.4, { duration: 800 }),
        ),
        -1,
      )
    } else {
      opacity.value = withTiming(0, { duration: 150 })
      scale.value = withTiming(0.8, { duration: 150 })
    }
  }, [isRecording])

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }))

  const boxStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }))

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale.value }],
    opacity: ringOpacity.value,
  }))

  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (isRecording) {
      setVisible(true)
    }
  }, [isRecording])

  // Hide after fade-out completes
  useEffect(() => {
    if (!isRecording && visible) {
      const timer = setTimeout(() => setVisible(false), 200)
      return () => clearTimeout(timer)
    }
  }, [isRecording, visible])

  if (!visible) return null

  return (
    <Animated.View
      className="absolute inset-0 items-center justify-center z-50"
      pointerEvents="none"
      style={overlayStyle}
    >
      <View className="items-center justify-center">
        <Animated.View
          className={`absolute w-48 h-48 rounded-2xl ${isCancelling ? 'bg-red-500' : 'bg-black'}`}
          style={pulseStyle}
        />
        <Animated.View
          className={`w-40 h-40 rounded-2xl items-center justify-center ${
            isCancelling ? 'bg-red-500/90' : 'bg-black/70'
          }`}
          style={boxStyle}
        >
          <Ionicons
            name={isCancelling ? 'close-circle' : 'mic'}
            size={48}
            color="white"
          />
          <Text className="text-white text-sm mt-3 font-medium">
            {isCancelling ? t('chat.releaseToCancel') : t('chat.recording')}
          </Text>
        </Animated.View>
      </View>
    </Animated.View>
  )
}
