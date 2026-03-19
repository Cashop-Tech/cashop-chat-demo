import React, { useState } from 'react'
import { ScrollView, Pressable, Text } from 'react-native'
import type { QuickReply } from '@/types/chat'

type Props = {
  replies: QuickReply[]
  onPress: (reply: QuickReply) => void
}

export function QuickReplies({ replies, onPress }: Props) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)

  if (replies.length === 0) return null

  const handlePress = (reply: QuickReply, index: number) => {
    if (selectedIndex !== null) return
    setSelectedIndex(index)
    onPress(reply)
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, gap: 8 }}
    >
      {replies.map((reply, index) => (
        <Pressable
          key={reply.text}
          onPress={() => handlePress(reply, index)}
          className={`rounded-full px-4 py-2 border ${
            selectedIndex === index
              ? 'bg-chat-user border-chat-user'
              : reply.style === 'primary'
              ? 'bg-chat-user border-chat-user'
              : reply.style === 'destructive'
              ? 'bg-white border-chat-error'
              : 'bg-white border-chat-border'
          }`}
          style={selectedIndex !== null && selectedIndex !== index ? { opacity: 0.3 } : undefined}
        >
          <Text
            className={`text-sm font-medium ${
              selectedIndex === index || reply.style === 'primary'
                ? 'text-white'
                : reply.style === 'destructive'
                ? 'text-chat-error'
                : 'text-gray-700'
            }`}
          >
            {reply.text}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  )
}
