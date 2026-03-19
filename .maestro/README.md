# Maestro E2E 自动化测试

## 环境准备

### 1. 安装 Maestro

```bash
curl -Ls "https://get.maestro.mobile.dev" | bash
maestro --version
```

### 2. 构建 dev-client（Maestro 不支持 Expo Go）

```bash
npx expo run:ios      # iOS 模拟器
npx expo run:android  # Android 模拟器
```

## 运行测试

```bash
# 全部测试
maestro test .maestro/flows/

# 单个测试
maestro test .maestro/flows/01_send_message.yaml
maestro test .maestro/flows/02_history_loading.yaml
maestro test .maestro/flows/03_keyboard_interaction.yaml

# 按标签筛选
maestro test --tags chat .maestro/flows/
maestro test --tags keyboard .maestro/flows/
```

## 可视化调试

```bash
maestro studio
```

在浏览器里实时查看元素树、点选生成测试步骤。

## 测试架构

### Deep Link 数据注入

通过 `cashop-chat-demo://test-seed` 注入 30 条历史消息到 SQLite：

```bash
# Maestro 中使用
- openLink: "cashop-chat-demo://test-seed?action=seed"   # 注入数据
- openLink: "cashop-chat-demo://test-seed?action=clear"  # 清除数据
```

代码位置：
- `src/services/chat-test-seed.ts` — seed/clear 逻辑
- `app/test-seed.tsx` — Deep link 路由页面

### 三组 Flow

| Flow | 场景 | 标签 | 覆盖内容 |
|------|------|------|---------|
| `01_send_message` | 发送消息 | chat, send, smoke | 输入发送、流式回复、停止生成、快捷回复 |
| `02_history_loading` | 历史记录 | chat, history, scroll | 数据注入、上滑分页、加载旧消息、"没有更多" |
| `03_keyboard_interaction` | 键盘交互 | keyboard, panel, core | 弹起/收回、Plus面板切换、语音模式、拖拽收键盘 |

### testID 清单

| testID | 组件 | 位置 |
|--------|------|------|
| `chat-text-input` | 文字输入框 | ChatInput.tsx |
| `chat-send-btn` | 发送按钮 | ChatInput.tsx |
| `chat-camera-btn` | 相机按钮 | ChatInput.tsx |
| `chat-voice-toggle-btn` | 语音/文字切换 | ChatInput.tsx |
| `chat-plus-btn` | 加号按钮 | ChatInput.tsx |
| `chat-message-list` | 消息列表 | ChatPanel.tsx |
| `chat-no-more-history` | "没有更多消息" | ChatPanel.tsx |
| `chat-loading-more` | 加载指示器 | ChatPanel.tsx |
| `test-seed-screen` | 数据注入页面 | test-seed.tsx |
| `test-seed-status` | 注入状态文案 | test-seed.tsx |
