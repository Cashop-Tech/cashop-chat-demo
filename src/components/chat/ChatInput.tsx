import React, { useState, useCallback } from 'react'
import { View, TextInput, Pressable, Text, Keyboard } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

type Props = {
  onSend: (text: string) => void
  disabled?: boolean
}

export function ChatInput({ onSend, disabled = false }: Props) {
  const [text, setText] = useState('')
  const { t } = useTranslation()
  const insets = useSafeAreaInsets()

  const handleSend = useCallback(() => {
    const trimmed = text.trim()
    if (!trimmed || disabled) return
    onSend(trimmed)
    setText('')
    Keyboard.dismiss()
  }, [text, disabled, onSend])

  const canSend = text.trim().length > 0 && !disabled

  return (
    <View
      className="flex-row items-end gap-x-2 px-4 py-2 border-t border-chat-border bg-white"
      style={{ paddingBottom: Math.max(insets.bottom, 8) }}
    >
      <View className="flex-1 bg-gray-50 rounded-3xl px-4 py-2.5 min-h-[40px] max-h-[120px] justify-center">
        <TextInput
          className="text-sm leading-5 text-gray-900"
          placeholder={t('chat.inputPlaceholder')}
          placeholderTextColor="#9CA3AF"
          value={text}
          onChangeText={setText}
          multiline
          maxLength={500}
          editable={!disabled}
          returnKeyType="send"
          blurOnSubmit
          onSubmitEditing={handleSend}
        />
      </View>

      <Pressable
        onPress={handleSend}
        disabled={!canSend}
        className={`w-10 h-10 rounded-full items-center justify-center ${
          canSend ? 'bg-chat-user' : 'bg-gray-200'
        }`}
      >
        <Text className={`text-base ${canSend ? 'text-white' : 'text-gray-400'}`}>
          ➤
        </Text>
      </Pressable>
    </View>
  )
}
