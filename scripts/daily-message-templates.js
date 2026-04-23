/**
 * 🦞 每日主动消息模板
 * 7天试用期 - 每天14:00主动触达
 */

const Templates = {
  // Day 1: 完成 onboarding 当晚的总结
  day1_summary: (data) => `🦞 第一天报到完成！

今天咱们完成了入职培训，我已经记住了：
• 你是 ${data.userName}，做 ${data.jobTitle}
• 你喜欢 ${data.preferredTone} 的沟通风格
• 你的核心需求是 ${data.primaryUseCase}

明天开始，我会在下午2点主动来找你，看看能帮上什么忙。

晚安，明天见 👋`,

  // 场景A: onboarding 未完成提醒
  onboarding_reminder: (data) => {
    const progress = data.currentStep;
    const total = 7;
    const remaining = total - progress;
    const remainingMinutes = remaining * 2;
    
    return `🦞 ${data.assistantName} 来敲门～

昨天我们聊到了问题 ${progress}/${total}，还没完成入职培训呢。

⏱️ 继续的话大概还要 ${remainingMinutes} 分钟，完成后我就能更懂你、更好地帮你了。

回复「继续」接着配置，或者「忙」我明天再来。`;
  },

  // 场景B: 日常主动请缨
  daily_check: (data) => {
    const { userName, eventCount, taskCount, dueToday, unreadGroups, busyLevel, topRecommendation, options } = data;
    
    let busyText = '比较轻松';
    if (busyLevel === 'medium') busyText = '节奏适中';
    if (busyLevel === 'high') busyText = '日程爆满';
    
    return `🦞 下午好，${userName}。

扫了一下你今天的情况：
• 📅 日程：${eventCount} 个，${busyText}
• 📊 任务：${taskCount} 个待办，${dueToday} 个今天截止
• 💬 群消息：${unreadGroups} 个群有动静

---

🎯 推荐：
${topRecommendation}

💬 其他我能做的：
${options.map((opt, i) => `• ${opt}`).join('\n')}

直接回复数字，或者说「不用了」。`;
  },

  // 场景C: 深度洞察
  deep_insight: (data) => `🦞 ${data.userName}，发现个事儿：

群里在聊「${data.topic}」，看起来是 ${data.judgment}。

我能：
1. 整理一份「${data.topic}」的资料清单
2. 写个回复/发言草稿
3. 建个任务跟进这件事

需要我动手吗？回复数字或说「不用」。`,

  // Day 7: 7天试用期总结报告
  day7_report: (data) => {
    const { userName, assistantName, assistantEmoji, stats } = data;
    
    return `${assistantEmoji} 7天试用期总结 —— ${assistantName} 的述职报告

━━━━━━━━━━━━━━━━━━━━━

📊 核心价值：这7天我为你做了什么

• 主动触达：${stats.checkCount} 次，你回复了 ${stats.replyCount} 次
• 完成的任务：${stats.tasksCompleted} 个
• 节省的时间：约 ${stats.timeSaved} 分钟
• 帮你写的内容：${stats.contentCreated} 份
• 整理的资料：${stats.researchDone} 份

💡 具体场景：
${stats.highlights.map(h => `• ${h}`).join('\n')}

━━━━━━━━━━━━━━━━━━━━━

🔮 未来展望：AI 不是工具，是伙伴

这7天你可能发现了：
• 好的 AI 助手不是「你问一句我答一句」，而是「我懂你，主动来"
• 真正的高效不是「做更多事」，而是「把对的事交给对的人（或AI）"
• 未来的工作方式：人类做决策和创造，AI 做执行和整理

建议：
1. 每周花10分钟告诉我哪些回复有用、哪些没用，我会越用越顺手
2. 遇到重复性工作，第一反应是「能不能让 AI 做」
3. 把我当成一个「能干的实习生」，有活就派，错了就改

━━━━━━━━━━━━━━━━━━━━━

🎯 升华：我们为什么需要 AI

不是为了替代人，是为了让每个人从琐事中解放出来，
去做真正重要的事：思考、创造、连接。

${userName}，过去7天是试用期。
从今天开始，我是你的正式助手。

继续一起搞事情吧 🚀

---

💬 回复：
• 「继续每天提醒」— 保持每天14:00主动触达
• 「改成每周」— 每周一14:00汇总一次
• 「不用主动了」— 我等你找我
• 任意其他反馈，我会记住`;
  },

  // 用户回复「不用了」后的确认
  acknowledged: (data) => {
    const responses = [
      `好的，那我不打扰了。需要时随时喊我 👋`,
      `收到，忙你的。我明天再来 👀`,
      `明白，有需要随时吩咐 🦞`,
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  },

  // 用户连续3天不回复后的降级通知
  cooldown_notice: (data) => `🦞 ${data.userName}，

最近几天发消息你都没回，是不是太忙了？

我先暂停每天主动打扰，等你需要时随时找我。

想说「继续每天提醒」恢复，或者就这样按需使用也行。

随时在 👋`,
};

module.exports = Templates;