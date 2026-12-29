---
title: "Cursor & Claude 协同构建的智能工程实验场"
description: "基于规格驱动（Spec-Driven）的人机结对全栈开发范式，将模糊产品构想快速推进为高完成度可核查工程。"
category: "AI Agent"
date: 2026-03-15
featured: false
hidden: true
cover: "/img/blog/cover-9.svg"
coCreation:
  humanShare: 25
  aiShare: 75
  models:
    - "Claude Sonnet"
    - "Cursor"
  humanRole: "设计模式规划、领域契约拆解、边缘条件评审"
  aiRole: "React 组件树生成、TypeScript 类型推导、测试用例补全"
githubUrl: "https://github.com/ClawRere"
tags:
  - "Cursor"
  - "Agent"
  - "Spec-Driven"
---

## 1. 协作分工架构

<div class="my-7 p-5 rounded-2xl bg-[#0E121D] border border-white/10 shadow-lg">
  <svg viewBox="0 0 720 150" class="w-full h-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="720" height="150" rx="12" fill="#0E121D"/>
    <g font-family="ui-monospace, monospace" font-size="11">
      <rect x="24" y="30" width="200" height="90" rx="10" fill="#251817" stroke="#F07152"/>
      <text x="124" y="64" text-anchor="middle" fill="#F07152" font-weight="700">人类架构师 (25%)</text>
      <text x="124" y="90" text-anchor="middle" fill="#E2E8F0">定义数据契约与审美红线</text>
      <path d="M234 75H268" stroke="#F07152" stroke-width="2"/>
      <rect x="276" y="30" width="200" height="90" rx="10" fill="#162036" stroke="#38BDF8"/>
      <text x="376" y="64" text-anchor="middle" fill="#38BDF8" font-weight="700">编码 Agent (75%)</text>
      <text x="376" y="90" text-anchor="middle" fill="#E2E8F0">组件树生成与编译自愈</text>
      <path d="M484 75H518" stroke="#5EEAD4" stroke-width="2"/>
      <rect x="526" y="30" width="170" height="90" rx="10" fill="#10282B" stroke="#2DD4BF"/>
      <text x="611" y="64" text-anchor="middle" fill="#5EEAD4" font-weight="700">92% 代码采纳率</text>
      <text x="611" y="90" text-anchor="middle" fill="#94A3B8">类型安全 + 视觉验收</text>
    </g>
  </svg>
</div>

- **人类（25%）**：负责全局架构决策、选型评审、Prompt 精确构造与安全边界控制。
- **AI 智能体（75%）**：负责快速生成原子组件代码、样式微调、状态机逻辑编写以及错误日志自愈分析。
