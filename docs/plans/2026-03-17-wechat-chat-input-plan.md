# WeChat-style Chat Input Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Rewrite the chat input bar and keyboard handling to match WeChat's interaction patterns — smooth keyboard animations, voice input, image sending, and "+" panel.

**Architecture:** Replace `KeyboardAvoidingView` with `react-native-keyboard-controller` for frame-synced keyboard animations. Rewrite `ChatInput` into a multi-mode input bar (text/voice). Add `PlusPanel` as a keyboard-height panel with image picker. Add `VoiceOverlay` for press-and-hold recording. Add `ImageBubble` for displaying sent images. Add `sendImage` to chat store with mock AI recognition response.

**Tech Stack:** react-native-keyboard-controller, expo-image-picker, @react-native-voice/voice, react-native-reanimated, zustand

---

### Task 1: Install dependencies

**Files:**
- Modify: `package.json`
- Modify: `app/_layout.tsx`
- Modify: `app/ios/Podfile` (via expo prebuild if needed)

**Step 1: Install packages**

Run:
```bash
npx expo install react-native-keyboard-controller expo-image-picker @react-native-voice/voice
```

**Step 2: Wrap app with KeyboardProvider**

Modify `app/_layout.tsx`:
```tsx
import '../global.css'
import React from 'react'
import { Stack } from 'expo-router'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { KeyboardProvider } from 'react-native-keyboard-controller'
import '@/i18n'

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <KeyboardProvider>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="product/[id]"
              options={{ headerShown: true, title: '', presentation: 'card' }}
            />
          </Stack>
        </KeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
```

**Step 3: Verify app still builds**

Run: `npx expo start --clear` and confirm no crash.

**Step 4: Commit**

```bash
git add package.json yarn.lock app/_layout.tsx
git commit -m "chore: add keyboard-controller, image-picker, voice deps"
```

---

### Task 2: Replace KeyboardAvoidingView with keyboard-controller

**Files:**
- Modify: `app/(tabs)/chat.tsx` — remove KeyboardAvoidingView
- Modify: `src/components/chat/ChatPanel.tsx` — use KeyboardAwareFlatList or animated padding

**Step 1: Rewrite chat.tsx**

Replace `KeyboardAvoidingView` with plain `View`. Keyboard handling moves to ChatPanel.

```tsx
// app/(tabs)/chat.tsx
import React from 'react'
import { View, Text, Pressable } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { Ionicons } from '@expo/vector-icons'
import { ChatPanel } from '@/components/chat/ChatPanel'

export default function ChatScreen() {
  const insets = useSafeAreaInsets()
  const { t } = useTranslation()

  return (
    <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
      {/* Header */}
      <View className="flex-row items-center justify-between px-4 py-3 border-b border-chat-border">
        <View className="flex-row items-center gap-x-2">
          <Ionicons name="chatbubble-ellipses" size={20} color="#000" />
          <Text className="text-base font-semibold text-gray-900">{t('chat.title')}</Text>
        </View>
        <Pressable>
          <Ionicons name="time-outline" size={22} color="#374151" />
        </Pressable>
      </View>

      {/* Chat */}
      <ChatPanel />
    </View>
  )
}
```

**Step 2: Update ChatPanel to use keyboard-aware FlatList**

In `ChatPanel.tsx`, replace the plain `FlatList` with keyboard-controller's `KeyboardAwareScrollView` pattern, or use `useReanimatedKeyboardAnimation` to drive animated padding on the FlatList. The simplest approach: wrap the entire ChatPanel content area and let the input bar sit inside a `KeyboardStickyView`.

```tsx
// src/components/chat/ChatPanel.tsx
import React, { useEffect, useRef, useCallback } from 'react'
import { View, Pressable, Text, FlatList } from 'react-native'
import { KeyboardStickyView } from 'react-native-keyboard-controller'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'expo-router'
import { useChatStore } from '@/store/chat-store'
import { ChatMessageItem } from './ChatMessageItem'
import { ChatInput } from './ChatInput'
import { ChatWelcome } from './ChatWelcome'
import { QuickReplies } from './QuickReplies'
import { TypingIndicator } from './TypingIndicator'
import type { ChatMessage } from '@/types/chat'

const WELCOME_PROMPTS: Record<string, string> = {
  find: '帮我找货',
  logistics: '查看我的物流',
  outfit: '帮我搭配',
  size: '尺码咨询',
}

export function ChatPanel() {
  const {
    messages, isStreaming, streamingText, streamingContents,
    quickReplies, sendMessage, cancelStream, handleQuickReply,
    confirmAction, cancelAction,
  } = useChatStore()
  const { t } = useTranslation()
  const router = useRouter()
  const listRef = useRef<FlatList<ChatMessage>>(null)
  const hasTriggeredWelcome = useRef(false)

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
      {!hasMessages ? (
        <ChatWelcome onQuickAction={(key) => sendMessage(WELCOME_PROMPTS[key] ?? key)} />
      ) : (
        <View className="flex-1">
          <FlatList
            ref={listRef}
            data={invertedMessages}
            inverted
            keyboardDismissMode="interactive"
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            renderItem={({ item }) => (
              <ChatMessageItem
                message={item}
                onProductPress={handleProductPress}
                onActionConfirm={confirmAction}
                onActionCancel={cancelAction}
              />
            )}
            keyExtractor={(item) => item.id}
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

      {isStreaming && (
        <View className="items-center py-1">
          <Pressable onPress={cancelStream} className="rounded-full px-4 py-1.5 border border-chat-border">
            <Text className="text-xs text-gray-500">{t('chat.stopGenerating')}</Text>
          </Pressable>
        </View>
      )}

      {/* Input bar - sticks above keyboard */}
      <KeyboardStickyView offset={{ closed: 0, opened: 0 }}>
        <ChatInput onSend={sendMessage} disabled={isStreaming} />
      </KeyboardStickyView>
    </View>
  )
}
```

**Step 3: Verify keyboard animation is smooth**

Run app, tap input, verify input bar rises with keyboard frame-by-frame (no jump/flicker).

**Step 4: Commit**

```bash
git add app/(tabs)/chat.tsx src/components/chat/ChatPanel.tsx
git commit -m "feat: replace KeyboardAvoidingView with keyboard-controller for smooth animation"
```

---

### Task 3: Rewrite ChatInput — WeChat layout with mode switching

**Files:**
- Rewrite: `src/components/chat/ChatInput.tsx`

**Step 1: Implement WeChat-style input bar**

Layout: `[voice toggle] [input or hold-to-talk] [+ or send]`

```tsx
// src/components/chat/ChatInput.tsx
import React, { useState, useCallback, useRef } from 'react'
import { View, TextInput, Pressable, Text, Keyboard } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

type InputMode = 'text' | 'voice'

type Props = {
  onSend: (text: string) => void
  onPlusPress?: () => void
  onVoiceResult?: (text: string) => void
  disabled?: boolean
  plusPanelVisible?: boolean
}

export function ChatInput({
  onSend,
  onPlusPress,
  onVoiceResult,
  disabled = false,
  plusPanelVisible = false,
}: Props) {
  const [text, setText] = useState('')
  const [mode, setMode] = useState<InputMode>('text')
  const inputRef = useRef<TextInput>(null)
  const { t } = useTranslation()
  const insets = useSafeAreaInsets()

  const hasText = text.trim().length > 0

  const handleSend = useCallback(() => {
    const trimmed = text.trim()
    if (!trimmed || disabled) return
    onSend(trimmed)
    setText('')
  }, [text, disabled, onSend])

  const toggleMode = useCallback(() => {
    if (mode === 'text') {
      setMode('voice')
      Keyboard.dismiss()
    } else {
      setMode('text')
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }, [mode])

  const handlePlusPress = useCallback(() => {
    if (mode === 'voice') setMode('text')
    onPlusPress?.()
  }, [mode, onPlusPress])

  return (
    <View
      className="flex-row items-end gap-x-2 px-3 py-2 bg-chat-ai border-t border-chat-border"
      style={{ paddingBottom: Math.max(insets.bottom, 8) }}
    >
      {/* Left: voice/keyboard toggle */}
      <Pressable
        onPress={toggleMode}
        className="w-10 h-10 items-center justify-center"
      >
        <Ionicons
          name={mode === 'text' ? 'mic-outline' : 'keypad-outline'}
          size={24}
          color="#374151"
        />
      </Pressable>

      {/* Center: text input or hold-to-talk */}
      {mode === 'text' ? (
        <View className="flex-1 bg-white rounded-lg px-3 py-2 min-h-[36px] max-h-[100px] justify-center border border-gray-200">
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
            blurOnSubmit={false}
          />
        </View>
      ) : (
        <Pressable
          className="flex-1 bg-white rounded-lg h-[36px] items-center justify-center border border-gray-200 active:bg-gray-100"
          // Voice recording handled in Task 6
        >
          <Text className="text-sm text-gray-700 font-medium">按住 说话</Text>
        </Pressable>
      )}

      {/* Right: send (has text) or + (no text) */}
      {hasText && mode === 'text' ? (
        <Pressable
          onPress={handleSend}
          disabled={disabled}
          className="h-10 px-3 rounded-lg bg-chat-success items-center justify-center"
        >
          <Text className="text-white text-sm font-semibold">发送</Text>
        </Pressable>
      ) : (
        <Pressable
          onPress={handlePlusPress}
          className="w-10 h-10 items-center justify-center"
        >
          <Ionicons name="add-circle-outline" size={28} color="#374151" />
        </Pressable>
      )}
    </View>
  )
}
```

**Step 2: Update ChatPanel to pass new props**

Add `onPlusPress` callback stub (used in Task 4).

In `ChatPanel.tsx` change the ChatInput usage:
```tsx
<ChatInput
  onSend={sendMessage}
  disabled={isStreaming}
  onPlusPress={() => {/* Task 4 */}}
/>
```

**Step 3: Verify layout**

Run app: confirm mic button on left, input in center, "+" on right. Type text → "+" becomes green "发送" button. Tap mic → input becomes "按住 说话". Tap keyboard icon → back to input.

**Step 4: Commit**

```bash
git add src/components/chat/ChatInput.tsx src/components/chat/ChatPanel.tsx
git commit -m "feat: rewrite ChatInput with WeChat-style layout and voice/text toggle"
```

---

### Task 4: Add PlusPanel with image picker

**Files:**
- Create: `src/components/chat/PlusPanel.tsx`
- Modify: `src/components/chat/ChatPanel.tsx` — add panel state + toggle
- Modify: `src/types/chat.ts` — add image content type
- Modify: `src/store/chat-store.ts` — add sendImage action

**Step 1: Add image content type**

In `src/types/chat.ts`, add to `ChatContent` union:
```typescript
  | { type: 'image'; uri: string }
```

**Step 2: Create PlusPanel component**

```tsx
// src/components/chat/PlusPanel.tsx
import React from 'react'
import { View, Text, Pressable, Alert } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import * as ImagePicker from 'expo-image-picker'

type Props = {
  onImageSelected: (uri: string) => void
  height: number
}

const PANEL_ITEMS = [
  { key: 'album', icon: 'images-outline' as const, label: '相册' },
  { key: 'camera', icon: 'camera-outline' as const, label: '拍照' },
  { key: 'file', icon: 'folder-outline' as const, label: '文件' },
  { key: 'location', icon: 'location-outline' as const, label: '位置' },
]

export function PlusPanel({ onImageSelected, height }: Props) {
  const handlePress = async (key: string) => {
    if (key === 'album') {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.8,
      })
      if (!result.canceled && result.assets[0]) {
        onImageSelected(result.assets[0].uri)
      }
    } else if (key === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync()
      if (!perm.granted) {
        Alert.alert('需要相机权限')
        return
      }
      const result = await ImagePicker.launchCameraAsync({
        quality: 0.8,
      })
      if (!result.canceled && result.assets[0]) {
        onImageSelected(result.assets[0].uri)
      }
    } else {
      Alert.alert('功能开发中')
    }
  }

  return (
    <View style={{ height }} className="bg-chat-ai border-t border-chat-border px-6 pt-4">
      <View className="flex-row flex-wrap gap-x-8 gap-y-4">
        {PANEL_ITEMS.map((item) => (
          <Pressable
            key={item.key}
            onPress={() => handlePress(item.key)}
            className="items-center w-14"
          >
            <View className="w-14 h-14 bg-white rounded-xl items-center justify-center mb-1">
              <Ionicons name={item.icon} size={26} color="#374151" />
            </View>
            <Text className="text-xs text-gray-500">{item.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  )
}
```

**Step 3: Add sendImage to chat store**

In `src/store/chat-store.ts`, add to the store type:
```typescript
sendImage: (uri: string) => void
```

Add implementation:
```typescript
sendImage: (uri: string) => {
  if (get().isStreaming) return

  const userMessage: ChatMessage = {
    id: `user_${Date.now()}`,
    role: 'user',
    content: [{ type: 'image', uri }],
    timestamp: Date.now(),
  }

  set({
    messages: [...get().messages, userMessage],
    isStreaming: true,
    streamingText: '',
    streamingContents: [],
    quickReplies: [],
  })

  // Mock image recognition response
  const responses = [
    '这看起来是一双运动鞋，要我帮你找同款比价吗？',
    '这是一款护肤品，要我查一下海淘价格吗？',
    '收到你的图片！这个商品我可以帮你查物流和比价。',
    '我看到了这个商品，要我帮你算算到手价吗？',
  ]
  const text = responses[Math.floor(Math.random() * responses.length)]
  const messageId = `ai_${Date.now()}`

  let i = 0
  let textBuffer = ''
  let flushTimer: ReturnType<typeof setTimeout> | null = null

  const flushBuffer = () => {
    if (textBuffer) {
      set((s) => ({ streamingText: s.streamingText + textBuffer }))
      textBuffer = ''
    }
    flushTimer = null
  }

  const interval = setInterval(() => {
    if (i < text.length) {
      textBuffer += text[i]
      if (!flushTimer) {
        flushTimer = setTimeout(flushBuffer, 32)
      }
      i++
    } else {
      clearInterval(interval)
      flushBuffer()
      const { streamingText: finalText } = get()
      const assistantMessage: ChatMessage = {
        id: messageId,
        role: 'assistant',
        content: [{ type: 'text', text: finalText || text }],
        timestamp: Date.now(),
      }
      set((s) => ({
        messages: [...s.messages, assistantMessage],
        isStreaming: false,
        streamingText: '',
        streamingContents: [],
        _cancelStream: null,
        quickReplies: [
          { text: '找同款', style: 'primary' as const },
          { text: '算到手价', style: 'secondary' as const },
          { text: '不用了', style: 'secondary' as const },
        ],
      }))
    }
  }, 30)

  set({ _cancelStream: () => clearInterval(interval) })
},
```

**Step 4: Wire PlusPanel into ChatPanel**

In `ChatPanel.tsx`:
- Add state: `const [plusPanelVisible, setPlusPanelVisible] = useState(false)`
- Add state: `const [keyboardHeight, setKeyboardHeight] = useState(280)` (default panel height)
- Track keyboard height using `useReanimatedKeyboardAnimation` from keyboard-controller
- On plus press: toggle panel, dismiss keyboard
- On image selected: call `sendImage`, close panel
- Render PlusPanel below ChatInput when visible

**Step 5: Verify image sending**

Run app, tap "+", tap "相册", select image → image appears as user message, AI streams a mock recognition response.

**Step 6: Commit**

```bash
git add src/components/chat/PlusPanel.tsx src/types/chat.ts src/store/chat-store.ts src/components/chat/ChatPanel.tsx
git commit -m "feat: add PlusPanel with image picker and mock AI image recognition"
```

---

### Task 5: Add ImageBubble to ChatMessageItem

**Files:**
- Create: `src/components/chat/ImageBubble.tsx`
- Modify: `src/components/chat/ChatMessageItem.tsx` — render image content

**Step 1: Create ImageBubble component**

```tsx
// src/components/chat/ImageBubble.tsx
import React, { useState } from 'react'
import { Image, Pressable, Modal, View } from 'react-native'

type Props = {
  uri: string
}

export function ImageBubble({ uri }: Props) {
  const [preview, setPreview] = useState(false)

  return (
    <>
      <Pressable onPress={() => setPreview(true)} className="mt-1">
        <Image
          source={{ uri }}
          className="w-[180px] h-[180px] rounded-xl bg-gray-100"
          resizeMode="cover"
        />
      </Pressable>

      <Modal visible={preview} transparent animationType="fade">
        <Pressable
          onPress={() => setPreview(false)}
          className="flex-1 bg-black/90 items-center justify-center"
        >
          <Image
            source={{ uri }}
            className="w-full aspect-square"
            resizeMode="contain"
          />
        </Pressable>
      </Modal>
    </>
  )
}
```

**Step 2: Add image rendering to ChatMessageItem**

In `ChatMessageItem.tsx`, after the text bubble section, add:

```tsx
{/* Image bubbles */}
{message.content
  .filter((c): c is Extract<ChatContent, { type: 'image' }> => c.type === 'image')
  .map((block, i) => (
    <ImageBubble key={`img-${i}`} uri={block.uri} />
  ))}
```

**Step 3: Verify image bubble**

Send an image → user message shows rounded thumbnail. Tap thumbnail → fullscreen preview. Tap to dismiss.

**Step 4: Commit**

```bash
git add src/components/chat/ImageBubble.tsx src/components/chat/ChatMessageItem.tsx
git commit -m "feat: add ImageBubble with fullscreen preview in chat messages"
```

---

### Task 6: Add voice input with @react-native-voice/voice

**Files:**
- Create: `src/components/chat/VoiceOverlay.tsx`
- Modify: `src/components/chat/ChatInput.tsx` — wire voice recording on hold-to-talk
- Modify: `src/components/chat/ChatPanel.tsx` — manage voice overlay state

**Step 1: Create VoiceOverlay component**

```tsx
// src/components/chat/VoiceOverlay.tsx
import React from 'react'
import { View, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

type Props = {
  isRecording: boolean
  isCancelling: boolean
}

export function VoiceOverlay({ isRecording, isCancelling }: Props) {
  if (!isRecording) return null

  return (
    <View className="absolute inset-0 items-center justify-center z-50" pointerEvents="none">
      <View className={`w-40 h-40 rounded-2xl items-center justify-center ${
        isCancelling ? 'bg-red-500/90' : 'bg-black/70'
      }`}>
        <Ionicons
          name={isCancelling ? 'close-circle' : 'mic'}
          size={48}
          color="white"
        />
        <Text className="text-white text-sm mt-3 font-medium">
          {isCancelling ? '松开取消' : '正在录音...'}
        </Text>
      </View>
    </View>
  )
}
```

**Step 2: Add voice recording logic to ChatInput**

In `ChatInput.tsx`, add voice recording state and gesture handling on the "按住 说话" button:

```tsx
import Voice, { SpeechResultsEvent, SpeechErrorEvent } from '@react-native-voice/voice'

// Inside ChatInput component, add:
const [isRecording, setIsRecording] = useState(false)
const [isCancelling, setIsCancelling] = useState(false)
const touchStartY = useRef(0)

useEffect(() => {
  Voice.onSpeechResults = (e: SpeechResultsEvent) => {
    const result = e.value?.[0]
    if (result && !isCancelling) {
      onVoiceResult?.(result)
    }
    setIsRecording(false)
    setIsCancelling(false)
  }
  Voice.onSpeechError = (e: SpeechErrorEvent) => {
    console.warn('Voice error:', e.error)
    setIsRecording(false)
    setIsCancelling(false)
    Alert.alert('语音识别失败', '请重试')
  }
  return () => { Voice.destroy().then(Voice.removeAllListeners) }
}, [isCancelling, onVoiceResult])

const startRecording = async () => {
  try {
    setIsRecording(true)
    setIsCancelling(false)
    await Voice.start('zh-CN')
  } catch (e) {
    console.warn('Voice start error:', e)
    setIsRecording(false)
  }
}

const stopRecording = async () => {
  try {
    if (isCancelling) {
      await Voice.cancel()
    } else {
      await Voice.stop()
    }
  } catch (e) {
    console.warn('Voice stop error:', e)
  }
}
```

Update the hold-to-talk button with press/release handlers and a move handler for cancel detection:

```tsx
<Pressable
  className="flex-1 bg-white rounded-lg h-[36px] items-center justify-center border border-gray-200 active:bg-gray-100"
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
    {isRecording ? (isCancelling ? '松开取消' : '松开发送') : '按住 说话'}
  </Text>
</Pressable>
```

Also expose `isRecording` and `isCancelling` for VoiceOverlay:
```tsx
// Add to Props type:
onRecordingStateChange?: (recording: boolean, cancelling: boolean) => void
```

Call it whenever state changes:
```tsx
useEffect(() => {
  onRecordingStateChange?.(isRecording, isCancelling)
}, [isRecording, isCancelling, onRecordingStateChange])
```

**Step 3: Wire VoiceOverlay in ChatPanel**

In `ChatPanel.tsx`:
```tsx
const [isRecording, setIsRecording] = useState(false)
const [isCancelling, setIsCancelling] = useState(false)

// In render:
<VoiceOverlay isRecording={isRecording} isCancelling={isCancelling} />

// On ChatInput:
<ChatInput
  onSend={sendMessage}
  disabled={isStreaming}
  onPlusPress={() => setPlusPanelVisible(v => !v)}
  onVoiceResult={(text) => sendMessage(text)}
  onRecordingStateChange={(r, c) => { setIsRecording(r); setIsCancelling(c) }}
/>
```

**Step 4: Test voice input**

Run on device (not simulator — voice needs mic). Hold "按住说话" → VoiceOverlay appears. Speak → release → text sent. Slide up → cancel indicator → release → cancelled.

Note: `@react-native-voice/voice` requires native build (`npx expo prebuild` + `npx expo run:ios`). It won't work in Expo Go.

**Step 5: Commit**

```bash
git add src/components/chat/VoiceOverlay.tsx src/components/chat/ChatInput.tsx src/components/chat/ChatPanel.tsx
git commit -m "feat: add voice input with hold-to-talk and cancel gesture"
```

---

### Task 7: Polish — panel ↔ keyboard seamless switch & i18n

**Files:**
- Modify: `src/components/chat/ChatPanel.tsx` — seamless panel/keyboard switch logic
- Modify: `src/i18n/locales/zh.json` — add new strings

**Step 1: Add i18n strings**

In `zh.json`, add to `"chat"` section:
```json
"holdToTalk": "按住 说话",
"releaseToSend": "松开发送",
"releaseToCancel": "松开取消",
"recording": "正在录音...",
"voiceFailed": "语音识别失败，请重试",
"featureComingSoon": "功能开发中",
"needCameraPermission": "需要相机权限"
```

**Step 2: Implement seamless panel/keyboard switching**

In `ChatPanel.tsx`, the key logic:
- Track keyboard height with `useReanimatedKeyboardAnimation` or Keyboard events
- When "+" tapped and keyboard is open: set panelVisible=true first, THEN dismiss keyboard. Panel uses saved keyboard height so no gap.
- When input focused and panel is open: set panelVisible=false after keyboard reaches full height.

```tsx
import { Keyboard } from 'react-native'
import { useKeyboardHandler } from 'react-native-keyboard-controller'

// Track keyboard height
const keyboardHeightRef = useRef(280)

useKeyboardHandler({
  onMove: (e) => {
    'worklet'
    // Track on JS thread
  },
  onEnd: (e) => {
    if (e.height > 0) {
      keyboardHeightRef.current = e.height
    }
    // If keyboard opened and panel is visible, hide panel
    if (e.height > 0 && plusPanelVisible) {
      setPlusPanelVisible(false)
    }
  },
}, [plusPanelVisible])

const handlePlusPress = useCallback(() => {
  if (plusPanelVisible) {
    setPlusPanelVisible(false)
  } else {
    setPlusPanelVisible(true)
    Keyboard.dismiss()
  }
}, [plusPanelVisible])
```

**Step 3: Verify seamless switching**

Test: keyboard open → tap "+" → panel replaces keyboard without gap/flash. Tap input → keyboard replaces panel smoothly.

**Step 4: Commit**

```bash
git add src/components/chat/ChatPanel.tsx src/i18n/locales/zh.json
git commit -m "feat: seamless panel/keyboard switch and i18n strings"
```
