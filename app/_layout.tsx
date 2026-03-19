import '../global.css'
import { configureReanimatedLogger, ReanimatedLogLevel } from 'react-native-reanimated'

configureReanimatedLogger({ level: ReanimatedLogLevel.warn, strict: false })

import React from 'react'
import { View } from 'react-native'
import { Stack } from 'expo-router'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import '@/i18n'

// KeyboardProvider is a native module — gracefully degrade in Expo Go
let KeyboardProvider: React.ComponentType<{ children: React.ReactNode }> | null = null
try {
  KeyboardProvider = require('react-native-keyboard-controller').KeyboardProvider
} catch {
  // Not available in Expo Go
}

const MaybeKeyboardProvider = KeyboardProvider ?? View

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <MaybeKeyboardProvider style={{ flex: 1 }}>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="chat" options={{ presentation: 'card' }} />
            <Stack.Screen
              name="product/[id]"
              options={{ headerShown: true, title: '', presentation: 'card' }}
            />
            <Stack.Screen name="test-seed" options={{ presentation: 'transparentModal' }} />
          </Stack>
        </MaybeKeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
