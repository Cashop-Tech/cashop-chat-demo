import React, { useEffect, useRef, useCallback, useMemo, useState } from 'react'
import { View, Pressable, Text, FlatList, Keyboard, Platform, ActivityIndicator } from 'react-native'
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withSpring, runOnJS, runOnUI, type SharedValue } from 'react-native-reanimated'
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
import { ScrollToBottomButton } from './ScrollToBottomButton'
import { MessageActionMenu } from './MessageActionMenu'
import { NetworkBanner } from './NetworkBanner'
import { ContextBanner } from './ContextBanner'
import { DateSeparator } from './DateSeparator'
import type { ChatMessage, ChatContent, ProductContext, OrderContext } from '@/types/chat'

// Lazy-load keyboard-controller (native module, unavailable in Expo Go)
let useReanimatedKeyboardAnimation: (() => { height: SharedValue<number> }) | null = null
let useKeyboardHandlerFn: ((handlers: Record<string, (e: { height: number }) => void>) => void) | null = null
try {
  const kc = require('react-native-keyboard-controller')
  useReanimatedKeyboardAnimation = kc.useReanimatedKeyboardAnimation
  useKeyboardHandlerFn = kc.useKeyboardHandler
} catch {
  // Not available in Expo Go
}

// Lazy-load Haptics
let Haptics: typeof import('expo-haptics') | null = null
try {
  Haptics = require('expo-haptics')
} catch {
  // Not available
}

// Lazy-load Clipboard
let Clipboard: typeof import('expo-clipboard') | null = null
try {
  Clipboard = require('expo-clipboard')
} catch {
  // Not available
}

function throttle<T extends (...args: any[]) => void>(fn: T, ms: number): T {
  let last = 0
  let timer: ReturnType<typeof setTimeout> | null = null
  return ((...args: any[]) => {
    const now = Date.now()
    if (now - last >= ms) {
      last = now
      fn(...args)
    } else if (!timer) {
      timer = setTimeout(() => {
        last = Date.now()
        timer = null
        fn(...args)
      }, ms - (now - last))
    }
  }) as T
}

const PAGE_SIZE = 15
const DEFAULT_KB_HEIGHT = 280
// Spring config for PlusPanel close: snappy with subtle deceleration, no bounce
const PLUS_SPRING = { damping: 24, stiffness: 260, mass: 1 }
const FADE_DURATION = 150

// Welcome prompt keys — resolved via i18n at call site
const WELCOME_PROMPT_KEYS: Record<string, string> = {
  find: 'chat.welcomePrompts.find',
  logistics: 'chat.welcomePrompts.logistics',
  outfit: 'chat.welcomePrompts.outfit',
  size: 'chat.welcomePrompts.size',
}

function getDateLabel(timestamp: number): string {
  const date = new Date(timestamp)
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const yesterday = new Date(today.getTime() - 86400000)
  const msgDay = new Date(date.getFullYear(), date.getMonth(), date.getDate())

  if (msgDay.getTime() === today.getTime()) return '今天'
  if (msgDay.getTime() === yesterday.getTime()) return '昨天'
  if (date.getFullYear() === now.getFullYear()) {
    return `${date.getMonth() + 1}月${date.getDate()}日`
  }
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`
}

type BottomPanel = 'none' | 'keyboard' | 'plus'

// No-op hook for when keyboard-controller is unavailable
const useKeyboardHandlerNoop = (_handlers: Record<string, unknown>) => {}

export function ChatPanel() {
  const {
    messages,
    isStreaming,
    streamingText,
    streamingContents,
    quickReplies,
    streamingFinishing,
    isLoadingHistory,
    hasMoreHistory,
    isInitialized,
    initMessages,
    loadMoreHistory,
    sendMessage,
    sendImage,
    cancelStream,
    handleQuickReply,
    confirmAction,
    cancelAction,
    retryMessage,
    submitFeedback,
    context,
    clearContext,
  } = useChatStore()
  const { t } = useTranslation()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const listRef = useRef<FlatList<ChatMessage>>(null)
  const chatInputRef = useRef<ChatInputHandle>(null)
  const hasTriggeredWelcome = useRef(false)
  const streamingMsgRef = useRef<ChatMessage>({
    id: 'streaming', role: 'assistant', content: [], timestamp: 0,
  })

  // --- Unified bottom panel system ---
  const lastKeyboardHeight = useRef(DEFAULT_KB_HEIGHT)
  const activePanel = useRef<BottomPanel>('none')
  const [showPlusPanel, setShowPlusPanel] = useState(false)
  const bottomInset = insets.bottom

  // Scroll-to-bottom button state
  const [showScrollBtn, setShowScrollBtn] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const isNearBottom = useRef(true)

  // Welcome typing state
  const [showWelcomeTyping, setShowWelcomeTyping] = useState(false)

  // Voice state
  const [isRecording, setIsRecording] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)

  // Context hint for input
  const contextHint = useMemo(() => {
    if (!context) return undefined
    if (context.source === 'product_detail') {
      const data = context.data as ProductContext
      return t('chat.contextHint.product', { name: data.productName })
    }
    if (context.source === 'order') {
      const data = context.data as OrderContext
      return t('chat.contextHint.order', { orderNo: data.orderNo })
    }
    return undefined
  }, [context, t])

  // Message action menu state
  const [menuState, setMenuState] = useState<{
    visible: boolean
    messageId: string
    messageRole: 'user' | 'assistant' | 'system'
    position: { top: number; right?: number; left?: number }
  } | null>(null)

  // Plus panel height (manually driven)
  const plusHeight = useSharedValue(0)
  // Plus panel content opacity (fade-in on open)
  const plusOpacity = useSharedValue(0)
  // Mirror of lastKeyboardHeight as SharedValue (readable on UI thread)
  const lastKbHeightSV = useSharedValue(DEFAULT_KB_HEIGHT)

  // Frame-synced keyboard height from keyboard-controller
  const kbAnim = useReanimatedKeyboardAnimation?.() ?? null
  const kbFallback = useSharedValue(0)
  const kbAnimHeight = kbAnim?.height ?? kbFallback

  // --- Keyboard state tracking ---
  // Bridge from worklet (UI thread) to JS thread
  const onKeyboardShown = useCallback((height: number) => {
    lastKeyboardHeight.current = height
    lastKbHeightSV.value = height
    activePanel.current = 'keyboard'
    // Fade out PlusPanel content first, then unmount after animation
    plusOpacity.value = withTiming(0, { duration: FADE_DURATION })
    plusHeight.value = withSpring(0, PLUS_SPRING)
    setTimeout(() => setShowPlusPanel(false), FADE_DURATION)
  }, [])

  const onKeyboardHidden = useCallback(() => {
    if (activePanel.current === 'plus') return
    activePanel.current = 'none'
  }, [])

  // useKeyboardHandler from keyboard-controller — fires on BOTH platforms, even with adjustNothing
  const useKeyboardHandler = useKeyboardHandlerFn ?? useKeyboardHandlerNoop

  useKeyboardHandler({
    onEnd: (e: { height: number }) => {
      'worklet'
      if (e.height > 0) {
        runOnJS(onKeyboardShown)(e.height)
      } else {
        runOnJS(onKeyboardHidden)()
      }
    },
  })

  // Fallback: Keyboard.addListener for Expo Go (no keyboard-controller)
  useEffect(() => {
    if (useKeyboardHandlerFn) return // keyboard-controller handles it

    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow'
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide'

    const showSub = Keyboard.addListener(showEvent, (e) => {
      onKeyboardShown(e.endCoordinates.height)
    })

    const hideSub = Keyboard.addListener(hideEvent, () => {
      onKeyboardHidden()
    })

    return () => {
      showSub.remove()
      hideSub.remove()
    }
  }, [onKeyboardShown, onKeyboardHidden])

  // Bottom spacer = max(keyboard height, plus panel height)
  const animatedBottomStyle = useAnimatedStyle(() => {
    const kbH = Math.max(0, -kbAnimHeight.value - bottomInset)
    return { height: Math.max(kbH, plusHeight.value) }
  })

  // --- Panel switching handlers ---
  const handlePlusPress = useCallback(() => {
    if (activePanel.current === 'plus') {
      // Plus → Keyboard
      setShowPlusPanel(false)
      chatInputRef.current?.focusInput()
    } else {
      // Keyboard → Plus or None → Plus
      activePanel.current = 'plus'
      setShowPlusPanel(true)
      // Set plusHeight on UI thread BEFORE keyboard starts dismissing
      plusOpacity.value = 0
      plusOpacity.value = withTiming(1, { duration: FADE_DURATION })
      runOnUI(() => {
        'worklet'
        const rawKbH = Math.abs(kbAnimHeight.value)
        const h = rawKbH > 50 ? rawKbH : lastKbHeightSV.value
        plusHeight.value = Math.max(0, h - bottomInset)
      })()
      Keyboard.dismiss()
    }
  }, [bottomInset, kbAnimHeight, lastKbHeightSV, plusHeight])

  const handleDismissPanel = useCallback(() => {
    if (activePanel.current === 'plus') {
      activePanel.current = 'none'
      setShowPlusPanel(false)
      plusOpacity.value = withTiming(0, { duration: FADE_DURATION })
      plusHeight.value = withSpring(0, PLUS_SPRING)
    }
  }, [])

  const handleInputFocus = useCallback(() => {
    if (activePanel.current === 'plus') {
      activePanel.current = 'keyboard'
      setShowPlusPanel(false)
      // Do NOT reset plusHeight here!
      // plusHeight holds the spacer at 363 while kbH rises from 0 → 363.
      // onKeyboardShown will reset plusHeight after keyboard is fully shown.
    }
  }, [])

  const handleImageSelected = useCallback((uri: string) => {
    sendImage(uri)
    activePanel.current = 'none'
    setShowPlusPanel(false)
    plusOpacity.value = withTiming(0, { duration: FADE_DURATION })
    plusHeight.value = withSpring(0, PLUS_SPRING)
  }, [sendImage])

  const handleScroll = useCallback((e: any) => {
    const offsetY = e.nativeEvent.contentOffset.y
    const nearBottom = offsetY < 300
    isNearBottom.current = nearBottom
    setShowScrollBtn(!nearBottom)
    if (nearBottom) setUnreadCount(0)
  }, [])

  // Load persisted messages on mount
  useEffect(() => {
    initMessages()
  }, [initMessages])

  // Auto-trigger personalized welcome after 500ms with typing indicator transition
  useEffect(() => {
    if (!isInitialized) return
    if (messages.length === 0 && !hasTriggeredWelcome.current) {
      hasTriggeredWelcome.current = true
      setShowWelcomeTyping(true)
      const timer = setTimeout(() => {
        setShowWelcomeTyping(false)
        const welcomeMsg: ChatMessage = {
          id: 'welcome_ai',
          role: 'assistant',
          content: [{ type: 'text', text: t('chat.welcomePersonalized') }],
          timestamp: Date.now(),
        }
        useChatStore.setState((s) => ({ messages: [...s.messages, welcomeMsg] }))
        useChatStore.setState({
          quickReplies: [
            { text: t('chat.welcomeReplies.compare'), style: 'primary' as const },
            { text: t('chat.welcomeReplies.newArrivals'), style: 'secondary' as const },
            { text: t('chat.welcomeReplies.noThanks'), style: 'secondary' as const },
          ],
        })
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [isInitialized, messages.length, t])

  const handleProductPress = useCallback((productId: string) => {
    router.push(`/product/${productId}`)
  }, [router])

  // Auto-scroll to bottom when new messages arrive (skip history loads)
  const prevMsgCount = useRef(messages.length)
  useEffect(() => {
    if (messages.length > prevMsgCount.current && !isLoadingHistory) {
      if (isNearBottom.current) {
        listRef.current?.scrollToOffset({ offset: 0, animated: true })
      } else {
        setUnreadCount(c => c + (messages.length - prevMsgCount.current))
      }
    }
    prevMsgCount.current = messages.length
  }, [messages.length, isLoadingHistory])

  // Keep scrolled to bottom during streaming as content grows (throttled)
  const throttledScroll = useRef(
    throttle(() => {
      listRef.current?.scrollToOffset({ offset: 0, animated: false })
    }, 200)
  ).current

  useEffect(() => {
    if (isStreaming) throttledScroll()
  }, [isStreaming, streamingText, streamingContents.length])

  const hasMessages = messages.length > 0 || !isInitialized
  const invertedMessages = useMemo(() => [...messages].reverse(), [messages])

  // Loading footer — fixed height to avoid layout shift in inverted list
  const footerOpacity = useSharedValue(0)

  useEffect(() => {
    footerOpacity.value = withTiming(isLoadingHistory ? 1 : 0, { duration: 200 })
  }, [isLoadingHistory])

  const footerOpacityStyle = useAnimatedStyle(() => ({
    opacity: footerOpacity.value,
  }))

  const listFooter = useMemo(() => {
    if (!hasMoreHistory && messages.length > PAGE_SIZE) {
      return (
        <View style={{ paddingVertical: 16, alignItems: 'center' }}>
          <Text style={{ fontSize: 12, color: '#999' }}>— {t('chat.noMoreHistory', '没有更多消息了')} —</Text>
        </View>
      )
    }
    return (
      <View style={{ height: 40, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={footerOpacityStyle}>
          <ActivityIndicator size="small" color="#999" />
        </Animated.View>
      </View>
    )
  }, [hasMoreHistory, messages.length, t, footerOpacityStyle])

  const handleLongPress = useCallback((messageId: string, messageRole: 'user' | 'assistant' | 'system', position: { top: number; right?: number; left?: number }) => {
    Haptics?.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {})
    setMenuState({ visible: true, messageId, messageRole, position })
  }, [])

  const handleCopy = useCallback(async () => {
    if (!menuState) return
    const msg = messages.find(m => m.id === menuState.messageId)
    if (!msg) return
    const text = msg.content
      .filter((c): c is Extract<ChatContent, { type: 'text' }> => c.type === 'text')
      .map(c => c.text)
      .join('\n')
    await Clipboard?.setStringAsync(text)
  }, [menuState, messages])

  const renderItem = useCallback(({ item, index }: { item: ChatMessage; index: number }) => {
    // Inverted list: index 0 = newest, higher = older
    const next = invertedMessages[index + 1]
    const showTimestamp = !next
      || next.role !== item.role
      || Math.abs(item.timestamp - next.timestamp) > 60000

    // Date separator: check if this message starts a new day vs the next (older) message
    const dateSeparator = (() => {
      if (!next) return getDateLabel(item.timestamp)
      const itemDay = new Date(item.timestamp).toDateString()
      const nextDay = new Date(next.timestamp).toDateString()
      if (itemDay !== nextDay) return getDateLabel(item.timestamp)
      return undefined
    })()

    return (
      <>
        <ChatMessageItem
          message={item}
          showTimestamp={showTimestamp}
          onProductPress={handleProductPress}
          onActionConfirm={confirmAction}
          onActionCancel={cancelAction}
          onRetry={retryMessage}
          onFeedback={submitFeedback}
          onLongPress={handleLongPress}
        />
        {dateSeparator && <DateSeparator label={dateSeparator} />}
      </>
    )
  }, [invertedMessages, handleProductPress, confirmAction, cancelAction, retryMessage, submitFeedback, handleLongPress])

  return (
    <View className="flex-1 bg-white">
      <NetworkBanner />
      {/* Message list */}
      {!hasMessages ? (
        <Pressable style={{ flex: 1 }} onPress={handleDismissPanel}>
          <ChatWelcome onQuickAction={(key) => sendMessage(t(WELCOME_PROMPT_KEYS[key] ?? key))} />
        </Pressable>
      ) : (
        <View style={{ flex: 1 }}>
          <FlatList
            ref={listRef}
            data={invertedMessages}
            inverted
            renderItem={renderItem}
            keyExtractor={(item) => item.id}
            keyboardDismissMode='on-drag'
            keyboardShouldPersistTaps="handled"
            onScroll={handleScroll}
            scrollEventThrottle={100}
            onScrollBeginDrag={handleDismissPanel}
            onEndReached={loadMoreHistory}
            onEndReachedThreshold={0.3}
            maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
            ListFooterComponent={listFooter}
            ListHeaderComponent={
              <>
                {quickReplies.length > 0 && (
                  <QuickReplies replies={quickReplies} onPress={handleQuickReply} />
                )}
                {(isStreaming || streamingFinishing) && (streamingText || streamingContents.length > 0) && (
                  <View style={{ opacity: streamingFinishing ? 0 : 1 }}>
                    <ChatMessageItem
                      message={streamingMsgRef.current}
                      isStreaming
                      streamingText={streamingText}
                      streamingContents={streamingContents}
                      onProductPress={handleProductPress}
                      onActionConfirm={confirmAction}
                      onActionCancel={cancelAction}
                    />
                  </View>
                )}
                {isStreaming && !streamingFinishing && !streamingText && streamingContents.length === 0 && (
                  <TypingIndicator />
                )}
                {showWelcomeTyping && <TypingIndicator />}
              </>
            }
          />
          <ScrollToBottomButton
            visible={showScrollBtn}
            unreadCount={unreadCount}
            onPress={() => {
              listRef.current?.scrollToOffset({ offset: 0, animated: true })
              setShowScrollBtn(false)
              setUnreadCount(0)
            }}
          />
          {isStreaming && (
            <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 60, alignItems: 'center' }}>
              <Pressable onPress={cancelStream} className="rounded-full px-4 py-1.5 border border-chat-border bg-white/90">
                <Text className="text-xs text-gray-500">{t('chat.stopGenerating')}</Text>
              </Pressable>
            </View>
          )}
        </View>
      )}

      {/* Context banner */}
      <ContextBanner context={context} onClear={clearContext} />

      {/* Input bar */}
      <ChatInput
        ref={chatInputRef}
        onSend={sendMessage}
        onPlusPress={handlePlusPress}
        onCameraPress={handlePlusPress}
        onInputFocus={handleInputFocus}
        disabled={isStreaming}
        contextHint={contextHint}
        onVoiceResult={(text) => sendMessage(text)}
        onRecordingStateChange={(r, c) => { setIsRecording(r); setIsCancelling(c) }}
      />

      {/* Unified bottom panel container */}
      <Animated.View style={animatedBottomStyle} className="overflow-hidden bg-chat-ai">
        {showPlusPanel && (
          <Animated.View style={{ flex: 1, opacity: plusOpacity }}>
            <PlusPanel onImageSelected={handleImageSelected} />
          </Animated.View>
        )}
      </Animated.View>

      <VoiceOverlay isRecording={isRecording} isCancelling={isCancelling} />

      {menuState && (
        <MessageActionMenu
          visible={menuState.visible}
          messageRole={menuState.messageRole}
          position={menuState.position}
          onCopy={handleCopy}
          onRegenerate={menuState.messageRole === 'assistant' ? () => {
            useChatStore.getState().regenerateMessage(menuState.messageId)
            setMenuState(null)
          } : undefined}
          onDelete={() => {
            useChatStore.getState().deleteMessage(menuState.messageId)
            setMenuState(null)
          }}
          onClose={() => setMenuState(null)}
        />
      )}
    </View>
  )
}
