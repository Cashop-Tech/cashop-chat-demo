import React from 'react'
import { Pressable, Text, View } from 'react-native'
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated'
import { Ionicons } from '@expo/vector-icons'

type Props = {
  visible: boolean
  unreadCount: number
  onPress: () => void
}

export function ScrollToBottomButton({ visible, unreadCount, onPress }: Props) {
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: withSpring(visible ? 1 : 0, { damping: 20, stiffness: 300 }),
    transform: [{ scale: withSpring(visible ? 1 : 0.5, { damping: 20, stiffness: 300 }) }],
  }))

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          right: 16,
          bottom: 8,
          zIndex: 10,
        },
        animatedStyle,
      ]}
      pointerEvents={visible ? 'auto' : 'none'}
    >
      <Pressable
        testID="scroll-to-bottom-btn"
        onPress={onPress}
        style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: '#fff',
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.12,
          shadowRadius: 6,
          elevation: 4,
        }}
      >
        <Ionicons name="chevron-down" size={20} color="#374151" />
        {unreadCount > 0 && (
          <View
            testID="unread-count-badge"
            style={{
              position: 'absolute',
              top: -4,
              right: -4,
              backgroundColor: '#EF4444',
              borderRadius: 10,
              minWidth: 18,
              height: 18,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: 4,
            }}
          >
            <Text style={{ color: '#fff', fontSize: 10, fontWeight: '600' }}>
              {unreadCount > 99 ? '99+' : unreadCount}
            </Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  )
}
