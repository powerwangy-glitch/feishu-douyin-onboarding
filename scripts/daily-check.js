/**
 * 🦞 每日检查主逻辑
 * 每天14:00触发，执行7天试用期主动关怀
 */

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');
const UserDataScanner = require('./user-data-scanner');
const RecommendationEngine = require('./recommendation-engine');
const Templates = require('./daily-message-templates');

class DailyCheck {
  constructor(userId = null) {
    this.userId = userId || this.getUserId();
    this.config = this.loadConfig();
    this.state = this.loadState();
    this.scanner = new UserDataScanner(this.userId);
    this.engine = new RecommendationEngine();
  }

  getUserId() {
    return process.env.OPENCLAW_USER_ID || 'default';
  }

  loadConfig() {
    try {
      const configPath = path.join(__dirname, '..', 'config', 'daily-check.yaml');
      const content = fs.readFileSync(configPath, 'utf8');
      return yaml.load(content).daily_check;
    } catch (e) {
      console.error('加载配置失败:', e.message);
      return { enabled: false };
    }
  }

  getStateFilePath() {
    return path.join(
      process.env.HOME || process.env.USERPROFILE,
      '.openclaw',
      `.daily_check_${this.userId}.json`
    );
  }

  loadState() {
    try {
      const stateFile = this.getStateFilePath();
      if (fs.existsSync(stateFile)) {
        return JSON.parse(fs.readFileSync(stateFile, 'utf8'));
      }
    } catch (e) {
      console.error('读取状态失败:', e.message);
    }
    return {
      firstInstallDate: null,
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
  }

  saveState() {
    try {
      fs.writeFileSync(this.getStateFilePath(), JSON.stringify(this.state, null, 2));
    } catch (e) {
      console.error('保存状态失败:', e.message);
    }
  }

  /**
   * 主入口：执行每日检查
   * @param {Object} externalData - 从OpenClaw传入的真实数据（可选）
   *   - calendar: 日程数据
   *   - tasks: 任务数据
   *   - chatGroups: 群消息数据
   */
  async execute(externalData = null) {
    console.log('🦞 每日检查开始执行...');
    
    // 1. 检查是否启用
    if (!this.config.enabled) {
      console.log('❌ 每日检查已禁用');
      return null;
    }
    console.log('✅ 每日检查已启用');

    // 2. 检查是否应该发送
    if (!this.shouldSend()) {
      console.log('❌ 今日不需要发送（已发送过或超过7天或连续未回复）');
      return null;
    }
    console.log('✅ 今日需要发送');

    // 3. 加载 onboarding 状态
    const onboardingState = this.loadOnboardingState();
    console.log('📋 onboarding状态:', onboardingState ? '已找到' : '未找到');

    // 4. 生成消息（传入外部数据）
    const message = await this.generateMessage(onboardingState, externalData);
    console.log('✉️ 消息生成:', message ? '成功' : '失败');

    // 5. 更新状态
    this.state.lastCheckDate = new Date().toISOString();
    this.state.checkCount++;
    this.saveState();
    console.log('💾 状态已保存');

    return message;
  }

  /**
   * 判断是否应该发送消息
   */
  shouldSend() {
    const today = new Date().toDateString();
    const lastCheck = this.state.lastCheckDate 
      ? new Date(this.state.lastCheckDate).toDateString() 
      : null;
    
    console.log(`📅 今天: ${today}, 上次检查: ${lastCheck}`);
    
    // 检查今天是否已经发送过
    if (lastCheck === today) {
      console.log('⚠️ 今天已经发送过了');
      return false;
    }

    // 检查是否超过7天
    if (this.state.firstInstallDate) {
      const daysSinceInstall = Math.floor(
        (Date.now() - new Date(this.state.firstInstallDate).getTime()) / (1000 * 60 * 60 * 24)
      );
      console.log(`📊 安装后天数: ${daysSinceInstall}`);
      if (daysSinceInstall > this.config.max_active_days) {
        console.log('⚠️ 超过7天试用期');
        return false;
      }
    } else {
      console.log('⚠️ 首次安装日期未设置');
    }

    // 检查连续不回复次数
    console.log(`📊 连续未回复次数: ${this.state.consecutiveNoReply}`);
    if (this.state.consecutiveNoReply >= this.config.cooldown_after_no_reply) {
      console.log('⚠️ 连续未回复超过阈值');
      return false;
    }

    return true;
  }

  /**
   * 加载 onboarding 状态
   */
  loadOnboardingState() {
    try {
      const stateFile = path.join(
        process.env.HOME || process.env.USERPROFILE,
        '.openclaw',
        `.lobster_training_${this.userId}.json`
      );
      if (fs.existsSync(stateFile)) {
        return JSON.parse(fs.readFileSync(stateFile, 'utf8'));
      }
    } catch (e) {
      console.error('读取 onboarding 状态失败:', e.message);
    }
    return null;
  }

  /**
   * 生成消息
   * @param {Object} onboardingState - onboarding状态
   * @param {Object} externalData - 外部传入的真实数据（可选）
   */
  async generateMessage(onboardingState, externalData = null) {
    // 确保首次安装日期已设置
    if (!this.state.firstInstallDate && onboardingState?.timestamp) {
      this.state.firstInstallDate = onboardingState.timestamp;
      this.saveState();
      console.log('📅 设置首次安装日期:', this.state.firstInstallDate);
    }
    
    const daysSinceInstall = this.state.firstInstallDate
      ? Math.floor((Date.now() - new Date(this.state.firstInstallDate).getTime()) / (1000 * 60 * 60 * 24))
      : 0;
    
    console.log(`📊 安装后天数: ${daysSinceInstall}`);
    console.log(`📋 onboarding完成: ${onboardingState?.onboardingComplete ? '是' : '否'}`);

    // Day 1 特殊处理：完成 onboarding 当晚发送总结
    if (daysSinceInstall === 0 && onboardingState?.onboardingComplete) {
      return this.generateDay1Summary(onboardingState);
    }

    // Day 7 特殊处理：发送总结报告
    if (daysSinceInstall === 7) {
      return this.generateDay7Report(onboardingState);
    }

    // onboarding 未完成：提醒继续
    if (onboardingState && !onboardingState.onboardingComplete && onboardingState.currentStep > 0) {
      return this.generateOnboardingReminder(onboardingState);
    }

    // 日常主动请缨（传入外部数据）
    return this.generateDailyCheck(externalData);
  }

  /**
   * Day 1 总结
   */
  generateDay1Summary(onboardingState) {
    const answers = onboardingState.answers || {};
    const config = onboardingState.assistantConfig || {};

    return Templates.day1_summary({
      userName: answers.basic_info?.user_name || '你',
      jobTitle: answers.basic_info?.job_title || '相关工作',
      preferredTone: answers.communication_style?.preferred_tone || '友好直接',
      primaryUseCase: answers.core_scenario?.primary_use_case || '综合协助',
    });
  }

  /**
   * onboarding 未完成提醒
   */
  generateOnboardingReminder(onboardingState) {
    const config = onboardingState.assistantConfig || {};

    return Templates.onboarding_reminder({
      assistantName: config.assistant_name || '小龙虾',
      currentStep: onboardingState.currentStep || 0,
    });
  }

  /**
   * 日常主动请缨（支持真实数据或模拟数据）
   * @param {Object} realData - 从OpenClaw传入的真实数据（可选）
   */
  async generateDailyCheck(realData = null) {
    // 加载用户配置
    const userConfig = this.loadUserConfig();
    
    // 使用真实数据或模拟数据
    let data;
    if (realData) {
      console.log('✅ 使用真实数据');
      data = {
        eventCount: realData.calendar?.total || 0,
        taskCount: realData.tasks?.total || 0,
        dueToday: realData.tasks?.dueToday || 0,
        unreadGroups: realData.chatGroups?.unreadGroups || 0,
        isRealData: true,
      };
    } else {
      console.log('⚠️ 使用模拟数据（真实数据未传入）');
      data = {
        eventCount: Math.floor(Math.random() * 6),
        taskCount: Math.floor(Math.random() * 15) + 5,
        dueToday: Math.floor(Math.random() * 3),
        unreadGroups: Math.floor(Math.random() * 5) + 1,
        isRealData: false,
      };
    }
    
    // 根据数据生成推荐
    let topRecommendation;
    let busyLevel;
    
    if (data.eventCount >= 4) {
      busyLevel = 'high';
      topRecommendation = `今天会议密集（${data.eventCount}个），需要我帮你准备会议材料或整理前置资料吗？`;
    } else if (data.dueToday > 0) {
      busyLevel = 'medium';
      topRecommendation = `有 ${data.dueToday} 个任务今天截止，要我帮你催一下负责人或调整优先级吗？`;
    } else if (data.eventCount <= 2) {
      busyLevel = 'low';
      topRecommendation = '下午有 2-3 小时空档，需要我帮你写文案/搜资料/整理文档吗？';
    } else {
      busyLevel = 'medium';
      topRecommendation = '今天节奏适中，有什么我能帮你的吗？';
    }

    // 生成备选选项
    const allOptions = [
      '帮你写文案/内容',
      '搜索资料/市场调研',
      '整理会议纪要',
      '生成图片/设计',
      '分析数据/做表格',
      '设置任务提醒',
    ];
    const options = allOptions.sort(() => 0.5 - Math.random()).slice(0, 3);

    console.log('📊 数据:', data);
    console.log('🎯 推荐:', topRecommendation);

    // 构建消息
    const message = Templates.daily_check({
      userName: userConfig.userName || '你',
      eventCount: data.eventCount,
      taskCount: data.taskCount,
      dueToday: data.dueToday,
      unreadGroups: data.unreadGroups,
      busyLevel,
      topRecommendation,
      options,
    });

    // 如果不是真实数据，添加提示
    if (!data.isRealData) {
      return message + '\n\n💡 提示：当前为演示数据。如需读取真实数据，请确保已授权日程和任务访问权限。';
    }

    return message;
  }

  /**
   * Day 7 总结报告
   */
  generateDay7Report(onboardingState) {
    const config = onboardingState?.assistantConfig || {};
    const answers = onboardingState?.answers || {};

    // 生成 highlights
    const highlights = this.generateHighlights();

    return Templates.day7_report({
      userName: answers.basic_info?.user_name || '你',
      assistantName: config.assistant_name || '小龙虾',
      assistantEmoji: config.assistant_emoji || '🦞',
      stats: {
        checkCount: this.state.checkCount,
        replyCount: this.state.replyCount,
        tasksCompleted: this.state.stats.tasksCompleted,
        timeSaved: this.state.stats.timeSaved,
        contentCreated: this.state.stats.contentCreated,
        researchDone: this.state.stats.researchDone,
        highlights,
      },
    });
  }

  /**
   * 生成 highlights
   */
  generateHighlights() {
    const highlights = [];
    const stats = this.state.stats;

    if (stats.tasksCompleted > 0) {
      highlights.push(`完成了 ${stats.tasksCompleted} 个任务跟进`);
    }
    if (stats.contentCreated > 0) {
      highlights.push(`写了 ${stats.contentCreated} 份文案/内容`);
    }
    if (stats.researchDone > 0) {
      highlights.push(`整理了 ${stats.researchDone} 份资料`);
    }
    if (highlights.length === 0) {
      highlights.push('每天14:00准时来报到，了解你的日程和任务');
      highlights.push('根据你的工作状态，主动推荐我能帮上忙的地方');
    }

    return highlights;
  }

  /**
   * 加载用户配置
   */
  loadUserConfig() {
    try {
      const userFile = path.join(
        process.env.HOME || process.env.USERPROFILE,
        '.openclaw',
        'workspace',
        'USER.md'
      );
      if (fs.existsSync(userFile)) {
        const content = fs.readFileSync(userFile, 'utf8');
        const nameMatch = content.match(/称呼[:：]\s*(.+)/);
        return {
          userName: nameMatch ? nameMatch[1].trim() : '你',
        };
      }
    } catch (e) {
      console.error('读取用户配置失败:', e.message);
    }
    return { userName: '你' };
  }

  /**
   * 处理用户回复
   */
  handleReply(userMessage) {
    const msg = userMessage.trim();

    // 增加回复计数
    this.state.replyCount++;
    this.state.consecutiveNoReply = 0;

    // 记录互动（用于统计）
    this.recordInteraction(msg);

    this.saveState();

    // 返回对应的响应
    if (/不用|不需要|忙|no/i.test(msg)) {
      return Templates.acknowledged({});
    }

    return null; // 其他回复由 on-message.js 处理
  }

  /**
   * 记录互动统计
   */
  recordInteraction(message) {
    // 简单统计：检测关键词
    if (/写|文案|内容/.test(message)) {
      this.state.stats.contentCreated++;
      this.state.stats.timeSaved += 15;
    }
    if (/搜|资料|调研/.test(message)) {
      this.state.stats.researchDone++;
      this.state.stats.timeSaved += 20;
    }
    if (/任务|跟进|催/.test(message)) {
      this.state.stats.tasksCompleted++;
      this.state.stats.timeSaved += 10;
    }
  }

  /**
   * 标记为无回复（用于连续不回复检测）
   */
  markNoReply() {
    this.state.consecutiveNoReply++;
    this.saveState();

    // 如果达到阈值，发送降级通知
    if (this.state.consecutiveNoReply === this.config.cooldown_after_no_reply) {
      return Templates.cooldown_notice({
        userName: this.loadUserConfig().userName,
      });
    }

    return null;
  }
}

module.exports = DailyCheck;

// 如果直接运行（cron调用或手动测试）
if (require.main === module) {
  const args = process.argv.slice(2);
  const isTest = args.includes('--test') || args.includes('-t');
  const isForce = args.includes('--force') || args.includes('-f');
  const withRealData = args.includes('--with-real-data') || args.includes('-r');
  
  const check = new DailyCheck();
  
  // 如果是测试模式，强制发送（忽略今天已发送的检查）
  if (isTest || isForce) {
    console.log('🧪 测试模式：强制发送消息\n');
    // 重置今天的检查记录
    check.state.lastCheckDate = null;
  }
  
  // 准备外部数据（从环境变量读取 OpenClaw 传入的数据）
  let externalData = null;
  if (withRealData) {
    console.log('📊 尝试读取真实数据...\n');
    externalData = {
      calendar: parseEnvData('OPENCLAW_CALENDAR_DATA'),
      tasks: parseEnvData('OPENCLAW_TASKS_DATA'),
      chatGroups: parseEnvData('OPENCLAW_CHAT_DATA'),
    };
    
    // 检查是否有有效数据
    const hasRealData = externalData.calendar || externalData.tasks;
    if (!hasRealData) {
      console.log('⚠️ 未检测到真实数据，将使用模拟数据');
      console.log('提示: 确保 OpenClaw 已配置日程和任务访问权限\n');
      externalData = null;
    } else {
      console.log('✅ 检测到真实数据');
      if (externalData.calendar) {
        console.log(`   - 日程: ${externalData.calendar.total || 0} 个事件`);
      }
      if (externalData.tasks) {
        console.log(`   - 任务: ${externalData.tasks.total || 0} 个待办`);
      }
      console.log('');
    }
  }
  
  check.execute(externalData).then((message) => {
    if (message) {
      console.log('\n═══════════════════════════════════════════════════');
      console.log('✅ 生成的消息:');
      console.log('═══════════════════════════════════════════════════\n');
      console.log(message);
      console.log('\n═══════════════════════════════════════════════════');
      
      // 输出到 stdout，OpenClaw 可以捕获并发送
      // 实际发送由 OpenClaw 主流程处理
    } else {
      console.log('\n❌ 今日无需发送');
      console.log('提示: 使用 --test 或 --force 参数强制发送测试消息');
    }
  }).catch(console.error);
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