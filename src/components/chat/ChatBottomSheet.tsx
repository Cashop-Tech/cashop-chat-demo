import React, { useRef, useCallback, useMemo, useEffect } from 'react'
import { View, Text, Pressable, Image } from 'react-native'
import BottomSheet, { BottomSheetView } from '@gorhom/bottom-sheet'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import { useChatStore } from '@/store/chat-store'
import { ChatInput } from './ChatInput'
import { QuickReplies } from './QuickReplies'
import { formatPrice } from '@/utils/format'
import type { ProductCardData, QuickReply } from '@/types/chat'

type Props = {
  visible: boolean
  onClose: () => void
  product: ProductCardData
}

export function ChatBottomSheet({ visible, onClose, product }: Props) {
  const bottomSheetRef = useRef<BottomSheet>(null)
  const snapPoints = useMemo(() => ['40%', '85%'], [])
  const { t } = useTranslation()
  const router = useRouter()
  const sendMessage = useChatStore(s => s.sendMessage)
  const isStreaming = useChatStore(s => s.isStreaming)
  const streamingText = useChatStore(s => {
    const msg = s.messages.find(m => m.status === 'streaming')
    if (!msg) return ''
    const textBlock = msg.content.find(c => c.type === 'text')
    return textBlock && textBlock.type === 'text' ? textBlock.text : ''
  })

  useEffect(() => {
    if (visible) {
      bottomSheetRef.current?.snapToIndex(0)
    } else {
      bottomSheetRef.current?.close()
    }
  }, [visible])

  const handleExpandFull = useCallback(() => {
    onClose()
    router.push('/(tabs)/chat')
  }, [onClose, router])

  const contextQuickReplies: QuickReply[] = useMemo(() => [
    { text: t('size.title'), style: 'secondary', action: `${t('chatSheet.sizeAction')} ${product.productName}` },
    { text: t('chatSheet.comparePrice'), style: 'secondary', action: `${t('chatSheet.comparePriceAction')} ${product.productName}` },
    { text: t('chatSheet.bundleDeal'), style: 'secondary', action: t('chatSheet.bundleDealAction') },
  ], [product.productName, t])

  const handleSend = useCallback((text: string) => {
    sendMessage(text)
  }, [sendMessage])

  const handleQuickReply = useCallback((reply: QuickReply) => {
    sendMessage(reply.action ?? reply.text)
  }, [sendMessage])

  if (!visible) return null

  return (
    <BottomSheet
      ref={bottomSheetRef}
      index={0}
      snapPoints={snapPoints}
      enablePanDownToClose
      onClose={onClose}
      backgroundStyle={{ borderTopLeftRadius: 20, borderTopRightRadius: 20 }}
      handleIndicatorStyle={{ backgroundColor: '#D1D5DB', width: 40 }}
    >
      <BottomSheetView style={{ flex: 1 }}>
        {/* Header */}
        <View className="flex-row items-center justify-between px-4 pb-2">
          <View className="flex-row items-center gap-x-2">
            <Ionicons name="chatbubble-ellipses" size={18} color="#000" />
            <Text className="text-sm font-semibold text-gray-900">{t('chatSheet.aiAssistant')}</Text>
          </View>
          <Pressable onPress={handleExpandFull}>
            <Text className="text-xs text-chat-info">{t('chatSheet.expandFull')}</Text>
          </Pressable>
        </View>

        {/* Context card */}
        <View className="mx-4 mb-3 flex-row items-center gap-x-3 bg-gray-50 rounded-xl p-3">
          <Image
            source={{ uri: product.imageUrl }}
            className="w-12 h-12 rounded-lg bg-gray-200"
          />
          <View className="flex-1">
            <Text className="text-sm font-medium text-gray-900" numberOfLines={1}>
              {product.productName}
            </Text>
            <Text className="text-sm font-bold text-gray-900">
              {formatPrice(product.estimatedTotalPrice, product.displayCurrency)}
            </Text>
          </View>
        </View>

        {/* Quick actions */}
        <QuickReplies replies={contextQuickReplies} onPress={handleQuickReply} />

        {/* Streaming preview */}
        {isStreaming && streamingText && (
          <View className="mx-4 my-2 bg-chat-ai rounded-2xl px-4 py-3">
            <Text className="text-sm text-gray-900">{streamingText}▊</Text>
          </View>
        )}

        {/* Spacer */}
        <View className="flex-1" />

        {/* Input */}
        <ChatInput onSend={handleSend} disabled={isStreaming} />
      </BottomSheetView>
    </BottomSheet>
  )
}
