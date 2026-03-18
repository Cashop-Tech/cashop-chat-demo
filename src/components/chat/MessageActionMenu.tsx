import React from 'react'
import { View, Text, Pressable, Modal } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'

type MenuItem = {
  key: string
  icon: keyof typeof Ionicons.glyphMap
  label: string
  onPress: () => void
  destructive?: boolean
}

type Props = {
  visible: boolean
  messageRole: 'user' | 'assistant' | 'system'
  position: { top: number; right?: number; left?: number }
  onCopy: () => void
  onRegenerate?: () => void
  onDelete: () => void
  onClose: () => void
}

export function MessageActionMenu({
  visible, messageRole, position, onCopy, onRegenerate, onDelete, onClose,
}: Props) {
  const { t } = useTranslation()

  if (!visible) return null

  const menuItems: MenuItem[] = [
    { key: 'copy', icon: 'copy-outline', label: t('chat.messageMenu.copy'), onPress: onCopy },
    ...(messageRole === 'assistant' && onRegenerate
      ? [{ key: 'regenerate', icon: 'refresh-outline' as keyof typeof Ionicons.glyphMap, label: t('chat.messageMenu.regenerate'), onPress: onRegenerate }]
      : []),
    { key: 'delete', icon: 'trash-outline', label: t('chat.messageMenu.delete'), onPress: onDelete, destructive: true },
  ]

  return (
    <Modal visible transparent animationType="fade">
      <Pressable onPress={onClose} style={{ flex: 1 }}>
        <View
          style={{
            position: 'absolute',
            top: position.top,
            ...(position.right !== undefined ? { right: position.right } : {}),
            ...(position.left !== undefined ? { left: position.left } : {}),
            minWidth: 120,
            backgroundColor: '#fff',
            borderRadius: 12,
            paddingVertical: 4,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.15,
            shadowRadius: 8,
            elevation: 5,
          }}
        >
          {menuItems.map((item) => (
            <Pressable
              key={item.key}
              onPress={() => { item.onPress(); onClose() }}
              className="flex-row items-center gap-x-2 px-4 py-2.5"
            >
              <Ionicons
                name={item.icon}
                size={16}
                color={item.destructive ? '#EF4444' : '#374151'}
              />
              <Text
                className={`text-sm ${item.destructive ? 'text-red-500' : 'text-gray-700'}`}
              >
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </Pressable>
    </Modal>
  )
}
