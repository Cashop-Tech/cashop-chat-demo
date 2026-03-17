import React from 'react'
import { View, Text } from 'react-native'
import type { SystemNotification } from '@/types/chat'

type Props = { notification: SystemNotification }

const LEVEL_STYLES = {
  info: { bg: 'bg-chat-info/10', border: 'border-chat-info/30', text: 'text-chat-info', icon: 'ℹ️' },
  warning: { bg: 'bg-chat-warning/10', border: 'border-chat-warning/30', text: 'text-chat-warning', icon: '⚠️' },
  error: { bg: 'bg-chat-error/10', border: 'border-chat-error/30', text: 'text-chat-error', icon: '❌' },
}

export function SystemNotificationCard({ notification }: Props) {
  const style = LEVEL_STYLES[notification.level]

  return (
    <View className={`mt-2 w-full ${style.bg} rounded-xl border ${style.border} p-3`}>
      <View className="flex-row items-center gap-x-1.5 mb-1">
        <Text>{style.icon}</Text>
        <Text className={`text-sm font-semibold ${style.text}`}>{notification.title}</Text>
      </View>
      <Text className="text-sm text-gray-700">{notification.message}</Text>
    </View>
  )
}
