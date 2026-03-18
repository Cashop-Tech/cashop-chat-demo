import React, { useState, useEffect } from 'react'
import { View, Text, AppState } from 'react-native'
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'

export function NetworkBanner() {
  const { t } = useTranslation()
  const [isOffline, setIsOffline] = useState(false)
  const height = useSharedValue(0)

  useEffect(() => {
    let mounted = true

    const checkNetwork = async () => {
      try {
        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), 5000)
        await fetch('https://clients3.google.com/generate_204', {
          method: 'HEAD',
          signal: controller.signal,
        })
        clearTimeout(timeout)
        if (mounted) setIsOffline(false)
      } catch {
        if (mounted) setIsOffline(true)
      }
    }

    checkNetwork()

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') checkNetwork()
    })

    const interval = setInterval(checkNetwork, 30000)

    return () => {
      mounted = false
      sub.remove()
      clearInterval(interval)
    }
  }, [])

  useEffect(() => {
    height.value = withTiming(isOffline ? 36 : 0, { duration: 200 })
  }, [isOffline])

  const animStyle = useAnimatedStyle(() => ({
    height: height.value,
    overflow: 'hidden' as const,
  }))

  return (
    <Animated.View style={animStyle}>
      <View className="flex-row items-center justify-center gap-x-1 bg-red-500 py-2">
        <Ionicons name="cloud-offline-outline" size={14} color="#FFFFFF" />
        <Text className="text-xs text-white font-medium">{t('chat.networkOffline')}</Text>
      </View>
    </Animated.View>
  )
}
