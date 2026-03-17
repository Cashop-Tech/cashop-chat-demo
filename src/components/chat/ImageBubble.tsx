import React, { useState } from 'react'
import { Image, Pressable, Modal, View } from 'react-native'

type Props = { uri: string }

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
