import React, { useState, useCallback, useRef, useEffect } from 'react'
import { View, TextInput, Pressable, Text, Keyboard, Alert } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import Voice from '@react-native-voice/voice'
import type { SpeechResultsEvent, SpeechErrorEvent } from '@react-native-voice/voice'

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
  onVoiceResult,
  onRecordingStateChange,
  disabled = false,
}: Props) {
  const { t } = useTranslation()
  const [text, setText] = useState('')
  const [voiceMode, setVoiceMode] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)
  const insets = useSafeAreaInsets()
  const inputRef = useRef<TextInput>(null)
  const touchStartY = useRef(0)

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

  useEffect(() => {
    const onResults = (e: SpeechResultsEvent) => {
      const result = e.value?.[0]
      if (result) {
        onVoiceResult?.(result)
      }
      setIsRecording(false)
      setIsCancelling(false)
    }
    const onError = (e: SpeechErrorEvent) => {
      console.warn('Voice error:', e.error)
      setIsRecording(false)
      setIsCancelling(false)
      Alert.alert(t('chat.voiceFailed'), t('chat.voiceRetry'))
    }
    Voice.onSpeechResults = onResults
    Voice.onSpeechError = onError
    return () => {
      Voice.destroy().then(Voice.removeAllListeners)
    }
  }, [onVoiceResult])

  const startRecording = useCallback(async () => {
    try {
      setIsRecording(true)
      setIsCancelling(false)
      await Voice.start('zh-CN')
    } catch (e) {
      console.warn('Voice start error:', e)
      setIsRecording(false)
    }
  }, [])

  const stopRecording = useCallback(async () => {
    try {
      if (isCancelling) {
        await Voice.cancel()
        setIsRecording(false)
        setIsCancelling(false)
      } else {
        await Voice.stop()
      }
    } catch (e) {
      console.warn('Voice stop error:', e)
      setIsRecording(false)
      setIsCancelling(false)
    }
  }, [isCancelling])

  useEffect(() => {
    onRecordingStateChange?.(isRecording, isCancelling)
  }, [isRecording, isCancelling, onRecordingStateChange])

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
        <Pressable
          className={`flex-1 rounded-lg h-[36px] items-center justify-center border ${
            isRecording
              ? 'bg-gray-200 border-gray-300'
              : 'bg-white border-gray-200 active:bg-gray-100'
          }`}
          onPressIn={(e) => {
            touchStartY.current = e.nativeEvent.pageY
            startRecording()
          }}
          onPressOut={() => stopRecording()}
          onTouchMove={(e) => {
            const dy = touchStartY.current - e.nativeEvent.pageY
            setIsCancelling(dy > 50)
          }}
        >
          <Text className="text-sm text-gray-700 font-medium">
            {isRecording ? (isCancelling ? t('chat.releaseToCancel') : t('chat.releaseToSend')) : t('chat.holdToTalk')}
          </Text>
        </Pressable>
      ) : (
        <View className="flex-1 bg-white rounded-lg px-3 py-2 min-h-[36px] max-h-[100px] justify-center border border-chat-border">
          <TextInput
            ref={inputRef}
            className="text-sm leading-5 text-gray-900 p-0"
            placeholder={t('chat.inputPlaceholder')}
            placeholderTextColor="#9CA3AF"
            value={text}
            onChangeText={setText}
            multiline
            maxLength={500}
            editable={!disabled}
            submitBehavior="newline"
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
          <Text className="text-sm text-white font-medium">{t('chat.send')}</Text>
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
