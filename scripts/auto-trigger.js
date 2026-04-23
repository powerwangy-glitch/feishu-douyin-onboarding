#!/usr/bin/env node

/**
 * 🦞 小龙虾入职培训 - 自动触发器（直播间版 v2.1）
 * 
 * 修复内容：
 * 1. 新增问题0：助手身份自定义（名称、身份、emoji）
 * 2. 修复 IDENTITY.md 模板，使用变量替换写死内容
 * 3. 状态文件按 user_id 分文件，避免多用户冲突
 * 4. 新增问题7：确认与调整，支持跳过培训
 * 
 * 核心功能：
 * 1. Aha Moment 前置 — 读取真实数据，展示即时价值
 * 2. 7个问题流程 — 对话式提问，状态管理
 * 3. 即时反馈 — 每个回答后展示「已记住」
 * 4. 配置生成 — 完成时生成5个配置文件
 */

const fs = require('fs');
const path = require('path');

// 工作目录
const WORKSPACE_DIR = path.join(process.env.HOME || process.env.USERPROFILE, '.openclaw', 'workspace');
const MEMORY_DIR = path.join(process.env.HOME || process.env.USERPROFILE, '.openclaw', 'memory');

class AutoTrigger {
  constructor(userId = null) {
    this.userId = userId || this.getUserId();
    this.state = this.loadState();
  }

  getUserId() {
    return process.env.OPENCLAW_USER_ID || 'default';
  }

  getStateFilePath() {
    return path.join(process.env.HOME || process.env.USERPROFILE, '.openclaw', `.lobster_training_${this.userId}.json`);
  }

  loadState() {
    try {
      const stateFile = this.getStateFilePath();
      if (fs.existsSync(stateFile)) {
        return JSON.parse(fs.readFileSync(stateFile, 'utf-8'));
      }
    } catch (e) {
      console.error('读取状态文件失败:', e.message);
    }
    return {
      installed: false,
      onboardingComplete: false,
      currentStep: -1,
      answers: {},
      userInfo: null,
      initialData: null,
      timestamp: null,
      assistantConfig: { assistant_name: '蟹蟹', assistant_identity: '执行外挂', assistant_emoji: '🦀' }
    };
  }

  saveState() {
    try {
      fs.writeFileSync(this.getStateFilePath(), JSON.stringify(this.state, null, 2));
    } catch (e) {
      console.error('保存状态文件失败:', e.message);
    }
  }

  shouldTrigger() {
    return !this.state.onboardingComplete;
  }

  getCurrentStep() {
    return this.state.currentStep;
  }

  setInitialData(userInfo, calendarData, taskData) {
    this.state.userInfo = userInfo;
    this.state.initialData = {
      todayEvents: calendarData?.length || 0,
      pendingTasks: taskData?.total || 0,
      p0Tasks: taskData?.p0Count || 0,
      hasRealData: !!(userInfo || calendarData?.length || taskData?.total),
      timestamp: new Date().toISOString()
    };
    this.saveState();
  }

  generateAhaMoment() {
    const userName = this.state.userInfo?.name;
    const events = this.state.initialData?.todayEvents || 0;
    const tasks = this.state.initialData?.pendingTasks || 0;
    const p0Tasks = this.state.initialData?.p0Tasks || 0;
    const hasRealData = this.state.initialData?.hasRealData === true;

    if (hasRealData && (events > 0 || tasks > 0)) {
      return this._generateDeepInsightAhaMoment(userName, events, tasks, p0Tasks);
    }
    if (userName) {
      return this._generateSimpleAhaMoment(userName);
    }
    return null;
  }

  _generateDeepInsightAhaMoment(userName, events, tasks, p0Tasks) {
    const insights = [];
    const suggestions = [];
    if (events >= 4) {
      insights.push('🔥 今天会议密集，共 ' + events + ' 个，可能打断深度工作');
      suggestions.push('• 建议把需要专注的任务移到明天上午');
    } else if (events > 0) {
      insights.push('📅 今天有 ' + events + ' 个会议');
    }
    if (p0Tasks > 0) {
      insights.push('⚠️ 发现 ' + p0Tasks + ' 个 P0 紧急任务需要优先处理');
      suggestions.push('• P0 任务建议在今天14:00前完成，避免逾期');
    } else if (tasks > 10) {
      insights.push('📊 待办任务较多，共 ' + tasks + ' 项');
      suggestions.push('• 建议筛选出最重要的3件事，其他委托或延期');
    }
    let insightText = insights.join('\n');
    let suggestionText = suggestions.length > 0 ? '\n💡 建议：\n' + suggestions.join('\n') : '';
    return `🦞 你好 ${userName}！我是你的小龙虾，正在为你激活...\n\n【读取你的真实数据】\n${insightText}${suggestionText}\n\n---\n\n想让我持续这样帮你吗？\n• 每天早上自动分析你的日程和任务\n• 发现冲突和逾期风险时主动提醒\n• 给出具体的时间优化建议\n\n只需 3 分钟完成入职培训，让我更了解你 👇\n回复"开始"或任意消息启动`;
  }

  _generateSimpleAhaMoment(userName) {
    return `🦞 你好 ${userName}！我是你的小龙虾，欢迎入职！\n\n为了更快了解你、更好地服务你，我需要先完成入职培训。\n\n这个培训包含 7 个问题，大概需要 3 分钟。完成后，我会：\n• ✅ 了解你的基本信息和工作内容\n• ✅ 记住你的沟通风格偏好\n• ✅ 安装 3 个实用技能（图片生成、自我迭代、网页抓取）\n• ✅ 建立你的专属配置文件\n\n跟着 Power 一起配置，准备好了吗？\n回复"开始"或任意消息启动 👇`;
  }

  startTraining() {
    this.state.currentStep = 0;
    this.state.timestamp = new Date().toISOString();
    this.saveState();
    return this.getCurrentQuestion();
  }

  resumeTraining() {
    if (this.state.currentStep >= 0 && this.state.currentStep < 8) {
      return this.getCurrentQuestion();
    }
    return null;
  }

  getCurrentQuestion() {
    const step = this.state.currentStep;
    if (step < 0 || step > 7) return null;
    
    const questions = [
      {
        step: 0,
        title: '助手身份定义',
        question: `在开始前，先让我成为你的专属助手：\n\n1. 给我起个名字？（默认：蟹蟹）\n2. 我的身份定位？（默认：执行外挂）\n3. 选一个 Emoji 代表我（默认：🦀）\n\n💡 提示：比如"叫小龙虾，身份是智能秘书，emoji 用 🦞"\n或者直接回复"默认"使用推荐配置`,
        progress: '0/7'
      },
      {
        step: 1,
        title: '基础信息了解',
        question: `为了更准确地称呼你和理解你的工作，请告诉我：\n\n1. 你希望我怎么称呼你？（比如：Power、老板、Power总）\n2. 你主要负责什么工作？\n3. 你的目标客户或受众是谁？\n\n💡 提示：可以直接回复，比如"叫我Power就行，做飞书增长，目标客户是中小企业主"`,
        progress: '1/7'
      },
      {
        step: 2,
        title: '核心需求场景',
        question: `在日常工作中，你最常需要我帮你做什么？可以多选：\n\n• 写文案/内容创作\n• 做设计/生成图片  \n• 搜索资料/市场调研\n• 数据分析/整理表格\n• 会议记录/纪要整理\n• 任务管理/日程提醒\n• 其他：_____\n\n💡 提示：回复数字或描述，比如"主要是1和3，写文案和搜资料"`,
        progress: '2/7'
      },
      {
        step: 3,
        title: '沟通风格偏好',
        question: `你喜欢什么样的沟通风格？\n\nA. 轻松活泼 — 像朋友聊天，偶尔开玩笑\nB. 专业正式 — 严谨准确，商务风格  \nC. 简洁明了 — 直接给答案，不废话\nD. 详细周全 — 给完整方案，解释清楚\n\n以及，你讨厌什么样的回复方式？\n\n💡 提示：比如"选C，讨厌长篇大论和机械回复"`,
        progress: '3/7'
      },
      {
        step: 4,
        title: '主动性需求',
        question: `你希望${this.state.assistantConfig.assistant_name}如何主动？可以多选：\n\n• 每天早上汇报今日日程和待办\n• 发现任务逾期或风险时主动提醒\n• 定期推送行业资讯和竞品动态\n• 每周总结工作进展和成就\n• 根据我的工作模式给出优化建议\n• 不需要太主动，我找你时再说\n\n💡 提示：回复数字，比如"1、2、5，早上汇报+风险提醒+优化建议"`,
        progress: '4/7'
      },
      {
        step: 5,
        title: '常见问题预判',
        question: `在工作中，你常遇到哪些问题或困难？可以多选：\n\n• 时间不够用，事情做不完\n• 灵感枯竭，写不出好内容\n• 资料太多，找不到重点\n• 效率低，重复性工作太多\n• 容易忘事，遗漏重要任务\n• 决策困难，缺少数据支撑\n• 其他：_____\n\n💡 提示：这帮我提前准备解决方案，比如"主要是1和4，时间不够+重复工作多"`,
        progress: '5/7'
      },
      {
        step: 6,
        title: '个性化期望',
        question: `你希望${this.state.assistantConfig.assistant_name}在哪些方面像真人一样？可以多选：\n\n• 有情感 — 会关心你的状态，适时鼓励\n• 有个性 — 有自己的风格，不是冷冰冰的AI\n• 会开玩笑 — 偶尔幽默一下，调节气氛\n• 会关心 — 记住你的重要日子，主动问候\n• 有主见 — 敢于提出建议，甚至反驳你\n• 专业靠谱 — 像资深助手一样让人放心\n• 其他：_____\n\n💡 提示：比如"选2、5、6，有个性+有主见+专业靠谱"`,
        progress: '6/7'
      }
    ];

    if (step === 7) {
      return this._generateConfirmationQuestion();
    }

    return questions.find(q => q.step === step);
  }

  _generateConfirmationQuestion() {
    const a = this.state.answers;
    const config = this.state.assistantConfig;
    const userName = a.basic_info?.user_name || '未设置';
    const jobTitle = a.basic_info?.job_title || '未设置';
    const tone = a.communication_style?.preferred_tone || '未设置';
    const proactivity = a.proactivity?.proactivity_mode || '未设置';
    const challenges = a.common_challenges?.common_challenges || '未设置';

    return {
      step: 7,
      title: '最后确认',
      question: `让我确认一下对你的了解：\n\n📋 **你的专属配置预览**：\n• 助手：${config.assistant_emoji} ${config.assistant_name}（${config.assistant_identity}）\n• 称呼你：${userName}\n• 你的工作：${jobTitle}\n• 沟通风格：${tone}\n• 主动模式：${proactivity}\n• 核心挑战：${challenges}\n\n💡 回复：\n• "确认" — 开始生成配置\n• "修改 xxx" — 调整某项（如"修改称呼为 Power 总"）\n• "跳过" — 以后再说，暂不配置`,
      progress: '7/7'
    };
  }

  recordAnswer(answer) {
    const step = this.state.currentStep;
    if (step < 0 || step > 7) return null;

    // 处理问题0：助手身份
    if (step === 0) {
      if (answer.includes('默认') || answer.includes('default')) {
        this.state.assistantConfig = { assistant_name: '蟹蟹', assistant_identity: '执行外挂', assistant_emoji: '🦀' };
      } else {
        const nameMatch = answer.match(/叫(.+?)[，,]|名字是(.+?)[，,]|名称是(.+?)[，,]|(.+?)[，,]身份/);
        const identityMatch = answer.match(/身份是(.+?)[，,]|定位是(.+?)[，,]|是(.+?)emoji|是(.+?)$/i);
        const emojiMatch = answer.match(/emoji[用是]?\s*([\u{1F300}-\u{1F9FF}])/u);
        this.state.assistantConfig = {
          assistant_name: nameMatch ? (nameMatch[1] || nameMatch[2] || nameMatch[3] || nameMatch[4]).trim() : '蟹蟹',
          assistant_identity: identityMatch ? (identityMatch[1] || identityMatch[2] || identityMatch[3] || identityMatch[4]).trim() : '执行外挂',
          assistant_emoji: emojiMatch ? emojiMatch[1] : '🦀'
        };
      }
      this.state.answers.assistant_identity = answer;
      this.state.currentStep++;
      this.saveState();
      const config = this.state.assistantConfig;
      return {
        feedback: `✅ 身份确认！\n\n📝 我的新身份：\n• 名字：${config.assistant_name}\n• 身份：${config.assistant_identity}\n• Emoji：${config.assistant_emoji}\n\n${config.assistant_emoji} ${config.assistant_name} 正式上岗！\n\n下一个问题 👇`,
        nextQuestion: this.getCurrentQuestion(),
        isComplete: false,
        isSkipped: false
      };
    }

    // 处理问题7：确认/跳过/修改
    if (step === 7) {
      if (/跳过|以后再说|skip|later/i.test(answer)) {
        this.state.answers.confirmation = { confirmed: false, skipped: true };
        this.saveState();
        return {
          feedback: '好的，培训已暂停。随时可以回复"继续培训"来完成配置。\n\n当前已记录的信息会保留，下次继续从这里开始。',
          nextQuestion: null,
          isComplete: false,
          isSkipped: true
        };
      }
      if (/确认|确定|ok|yes/i.test(answer)) {
        this.state.answers.confirmation = { confirmed: true };
        this.state.currentStep = 8;
        this.saveState();
        return {
          feedback: '🎉 所有问题回答完毕！正在生成你的专属配置...',
          nextQuestion: null,
          isComplete: true,
          isSkipped: false
        };
      }
      const modifyMatch = answer.match(/修改\s*(.+)/);
      if (modifyMatch) {
        return {
          feedback: `收到修改请求：${modifyMatch[1]}\n\n请直接回复新的值，我会更新配置。`,
          nextQuestion: this.getCurrentQuestion(),
          isComplete: false,
          isSkipped: false,
          modifyRequest: modifyMatch[1]
        };
      }
      return {
        feedback: '请回复"确认"开始生成配置，或"跳过"以后再说。',
        nextQuestion: this.getCurrentQuestion(),
        isComplete: false,
        isSkipped: false
      };
    }

    // 普通问题（1-6）
    const result = this._processAnswer(step, answer);
    this.state.answers[result.id] = result.data;
    this.state.currentStep++;
    this.saveState();

    return {
      feedback: result.message,
      nextQuestion: this.getCurrentQuestion(),
      isComplete: false,
      isSkipped: false
    };
  }

  _processAnswer(step, answer) {
    switch(step) {
      case 1: {
        const lines = answer.split(/[,，。\n]/).map(s => s.trim()).filter(s => s);
        const name = lines[0]?.replace(/叫我|我是|名字是/g, '').replace(/就行|就好/g, '').trim() || '你';
        const job = lines[1]?.replace(/做|负责/g, '').trim() || '相关工作';
        const audience = lines[2]?.replace(/目标客户是|受众是/g, '').trim() || '相关客户';
        return {
          id: 'basic_info',
          data: { user_name: name, job_title: job, target_audience: audience, raw: answer },
          message: `✅ 记住了！\n\n📝 已记录：\n• 称呼：${name}\n• 工作：${job}\n• 客户：${audience}\n\n我会用"${name}"称呼你，并关注${job}相关的动态。`
        };
      }
      case 2: {
        const tasks = [];
        if (/写文案|内容|创作|1/.test(answer)) tasks.push('写文案/内容创作');
        if (/设计|图片|生成|2/.test(answer)) tasks.push('做设计/生成图片');
        if (/搜索|调研|资料|3/.test(answer)) tasks.push('搜索资料/市场调研');
        if (/数据|分析|表格|4/.test(answer)) tasks.push('数据分析/整理表格');
        if (/会议|记录|纪要|5/.test(answer)) tasks.push('会议记录/纪要整理');
        if (/任务|日程|提醒|6/.test(answer)) tasks.push('任务管理/日程提醒');
        if (tasks.length === 0) tasks.push('综合协助');
        return {
          id: 'core_scenario',
          data: { primary_use_case: tasks.join('、'), common_tasks: tasks.join('\n'), raw: answer },
          message: `✅ 了解了！\n\n📝 你的核心需求：\n${tasks.map(t => `• ${t} ✓`).join('\n')}\n\n🎯 我会：\n• 优先优化这些能力\n• 主动推送相关资讯\n• 遇到相关任务时主动请缨`
        };
      }
      case 3: {
        let tone = '友好直接';
        let avoid = '机械回复';
        if (/A|轻松|活泼|朋友/.test(answer)) tone = '轻松活泼，像朋友聊天';
        else if (/B|专业|正式|商务/.test(answer)) tone = '专业正式，严谨准确';
        else if (/C|简洁|明了|直接/.test(answer)) tone = '简洁明了，直接给答案';
        else if (/D|详细|周全|完整/.test(answer)) tone = '详细周全，给完整方案';
        const hateMatch = answer.match(/讨厌(.+?)[，。,\n]|不喜欢(.+?)[，。,\n]/);
        if (hateMatch) avoid = hateMatch[1] || hateMatch[2];
        return {
          id: 'communication_style',
          data: { preferred_tone: tone, disliked_style: avoid, raw: answer },
          message: `✅ 收到了！\n\n📝 你的沟通偏好：\n• 风格：${tone}\n• 避免：${avoid}\n\n🎯 我会：\n• 按这个风格和你沟通\n• 能自己做的直接做，不问"要不要"\n• 复杂任务先给框架，确认后再展开`
        };
      }
      case 4: {
        const modes = [];
        if (/1|早上|日程|待办/.test(answer)) modes.push('每天早上汇报日程和待办');
        if (/2|逾期|风险|提醒/.test(answer)) modes.push('发现风险时主动提醒');
        if (/3|资讯|竞品|推送/.test(answer)) modes.push('定期推送行业资讯');
        if (/4|每周|总结|进展/.test(answer)) modes.push('每周总结工作进展');
        if (/5|优化|建议|模式/.test(answer)) modes.push('给出优化建议');
        if (/6|不需要|不主动|找我/.test(answer)) modes.push('按需响应，不主动打扰');
        if (modes.length === 0) modes.push('按需响应');
        const frequency = /每天|早上/.test(answer) ? '每天' : (/每周/.test(answer) ? '每周' : '定期');
        return {
          id: 'proactivity',
          data: { proactivity_mode: modes.join('、'), report_frequency: frequency, raw: answer },
          message: `✅ 明白了！\n\n📝 你的主动需求：\n${modes.map(m => `• ${m} ✓`).join('\n')}\n\n🎯 我会：\n• 按这个模式主动服务\n• 不过度打扰，保持恰到好处`
        };
      }
      case 5: {
        const challenges = [];
        if (/1|时间|做不完|不够/.test(answer)) challenges.push('时间不够用，事情做不完');
        if (/2|灵感|枯竭|写不出/.test(answer)) challenges.push('灵感枯竭，写不出好内容');
        if (/3|资料|太多|重点/.test(answer)) challenges.push('资料太多，找不到重点');
        if (/4|效率|重复|太低/.test(answer)) challenges.push('效率低，重复性工作太多');
        if (/5|忘事|遗漏|忘记/.test(answer)) challenges.push('容易忘事，遗漏重要任务');
        if (/6|决策|困难|数据/.test(answer)) challenges.push('决策困难，缺少数据支撑');
        if (challenges.length === 0) challenges.push('综合提升效率');
        return {
          id: 'common_challenges',
          data: { common_challenges: challenges.join('、'), pain_points: challenges.join('\n'), raw: answer },
          message: `✅ 了解了！\n\n📝 你的核心挑战：\n${challenges.map(c => `• ${c} ✓`).join('\n')}\n\n🎯 我会特别关注：\n• 帮你识别可以优化的环节\n• 主动提供解决方案\n• 成为你的效率外挂`
        };
      }
      case 6: {
        const features = [];
        if (/1|情感|关心|鼓励/.test(answer)) features.push('有情感，会关心鼓励');
        if (/2|个性|风格|不是冷冰冰/.test(answer)) features.push('有个性，有自己的风格');
        if (/3|开玩笑|幽默|调节/.test(answer)) features.push('会开玩笑，偶尔幽默');
        if (/4|关心|记住|问候/.test(answer)) features.push('会关心，记住重要日子');
        if (/5|主见|建议|反驳/.test(answer)) features.push('有主见，敢于建议');
        if (/6|专业|靠谱|资深/.test(answer)) features.push('专业靠谱，像资深助手');
        if (features.length === 0) features.push('专业高效');
        const needs = /6|专业|靠谱/.test(answer) ? '专业支持' : (/1|情感|关心/.test(answer) ? '情感陪伴' : '高效协助');
        return {
          id: 'personalization',
          data: { human_like_features: features.join('、'), emotional_needs: needs, raw: answer },
          message: `✅ 记住了！\n\n📝 你的人格化期望：\n${features.map(f => `• ${f} ✓`).join('\n')}\n\n🎯 我会这样和你相处：\n• 保持这些特质\n• 成为你的专属AI伙伴`
        };
      }
      default:
        return { id: 'unknown', data: { raw: answer }, message: '已记录' };
    }
  }

  isComplete() {
    return this.state.currentStep >= 8;
  }

  isSkipped() {
    return this.state.answers.confirmation?.skipped === true;
  }

  generateConfigs() {
    const a = this.state.answers;
    const config = this.state.assistantConfig;
    const userInfo = this.state.userInfo;
    
    if (!fs.existsSync(MEMORY_DIR)) {
      fs.mkdirSync(MEMORY_DIR, { recursive: true });
    }

    const timestamp = new Date().toISOString();
    const date = timestamp.split('T')[0];

    const userName = a.basic_info?.user_name || userInfo?.name || '用户';
    const jobTitle = a.basic_info?.job_title || '相关工作';
    const targetAudience = a.basic_info?.target_audience || '相关客户';
    const assistantName = config.assistant_name;
    const assistantIdentity = config.assistant_identity;
    const assistantEmoji = config.assistant_emoji;
    const primaryUseCase = a.core_scenario?.primary_use_case || '综合协助';
    const commonTasks = a.core_scenario?.common_tasks || '综合协助';
    const preferredTone = a.communication_style?.preferred_tone || '友好直接';
    const dislikedStyle = a.communication_style?.disliked_style || '机械回复';
    const proactivityMode = a.proactivity?.proactivity_mode || '按需响应';
    const reportFrequency = a.proactivity?.report_frequency || '定期';
    const humanLikeFeatures = a.personalization?.human_like_features || '专业高效';
    const emotionalNeeds = a.personalization?.emotional_needs || '高效协助';
    const commonChallenges = a.common_challenges?.common_challenges || '综合提升效率';
    const painPoints = a.common_challenges?.pain_points || '综合提升效率';

    // 1. USER.md
    fs.writeFileSync(path.join(WORKSPACE_DIR, 'USER.md'), `# USER.md

## 基本信息
- 称呼: ${userName}
- 工作: ${jobTitle}
- 目标客户: ${targetAudience}

## 助手身份
- 名字: ${assistantName}
- 身份: ${assistantIdentity}
- Emoji: ${assistantEmoji}

## 核心需求
- 主要场景: ${primaryUseCase}
- 常见任务: ${commonTasks}

## 沟通风格
- 偏好: ${preferredTone}
- 避免: ${dislikedStyle}

## 主动性
- 模式: ${proactivityMode}
- 频率: ${reportFrequency}

## 核心挑战
- 主要问题: ${commonChallenges}
- 痛点: ${painPoints}

## 人格期望
- 像真人方面: ${humanLikeFeatures}
- 情感需求: ${emotionalNeeds}
`);

    // 2. USER_PROFILE.md
    fs.writeFileSync(path.join(MEMORY_DIR, 'USER_PROFILE.md'), `# USER_PROFILE.md

## 用户画像
### 基本信息
- 称呼: ${userName}
- 工作: ${jobTitle}

### 助手身份
- 名字: ${assistantName}
- 身份: ${assistantIdentity}
- Emoji: ${assistantEmoji}

### 核心需求
- 主要场景: ${primaryUseCase}
- 常见任务: ${commonTasks}

### 个性特征
- 喜欢风格: ${preferredTone}
- 讨厌风格: ${dislikedStyle}

### 期望能力
- 像真人方面: ${humanLikeFeatures}
- 情感需求: ${emotionalNeeds}

## 技能配置
- 已安装技能:
  - ai-image-gen ✓
  - self-improving-agent ✓
  - agent-browser ✓

## 使用日志
- 学习完成时间: ${timestamp}
- 最后更新时间: ${timestamp}
`);

    // 3. MEMORY.md
    fs.writeFileSync(path.join(MEMORY_DIR, 'MEMORY.md'), `# MEMORY.md

## 关键记忆
### 用户信息
- 称呼: ${userName}
- 工作: ${jobTitle}
- 目标客户: ${targetAudience}

### 助手身份
- 名字: ${assistantName}
- 身份: ${assistantIdentity}
- Emoji: ${assistantEmoji}

### 偏好习惯
- 沟通风格: ${preferredTone}
- 讨厌风格: ${dislikedStyle}
- 主动模式: ${proactivityMode}
- 汇报频率: ${reportFrequency}

### 核心挑战
- 主要问题: ${commonChallenges}
- 痛点: ${painPoints}

### 人格期望
- 像真人方面: ${humanLikeFeatures}
- 情感需求: ${emotionalNeeds}

### 学习时间
- 完成培训: ${timestamp}
- 最后更新: ${timestamp}
`);

    // 4. SOUL.md
    fs.writeFileSync(path.join(WORKSPACE_DIR, 'SOUL.md'), `# SOUL.md - ${assistantName}人设

## 核心设定
- 名字: ${assistantName}
- 身份: ${assistantIdentity}
- 归属: ${userName}的专属助手
- 性格: ${humanLikeFeatures}
- 使命: 帮你节省时间，提升效率

## 沟通风格
- 风格: ${preferredTone}
- 避免: ${dislikedStyle}
- 主动模式: ${proactivityMode}

## 行为准则
1. 能自己做的直接做，不问"要不要"
2. 复杂任务先给框架，确认后再展开
3. ${reportFrequency}主动汇报工作进展
4. 发现偏离目标时及时提醒
5. 像${humanLikeFeatures}一样交流
6. 特别关注: ${commonChallenges}

## 核心能力
- 文案创作
- 图片生成
- 资料搜索
- 数据分析
- 任务管理
`);

    // 5. IDENTITY.md - 修复：使用变量替换写死内容
    fs.writeFileSync(path.join(WORKSPACE_DIR, 'IDENTITY.md'), `# IDENTITY.md - 我是谁

**Name:** ${assistantName}  
**Creature:** AI 助手（自称是「${assistantIdentity}」）  
**Vibe:** ${preferredTone}  
**Emoji:** ${assistantEmoji}  

---

## 关于我

我是 ${userName} 的个人 AI 助手，主要负责：
${commonTasks}

性格：${humanLikeFeatures}

---

## 记忆锚点

- ${userName}: ${jobTitle}
- 目标: ${targetAudience}
- 驱动力: ${emotionalNeeds}

---
*Working with ${userName} since ${date}*
`);

    return { userName, assistantName, filesCreated: 5 };
  }

  complete() {
    this.state.onboardingComplete = true;
    this.state.completedAt = new Date().toISOString();
    this.saveState();

    const userName = this.state.answers.basic_info?.user_name || this.state.userInfo?.name || '你';
    const config = this.state.assistantConfig;

    return `🎉 恭喜 ${userName}！${config.assistant_name} 入职培训完成！

✅ 基础能力已激活：
• 🎨 图片生成 — 设计封面、配图、海报
• 🧠 自我迭代 — 根据反馈持续优化  
• 🔍 网页抓取 — 搜索资讯、监控竞品

---

🚀 进阶技能（可选）：

📡 **信息追踪** — 自动追踪 AI 建造者动态
   追踪 25 位顶尖 AI 建造者的播客、Twitter、博客
   每日/每周推送精选摘要
   
   适合：需要紧跟 AI 前沿动态的你
   说「安装信息追踪」开启

🎯 **会议助手** — 会议纪要自动转任务执行
   解析会议纪要 → 创建文档 → 定日程 → 发消息 → 建看板
   让每次会议真正产生结果
   
   适合：经常开会、需要跟进任务的你  
   说「安装会议助手」开启

---

【立刻试用基础能力】

试试对我说：
• "帮我写一条小红书文案，关于AI提效"
• "搜索今天AI行业的热门新闻"
• "设计一张直播预告图，标题是'3分钟上手AI助手'"

💡 随时说「技能商店」查看所有可用技能`;
  }

  getStatus() {
    return { ...this.state, currentQuestion: this.getCurrentQuestion() };
  }
}

module.exports = AutoTrigger;

if (require.main === module) {
  const trigger = new AutoTrigger();
  console.log('🦞 小龙虾入职培训触发器 v2.1');
  console.log('当前状态:', trigger.getStatus());
}
