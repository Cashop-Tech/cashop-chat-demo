import React, { useEffect } from 'react'
import { Text } from 'react-native'
import Animated, {
  useAnimatedStyle,
  withRepeat,
  withTiming,
  useSharedValue,
} from 'react-native-reanimated'

type Props = {
  text: string
  isStreaming: boolean
}

export function StreamingText({ text, isStreaming }: Props) {
  const cursorOpacity = useSharedValue(1)

  useEffect(() => {
    if (isStreaming) {
      cursorOpacity.value = withRepeat(
        withTiming(0, { duration: 500 }),
        -1,
        true,
      )
    } else {
      cursorOpacity.value = 0
    }
  }, [isStreaming, cursorOpacity])

  const cursorStyle = useAnimatedStyle(() => ({
    opacity: cursorOpacity.value,
  }))

  // Simple markdown: **bold** and *italic*
  const segments = parseSimpleMarkdown(text)

  return (
    <Text className="text-sm leading-6">
      {segments.map((seg, i) => (
        <Text
          key={i}
          className={seg.bold ? 'font-bold' : seg.italic ? 'italic' : ''}
        >
          {seg.text}
        </Text>
      ))}
      {isStreaming && (
        <Animated.Text style={cursorStyle} className="text-sm">
          ▊
        </Animated.Text>
      )}
    </Text>
  )
}

type Segment = { text: string; bold?: boolean; italic?: boolean }

function parseSimpleMarkdown(text: string): Segment[] {
  const segments: Segment[] = []
  const regex = /\*\*(.+?)\*\*|\*(.+?)\*/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: text.slice(lastIndex, match.index) })
    }
    if (match[1]) segments.push({ text: match[1], bold: true })
    else if (match[2]) segments.push({ text: match[2], italic: true })
    lastIndex = regex.lastIndex
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex) })
  }

  return segments.length > 0 ? segments : [{ text }]
}
