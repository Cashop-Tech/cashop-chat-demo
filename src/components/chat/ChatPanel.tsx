import React, { useEffect, useRef, useCallback, useState } from 'react'
import { View, Pressable, Text, FlatList, Keyboard } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'expo-router'
import { useKeyboardHandler } from 'react-native-keyboard-controller'
import { runOnJS } from 'react-native-reanimated'
import { useChatStore } from '@/store/chat-store'
import { ChatMessageItem } from './ChatMessageItem'
import { ChatInput } from './ChatInput'
import { ChatWelcome } from './ChatWelcome'
import { QuickReplies } from './QuickReplies'
import { TypingIndicator } from './TypingIndicator'
import { PlusPanel } from './PlusPanel'
import { VoiceOverlay } from './VoiceOverlay'
import type { ChatMessage } from '@/types/chat'

const WELCOME_PROMPTS: Record<string, string> = {
  find: '帮我找货',
  logistics: '查看我的物流',
  outfit: '帮我搭配',
  size: '尺码咨询',
}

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
  const listRef = useRef<FlatList<ChatMessage>>(null)
  const hasTriggeredWelcome = useRef(false)
  const [plusPanelVisible, setPlusPanelVisible] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)
  const keyboardHeight = useRef(280)

  const updateKeyboardHeight = useCallback((h: number) => {
    keyboardHeight.current = h
  }, [])

  const closePlusPanel = useCallback(() => {
    setPlusPanelVisible(false)
  }, [])

  useKeyboardHandler({
    onEnd: (e) => {
      'worklet'
      if (e.height > 0) {
        runOnJS(updateKeyboardHeight)(e.height)
      }
      if (e.height > 0) {
        runOnJS(closePlusPanel)()
      }
    },
  }, [])

  const handlePlusPress = useCallback(() => {
    if (plusPanelVisible) {
      setPlusPanelVisible(false)
    } else {
      setPlusPanelVisible(true)
      Keyboard.dismiss()
    }
  }, [plusPanelVisible])

  const handleImageSelected = useCallback((uri: string) => {
    sendImage(uri)
    setPlusPanelVisible(false)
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

  // Inverted list data (newest at bottom = index 0 in inverted)
  const invertedMessages = [...messages].reverse()

  return (
    <View className="flex-1 bg-white">
      {!hasMessages ? (
        <ChatWelcome onQuickAction={(key) => sendMessage(WELCOME_PROMPTS[key] ?? key)} />
      ) : (
        <View className="flex-1">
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
            automaticallyAdjustKeyboardInsets
            keyboardDismissMode="interactive"
            keyboardShouldPersistTaps="handled"
            ListHeaderComponent={
              <>
                {/* Streaming message */}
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
                {/* Typing indicator */}
                {isStreaming && !streamingText && streamingContents.length === 0 && (
                  <TypingIndicator />
                )}
                {/* Quick replies inside list so they stay near messages */}
                {quickReplies.length > 0 && (
                  <QuickReplies replies={quickReplies} onPress={handleQuickReply} />
                )}
              </>
            }
          />
        </View>
      )}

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
        disabled={isStreaming}
        onVoiceResult={(text) => sendMessage(text)}
        onRecordingStateChange={(r, c) => { setIsRecording(r); setIsCancelling(c) }}
      />

      {/* Plus panel */}
      {plusPanelVisible && (
        <PlusPanel onImageSelected={handleImageSelected} height={keyboardHeight.current} />
      )}

      <VoiceOverlay isRecording={isRecording} isCancelling={isCancelling} />
    </View>
  )
}
