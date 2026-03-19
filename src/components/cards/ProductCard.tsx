import React from 'react'
import { View, Text, Image, Pressable } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import type { ProductCardData } from '@/types/chat'
import { formatPrice } from '@/utils/format'

type Props = {
  product: ProductCardData
  onPress?: (productId: string) => void
  onAddToCart?: (productId: string) => void
  compact?: boolean
}

const STOCK_COLORS = {
  in_stock: 'text-chat-success',
  low_stock: 'text-chat-warning',
  pre_order: 'text-chat-info',
  out_of_stock: 'text-gray-400',
}

export function ProductCard({ product, onPress, onAddToCart, compact = false }: Props) {
  const { t } = useTranslation()
  const STOCK_I18N: Record<string, string> = {
    in_stock: 'product.inStock',
    low_stock: 'product.lowStock',
    pre_order: 'product.preOrder',
    out_of_stock: 'product.outOfStock',
  }

  if (compact) {
    return (
      <Pressable onPress={() => onPress?.(product.productId)} className="w-[160px] bg-white rounded-xl border border-chat-border p-2">
        <Image source={{ uri: product.imageUrl }} className="w-full aspect-square rounded-lg bg-gray-100 mb-2" />
        <Text className="text-xs text-gray-900 font-medium" numberOfLines={2}>{product.productName}</Text>
        <Text className="text-sm font-bold text-gray-900 mt-1">{formatPrice(product.estimatedTotalPrice, product.displayCurrency)}</Text>
        <Text className="text-xs text-gray-400 line-through">{formatPrice(product.originalPrice, product.originalCurrency)}</Text>
      </Pressable>
    )
  }

  return (
    <Pressable testID={`product-card-${product.productId}`} onPress={() => onPress?.(product.productId)} className="mt-2 w-full bg-white rounded-xl border border-chat-border p-3">
      <View className="flex-row gap-x-3">
        <Image source={{ uri: product.imageUrl }} className="w-20 h-20 rounded-lg bg-gray-100" />
        <View className="flex-1">
          <Text className="text-sm font-medium text-gray-900" numberOfLines={2}>{product.productName}</Text>
          <View className="flex-row items-baseline gap-x-2 mt-1">
            <Text className="text-base font-bold text-gray-900">
              {t('product.estimatedPrice')} {formatPrice(product.estimatedTotalPrice, product.displayCurrency)}
            </Text>
            <Text className="text-xs text-gray-400 line-through">{formatPrice(product.originalPrice, product.originalCurrency)}</Text>
          </View>
          <View className="flex-row items-center gap-x-2 mt-1">
            <Text className={`text-xs ${STOCK_COLORS[product.stockStatus]}`}>{t(STOCK_I18N[product.stockStatus] ?? product.stockStatus)}</Text>
            <View className="flex-row items-center gap-x-0.5"><Ionicons name="cube-outline" size={12} color="#9CA3AF" /><Text className="text-xs text-gray-400"> {t('product.deliveryDays', { days: product.estimatedDeliveryDays })}</Text></View>
          </View>
        </View>
      </View>
      {product.recommendReason && (
        <View className="bg-yellow-50 rounded-lg px-3 py-1.5 mt-2">
          <View className="flex-row items-center gap-x-1"><Ionicons name="bulb-outline" size={12} color="#854D0E" /><Text className="text-xs text-yellow-800">{product.recommendReason}</Text></View>
        </View>
      )}
      <View className="flex-row gap-x-2 mt-2">
        <Pressable
          testID={`add-to-cart-btn-${product.productId}`}
          onPress={() => onAddToCart?.(product.productId)}
          className="flex-1 bg-chat-user rounded-lg py-2 items-center"
        >
          <Text className="text-white text-xs font-medium">{t('product.addToCart')}</Text>
        </Pressable>
        <Pressable
          onPress={() => onPress?.(product.productId)}
          className="flex-1 border border-chat-border rounded-lg py-2 items-center"
        >
          <Text className="text-gray-700 text-xs font-medium">{t('product.viewDetail')}</Text>
        </Pressable>
      </View>
    </Pressable>
  )
}
