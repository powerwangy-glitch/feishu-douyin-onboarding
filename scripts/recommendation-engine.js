/**
 * 🦞 推荐规则引擎
 * 基于用户数据生成个性化推荐
 */

const yaml = require('js-yaml');
const fs = require('fs');
const path = require('path');

class RecommendationEngine {
  constructor() {
    this.config = this.loadConfig();
    this.rules = this.config.recommendations || [];
  }

  loadConfig() {
    try {
      const configPath = path.join(__dirname, '..', 'config', 'daily-check.yaml');
      const content = fs.readFileSync(configPath, 'utf8');
      return yaml.load(content).daily_check;
    } catch (e) {
      console.error('加载配置失败:', e.message);
      return { recommendations: [] };
    }
  }

  /**
   * 基于数据生成推荐
   */
  generateRecommendations(data) {
    const recommendations = [];

    // 规则1: 会议密集
    if (data.calendar.total > 3) {
      recommendations.push({
        id: 'meeting_prep',
        priority: 1,
        message: `今天会议密集（${data.calendar.total}个），需要我帮你准备会议材料或整理前置资料吗？`,
        action: 'prepare_meeting',
      });
    }

    // 规则2: 任务紧急
    if (data.tasks.dueToday > 0) {
      recommendations.push({
        id: 'task_urgent',
        priority: 2,
        message: `有 ${data.tasks.dueToday} 个任务今天截止，要我帮你催一下负责人或调整优先级吗？`,
        action: 'follow_up_tasks',
      });
    }

    // 规则3: 有空档
    const freeHours = this.calculateFreeHours(data.calendar);
    if (freeHours >= 2) {
      recommendations.push({
        id: 'free_slot',
        priority: 3,
        message: `下午有 ${freeHours} 小时空档，需要我帮你写文案/搜资料/整理文档吗？`,
        action: 'deep_work',
      });
    }

    // 规则4: 群消息洞察
    if (data.chatGroups.hotTopics.length > 0) {
      const topic = data.chatGroups.hotTopics[0];
      recommendations.push({
        id: 'chat_insight',
        priority: 4,
        message: `刚扫到群里在讨论「${topic}」，需要我整理相关资料或写个回复草稿吗？`,
        action: 'research_topic',
        context: { topic },
      });
    }

    // 按优先级排序
    recommendations.sort((a, b) => a.priority - b.priority);

    return recommendations;
  }

  /**
   * 生成备选选项
   */
  generateOptions(count = 3) {
    const allOptions = [
      '帮你写文案/内容',
      '搜索资料/市场调研',
      '整理会议纪要',
      '生成图片/设计',
      '分析数据/做表格',
      '设置任务提醒',
      '写邮件/通知',
    ];

    // 随机选择指定数量
    const shuffled = allOptions.sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
  }

  /**
   * 计算空闲小时数
   */
  calculateFreeHours(calendarData) {
    // 简化计算：工作时间9-18点，减去会议时间
    const workHours = 9;
    const meetingHours = calendarData.total * 0.5; // 假设平均每个会议30分钟
    return Math.max(0, workHours - meetingHours);
  }

  /**
   * 获取忙碌程度描述
   */
  getBusyLevelText(level) {
    const map = {
      low: '比较轻松',
      medium: '节奏适中',
      high: '日程爆满',
    };
    return map[level] || '节奏适中';
  }
}

module.exports = RecommendationEngine;