#!/usr/bin/env node

/**
 * 安装完成后的欢迎脚本
 * 显示完整的介绍信息
 */

const welcomeMessage = `
🎉 会议推进助手安装成功！

━━━━━━━━━━━━━━━━━━━━━

👤 关于作者

这个Skill来自 王勇 Power

他是飞书增长团队成员，也是抖音上卖了1万节OpenClaw课程的实战派讲师。

这个工具不是凭空想出来的——是在带了上千个学员、回答了上万个问题、
经历了无数次「实践→踩坑→反思→复盘→迭代」之后，才打磨出来的。

他发现：开完会≠有结果，任务写在纪要里≠有人执行。
于是做了这个「会议推进助手」，让每一次会议都真正产生结果。

━━━━━━━━━━━━━━━━━━━━━

🎯 它能做什么

1. 智能解析会议
   • 自动读取飞书妙记或会议纪要
   • 提取：会议主题、参会人、核心结论、任务清单、待确认项

2. 自动执行任务
   • 📝 写文档 → 自动创建飞书文档，按模板生成
   • 📅 定日程 → 自动创建会议，发送邀请
   • 💬 发消息 → 自动发送任务通知给负责人
   • 📊 建看板 → 自动创建多维表格，录入任务
   • 🔍 搜资料 → 自动搜索相关信息，整理摘要
   • 📧 发邮件 → 自动生成邮件，发送跟进

3. 主动跟进进度
   • ⏰ 任务截止前1天：自动提醒负责人
   • ⏰ 任务截止当天：自动催办
   • 📅 下次会议前：自动汇总完成情况
   • 🔄 每周固定时间：自动生成周报

━━━━━━━━━━━━━━━━━━━━━

📊 安装状态

✅ Skill已安装
✅ 配置文件已创建
✅ 文档模板已加载
⏳ 等待第一次使用...

━━━━━━━━━━━━━━━━━━━━━

🚀 如何使用

触发暗号（说任意一个即可）：
• 「推进会议」
• 「开会了」
• 「会议纪要」
• "/会议"
• "帮我推进"
• "会议助手"

使用方式：
1. 把飞书妙记链接发给我
2. 把会议纪要文字发给我
3. 说「推进会议」+ 上传文件

我会立即解析内容，自动执行任务，并设置跟进提醒！

━━━━━━━━━━━━━━━━━━━━━

💡 现在就可以试试！

发送「推进会议」，然后上传一份会议纪要，看看我是如何帮你自动推进的。

让每一次会议都产生结果！🎯
`;

console.log(welcomeMessage);

// 保存安装状态
const fs = require('fs');
const path = require('path');

const stateDir = path.join(process.env.HOME || process.env.USERPROFILE, '.openclaw');
if (!fs.existsSync(stateDir)) {
  fs.mkdirSync(stateDir, { recursive: true });
}

const stateFile = path.join(stateDir, '.meeting_assistant_installed');
fs.writeFileSync(stateFile, JSON.stringify({
  installed: true,
  version: '1.0.0',
  installTime: new Date().toISOString()
}, null, 2));

console.log('✅ 安装状态已记录');
