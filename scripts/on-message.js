#!/usr/bin/env node

/**
 * 🦞 消息处理器 - 处理培训过程中的用户回复（v3.0 用户视角版）
 * 
 * 改进：
 * 1. 所有回复使用用户看得懂的语言
 * 2. 添加进度提示，让用户知道还有多久完成
 * 3. 友好处理中断、暂停、跳过等场景
 */

const AutoTrigger = require('./auto-trigger');
const UserWelcomeGuide = require('./user-welcome-guide');
const fs = require('fs');
const path = require('path');

class MessageHandler {
  constructor() {
    this.trigger = new AutoTrigger();
    this.skillDir = path.dirname(__dirname);
  }

  async handleMessage(userMessage, context) {
    const msg = userMessage.trim();
    
    // 检查是否是"继续"或"继续培训"命令
    if (/继续|resume|continue/i.test(msg)) {
      if (this.trigger.isSkipped() || this.trigger.getCurrentStep() > 0) {
        const currentStep = this.trigger.getCurrentStep();
        const totalSteps = 7;
        const question = this.trigger.resumeTraining();
        if (question) {
          return {
            type: 'question',
            message: UserWelcomeGuide.getResumeMessage(currentStep, totalSteps) + '\n\n' + this.formatQuestion(question),
            question: question,
            progress: question.progress
          };
        }
      }
      // 如果是第0步，说明是刚开始，显示欢迎语
      return {
        type: 'welcome',
        message: UserWelcomeGuide.getStartConfirmation()
      };
    }
    
    // 检查是否是"暂停"
    if (/暂停|pause|stop/i.test(msg)) {
      const currentStep = this.trigger.getCurrentStep();
      const totalSteps = 7;
      return {
        type: 'paused',
        message: UserWelcomeGuide.getPauseMessage(currentStep, totalSteps)
      };
    }

    // 检查是否需要触发培训
    if (!this.trigger.shouldTrigger()) {
      return null; // 培训已完成，不处理
    }

    const currentStep = this.trigger.getCurrentStep();

    // Step -1: 等待开始
    if (currentStep === -1) {
      // 用户说"开始"，启动培训
      if (/开始|start|好|ok/i.test(msg)) {
        const question = this.trigger.startTraining();
        return {
          type: 'question',
          message: UserWelcomeGuide.getStartConfirmation() + '\n\n' + this.formatQuestion(question),
          question: question,
          progress: '0/7'
        };
      }
      
      // 尝试生成 Aha Moment（如果已有用户数据）
      const ahaMoment = this.trigger.generateAhaMoment();
      
      if (ahaMoment) {
        return {
          type: 'aha_moment',
          message: ahaMoment,
          nextAction: '等待用户回复"开始"启动培训'
        };
      } else {
        // 无 Aha Moment，提示用户说"开始"
        return {
          type: 'waiting',
          message: '💬 回复「开始」，我们马上开始配置 👇'
        };
      }
    }

    // Step 0-7: 处理问题回复
    if (currentStep >= 0 && currentStep <= 7) {
      // 如果是第0步且用户回复"开始"，特殊处理
      if (currentStep === 0 && /开始|start|ok|好的/i.test(msg)) {
        const question = this.trigger.getCurrentQuestion();
        return {
          type: 'question',
          message: this.formatQuestion(question),
          question: question,
          progress: question.progress
        };
      }

      const result = this.trigger.recordAnswer(msg);
      
      if (!result) {
        return {
          type: 'error',
          message: '处理回答时出错了，请重试或联系 Power'
        };
      }

      // 用户选择跳过
      if (result.isSkipped) {
        return {
          type: 'skipped',
          message: result.feedback
        };
      }

      // 如果完成了所有问题
      if (result.isComplete) {
        // 生成配置文件
        const configResult = this.trigger.generateConfigs();
        
        // 安装技能包（异步，不阻塞回复）
        this.installBundledSkills().catch(console.error);
        
        // 完成培训
        const completionMessage = this.trigger.complete();
        
        return {
          type: 'completion',
          message: completionMessage,
          config: configResult
        };
      }

      // 返回反馈 + 下一个问题（添加进度提示）
      const currentStep = this.trigger.getCurrentStep();
      const totalSteps = 7;
      const transition = UserWelcomeGuide.getTransition(currentStep, totalSteps);
      
      return {
        type: 'feedback_and_question',
        message: `${result.feedback}\n\n${transition}\n\n${this.formatQuestion(result.nextQuestion)}`,
        feedback: result.feedback,
        question: result.nextQuestion,
        progress: result.nextQuestion.progress
      };
    }

    // 已完成
    return null;
  }

  formatQuestion(question) {
    return `**问题 ${question.progress}：${question.title}**\n\n${question.question}\n\n💡 提示：${question.tip || '直接回复即可'}`;
  }

  async installBundledSkills() {
    const skillsDir = path.join(this.skillDir, 'skills');
    const skillFiles = [
      'ai-image-gen-1.1.0.zip',
      'self-improving-agent-3.0.6.zip',
      'agent-browser-0.2.0.zip'
    ];

    console.log('📦 开始安装捆绑的技能包...');
    
    for (const skillFile of skillFiles) {
      const skillPath = path.join(skillsDir, skillFile);
      if (fs.existsSync(skillPath)) {
        try {
          console.log(`  📥 安装 ${skillFile}...`);
          // 注意：实际安装由 OpenClaw 主流程处理
          // 这里只是记录日志，真正的安装需要通过 OpenClaw API 调用
          // 例如：await callOpenClawAPI('skill.install', { path: skillPath });
        } catch (error) {
          console.error(`  ❌ ${skillFile} 安装失败:`, error.message);
        }
      } else {
        console.warn(`  ⚠️ 找不到 ${skillFile}`);
      }
    }
    
    console.log('✅ 技能包安装检查完成');
  }
}

// OpenClaw 调用入口
module.exports = async function(userMessage, context) {
  const handler = new MessageHandler();
  return await handler.handleMessage(userMessage, context);
};

// 如果直接运行测试
if (require.main === module) {
  const handler = new MessageHandler();
  
  async function runTest() {
    console.log('🦞 测试消息处理器 v2.1\n');
    
    // 测试1: 开始培训
    console.log('--- 测试1: 开始培训 ---');
    const result1 = await handler.handleMessage('开始', {});
    console.log('结果:', JSON.stringify(result1, null, 2));
    
    // 测试2: 回答问题0（助手身份）
    console.log('\n--- 测试2: 设置助手身份 ---');
    const result2 = await handler.handleMessage('叫小龙虾，身份是智能秘书，emoji用🦞', {});
    console.log('结果:', JSON.stringify(result2, null, 2));
    
    // 测试3: 回答问题1
    console.log('\n--- 测试3: 回答基础信息 ---');
    const result3 = await handler.handleMessage('叫我Power就行，做飞书增长，目标客户是中小企业主', {});
    console.log('结果:', JSON.stringify(result3, null, 2));
  }
  
  runTest().catch(console.error);
}
