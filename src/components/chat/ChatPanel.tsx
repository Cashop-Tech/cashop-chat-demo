import React, { useEffect, useRef, useCallback, useState } from 'react'
import { View, Pressable, Text, FlatList, Keyboard, Platform } from 'react-native'
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'expo-router'
import { useChatStore } from '@/store/chat-store'
import { ChatMessageItem } from './ChatMessageItem'
import { ChatInput } from './ChatInput'
import { ChatWelcome } from './ChatWelcome'
import { QuickReplies } from './QuickReplies'
import { TypingIndicator } from './TypingIndicator'
import { PlusPanel } from './PlusPanel'
import { VoiceOverlay } from './VoiceOverlay'
import type { ChatMessage } from '@/types/chat'

const TAB_BAR_HEIGHT = 49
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
  const hasTriggeredWelcome = useRef(false)

  // --- Unified bottom panel system ---
  const bottomHeight = useSharedValue(0)
  const lastKeyboardHeight = useRef(DEFAULT_KB_HEIGHT)
  const activePanel = useRef<BottomPanel>('none')
  const [showPlusPanel, setShowPlusPanel] = useState(false)
  const tabBarTotal = TAB_BAR_HEIGHT + insets.bottom

  // Voice state
  const [isRecording, setIsRecording] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)

  // Keyboard listeners
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow'
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide'

    const showSub = Keyboard.addListener(showEvent, (e) => {
      const rawHeight = e.endCoordinates.height
      lastKeyboardHeight.current = rawHeight
      const adjusted = Math.max(0, rawHeight - tabBarTotal)
      activePanel.current = 'keyboard'
      setShowPlusPanel(false)
      bottomHeight.value = withTiming(adjusted, { duration: ANIM_DURATION })
    })

    const hideSub = Keyboard.addListener(hideEvent, () => {
      // If switching to plus panel, skip collapsing
      if (activePanel.current === 'plus') return
      activePanel.current = 'none'
      bottomHeight.value = withTiming(0, { duration: ANIM_DURATION })
    })

    return () => {
      showSub.remove()
      hideSub.remove()
    }
  }, [tabBarTotal])

  const animatedBottomStyle = useAnimatedStyle(() => ({
    height: bottomHeight.value,
  }))

  // --- Panel switching handlers ---
  const handlePlusPress = useCallback(() => {
    if (activePanel.current === 'plus') {
      // Plus → None: close panel
      activePanel.current = 'none'
      setShowPlusPanel(false)
      bottomHeight.value = withTiming(0, { duration: ANIM_DURATION })
    } else {
      // Keyboard → Plus or None → Plus
      const targetHeight = Math.max(0, lastKeyboardHeight.current - tabBarTotal)
      activePanel.current = 'plus'
      setShowPlusPanel(true)
      Keyboard.dismiss()
      // If keyboard was not open, animate to target height
      if (bottomHeight.value === 0) {
        bottomHeight.value = withTiming(targetHeight, { duration: ANIM_DURATION })
      }
      // If keyboard was open, bottomHeight stays the same (equal height swap)
    }
  }, [tabBarTotal])

  const handleDismissPanel = useCallback(() => {
    if (activePanel.current === 'plus') {
      activePanel.current = 'none'
      setShowPlusPanel(false)
      bottomHeight.value = withTiming(0, { duration: ANIM_DURATION })
    }
  }, [])

  const handleInputFocus = useCallback(() => {
    // When input gets focus while plus panel is shown,
    // just hide plus panel — keyboard will push bottomHeight via listener
    if (activePanel.current === 'plus') {
      setShowPlusPanel(false)
      // Don't set activePanel to 'none' — keyboardWillShow will set it to 'keyboard'
    }
  }, [])

  const handleImageSelected = useCallback((uri: string) => {
    sendImage(uri)
    activePanel.current = 'none'
    setShowPlusPanel(false)
    bottomHeight.value = withTiming(0, { duration: ANIM_DURATION })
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
