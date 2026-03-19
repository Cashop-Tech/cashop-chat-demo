import React, { useCallback } from 'react'
import { View, Text, Pressable, Alert } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Ionicons } from '@expo/vector-icons'
import * as ImagePicker from 'expo-image-picker'

type Props = {
  onImageSelected: (uri: string) => void
}

type PanelItem = {
  icon: keyof typeof Ionicons.glyphMap
  label: string
  onPress: () => void
}

export function PlusPanel({ onImageSelected }: Props) {
  const { t } = useTranslation()
  const handleAlbum = useCallback(async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    })
    if (!result.canceled && result.assets[0]) {
      onImageSelected(result.assets[0].uri)
    }
  }, [onImageSelected])

  const handleCamera = useCallback(async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync()
    if (status !== 'granted') {
      Alert.alert(t('chat.needCameraPermission'))
      return
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    })
    if (!result.canceled && result.assets[0]) {
      onImageSelected(result.assets[0].uri)
    }
  }, [onImageSelected])

  const handleStub = useCallback(() => {
    Alert.alert(t('chat.featureComingSoon'))
  }, [])

  const items: PanelItem[] = [
    { icon: 'images-outline', label: t('chat.album'), onPress: handleAlbum },
    { icon: 'camera-outline', label: t('chat.camera'), onPress: handleCamera },
    { icon: 'folder-outline', label: t('chat.file'), onPress: handleStub },
    { icon: 'location-outline', label: t('chat.location'), onPress: handleStub },
  ]

  return (
    <View className="flex-1 bg-chat-ai border-t border-chat-border">
      <View className="flex-row flex-wrap px-6 pt-5 gap-x-6 gap-y-4">
        {items.map((item) => (
          <Pressable
            key={item.label}
            testID={`plus-panel-${item.label}`}
            accessibilityLabel={item.label}
            onPress={item.onPress}
            className="items-center"
            style={{ width: 64 }}
          >
            <View className="w-14 h-14 rounded-xl bg-white items-center justify-center">
              <Ionicons name={item.icon} size={26} color="#555555" />
            </View>
            <Text className="text-xs text-gray-500 mt-1.5">{item.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  )
}
