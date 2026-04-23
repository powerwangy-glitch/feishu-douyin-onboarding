# 飞书抖音直播间懒人包专项（v3.1）- 自动定时任务版

一个给「直播间新手用户」准备的 OpenClaw 入职包：安装后用 3 分钟完成个性化配置，并在接下来的 7 天里每天 14:00 主动提醒/请缨，帮助用户建立使用习惯。

## 解决什么问题

直播间/新用户常见的 3 个卡点：

1. 不知道 AI 助手能干什么，缺少 Aha Moment
2. 不知道怎么“配置”，也不愿意学命令
3. 前 7 天不形成习惯，后面就再也不用了

这个包把「价值展示 → 轻量对话配置 → 自动化跟进」串成一个闭环：

1. 安装后立即给出欢迎引导，用户回复“开始”即可进入问答
2. 7 个问题收集用户偏好并写入本地配置（USER / MEMORY / SOUL / IDENTITY 等）
3. 自动安装 3 个基础能力包（图片、浏览器、自动迭代）
4. （可选）注册每天 14:00 的 7 天主动关怀提醒，像“运营动作”一样持续触达

## 核心能力

- 3 分钟对话式 onboarding：无需命令，像聊天一样回答即可
- Aha Moment 前置：尝试读取用户真实日历/任务数据做即时洞察（拿不到则自动降级）
- 7 天主动关怀：每天 14:00 发送“日程/任务概览 + 推荐动作 + 可选项”
- 防骚扰策略（配置层面）：超过 7 天自动停止；支持用户回复“不用了”跳过当天
- 技能包捆绑：安装即拥有 “设计/搜索/进化” 三个基础能力

## 使用方式（用户视角）

1. 用户把 zip 包拖进飞书对话框
2. 在飞书里走安装触发（OpenClaw 安装 skill）
3. 收到欢迎消息后回复“开始”
4. 按提示回答问题，完成后自动生成配置并安装捆绑技能

## 依赖与权限

### 依赖

- OpenClaw：`>= 0.9.0`
- 本机可执行 `node`

### 需要的工具/权限（OpenClaw tools）

在 `package.json` 的 `openclaw.tools` 中声明了：

- `feishu_get_user`：读取用户基础信息
- `feishu_calendar_event`：读取今日日程（用于洞察/提醒）
- `feishu_task_task`：读取任务（用于洞察/提醒）
- `feishu_bitable_app_table_record`：可选记录/沉淀数据

如果用户不授权，流程会自动降级为“演示/说明式”体验，但仍可完成 onboarding。

## 7 天提醒是怎么实现的

这份包不依赖系统 `crontab` / `launchd`，而是通过 OpenClaw 的 cron 机制（`~/.openclaw/cron/jobs.json`）注册一个 job：

- 创建逻辑：`scripts/post-install.js`
- 任务名称：`lobster-daily-check`
- Cron 表达式：`0 14 * * *`（每天 14:00）
- 任务输出：`scripts/daily-check.js` 负责生成要发给用户的消息文本

对应逻辑文件：

- 安装后注册 cron：`scripts/post-install.js`
- 每日检查生成消息：`scripts/daily-check.js`
- cron 执行包装器（可选）：`scripts/cron-executor.js`
- 消息模板：`scripts/daily-message-templates.js`
- 规则配置：`config/daily-check.yaml`

### 如何验证“真的会提醒”

发布前/联调时建议做 3 个检查：

1. 安装后检查是否写入 job：`~/.openclaw/cron/jobs.json` 中应存在 `name: lobster-daily-check`
2. 手动测试消息生成：运行 `node scripts/daily-check.js --test` 应能输出一段完整消息
3. 确认 OpenClaw 的 cron runner 能把 job 的 payload 真的执行并投递到飞书（不同运行环境实现可能不同）

> 注意：如果 cron runner 只把 payload 当作“文本对话”而不执行脚本，那么 job 看起来注册成功但不会产生实际提醒。发布前建议在真实环境做一次端到端验证。

## 配置项（可用于做不同版本的入职包）

`package.json` 的 `openclaw.config` 支持：

- `auto_start`：安装后是否自动开始培训（默认 true）
- `read_real_data`：是否读取真实日历/任务数据（默认 true）
- `install_skills`：是否自动安装捆绑技能包（默认 true）
- `daily_check`：是否启用 7 天每日主动关怀（默认 true）

## 捆绑技能包

基础能力（默认自动安装）：

- `ai-image-gen`：图片生成/设计
- `self-improving-agent`：自我迭代
- `agent-browser`：网页交互/信息抓取

进阶能力（可选）：

- `follow-builders`：聚合建造者内容、生成摘要
- `meeting-assistant`：会议纪要转任务闭环

## 发布建议（GitHub + ClawHub）

如果你的发布平台支持“从 GitHub 导入”，推荐流程是：

1. 建一个 GitHub 仓库（放源代码目录：`飞书抖音直播间懒人包专项/`）
2. 打一个 Release，把可安装的 zip 作为 Release Asset
3. 在 ClawHub 的发布页登录后，选择“从 GitHub 导入”或“上传包”（以平台实际入口为准）

如果平台只支持“手动上传包”，那 GitHub 主要用于开源/版本管理与发布说明，ClawHub 仍需手动上传。

## 安全与隐私

- 本包会在本地 `~/.openclaw/` 下写入状态与配置文件（用于恢复流程/生成个性化配置/记录提醒状态）。
- 日程/任务等数据的读取依赖用户授权，且应仅用于生成提醒与建议。建议发布页明确说明：读取哪些数据、用于什么目的、是否存储以及存储位置。

## License

MIT

