# WeChat-style Chat Input Design

## Overview

Redesign ChatInput to match WeChat's chat input bar interaction, including auto-resize input, send button toggle, voice input, "+" panel with image sending, and smooth keyboard/panel animations with zero flicker.

## Layout States

```
Default:      [mic]  [placeholder text...]     [+]
Has text:     [mic]  [user input____]        [Send]
Voice mode:   [kbd]  [   Hold to Talk   ]      [+]
Panel open:   [mic]  [placeholder text...]     [+]
              [Photo] [Camera] [File] [Location]
```

## Components

### 1. ChatInput (rewrite)
- Left: voice/keyboard toggle button (Ionicons `mic-outline` / `keypad-outline`)
- Center: TextInput (auto-resize, 1-4 lines, scrollable beyond 4)
- Center (voice mode): "Hold to Talk" Pressable button
- Right: "+" icon (default) OR "Send" button (when text is non-empty)

### 2. PlusPanel
- Fixed height = last known keyboard height (default 280pt)
- Grid layout: 相册(Album), 拍照(Camera), 文件(File placeholder), 位置(Location placeholder)
- Album: `expo-image-picker` launchImageLibraryAsync
- Camera: `expo-image-picker` launchCameraAsync
- Others: Toast "功能开发中"

### 3. VoiceRecorder
- Overlay modal centered on screen
- States: recording (green waveform), cancel (red "Release to Cancel"), processing
- `@react-native-voice/voice` for system-level STT
- On success: auto-send recognized text
- On failure: Toast error

### 4. ImageBubble
- New chat content type: `image` with `uri` field
- Rounded thumbnail (max 200x200), tap to preview full-screen
- AI mock response: random from preset image-recognition replies

## Keyboard & Animation Strategy

### No KeyboardAvoidingView
Use `react-native-keyboard-controller` for frame-by-frame keyboard tracking:

- `KeyboardProvider` wraps app root
- `useReanimatedKeyboardAnimation` gives animated `height` and `progress` values
- Input bar position driven by animated `translateY`
- FlatList `contentContainerStyle` animated `paddingBottom`

### Panel ↔ Keyboard Seamless Switch
1. Tap "+": render panel behind keyboard (height = keyboard height), then dismiss keyboard
2. Tap input: show keyboard, hide panel after keyboard fully open
3. Never both visible simultaneously, never gap between transitions

### Anti-Flicker Measures
1. No `KeyboardAvoidingView` (discrete layout jumps = flicker source)
2. Reanimated-driven animations synced to keyboard frames
3. Streaming → final message: reuse same message ID to avoid list remove+insert
4. `maintainVisibleContentPosition` on FlatList
5. Voice/keyboard toggle: same container height, only swap inner content
6. Plus panel: pre-rendered with memorized keyboard height

## Data Flow Changes

### New Chat Content Type
```typescript
type ImageContent = {
  type: 'image'
  uri: string
}
```
Add to `ChatContent` union type.

### New Store Actions
- `sendImage(uri: string)`: Add image message, trigger mock AI image-recognition response
- Voice input result feeds into existing `sendMessage(text)`

### Mock Image Recognition
Add to stream-simulator: when message contains image content, return random response:
- "这看起来是一双运动鞋，要我帮你找同款比价吗？"
- "这是一款护肤品，要我查一下海淘价格吗？"
- "收到你的图片！这个商品我可以帮你查物流和比价。"

## Dependencies
- `react-native-keyboard-controller` — smooth keyboard animation
- `expo-image-picker` — album & camera
- `@react-native-voice/voice` — system STT
- `expo-image-manipulator` (optional) — thumbnail generation

## Implementation Priority
1. Input bar layout rewrite (auto-resize + send/plus toggle)
2. Keyboard animation (replace KeyboardAvoidingView)
3. "+" panel with image sending
4. Voice input
5. Image bubble display + AI mock response
