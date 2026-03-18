import React from 'react'
import { View, Text, Pressable, Image } from 'react-native'
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated'
import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { formatPrice } from '@/utils/format'
import type { ChatContext, ProductContext } from '@/types/chat'

type Props = {
  context: ChatContext | null
  onClear: () => void
}

export function ContextBanner({ context, onClear }: Props) {
  const router = useRouter()
  const height = useSharedValue(0)

  React.useEffect(() => {
    height.value = withTiming(context?.source === 'product_detail' ? 56 : 0, { duration: 200 })
  }, [context])

  const animStyle = useAnimatedStyle(() => ({
    height: height.value,
    overflow: 'hidden' as const,
  }))

  if (!context || context.source !== 'product_detail') return null

  const product = context.data as ProductContext

  return (
    <Animated.View style={animStyle}>
      <Pressable
        onPress={() => router.push(`/product/${product.productId}`)}
        className="flex-row items-center mx-4 my-1 bg-gray-50 rounded-lg px-3 py-2 gap-x-2"
      >
        <Image
          source={{ uri: product.imageUrl }}
          className="w-8 h-8 rounded bg-gray-200"
        />
        <View className="flex-1">
          <Text className="text-xs text-gray-700" numberOfLines={1}>
            {product.productName}
          </Text>
          <Text className="text-xs font-medium text-gray-900">
            {formatPrice(product.price, 'CNY')}
          </Text>
        </View>
        <Pressable onPress={onClear} className="p-1">
          <Ionicons name="close-circle" size={16} color="#9CA3AF" />
        </Pressable>
      </Pressable>
    </Animated.View>
  )
}
