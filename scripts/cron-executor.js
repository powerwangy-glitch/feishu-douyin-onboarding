#!/usr/bin/env node

/**
 * 🦞 定时任务执行器
 * 
 * 这个脚本被 OpenClaw cron 调用，执行流程：
 * 1. OpenClaw 先调用 tools 读取真实数据
 * 2. 将数据通过环境变量传给此脚本
 * 3. 此脚本调用 daily-check.js 生成消息
 * 4. 返回消息给 OpenClaw 发送给用户
 */

const DailyCheck = require('./daily-check');

async function main() {
  console.log('🦞 小龙虾定时任务执行器启动...\n');
  
  // 从环境变量读取用户ID
  const userId = process.env.OPENCLAW_USER_ID || 'default';
  console.log(`👤 用户ID: ${userId}`);
  
  // 从环境变量读取 OpenClaw 传入的真实数据
  const externalData = {
    calendar: parseEnvData('OPENCLAW_CALENDAR_DATA'),
    tasks: parseEnvData('OPENCLAW_TASKS_DATA'),
    chatGroups: parseEnvData('OPENCLAW_CHAT_DATA'),
  };
  
  // 检查数据
  const hasRealData = externalData.calendar || externalData.tasks;
  if (hasRealData) {
    console.log('✅ 接收到真实数据:');
    if (externalData.calendar) {
      console.log(`   - 日程: ${externalData.calendar.total || 0} 个事件`);
    }
    if (externalData.tasks) {
      console.log(`   - 任务: ${externalData.tasks.total || 0} 个待办, ${externalData.tasks.dueToday || 0} 个今日截止`);
    }
  } else {
    console.log('⚠️ 未接收到真实数据，将使用模拟数据');
  }
  
  console.log('');
  
  // 执行每日检查
  const check = new DailyCheck(userId);
  const message = await check.execute(externalData);
  
  if (message) {
    console.log('\n═══════════════════════════════════════════════════');
    console.log('✅ 生成的消息:');
    console.log('═══════════════════════════════════════════════════\n');
    console.log(message);
    console.log('\n═══════════════════════════════════════════════════');
    
    // 返回消息（OpenClaw 会捕获 stdout）
    return message;
  } else {
    console.log('\n❌ 今日无需发送消息');
    return null;
  }
}

/**
 * 从环境变量解析JSON数据
 */
function parseEnvData(envVar) {
  try {
    const data = process.env[envVar];
    if (data) {
      return JSON.parse(data);
    }
  } catch (e) {
    console.error(`解析 ${envVar} 失败:`, e.message);
  }
  return null;
}

main().then((message) => {
  if (message) {
    // 输出特殊标记，方便 OpenClaw 解析
    console.log('\n>>>MESSAGE_START<<<');
    console.log(message);
    console.log('>>>MESSAGE_END<<<');
  }
  process.exit(0);
}).catch((error) => {
  console.error('❌ 执行失败:', error);
  process.exit(1);
});
