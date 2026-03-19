import React, { useState, useCallback, useRef, useEffect, useImperativeHandle, forwardRef } from 'react'
import { View, TextInput, Pressable, Text, Keyboard, Alert } from 'react-native'
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withTiming } from 'react-native-reanimated'
import { Ionicons } from '@expo/vector-icons'
import i18next from 'i18next'
import { useTranslation } from 'react-i18next'

// Lazy-load Haptics
let Haptics: typeof import('expo-haptics') | null = null
try {
  Haptics = require('expo-haptics')
} catch {
  // Not available
}

// Lazy-load Voice to avoid crash in Expo Go (native module not available)
let Voice: any = null
try {
  const mod = require('@react-native-voice/voice').default
  // Test if native module is truly available (setting a callback will throw if null)
  mod.onSpeechStart = () => {}
  mod.onSpeechStart = undefined
  Voice = mod
} catch {
  // Voice native module not available, voice features will be disabled
}

type Props = {
  onSend: (text: string) => void
  onPlusPress?: () => void
  onCameraPress?: () => void
  onInputFocus?: () => void
  onVoiceResult?: (text: string) => void
  onRecordingStateChange?: (recording: boolean, cancelling: boolean) => void
  disabled?: boolean
  contextHint?: string
}

export type ChatInputHandle = {
  focusInput: () => void
}

export const ChatInput = forwardRef<ChatInputHandle, Props>(function ChatInput({
  onSend,
  onPlusPress,
  onCameraPress,
  onInputFocus,
  onVoiceResult,
  onRecordingStateChange,
  disabled = false,
  contextHint,
}, ref) {
  const { t } = useTranslation()
  const [text, setText] = useState('')
  const [voiceMode, setVoiceMode] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)
  const inputRef = useRef<TextInput>(null)
  const touchStartY = useRef(0)
  const isCancellingRef = useRef(false)
  const sendLock = useRef(false)

  useImperativeHandle(ref, () => ({
    focusInput: () => inputRef.current?.focus(),
  }))

  const hasText = text.trim().length > 0

  // Send button animation
  const sendBtnScale = useSharedValue(0)
  const sendBtnOpacity = useSharedValue(0)

  useEffect(() => {
    if (hasText && !voiceMode) {
      sendBtnScale.value = withSpring(1, { damping: 15, stiffness: 300 })
      sendBtnOpacity.value = withTiming(1, { duration: 150 })
    } else {
      sendBtnScale.value = withTiming(0.8, { duration: 120 })
      sendBtnOpacity.value = withTiming(0, { duration: 120 })
    }
  }, [hasText, voiceMode])

  const sendBtnStyle = useAnimatedStyle(() => ({
    transform: [{ scale: sendBtnScale.value }],
    opacity: sendBtnOpacity.value,
  }))

  // Input height animation
  const inputHeight = useSharedValue(44)

  const handleContentSizeChange = useCallback((e: any) => {
    const h = Math.min(Math.max(e.nativeEvent.contentSize.height + 20, 44), 100)
    inputHeight.value = withTiming(h, { duration: 120 })
  }, [])

  const inputContainerStyle = useAnimatedStyle(() => ({
    minHeight: inputHeight.value,
    maxHeight: 100,
  }))

  const handleSend = useCallback(() => {
    const trimmed = text.trim()
    if (!trimmed || sendLock.current) return
    sendLock.current = true
    onSend(trimmed)
    setText('')
    setTimeout(() => { sendLock.current = false }, 300)
  }, [text, onSend])

  const switchToVoice = useCallback(() => {
    setVoiceMode(true)
    Keyboard.dismiss()
  }, [])

  const switchToText = useCallback(() => {
    setVoiceMode(false)
    onInputFocus?.()
    setTimeout(() => inputRef.current?.focus(), 100)
  }, [onInputFocus])

  useEffect(() => {
    if (!Voice) return
    Voice.onSpeechResults = (e: any) => {
      const result = e.value?.[0]
      if (result) {
        onVoiceResult?.(result)
      }
      setIsRecording(false)
      setIsCancelling(false)
    }
    Voice.onSpeechError = (_e: any) => {
      setIsRecording(false)
      setIsCancelling(false)
      Alert.alert(t('chat.voiceFailed'), t('chat.voiceRetry'))
    }
    return () => {
      try {
        Voice.removeAllListeners()
        Voice.destroy()
      } catch {}
    }
  }, [onVoiceResult, t])

  const startRecording = useCallback(async () => {
    if (!Voice) {
      Alert.alert(t('chat.voiceNeedsBuild'), t('chat.voiceNeedsBuildDesc'))
      return
    }
    try {
      setIsRecording(true)
      setIsCancelling(false)
      Haptics?.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
      const voiceLocaleMap: Record<string, string> = {
        zh: 'zh-CN', en: 'en-US', ja: 'ja-JP', de: 'de-DE',
        fr: 'fr-FR', it: 'it-IT', es: 'es-ES', tr: 'tr-TR',
      }
      const lang = (i18next.language || 'zh').slice(0, 2)
      await Voice.start(voiceLocaleMap[lang] ?? 'zh-CN')
    } catch (e) {
      console.warn('Voice start error:', e)
      setIsRecording(false)
    }
  }, [])

  const stopRecording = useCallback(async () => {
    if (!Voice) return
    try {
      if (isCancellingRef.current) {
        await Voice.cancel()
      } else {
        await Voice.stop()
      }
    } catch (e) {
      console.warn('Voice stop error:', e)
    }
    setIsRecording(false)
    setIsCancelling(false)
  }, [])

  // Sync isCancelling state to ref for stopRecording closure
  useEffect(() => { isCancellingRef.current = isCancelling }, [isCancelling])

  useEffect(() => {
    onRecordingStateChange?.(isRecording, isCancelling)
  }, [isRecording, isCancelling, onRecordingStateChange])

  return (
    <View className="px-4 py-2">
      {/* Doubao-style: white pill with subtle border */}
      <View
        className="flex-row items-center rounded-full border border-gray-200 bg-white px-2"
        style={{ minHeight: 44 }}
      >
        {/* Camera */}
        <Pressable
          testID="chat-camera-btn"
          onPress={onCameraPress}
          className="w-10 h-11 items-center justify-center"
        >
          <Ionicons name="camera-outline" size={24} color="#333333" />
        </Pressable>

        {/* Center: text input or hold-to-talk */}
        {voiceMode ? (
          <Pressable
            className={`flex-1 h-11 items-center justify-center ${
              isRecording ? 'opacity-60' : ''
            }`}
            onPressIn={(e) => {
              touchStartY.current = e.nativeEvent.pageY
              startRecording()
            }}
            onPressOut={() => stopRecording()}
            onTouchMove={(e) => {
              const dy = touchStartY.current - e.nativeEvent.pageY
              const wasCancelling = isCancellingRef.current
              const nowCancelling = dy > 50
              setIsCancelling(nowCancelling)
              if (nowCancelling && !wasCancelling) {
                Haptics?.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)
              } else if (!nowCancelling && wasCancelling) {
                Haptics?.impactAsync(Haptics.ImpactFeedbackStyle.Light)
              }
            }}
          >
            <Text className="text-[15px] text-gray-400">
              {isRecording
                ? isCancelling
                  ? t('chat.releaseToCancel')
                  : t('chat.releaseToSend')
                : t('chat.holdToTalk')}
            </Text>
          </Pressable>
        ) : (
          <Animated.View style={[{ flex: 1, justifyContent: 'center' }, inputContainerStyle]}>
            <TextInput
              ref={inputRef}
              testID="chat-text-input"
              className="text-[15px] leading-5 text-gray-900 py-2.5"
              placeholder={contextHint || t('chat.inputPlaceholder')}
              placeholderTextColor="#BCBCBC"
              value={text}
              onChangeText={setText}
              onFocus={onInputFocus}
              onContentSizeChange={handleContentSizeChange}
              multiline
              maxLength={500}
              editable={!disabled}
              submitBehavior="newline"
            />
          </Animated.View>
        )}

        {/* Send button (always mounted, animated) */}
        <Animated.View style={sendBtnStyle} pointerEvents={hasText && !voiceMode && !disabled ? 'auto' : 'none'}>
          <Pressable
            testID="chat-send-btn"
            onPress={handleSend}
            className="w-8 h-8 items-center justify-center rounded-full bg-chat-user"
          >
            <Ionicons name="arrow-up" size={18} color="#FFFFFF" />
          </Pressable>
        </Animated.View>

        {/* Voice + Plus (hidden when send visible) */}
        {(!hasText || voiceMode) && (
          <>
            <Pressable
              testID="chat-voice-toggle-btn"
              onPress={voiceMode ? switchToText : switchToVoice}
              className="w-10 h-11 items-center justify-center"
            >
              <Ionicons
                name={voiceMode ? 'keypad-outline' : 'radio-outline'}
                size={24}
                color="#333333"
              />
            </Pressable>
            <Pressable
              testID="chat-plus-btn"
              onPress={onPlusPress}
              className="w-10 h-11 items-center justify-center"
            >
              <Ionicons name="add-circle-outline" size={24} color="#333333" />
            </Pressable>
          </>
        )}
      </View>
    </View>
  )
})
