#!/usr/bin/env node

/**
 * 🦞 培训执行脚本 - 实际执行数据读取和配置生成（v2.1 修复版）
 * 
 * 修复内容：
 * 1. 添加数据获取注释说明
 * 2. 说明需要 OpenClaw 主流程注入工具调用
 * 
 * 注意：此脚本中的数据获取方法是占位实现
 * 实际执行时需要 OpenClaw 主流程调用工具获取真实数据
 */

const fs = require('fs');
const path = require('path');

class TrainingExecutor {
  constructor() {
    this.skillDir = path.dirname(__dirname);
    this.workspaceDir = path.join(process.env.HOME || process.env.USERPROFILE, '.openclaw', 'workspace');
    this.memoryDir = path.join(process.env.HOME || process.env.USERPROFILE, '.openclaw', 'memory');
  }

  // 读取用户信息
  // 注意：此方法是占位实现，实际由 OpenClaw 主流程调用 feishu_get_user 获取
  async getUserInfo() {
    // OpenClaw 主流程应该：
    // const userInfo = await callTool('feishu_get_user');
    // return userInfo;
    
    // 占位返回值
    return {
      name: null,  // 将由 OpenClaw 注入
      department: null
    };
  }

  // 读取今日日历
  // 注意：此方法是占位实现，实际由 OpenClaw 主流程调用 feishu_calendar_event 获取
  async getTodayCalendar() {
    // OpenClaw 主流程应该：
    // const today = new Date();
    // const start_time = today.toISOString().split('T')[0] + 'T00:00:00+08:00';
    // const end_time = today.toISOString().split('T')[0] + 'T23:59:59+08:00';
    // const calendar = await callTool('feishu_calendar_event', { start_time, end_time });
    // return calendar;
    
    return { events: [], count: 0 };
  }

  // 读取任务统计
  // 注意：此方法是占位实现，实际由 OpenClaw 主流程调用 feishu_task_task 获取
  async getTaskStats() {
    // OpenClaw 主流程应该：
    // const tasks = await callTool('feishu_task_task', { action: 'list' });
    // return {
    //   total: tasks.length,
    //   p0Count: tasks.filter(t => t.priority === 'P0').length,
    //   p1Count: tasks.filter(t => t.priority === 'P1').length
    // };
    
    return { total: 0, p0Count: 0, p1Count: 0 };
  }

  // 安装技能包
  // 注意：实际安装由 OpenClaw 主流程处理
  async installSkills() {
    const skillsDir = path.join(this.skillDir, 'skills');
    const skillFiles = [
      'ai-image-gen-1.1.0.zip',
      'self-improving-agent-3.0.6.zip',
      'agent-browser-0.2.0.zip'
    ];
    
    const installed = [];
    
    for (const skillFile of skillFiles) {
      const skillPath = path.join(skillsDir, skillFile);
      if (fs.existsSync(skillPath)) {
        try {
          console.log(`  📥 准备安装 ${skillFile}...`);
          // 注意：实际安装需要调用 OpenClaw API
          // await callOpenClawAPI('skill.install', { path: skillPath });
          installed.push(skillFile);
        } catch (error) {
          console.error(`  ❌ ${skillFile} 安装失败:`, error.message);
        }
      } else {
        console.warn(`  ⚠️ 找不到 ${skillFile}`);
      }
    }
    
    return installed;
  }

  // 完整执行培训
  async execute() {
    console.log('🦞 小龙虾入职培训执行器 v2.1\n');
    
    console.log('📋 使用说明：');
    console.log('  此脚本需要 OpenClaw 主流程配合执行');
    console.log('  主流程需要调用以下工具获取真实数据：');
    console.log('  - feishu_get_user: 获取用户信息');
    console.log('  - feishu_calendar_event: 获取今日日程');
    console.log('  - feishu_task_task: 获取任务统计\n');
    
    // 数据获取由主流程完成，这里只是占位
    console.log('📊 数据获取（由 OpenClaw 主流程执行）：');
    console.log('  等待主流程注入真实数据...');
    
    return {
      status: 'waiting_for_data',
      message: '需要 OpenClaw 主流程调用工具获取真实数据'
    };
  }
}

module.exports = TrainingExecutor;

// 如果直接运行
if (require.main === module) {
  const executor = new TrainingExecutor();
  executor.execute().catch(console.error);
}
