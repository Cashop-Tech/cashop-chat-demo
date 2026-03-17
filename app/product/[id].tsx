import React, { useState, useMemo } from 'react'
import { View, Text, Pressable, Image, ScrollView } from 'react-native'
import { useLocalSearchParams, useRouter, Stack } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import { mockProducts } from '@/mock/data'
import { formatPrice } from '@/utils/format'
import { ChatBottomSheet } from '@/components/chat/ChatBottomSheet'
import { useChatStore } from '@/store/chat-store'
import type { ChatContext } from '@/types/chat'

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { t } = useTranslation()
  const [showChat, setShowChat] = useState(false)
  const setContext = useChatStore((s) => s.setContext)

  const product = useMemo(
    () => mockProducts.find((p) => p.productId === id) ?? mockProducts[0],
    [id],
  )

  const handleAskAI = () => {
    const context: ChatContext = {
      source: 'product_detail',
      data: {
        productId: product.productId,
        productName: product.productName,
        price: product.estimatedTotalPrice,
        imageUrl: product.imageUrl,
      },
      userRole: 'Consumer',
    }
    setContext(context)
    setShowChat(true)
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: '' }} />
      <View className="flex-1 bg-white">
        <ScrollView className="flex-1">
          {/* Product image */}
          <Image
            source={{ uri: product.imageUrl }}
            className="w-full aspect-square bg-gray-100"
            resizeMode="cover"
          />

          <View className="px-4 py-4">
            {/* Name */}
            <Text className="text-lg font-semibold text-gray-900 mb-2">
              {product.productName}
            </Text>

            {/* Price */}
            <View className="flex-row items-baseline gap-x-2 mb-3">
              <Text className="text-2xl font-bold text-gray-900">
                {t('product.estimatedPrice')} {formatPrice(product.estimatedTotalPrice, product.displayCurrency)}
              </Text>
              <Text className="text-sm text-gray-400 line-through">
                {formatPrice(product.originalPrice, product.originalCurrency)}
              </Text>
            </View>

            {/* Info tags */}
            <View className="flex-row flex-wrap gap-x-2 gap-y-2 mb-4">
              <View className="bg-chat-success/10 rounded-full px-3 py-1">
                <Text className="text-xs text-chat-success">{product.authenticity}</Text>
              </View>
              <View className="bg-chat-info/10 rounded-full px-3 py-1">
                <Text className="text-xs text-chat-info"><Ionicons name="cube-outline" size={12} color="#3B82F6" /> {product.estimatedDeliveryDays} {t('product.estimatedDelivery')}</Text>
              </View>
              {product.sourcingChannel && (
                <View className="bg-gray-100 rounded-full px-3 py-1">
                  <Text className="text-xs text-gray-600">{product.sourcingChannel}</Text>
                </View>
              )}
            </View>

            {/* Recommend reason */}
            {product.recommendReason && (
              <View className="bg-yellow-50 rounded-xl px-4 py-3 mb-4">
                <View className="flex-row items-center gap-x-1"><Ionicons name="bulb-outline" size={14} color="#854D0E" /><Text className="text-sm text-yellow-800">{product.recommendReason}</Text></View>
              </View>
            )}
          </View>
        </ScrollView>

        {/* Bottom bar */}
        <View className="flex-row gap-x-3 px-4 py-3 border-t border-chat-border">
          <Pressable className="flex-1 bg-chat-user rounded-xl py-3 items-center">
            <Text className="text-white font-semibold">{t('product.addToCart')}</Text>
          </Pressable>
          <Pressable
            onPress={handleAskAI}
            className="flex-1 bg-white border border-chat-user rounded-xl py-3 items-center flex-row justify-center gap-x-1"
          >
            <Ionicons name="chatbubble-ellipses-outline" size={18} color="#000" />
            <Text className="text-chat-user font-semibold">{t('product.askAI')}</Text>
          </Pressable>
        </View>

        {/* Chat Bottom Sheet */}
        <ChatBottomSheet
          visible={showChat}
          onClose={() => setShowChat(false)}
          product={product}
        />
      </View>
    </>
  )
}
