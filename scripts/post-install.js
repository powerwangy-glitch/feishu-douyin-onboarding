#!/usr/bin/env node

/**
 * 🦞 Skill 安装后钩子 - 用户视角的欢迎引导（v3.0）
 * 
 * 安装完成后：
 * 1. 自动创建14:00定时任务（7天试用期主动关怀）
 * 2. 向用户展示欢迎引导
 * 3. 初始化状态文件
 */

const fs = require('fs');
const path = require('path');
const AutoTrigger = require('./auto-trigger');
const UserWelcomeGuide = require('./user-welcome-guide');

async function postInstall(userId = null) {
  const targetUserId = userId || process.env.OPENCLAW_USER_ID || 'default';
  
  console.log(`🦞 小龙虾入职培训 - 安装后初始化`);
  console.log(`👤 用户ID: ${targetUserId}`);
  
  // 1. 创建定时任务
  console.log('\n📅 步骤1: 创建定时任务...');
  const cronResult = await createCronJob(targetUserId);
  if (cronResult.success) {
    console.log('✅ 定时任务创建成功');
    console.log(`   时间: 每天 14:00`);
    console.log(`   功能: 7天试用期主动关怀`);
  } else {
    console.log('⚠️ 定时任务创建失败:', cronResult.error);
  }
  
  // 2. 初始化状态文件
  console.log('\n📋 步骤2: 初始化状态文件...');
  const stateResult = await initializeState(targetUserId);
  if (stateResult.success) {
    console.log('✅ 状态文件初始化成功');
  } else {
    console.log('⚠️ 状态文件初始化失败:', stateResult.error);
  }
  
  // 3. 检查是否已完成培训
  const trigger = new AutoTrigger(targetUserId);
  if (!trigger.shouldTrigger()) {
    console.log('\n✅ 培训已完成，跳过欢迎引导');
    return {
      type: 'skip',
      message: '培训已完成',
      cronCreated: cronResult.success,
    };
  }
  
  // 4. 显示用户视角的欢迎引导
  console.log('\n💬 步骤3: 生成欢迎消息...');
  const welcomeMessage = UserWelcomeGuide.getInstallWelcome();
  
  console.log('\n═══════════════════════════════════════════════════');
  console.log('📨 欢迎消息预览:');
  console.log('═══════════════════════════════════════════════════\n');
  console.log(welcomeMessage);
  console.log('\n═══════════════════════════════════════════════════');
  
  // 返回给 OpenClaw 主流程
  return {
    type: 'welcome',
    message: welcomeMessage,
    cronCreated: cronResult.success,
    nextAction: '等待用户回复"开始"启动培训',
  };
}

/**
 * 创建定时任务
 */
async function createCronJob(userId) {
  try {
    const cronFilePath = path.join(
      process.env.HOME || process.env.USERPROFILE,
      '.openclaw',
      'cron',
      'jobs.json'
    );
    
    // 读取现有任务
    let cronConfig = { version: 1, jobs: [] };
    if (fs.existsSync(cronFilePath)) {
      const content = fs.readFileSync(cronFilePath, 'utf8');
      cronConfig = JSON.parse(content);
    }
    
    // 检查是否已存在相同任务
    const existingJob = cronConfig.jobs.find(job => 
      job.name === 'lobster-daily-check' && 
      job.delivery?.to === `user:${userId}`
    );
    
    if (existingJob) {
      console.log('   ℹ️ 定时任务已存在，跳过创建');
      return { success: true, existing: true };
    }
    
    // 创建新任务
    const skillPath = path.join(__dirname, '..');
    const newJob = {
      id: generateUUID(),
      name: 'lobster-daily-check',
      description: '🦞 小龙虾7天试用期每日主动关怀',
      enabled: true,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
      schedule: {
        kind: 'cron',
        expr: '0 14 * * *',  // 每天14:00
      },
      sessionTarget: 'isolated',
      wakeMode: 'now',
      payload: {
        kind: 'agentTurn',
        message: `执行小龙虾每日检查：读取用户今日日程和任务，然后执行 node ${path.join(skillPath, 'scripts', 'daily-check.js')}`,
      },
      delivery: {
        mode: 'announce',
        channel: 'feishu',
        to: `user:${userId}`,
      },
      metadata: {
        skill: 'lobster-training',
        version: '3.0.0',
        userId: userId,
        maxActiveDays: 7,
      },
    };
    
    // 添加到任务列表
    cronConfig.jobs.push(newJob);
    
    // 确保目录存在
    const cronDir = path.dirname(cronFilePath);
    if (!fs.existsSync(cronDir)) {
      fs.mkdirSync(cronDir, { recursive: true });
    }
    
    // 保存配置
    fs.writeFileSync(cronFilePath, JSON.stringify(cronConfig, null, 2));
    
    return { success: true, jobId: newJob.id };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * 初始化状态文件
 */
async function initializeState(userId) {
  try {
    const stateFilePath = path.join(
      process.env.HOME || process.env.USERPROFILE,
      '.openclaw',
      `.daily_check_${userId}.json`
    );
    
    // 如果已存在，不覆盖
    if (fs.existsSync(stateFilePath)) {
      console.log('   ℹ️ 状态文件已存在，保留现有数据');
      return { success: true, existing: true };
    }
    
    // 创建初始状态
    const initialState = {
      firstInstallDate: new Date().toISOString(),
      lastCheckDate: null,
      checkCount: 0,
      replyCount: 0,
      consecutiveNoReply: 0,
      isActive: true,
      stats: {
        tasksCompleted: 0,
        timeSaved: 0,
        contentCreated: 0,
        researchDone: 0,
        highlights: [],
      },
    };
    
    fs.writeFileSync(stateFilePath, JSON.stringify(initialState, null, 2));
    
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * 生成UUID
 */
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

module.exports = postInstall;

// 如果直接运行
if (require.main === module) {
  const userId = process.argv[2] || process.env.OPENCLAW_USER_ID || 'default';
  postInstall(userId).then((result) => {
    console.log('\n✅ 安装后初始化完成');
    console.log('结果:', JSON.stringify(result, null, 2));
  }).catch((error) => {
    console.error('\n❌ 安装后初始化失败:', error);
    process.exit(1);
  });
}
