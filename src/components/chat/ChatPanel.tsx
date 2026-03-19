import React, { useEffect, useRef, useCallback, useMemo, useState } from 'react'
import { View, Pressable, Text, FlatList, Keyboard, Platform, ActivityIndicator } from 'react-native'
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withSpring, runOnJS, type SharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'expo-router'
import { useChatStore } from '@/store/chat-store'
import { ChatMessageItem } from './ChatMessageItem'
import { ChatInput, type ChatInputHandle } from './ChatInput'
import { ChatWelcome } from './ChatWelcome'
import { ChatListHeader } from './ChatListHeader'
import { PlusPanel } from './PlusPanel'
import { VoiceOverlay } from './VoiceOverlay'
import { ScrollToBottomButton } from './ScrollToBottomButton'
import { NetworkBanner } from './NetworkBanner'
import { ContextBanner } from './ContextBanner'
import { DateSeparator } from './DateSeparator'
import type { ChatMessage, ProductContext, OrderContext } from '@/types/chat'

// Lazy-load keyboard-controller (native module, unavailable in Expo Go)
let useReanimatedKeyboardAnimation: (() => { height: SharedValue<number> }) | null = null
let useKeyboardHandlerFn: ((handlers: Record<string, (e: { height: number }) => void>) => void) | null = null
let KeyboardControllerModule: { dismiss: (opts?: { animated?: boolean; keepFocus?: boolean }) => Promise<void> } | null = null
try {
  const kc = require('react-native-keyboard-controller')
  useReanimatedKeyboardAnimation = kc.useReanimatedKeyboardAnimation
  useKeyboardHandlerFn = kc.useKeyboardHandler
  KeyboardControllerModule = kc.KeyboardController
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

const PAGE_SIZE = 15
const DEFAULT_KB_HEIGHT = 280
// Spring config for PlusPanel close: snappy with subtle deceleration, no bounce
const PLUS_SPRING = { damping: 24, stiffness: 260, mass: 1 }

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
  // 消息列表
  const messages = useChatStore(s => s.messages)
  const isInitialized = useChatStore(s => s.isInitialized)
  const isLoadingHistory = useChatStore(s => s.isLoadingHistory)
  const hasMoreHistory = useChatStore(s => s.hasMoreHistory)

  // 流式状态
  const isStreaming = useChatStore(s => s.isStreaming)

  // 交互状态
  const context = useChatStore(s => s.context)

  // Actions
  const initMessages = useChatStore(s => s.initMessages)
  const loadMoreHistory = useChatStore(s => s.loadMoreHistory)
  const sendMessage = useChatStore(s => s.sendMessage)
  const sendImage = useChatStore(s => s.sendImage)
  const handleQuickReply = useChatStore(s => s.handleQuickReply)
  const confirmAction = useChatStore(s => s.confirmAction)
  const cancelAction = useChatStore(s => s.cancelAction)
  const retryMessage = useChatStore(s => s.retryMessage)
  const submitFeedback = useChatStore(s => s.submitFeedback)
  const clearContext = useChatStore(s => s.clearContext)
  const { t } = useTranslation()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const listRef = useRef<FlatList<ChatMessage>>(null)
  const chatInputRef = useRef<ChatInputHandle>(null)
  const animatedIds = useRef(new Set<string>())
  const hasTriggeredWelcome = useRef(false)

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

  // Plus panel height (manually driven)
  const plusHeight = useSharedValue(0)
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
    setShowPlusPanel(false)
    plusHeight.value = withSpring(0, PLUS_SPRING)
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
      // Plus → Keyboard: 不立即隐藏面板，让 onKeyboardShown 统一清理
      chatInputRef.current?.focusInput()
    } else if (activePanel.current === 'keyboard') {
      // Keyboard → Plus: set plusHeight FIRST to hold spacer, then dismiss keyboard
      const targetH = Math.max(0, lastKeyboardHeight.current - bottomInset)
      plusHeight.value = targetH
      activePanel.current = 'plus'
      setShowPlusPanel(true)
      Keyboard.dismiss()
    } else {
      // None → Plus: animate panel sliding up
      activePanel.current = 'plus'
      setShowPlusPanel(true)
      const targetH = Math.max(0, lastKeyboardHeight.current - bottomInset)
      plusHeight.value = withTiming(targetH, { duration: 250 })
    }
  }, [bottomInset, plusHeight])

  const handleDismissPanel = useCallback(() => {
    if (activePanel.current === 'plus') {
      activePanel.current = 'none'
      setShowPlusPanel(false)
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

  // 用户主动发消息后强制滚到底部
  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      listRef.current?.scrollToOffset({ offset: 0, animated: true })
      isNearBottom.current = true
      setShowScrollBtn(false)
      setUnreadCount(0)
    }, 100)
  }, [])

  const handleSend = useCallback((text: string) => {
    sendMessage(text)
    scrollToBottom()
  }, [sendMessage, scrollToBottom])

  const handleAddToCart = useCallback((productName: string) => {
    sendMessage(`加购 ${productName}`)
    scrollToBottom()
  }, [sendMessage, scrollToBottom])

  // Auto-scroll to bottom when new messages arrive (skip history loads)
  const quickReplies = useChatStore(s => s.quickReplies)
  const prevMsgCount = useRef(messages.length)
  useEffect(() => {
    if (messages.length > prevMsgCount.current && !isLoadingHistory) {
      if (isNearBottom.current) {
        listRef.current?.scrollToOffset({ offset: 0, animated: false })
      } else {
        setUnreadCount(c => c + (messages.length - prevMsgCount.current))
      }
    }
    prevMsgCount.current = messages.length
  }, [messages.length, isLoadingHistory])

  // Scroll to bottom when quick replies appear (they're in ListHeader = bottom of inverted list)
  useEffect(() => {
    if (quickReplies.length > 0 && isNearBottom.current) {
      listRef.current?.scrollToOffset({ offset: 0, animated: false })
    }
  }, [quickReplies])

  const listHeader = useMemo(() => (
    <ChatListHeader
      showWelcomeTyping={showWelcomeTyping}
      onQuickReply={handleQuickReply}
    />
  ), [showWelcomeTyping, handleQuickReply])

  const hasMessages = messages.length > 0 || !isInitialized
  const invertedRef = useRef<ChatMessage[]>([])
  const invertedMessages = useMemo(() => {
    const inv = [...messages].reverse()
    invertedRef.current = inv
    return inv
  }, [messages])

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
        <View testID="chat-no-more-history" style={{ paddingVertical: 16, alignItems: 'center' }}>
          <Text style={{ fontSize: 12, color: '#999' }}>— {t('chat.noMoreHistory', '没有更多消息了')} —</Text>
        </View>
      )
    }
    return (
      <View testID="chat-loading-more" style={{ height: 40, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={footerOpacityStyle}>
          <ActivityIndicator size="small" color="#999" />
        </Animated.View>
      </View>
    )
  }, [hasMoreHistory, messages.length, t, footerOpacityStyle])

  const renderItem = useCallback(({ item, index }: { item: ChatMessage; index: number }) => {
    const data = invertedRef.current
    const next = data[index + 1]
    const showTimestamp = !next
      || next.role !== item.role
      || Math.abs(item.timestamp - next.timestamp) > 60000

    const dateSeparator = (() => {
      if (!next) return getDateLabel(item.timestamp)
      const itemDay = new Date(item.timestamp).toDateString()
      const nextDay = new Date(next.timestamp).toDateString()
      if (itemDay !== nextDay) return getDateLabel(item.timestamp)
      return undefined
    })()

    const isNew = !animatedIds.current.has(item.id) && !isLoadingHistory
    if (isNew) animatedIds.current.add(item.id)

    return (
      <>
        <ChatMessageItem
          message={item}
          showTimestamp={showTimestamp}
          isNew={isNew}
          onProductPress={handleProductPress}
          onAddToCart={handleAddToCart}
          onActionConfirm={confirmAction}
          onActionCancel={cancelAction}
          onRetry={retryMessage}
          onFeedback={submitFeedback}
          onDismiss={handleDismissPanel}
        />
        {dateSeparator && <DateSeparator label={dateSeparator} />}
      </>
    )
  }, [handleProductPress, handleAddToCart, confirmAction, cancelAction, retryMessage, submitFeedback, handleDismissPanel, isLoadingHistory])

  return (
    <View className="flex-1 bg-white">
      <NetworkBanner />
      {/* Message list */}
      {!hasMessages ? (
        <Pressable style={{ flex: 1 }} onPress={handleDismissPanel}>
          <ChatWelcome onQuickAction={(key) => handleSend(t(WELCOME_PROMPT_KEYS[key] ?? key))} />
        </Pressable>
      ) : (
        <View style={{ flex: 1 }}>
          <FlatList
            testID="chat-message-list"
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
            ListHeaderComponent={listHeader}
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
        </View>
      )}

      {/* Context banner */}
      <ContextBanner context={context} onClear={clearContext} />

      {/* Input bar */}
      <ChatInput
        ref={chatInputRef}
        onSend={handleSend}
        onPlusPress={handlePlusPress}
        onCameraPress={handlePlusPress}
        onInputFocus={handleInputFocus}
        disabled={isStreaming}
        contextHint={contextHint}
        onVoiceResult={(text) => handleSend(text)}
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
