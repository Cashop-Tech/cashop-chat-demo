# Maestro 聊天基础体验测试设计

## 目标

用 Maestro 验证聊天页三个核心体验维度在 iOS 模拟器上的表现质量，超越功能通过性测试，关注动效流畅度、过渡一致性和视觉稳定性。

## 验证策略

- **截图关键帧** — 每个关键状态点 `takeScreenshot`，后续回归对比
- **时间阈值断言** — `assertVisible` + `maxTimeout` 卡响应时间
- **录屏留档** — Maestro 自动录制完整操作视频，人眼复查动效

## 测试文件

| 文件 | 覆盖维度 | Tag |
|------|----------|-----|
| `12_chat_ux_history_loading.yaml` | 上拉加载历史记录 | ux, history |
| `13_chat_ux_keyboard_panel.yaml` | 键盘面板切换 | ux, keyboard |
| `14_chat_ux_message_animation.yaml` | 收发消息动效 | ux, animation |

## 流程 12: 上拉加载历史记录

**场景:**
1. 初始进入 — 最新消息在底部，列表可见
2. 上拉触发加载 — loading 指示器出现（300ms 内）
3. 加载完成 — 历史消息出现（1000ms 内），列表位置不跳动
4. 到顶状态 — "没有更多消息了" 提示（500ms 内）

**截图关键帧:**
- `history_01_initial` — 进入聊天初始状态
- `history_02_loading` — 上拉加载中
- `history_03_loaded` — 加载完成，列表稳定
- `history_04_no_more` — 到顶状态
- `history_05_back_to_bottom` — 滑回底部，最新消息可见

## 流程 13: 键盘面板切换

**场景:**
1. 点击输入框 → 键盘弹起，输入框不被遮挡
2. 键盘开着点 Plus → 键盘收起，Plus 面板无缝替换（无白色间隙）
3. 无键盘状态点 Plus → 面板平滑滑入
4. Plus 面板开着点输入框 → 面板收起，键盘弹起，无跳动
5. 滑动消息列表 → 键盘/面板全部收起
6. 语音模式切换 → 输入框变为按住说话

**截图关键帧:**
- `keyboard_01_closed` — 初始无键盘
- `keyboard_02_open` — 键盘弹起
- `keyboard_03_plus_panel` — Plus 面板替换键盘
- `keyboard_04_panel_to_input` — 面板切回输入框+键盘
- `keyboard_05_scroll_dismiss` — 滑动收起一切
- `keyboard_06_voice_mode` — 语音模式

## 流程 14: 收发消息动效

**场景:**
1. 发送消息 → 气泡入场，列表自动滚到底
2. 发送后 → 输入框清空，发送按钮消失
3. AI 回复 → 流式文字填充
4. 流式完成 → 快捷回复按钮出现
5. 快速连发 → 多条消息依次入场，不堆叠
6. 长文本 → "展开" 按钮可点击

**截图关键帧:**
- `msg_01_before_send` — 输入文字状态
- `msg_02_sent` — 用户消息入场
- `msg_03_streaming` — AI 流式回复中
- `msg_04_complete` — 回复完成 + 快捷回复
- `msg_05_rapid_send` — 连发后列表状态
- `msg_06_long_text` — 长文本折叠态
