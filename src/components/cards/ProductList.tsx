import React from 'react'
import { ScrollView, View } from 'react-native'
import type { ProductCardData } from '@/types/chat'
import { ProductCard } from './ProductCard'

type Props = {
  products: ProductCardData[]
  onProductPress?: (productId: string) => void
}

export function ProductList({ products, onProductPress }: Props) {
  return (
    <View className="mt-2 w-full">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-x-2 px-1">
        {products.map((product) => (
          <ProductCard key={product.productId} product={product} onPress={onProductPress} compact />
        ))}
      </ScrollView>
    </View>
  )
}
