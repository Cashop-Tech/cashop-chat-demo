import React, { useState, useCallback, useRef } from 'react'
import { View, TextInput, Pressable, Text, Keyboard } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

type Props = {
  onSend: (text: string) => void
  onPlusPress?: () => void
  onVoiceResult?: (text: string) => void
  onRecordingStateChange?: (recording: boolean, cancelling: boolean) => void
  disabled?: boolean
}

export function ChatInput({
  onSend,
  onPlusPress,
  onVoiceResult: _onVoiceResult,
  onRecordingStateChange: _onRecordingStateChange,
  disabled = false,
}: Props) {
  const [text, setText] = useState('')
  const [voiceMode, setVoiceMode] = useState(false)
  const insets = useSafeAreaInsets()
  const inputRef = useRef<TextInput>(null)

  const hasText = text.trim().length > 0

  const handleSend = useCallback(() => {
    const trimmed = text.trim()
    if (!trimmed || disabled) return
    onSend(trimmed)
    setText('')
    // WeChat keeps focus after send — do not dismiss keyboard
  }, [text, disabled, onSend])

  const switchToVoice = useCallback(() => {
    setVoiceMode(true)
    Keyboard.dismiss()
  }, [])

  const switchToText = useCallback(() => {
    setVoiceMode(false)
    // Focus input after switching back
    setTimeout(() => inputRef.current?.focus(), 100)
  }, [])

  return (
    <View
      className="flex-row items-end gap-x-2 px-3 py-2 border-t border-chat-border bg-chat-ai"
      style={{ paddingBottom: Math.max(insets.bottom, 8) }}
    >
      {/* Left: voice/keyboard toggle */}
      <Pressable
        onPress={voiceMode ? switchToText : switchToVoice}
        className="w-10 h-9 items-center justify-center"
      >
        <Ionicons
          name={voiceMode ? 'keypad-outline' : 'mic-outline'}
          size={24}
          color="#555555"
        />
      </Pressable>

      {/* Center: text input or hold-to-talk */}
      {voiceMode ? (
        <Pressable className="flex-1 bg-white rounded-lg min-h-[36px] items-center justify-center border border-chat-border">
          <Text className="text-sm text-gray-700 font-medium">按住 说话</Text>
        </Pressable>
      ) : (
        <View className="flex-1 bg-white rounded-lg px-3 py-2 min-h-[36px] max-h-[100px] justify-center border border-chat-border">
          <TextInput
            ref={inputRef}
            className="text-sm leading-5 text-gray-900 p-0"
            placeholder="输入消息..."
            placeholderTextColor="#9CA3AF"
            value={text}
            onChangeText={setText}
            multiline
            maxLength={500}
            editable={!disabled}
            blurOnSubmit={false}
          />
        </View>
      )}

      {/* Right: send or + */}
      {!voiceMode && hasText ? (
        <Pressable
          onPress={handleSend}
          disabled={disabled}
          className="h-9 rounded px-3 items-center justify-center bg-chat-success"
        >
          <Text className="text-sm text-white font-medium">发送</Text>
        </Pressable>
      ) : (
        <Pressable
          onPress={onPlusPress}
          className="w-10 h-9 items-center justify-center"
        >
          <Ionicons name="add-circle-outline" size={26} color="#555555" />
        </Pressable>
      )}
    </View>
  )
}
