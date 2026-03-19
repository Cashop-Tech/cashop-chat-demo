/**
 * Deep link 路由: cashop-chat-demo://test-seed
 * 用于 Maestro 测试注入数据，仅开发环境可用
 *
 * 参数:
 *   ?action=seed   — 注入 30 条测试消息（默认）
 *   ?action=clear  — 清除测试消息
 */
import React, { useEffect, useState } from 'react'
import { View, Text } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import {
  seedTestMessages,
  clearTestMessages,
  seedRichCardMessages,
  seedLongTextMessages,
  seedManyMessages,
} from '@/services/chat-test-seed'
import { useChatStore } from '@/store/chat-store'

export default function TestSeedScreen() {
  const { action = 'seed' } = useLocalSearchParams<{ action?: string }>()
  const router = useRouter()
  const [status, setStatus] = useState('running')
  const [count, setCount] = useState(0)

  useEffect(() => {
    ;(async () => {
      try {
        switch (action) {
          case 'clear':
            await clearTestMessages()
            setStatus('cleared')
            break
          case 'seed-rich': {
            const n = await seedRichCardMessages()
            setCount(n)
            setStatus('seeded')
            break
          }
          case 'seed-long-text': {
            const n = await seedLongTextMessages()
            setCount(n)
            setStatus('seeded')
            break
          }
          case 'seed-many': {
            const n = await seedManyMessages()
            setCount(n)
            setStatus('seeded')
            break
          }
          default: {
            const n = await seedTestMessages()
            setCount(n)
            setStatus('seeded')
            break
          }
        }
        // 刷新 store 中的消息列表
        await useChatStore.getState().initMessages()
        // 1 秒后自动返回
        setTimeout(() => router.back(), 1000)
      } catch (e) {
        setStatus('error')
        console.error('Test seed error:', e)
      }
    })()
  }, [action])

  return (
    <View testID="test-seed-screen" style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
      <Text testID="test-seed-status" style={{ fontSize: 18, fontWeight: '600' }}>
        {status === 'running' && 'Seeding...'}
        {status === 'seeded' && `Seeded ${count} messages`}
        {status === 'cleared' && 'Cleared'}
        {status === 'error' && 'Error'}
      </Text>
    </View>
  )
}
