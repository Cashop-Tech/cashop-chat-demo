import React, { useEffect } from 'react'
import { View } from 'react-native'
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withDelay,
} from 'react-native-reanimated'

export function TypingIndicator() {
  const dot1 = useSharedValue(0.3)
  const dot2 = useSharedValue(0.3)
  const dot3 = useSharedValue(0.3)

  useEffect(() => {
    dot1.value = withRepeat(withTiming(1, { duration: 600 }), -1, true)
    dot2.value = withDelay(200, withRepeat(withTiming(1, { duration: 600 }), -1, true))
    dot3.value = withDelay(400, withRepeat(withTiming(1, { duration: 600 }), -1, true))
  }, [dot1, dot2, dot3])

  const style1 = useAnimatedStyle(() => ({ opacity: dot1.value, transform: [{ scale: 0.8 + dot1.value * 0.4 }] }))
  const style2 = useAnimatedStyle(() => ({ opacity: dot2.value, transform: [{ scale: 0.8 + dot2.value * 0.4 }] }))
  const style3 = useAnimatedStyle(() => ({ opacity: dot3.value, transform: [{ scale: 0.8 + dot3.value * 0.4 }] }))

  return (
    <View testID="typing-indicator" className="flex-row items-center gap-x-1.5 px-4 py-3">
      <View className="bg-chat-ai rounded-2xl rounded-bl-sm px-4 py-3 flex-row items-center gap-x-1">
        <Animated.View style={style1} className="w-2 h-2 rounded-full bg-gray-400" />
        <Animated.View style={style2} className="w-2 h-2 rounded-full bg-gray-400" />
        <Animated.View style={style3} className="w-2 h-2 rounded-full bg-gray-400" />
      </View>
    </View>
  )
}
