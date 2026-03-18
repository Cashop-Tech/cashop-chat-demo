import React, { useState } from 'react'
import { Image, Pressable, Modal, View, ActivityIndicator } from 'react-native'
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated'
import { Ionicons } from '@expo/vector-icons'

type Props = {
  uri: string
  status?: 'sending' | 'sent' | 'failed'
  onRetry?: () => void
}

export function ImageBubble({ uri, status, onRetry }: Props) {
  const [preview, setPreview] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const imageOpacity = useSharedValue(0)

  const imageStyle = useAnimatedStyle(() => ({
    opacity: imageOpacity.value,
  }))

  const handleLoad = () => {
    setLoaded(true)
    imageOpacity.value = withTiming(1, { duration: 300 })
  }

  return (
    <>
      <Pressable onPress={() => status !== 'sending' && setPreview(true)} className="mt-1">
        <View className="w-[180px] h-[180px] rounded-xl bg-gray-100 overflow-hidden">
          {!loaded && (
            <View className="absolute inset-0 items-center justify-center">
              <ActivityIndicator size="small" color="#D1D5DB" />
            </View>
          )}
          <Animated.Image
            source={{ uri }}
            style={[{ width: 180, height: 180 }, imageStyle]}
            resizeMode="cover"
            onLoad={handleLoad}
          />
          {status === 'sending' && (
            <View className="absolute inset-0 bg-black/20 items-center justify-center">
              <ActivityIndicator size="small" color="#FFFFFF" />
            </View>
          )}
          {status === 'failed' && (
            <Pressable
              onPress={onRetry}
              className="absolute inset-0 bg-black/30 items-center justify-center"
            >
              <Ionicons name="alert-circle" size={28} color="#EF4444" />
            </Pressable>
          )}
        </View>
      </Pressable>
      <Modal visible={preview} transparent animationType="fade">
        <Pressable
          onPress={() => setPreview(false)}
          className="flex-1 bg-black/90 items-center justify-center"
        >
          <Image
            source={{ uri }}
            className="w-full aspect-square"
            resizeMode="contain"
          />
        </Pressable>
      </Modal>
    </>
  )
}
