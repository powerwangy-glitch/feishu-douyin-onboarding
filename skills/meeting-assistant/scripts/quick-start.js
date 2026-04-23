#!/usr/bin/env node

/**
 * 快捷入口：会议推进
 * 
 * 使用方法：
 * 1. 直接发送会议纪要文字
 * 2. 发送飞书妙记链接
 * 3. 说"/会议推进"或"帮我推进这个会议"
 */

const MeetingAssistant = require('./meeting-assistant');

async function main() {
  const assistant = new MeetingAssistant();
  
  // 从命令行参数或环境变量获取输入
  const input = process.argv[2] || process.env.MEETING_CONTENT;
  
  if (!input) {
    console.log(`
🎯 会议推进助手

使用方法：
1. 直接发送会议纪要文字给我
2. 发送飞书妙记链接
3. 说"帮我推进这个会议"

我会自动：
✅ 解析会议内容
✅ 提取任务清单
✅ 自动执行任务（创建文档、定日程、发消息等）
✅ 设置自动跟进提醒

让每一次会议都产生结果！
`);
    return;
  }
  
  // 判断输入类型
  let source = 'text';
  if (input.includes('larkoffice.com/wiki') || input.includes('larkoffice.com/minutes')) {
    source = 'feishu_minutes';
  }
  
  // 处理会议
  const report = await assistant.processMeeting(input, source);
  console.log(report);
}

main().catch(console.error);
