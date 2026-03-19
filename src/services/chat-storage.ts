import * as SQLite from 'expo-sqlite'
import type { ChatMessage, ChatContent } from '@/types/chat'

// --- Interface (swap implementation to switch local ↔ remote) ---

export interface ChatStorage {
  getRecentMessages(limit: number): Promise<ChatMessage[]>
  getMessagesBefore(beforeTimestamp: number, beforeId: string, limit: number): Promise<ChatMessage[]>
  saveMessage(message: ChatMessage): Promise<void>
  saveMessages(messages: ChatMessage[]): Promise<void>
  hasMoreBefore(beforeTimestamp: number, beforeId: string): Promise<boolean>
  saveFeedback(messageId: string, type: 'positive' | 'negative', reason?: string): Promise<void>
  deleteMessage(messageId: string): Promise<void>
  clearAllMessages(): Promise<void>
  searchMessages(keyword: string, limit?: number): Promise<ChatMessage[]>
}

// --- SQLite implementation ---

const DB_NAME = 'chat.db'

class SQLiteChatStorage implements ChatStorage {
  private db: SQLite.SQLiteDatabase | null = null

  private async getDb(): Promise<SQLite.SQLiteDatabase> {
    if (!this.db) {
      this.db = await SQLite.openDatabaseAsync(DB_NAME)
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS messages (
          id TEXT PRIMARY KEY,
          role TEXT NOT NULL,
          content TEXT NOT NULL,
          timestamp INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_messages_timestamp ON messages(timestamp DESC);
        CREATE TABLE IF NOT EXISTS feedback (
          messageId TEXT PRIMARY KEY,
          type TEXT NOT NULL,
          reason TEXT,
          timestamp INTEGER NOT NULL
        );
      `)
    }
    return this.db
  }

  async getRecentMessages(limit: number): Promise<ChatMessage[]> {
    const db = await this.getDb()
    const rows = await db.getAllAsync<{
      id: string; role: string; content: string; timestamp: number
    }>(
      'SELECT id, role, content, timestamp FROM messages ORDER BY timestamp DESC, id DESC LIMIT ?',
      [limit],
    )
    // Return in chronological order (oldest first)
    return rows.reverse().map(this.rowToMessage)
  }

  async getMessagesBefore(beforeTimestamp: number, beforeId: string, limit: number): Promise<ChatMessage[]> {
    const db = await this.getDb()
    const rows = await db.getAllAsync<{
      id: string; role: string; content: string; timestamp: number
    }>(
      'SELECT id, role, content, timestamp FROM messages WHERE timestamp < ? OR (timestamp = ? AND id < ?) ORDER BY timestamp DESC, id DESC LIMIT ?',
      [beforeTimestamp, beforeTimestamp, beforeId, limit],
    )
    // Return in chronological order (oldest first)
    return rows.reverse().map(this.rowToMessage)
  }

  async saveMessage(message: ChatMessage): Promise<void> {
    const db = await this.getDb()
    await db.runAsync(
      'INSERT OR REPLACE INTO messages (id, role, content, timestamp) VALUES (?, ?, ?, ?)',
      [message.id, message.role, JSON.stringify(message.content), message.timestamp],
    )
  }

  async saveMessages(messages: ChatMessage[]): Promise<void> {
    const db = await this.getDb()
    await db.withTransactionAsync(async () => {
      for (const msg of messages) {
        await db.runAsync(
          'INSERT OR REPLACE INTO messages (id, role, content, timestamp) VALUES (?, ?, ?, ?)',
          [msg.id, msg.role, JSON.stringify(msg.content), msg.timestamp],
        )
      }
    })
  }

  async hasMoreBefore(beforeTimestamp: number, beforeId: string): Promise<boolean> {
    const db = await this.getDb()
    const row = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM messages WHERE timestamp < ? OR (timestamp = ? AND id < ?)',
      [beforeTimestamp, beforeTimestamp, beforeId],
    )
    return (row?.count ?? 0) > 0
  }

  async saveFeedback(messageId: string, type: 'positive' | 'negative', reason?: string): Promise<void> {
    const db = await this.getDb()
    await db.runAsync(
      'INSERT OR REPLACE INTO feedback (messageId, type, reason, timestamp) VALUES (?, ?, ?, ?)',
      [messageId, type, reason ?? null, Date.now()],
    )
  }

  async deleteMessage(messageId: string): Promise<void> {
    const db = await this.getDb()
    await db.runAsync('DELETE FROM messages WHERE id = ?', [messageId])
  }

  async clearAllMessages(): Promise<void> {
    const db = await this.getDb()
    await db.runAsync('DELETE FROM messages')
    await db.runAsync('DELETE FROM feedback')
  }

  async searchMessages(keyword: string, limit = 20): Promise<ChatMessage[]> {
    const db = await this.getDb()
    const rows = await db.getAllAsync<{
      id: string; role: string; content: string; timestamp: number
    }>(
      'SELECT id, role, content, timestamp FROM messages WHERE content LIKE ? ORDER BY timestamp DESC LIMIT ?',
      [`%${keyword}%`, limit],
    )
    return rows.map(this.rowToMessage)
  }

  private rowToMessage(row: { id: string; role: string; content: string; timestamp: number }): ChatMessage {
    return {
      id: row.id,
      role: row.role as ChatMessage['role'],
      content: JSON.parse(row.content) as ChatContent[],
      timestamp: row.timestamp,
    }
  }
}

export const chatStorage: ChatStorage = new SQLiteChatStorage()
