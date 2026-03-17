import React from 'react'
import { ScrollView, Pressable, Text } from 'react-native'
import type { QuickReply } from '@/types/chat'

type Props = {
  replies: QuickReply[]
  onPress: (reply: QuickReply) => void
}

export function QuickReplies({ replies, onPress }: Props) {
  if (replies.length === 0) return null

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, gap: 8 }}
    >
      {replies.map((reply, index) => (
        <Pressable
          key={index}
          onPress={() => onPress(reply)}
          className={`rounded-full px-4 py-2 border ${
            reply.style === 'primary'
              ? 'bg-chat-user border-chat-user'
              : reply.style === 'destructive'
              ? 'bg-white border-chat-error'
              : 'bg-white border-chat-border'
          }`}
        >
          <Text
            className={`text-sm font-medium ${
              reply.style === 'primary'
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
