# 聊天历史消息加载方案设计

## 核心需求

- 单会话模式，进入聊天页自动加载最近消息
- SQLite 本地存储，接口抽象后续可切后端
- 分页加载 15 条/页，上滑到顶部加载更早消息
- 加载时保持滚动位置不跳动（微信方案）
- 无历史消息时不展示任何提示

---

## 1. 数据层设计

### SQLite 表结构

```sql
CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  role TEXT NOT NULL,           -- 'user' | 'assistant' | 'system'
  content TEXT NOT NULL,        -- JSON 序列化的 ChatContent[]
  timestamp INTEGER NOT NULL    -- 毫秒时间戳，用于排序和分页
);

CREATE INDEX idx_messages_timestamp ON messages(timestamp DESC);
```

- `content` 存 JSON 字符串，因为 `ChatContent` 是联合类型，拍平成列没有意义
- `timestamp DESC` 索引保证分页查询性能

### 存储层抽象接口

```typescript
// src/services/chat-storage.ts
interface ChatStorage {
  getRecentMessages(limit: number): Promise<ChatMessage[]>
  getMessagesBefore(beforeTimestamp: number, limit: number): Promise<ChatMessage[]>
  saveMessage(message: ChatMessage): Promise<void>
  saveMessages(messages: ChatMessage[]): Promise<void>
  hasMoreBefore(beforeTimestamp: number): Promise<boolean>
}
```

当前实现 `SQLiteChatStorage`，后续切后端只需实现 `ApiChatStorage`，上层代码不动。

---

## 2. Zustand Store 改造

### 新增状态

```typescript
interface ChatState {
  // 现有
  messages: ChatMessage[]

  // 新增
  isLoadingHistory: boolean    // 加载历史中
  hasMoreHistory: boolean      // 是否还有更早消息
  isInitialized: boolean       // 首次加载完成

  // 新增方法
  initMessages(): Promise<void>
  loadMoreHistory(): Promise<void>
}
```

### initMessages

ChatPanel mount 时调用，从 SQLite 加载最近 15 条：

```typescript
initMessages: async () => {
  const messages = await storage.getRecentMessages(PAGE_SIZE)
  const hasMore = messages.length === PAGE_SIZE
    ? await storage.hasMoreBefore(messages[messages.length - 1].timestamp)
    : false

  set({ messages, hasMoreHistory: hasMore, isInitialized: true })
}
```

### loadMoreHistory

上滑触发，加载更早的 15 条：

```typescript
loadMoreHistory: async () => {
  const { isLoadingHistory, hasMoreHistory, messages } = get()
  if (isLoadingHistory || !hasMoreHistory) return

  set({ isLoadingHistory: true })

  try {
    const oldest = messages[messages.length - 1]
    const olderMessages = await storage.getMessagesBefore(oldest.timestamp, PAGE_SIZE)

    set({
      messages: [...messages, ...olderMessages],
      hasMoreHistory: olderMessages.length === PAGE_SIZE,
    })
  } finally {
    set({ isLoadingHistory: false })
  }
}
```

---

## 3. 消息持久化时机

| 事件 | 操作 |
|------|------|
| 用户发送消息 | 立即 `saveMessage` |
| AI 流式响应完成 | `saveMessage`（完整消息） |
| AI 流式被取消 | `saveMessage`（已有部分内容） |
| 操作确认/取消 | `saveMessage`（系统消息） |

不保存流式中间状态，只保存最终结果。

---

## 4. 上滑加载交互

### FlatList 配置

```tsx
<FlatList
  inverted
  data={messages}
  keyExtractor={(item) => item.id}
  onEndReached={loadMoreHistory}
  onEndReachedThreshold={0.3}
  maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
  ListFooterComponent={/* inverted 后 Footer 显示在视觉顶部 */}
/>
```

### 顶部指示器

```tsx
ListFooterComponent={
  isLoadingHistory ? (
    <View style={styles.loadingMore}>
      <ActivityIndicator size="small" />
    </View>
  ) : !hasMoreHistory && messages.length > PAGE_SIZE ? (
    <View style={styles.noMore}>
      <Text>— 没有更多消息了 —</Text>
    </View>
  ) : null
}
```

- 加载中：顶部显示 loading 菊花
- 消息超过一页且全部加载完：显示"没有更多消息了"
- 消息不足一页或无历史消息：不显示任何内容

### 防重复加载

- `isLoadingHistory` 状态锁防止并发请求
- `hasMoreHistory` 判断是否还有更多数据
- `onEndReachedThreshold={0.3}` 距顶部 30% 时预加载

### 位置保持

- inverted FlatList 追加数据到数组末尾（视觉上方）天然不跳
- `maintainVisibleContentPosition` 作为保险（iOS 原生支持，Android RN 0.72+）
- 使用 `message.id` 作为 key，避免 index 导致重渲染

---

## 5. 加载流程

```
App 启动
  → ChatPanel mount
  → initMessages()
  → SQLite 查最近 15 条 + hasMore 判断
  → set({ messages, hasMoreHistory, isInitialized: true })
  → 渲染消息列表（或 Welcome 页面）

用户上滑浏览消息
  → 滚动到距顶部 30%
  → 触发 onEndReached → loadMoreHistory()
  → isLoadingHistory = true，顶部出现菊花
  → SQLite 查询 15 条旧消息
  → 数据追加到数组末尾（视觉上方）
  → 滚动位置不变，用户无感知
  → isLoadingHistory = false，菊花消失
  → 继续上滑直到 hasMoreHistory = false
```

---

## 6. 技术依赖

- `expo-sqlite` — SQLite 数据库
- 现有 Zustand store 改造
- 现有 inverted FlatList 改造

---

## 7. 后续切后端扩展点

当对接真实后端时：

1. 实现 `ApiChatStorage`，符合 `ChatStorage` 接口
2. 本地 SQLite 作为缓存层保留，实现离线可用
3. 增加同步逻辑：优先读本地 → 后台同步远程 → 增量更新本地
