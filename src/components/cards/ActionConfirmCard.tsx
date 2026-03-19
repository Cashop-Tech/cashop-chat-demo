import React, { useState } from 'react'
import { View, Text, Pressable } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import type { ActionConfirmData } from '@/types/chat'
import { formatPrice } from '@/utils/format'

type Props = {
  action: ActionConfirmData
  onConfirm?: (actionId: string) => void
  onCancel?: (actionId: string) => void
}

export function ActionConfirmCard({ action, onConfirm, onCancel }: Props) {
  const { t } = useTranslation()
  const [acted, setActed] = useState<'confirmed' | 'cancelled' | null>(null)

  const handleConfirm = () => {
    if (acted) return
    setActed('confirmed')
    onConfirm?.(action.actionId)
  }

  const handleCancel = () => {
    if (acted) return
    setActed('cancelled')
    onCancel?.(action.actionId)
  }

  return (
    <View className="mt-2 w-full bg-white rounded-xl border border-chat-border p-4">
      <Text className="text-sm font-semibold text-gray-900 mb-2">{t('action.confirmAddToCart')}</Text>
      <View className="gap-y-1 mb-3">
        <Text className="text-sm text-gray-700">{action.productName}</Text>
        {action.skuInfo && <Text className="text-xs text-gray-400">{action.skuInfo}</Text>}
        <View className="flex-row items-center gap-x-2">
          <Text className="text-base font-bold text-gray-900">{formatPrice(action.price)}</Text>
          <Text className="text-xs text-gray-400">x{action.qty}</Text>
        </View>
      </View>
      {acted ? (
        <View className="flex-row items-center justify-center py-2.5 gap-x-1">
          <Ionicons
            name={acted === 'confirmed' ? 'checkmark-circle' : 'close-circle'}
            size={16}
            color={acted === 'confirmed' ? '#22C55E' : '#9CA3AF'}
          />
          <Text className={`text-sm font-medium ${acted === 'confirmed' ? 'text-chat-success' : 'text-gray-400'}`}>
            {acted === 'confirmed' ? t('action.addedToCart') : t('action.cancel')}
          </Text>
        </View>
      ) : (
        <View className="flex-row gap-x-3">
          <Pressable testID="action-confirm-btn" onPress={handleConfirm} className="flex-1 bg-chat-user rounded-lg py-2.5 items-center">
            <Text className="text-white font-medium text-sm">{t('action.confirm')}</Text>
          </Pressable>
          <Pressable testID="action-cancel-btn" onPress={handleCancel} className="flex-1 border border-chat-border rounded-lg py-2.5 items-center">
            <Text className="text-gray-600 font-medium text-sm">{t('action.cancel')}</Text>
          </Pressable>
        </View>
      )}
    </View>
  )
}
