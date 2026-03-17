import React, { useEffect, useRef, useCallback, useState } from 'react'
import { View, Pressable, Text, FlatList, Keyboard, Platform } from 'react-native'
import Animated, { useSharedValue, useAnimatedStyle, withTiming, type SharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'expo-router'
import { useChatStore } from '@/store/chat-store'
import { ChatMessageItem } from './ChatMessageItem'
import { ChatInput, type ChatInputHandle } from './ChatInput'
import { ChatWelcome } from './ChatWelcome'
import { QuickReplies } from './QuickReplies'
import { TypingIndicator } from './TypingIndicator'
import { PlusPanel } from './PlusPanel'
import { VoiceOverlay } from './VoiceOverlay'
import type { ChatMessage } from '@/types/chat'

// Lazy-load keyboard-controller (native module, unavailable in Expo Go)
let useReanimatedKeyboardAnimation: (() => { height: SharedValue<number> }) | null = null
try {
  useReanimatedKeyboardAnimation =
    require('react-native-keyboard-controller').useReanimatedKeyboardAnimation
} catch {
  // Not available in Expo Go
}

const ANIM_DURATION = 250
const DEFAULT_KB_HEIGHT = 280

const WELCOME_PROMPTS: Record<string, string> = {
  find: '帮我找货',
  logistics: '查看我的物流',
  outfit: '帮我搭配',
  size: '尺码咨询',
}

type BottomPanel = 'none' | 'keyboard' | 'plus'

export function ChatPanel() {
  const {
    messages,
    isStreaming,
    streamingText,
    streamingContents,
    quickReplies,
    sendMessage,
    sendImage,
    cancelStream,
    handleQuickReply,
    confirmAction,
    cancelAction,
  } = useChatStore()
  const { t } = useTranslation()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const listRef = useRef<FlatList<ChatMessage>>(null)
  const chatInputRef = useRef<ChatInputHandle>(null)
  const hasTriggeredWelcome = useRef(false)

  // --- Unified bottom panel system ---
  const lastKeyboardHeight = useRef(DEFAULT_KB_HEIGHT)
  const activePanel = useRef<BottomPanel>('none')
  const [showPlusPanel, setShowPlusPanel] = useState(false)
  const bottomInset = insets.bottom

  // Voice state
  const [isRecording, setIsRecording] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)

  // Plus panel height (manually driven)
  const plusHeight = useSharedValue(0)

  // Frame-synced keyboard height from keyboard-controller (works with adjustNothing on Android)
  // Returns height: SharedValue going 0 → -keyboardHeight
  const kbAnim = useReanimatedKeyboardAnimation?.() ?? null
  // Fallback for Expo Go: a static shared value that stays 0
  const kbFallback = useSharedValue(0)
  const kbAnimHeight = kbAnim?.height ?? kbFallback

  // Track keyboard state via listeners (state + lastKeyboardHeight only)
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow'
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide'

    const showSub = Keyboard.addListener(showEvent, (e) => {
      lastKeyboardHeight.current = e.endCoordinates.height
      activePanel.current = 'keyboard'
      setShowPlusPanel(false)
      plusHeight.value = withTiming(0, { duration: ANIM_DURATION })
    })

    const hideSub = Keyboard.addListener(hideEvent, () => {
      if (activePanel.current === 'plus') return
      activePanel.current = 'none'
    })

    return () => {
      showSub.remove()
      hideSub.remove()
    }
  }, [])

  // Bottom spacer = max(keyboard height, plus panel height)
  // kbAnimHeight goes 0 → -keyboardHeight; parent has paddingBottom=insets.bottom, so subtract it
  const animatedBottomStyle = useAnimatedStyle(() => {
    const kbH = Math.max(0, -kbAnimHeight.value - bottomInset)
    return { height: Math.max(kbH, plusHeight.value) }
  })

  // --- Panel switching handlers ---
  const handlePlusPress = useCallback(() => {
    if (activePanel.current === 'plus') {
      // Plus → Keyboard: switch back to keyboard
      setShowPlusPanel(false)
      chatInputRef.current?.focusInput()
    } else {
      // Keyboard → Plus or None → Plus
      const targetHeight = Math.max(0, lastKeyboardHeight.current - bottomInset)
      activePanel.current = 'plus'
      setShowPlusPanel(true)
      plusHeight.value = targetHeight
      Keyboard.dismiss()
    }
  }, [bottomInset])

  const handleDismissPanel = useCallback(() => {
    if (activePanel.current === 'plus') {
      activePanel.current = 'none'
      setShowPlusPanel(false)
      plusHeight.value = withTiming(0, { duration: ANIM_DURATION })
    }
  }, [])

  const handleInputFocus = useCallback(() => {
    // When input gets focus while plus panel is shown,
    // keyboard animates in via kbAnimHeight. Reset plusHeight so Math.max transitions smoothly.
    if (activePanel.current === 'plus') {
      activePanel.current = 'keyboard'
      setShowPlusPanel(false)
      plusHeight.value = withTiming(0, { duration: ANIM_DURATION })
    }
  }, [])

  const handleImageSelected = useCallback((uri: string) => {
    sendImage(uri)
    activePanel.current = 'none'
    setShowPlusPanel(false)
    plusHeight.value = withTiming(0, { duration: ANIM_DURATION })
  }, [sendImage])

  // Auto-trigger personalized welcome after 1.5s
  useEffect(() => {
    if (messages.length === 0 && !hasTriggeredWelcome.current) {
      hasTriggeredWelcome.current = true
      const timer = setTimeout(() => {
        const welcomeMsg: ChatMessage = {
          id: 'welcome_ai',
          role: 'assistant',
          content: [{ type: 'text', text: t('chat.welcomePersonalized') }],
          timestamp: Date.now(),
        }
        useChatStore.setState((s) => ({ messages: [...s.messages, welcomeMsg] }))
        useChatStore.setState({
          quickReplies: [
            { text: '帮我比价', style: 'primary' as const },
            { text: '看看新款', style: 'secondary' as const },
            { text: '不用了', style: 'secondary' as const },
          ],
        })
      }, 1500)
      return () => clearTimeout(timer)
    }
  }, [messages.length, t])

  const handleProductPress = useCallback((productId: string) => {
    router.push(`/product/${productId}`)
  }, [router])

  const hasMessages = messages.length > 0
  const invertedMessages = [...messages].reverse()

  return (
    <View className="flex-1 bg-white">
      {/* Message list — tap to dismiss plus panel */}
      <Pressable style={{ flex: 1 }} onPress={handleDismissPanel}>
        {!hasMessages ? (
          <ChatWelcome onQuickAction={(key) => sendMessage(WELCOME_PROMPTS[key] ?? key)} />
        ) : (
          <View style={{ flex: 1 }}>
            <FlatList
              ref={listRef}
              data={invertedMessages}
              inverted
              renderItem={({ item }) => (
                <ChatMessageItem
                  message={item}
                  onProductPress={handleProductPress}
                  onActionConfirm={confirmAction}
                  onActionCancel={cancelAction}
                />
              )}
              keyExtractor={(item) => item.id}
              keyboardDismissMode="interactive"
              keyboardShouldPersistTaps="handled"
              ListHeaderComponent={
                <>
                  {isStreaming && (streamingText || streamingContents.length > 0) && (
                    <ChatMessageItem
                      message={{ id: 'streaming', role: 'assistant', content: [], timestamp: Date.now() }}
                      isStreaming
                      streamingText={streamingText}
                      streamingContents={streamingContents}
                      onProductPress={handleProductPress}
                      onActionConfirm={confirmAction}
                      onActionCancel={cancelAction}
                    />
                  )}
                  {isStreaming && !streamingText && streamingContents.length === 0 && (
                    <TypingIndicator />
                  )}
                  {quickReplies.length > 0 && (
                    <QuickReplies replies={quickReplies} onPress={handleQuickReply} />
                  )}
                </>
              }
            />
          </View>
        )}
      </Pressable>

      {/* Stop generating */}
      {isStreaming && (
        <View className="items-center py-1">
          <Pressable onPress={cancelStream} className="rounded-full px-4 py-1.5 border border-chat-border">
            <Text className="text-xs text-gray-500">{t('chat.stopGenerating')}</Text>
          </Pressable>
        </View>
      )}

      {/* Input bar */}
      <ChatInput
        ref={chatInputRef}
        onSend={sendMessage}
        onPlusPress={handlePlusPress}
        onCameraPress={handlePlusPress}
        onInputFocus={handleInputFocus}
        disabled={isStreaming}
        onVoiceResult={(text) => sendMessage(text)}
        onRecordingStateChange={(r, c) => { setIsRecording(r); setIsCancelling(c) }}
      />

      {/* Unified bottom panel container */}
      <Animated.View style={animatedBottomStyle} className="overflow-hidden bg-chat-ai">
        {showPlusPanel && (
          <PlusPanel onImageSelected={handleImageSelected} />
        )}
      </Animated.View>

      <VoiceOverlay isRecording={isRecording} isCancelling={isCancelling} />
    </View>
  )
}
