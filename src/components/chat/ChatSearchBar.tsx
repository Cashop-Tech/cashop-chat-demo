import React, { useState, useCallback, useRef } from 'react'
import { View, TextInput, Pressable, Text, FlatList } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import { chatStorage } from '@/services/chat-storage'
import type { ChatMessage, ChatContent } from '@/types/chat'

type Props = {
  onClose: () => void
  onResultPress?: (messageId: string) => void
}

export function ChatSearchBar({ onClose, onResultPress }: Props) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<ChatMessage[]>([])
  const [searched, setSearched] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const doSearch = useCallback((text: string) => {
    if (timerRef.current) clearTimeout(timerRef.current)
    if (!text.trim()) {
      setResults([])
      setSearched(false)
      return
    }
    timerRef.current = setTimeout(async () => {
      const msgs = await chatStorage.searchMessages(text.trim(), 30)
      setResults(msgs)
      setSearched(true)
    }, 300)
  }, [])

  const handleChange = useCallback((text: string) => {
    setQuery(text)
    doSearch(text)
  }, [doSearch])

  const getTextPreview = (msg: ChatMessage): string => {
    const textBlocks = msg.content.filter(
      (c): c is Extract<ChatContent, { type: 'text' }> => c.type === 'text'
    )
    return textBlocks.map(b => b.text).join(' ').slice(0, 80)
  }

  return (
    <View className="flex-1 bg-white">
      {/* Search input */}
      <View className="flex-row items-center px-3 py-2 border-b border-gray-100 gap-x-2">
        <View className="flex-1 flex-row items-center bg-gray-100 rounded-lg px-3 py-2 gap-x-2">
          <Ionicons name="search" size={16} color="#9CA3AF" />
          <TextInput
            className="flex-1 text-sm text-gray-900"
            placeholder={t('chat.searchPlaceholder')}
            placeholderTextColor="#9CA3AF"
            value={query}
            onChangeText={handleChange}
            autoFocus
            returnKeyType="search"
          />
          {query.length > 0 && (
            <Pressable onPress={() => handleChange('')}>
              <Ionicons name="close-circle" size={16} color="#9CA3AF" />
            </Pressable>
          )}
        </View>
        <Pressable onPress={onClose} className="px-2">
          <Text className="text-sm text-blue-500">{t('action.cancel')}</Text>
        </Pressable>
      </View>

      {/* Results */}
      {searched && results.length === 0 ? (
        <View className="items-center pt-16">
          <Ionicons name="search-outline" size={40} color="#D1D5DB" />
          <Text className="text-sm text-gray-400 mt-2">{t('chat.noResults')}</Text>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => onResultPress?.(item.id)}
              className="px-4 py-3 border-b border-gray-50"
            >
              <Text className="text-xs text-gray-400 mb-1">
                {item.role === 'user' ? '我' : 'AI'} · {new Date(item.timestamp).toLocaleString([], {
                  month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
                })}
              </Text>
              <Text className="text-sm text-gray-800" numberOfLines={2}>
                {getTextPreview(item)}
              </Text>
            </Pressable>
          )}
        />
      )}
    </View>
  )
}
