---
title: "PMOS｜AI 产品经理工作台 (个人可操作 Demo)"
description: "面向产品经理的个人产品实践与可操作演示：以项目为容器组织「需求对话—阶段结论—产品成果—修订记录—影响提示」五层关系，支持定向修改、影响分析与版本基线管理。"
category: "AI Product Systems"
date: 2026-11-26
featured: true
cover: "/img/covers/pmos-cover.svg"
demoUrl: "https://pmos.ldddd.eu.org/"
coCreation:
  humanShare: 45
  aiShare: 55
  models:
    - "Claude 3.5 Sonnet"
    - "Vue 3"
    - "FastAPI"
  humanRole: "独立提出产品定位、工作台与五层关系架构、定向修改与影响分析机制及版本基线规则"
  aiRole: "前端交互原型、状态流转逻辑与演示数据构造辅助"
tags:
  - "AI 产品系统"
  - "PRD 工作台"
  - "影响分析"
  - "在线 Demo"
---

## 1. 项目定位与用途
面向产品经理的个人产品实践与可操作演示。核心解决“讨论结束后重新整理文档”和“改动一处后其他成果不知是否受影响”的痛点，让一次需求讨论持续沉淀为可追溯的产品成果。

## 2. 逻辑架构与状态流转图解
以项目为容器，组织 **「需求对话 — 阶段结论 — 产品成果 — 修订记录 — 影响提示」** 五层关系：

<div class="my-7 p-5 rounded-2xl bg-[#0E121D] border border-white/10 shadow-lg">
  <svg viewBox="0 0 780 210" class="w-full h-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="780" height="210" rx="14" fill="#0E121D"/>
    <g font-family="ui-monospace, monospace" font-size="11">
      <text x="24" y="28" fill="#F07152" font-weight="700">PMOS 5-LAYER SCOPED MUTATION &amp; IMPACT PROPAGATION</text>
      <rect x="24" y="52" width="128" height="122" rx="10" fill="#171F32" stroke="#64748B"/>
      <text x="88" y="84" text-anchor="middle" fill="#F8FAFC" font-weight="700">01 需求对话</text>
      <text x="88" y="108" text-anchor="middle" fill="#94A3B8">探索 / 追问</text>
      <text x="88" y="130" text-anchor="middle" fill="#64748B">瞬态上下文</text>
      <path d="M156 113H180" stroke="#38BDF8" stroke-width="1.8"/>
      <rect x="184" y="52" width="136" height="122" rx="10" fill="#11282C" stroke="#2DD4BF"/>
      <text x="252" y="84" text-anchor="middle" fill="#5EEAD4" font-weight="700">02 阶段结论</text>
      <text x="252" y="108" text-anchor="middle" fill="#A7F3D0">✓ 已确认事实</text>
      <text x="252" y="130" text-anchor="middle" fill="#FDE047">? 待验证假设</text>
      <path d="M324 113H348" stroke="#F07152" stroke-width="1.8"/>
      <rect x="352" y="52" width="136" height="122" rx="10" fill="#261817" stroke="#F07152" stroke-width="1.6"/>
      <text x="420" y="84" text-anchor="middle" fill="#F07152" font-weight="700">03 @产品成果</text>
      <text x="420" y="108" text-anchor="middle" fill="#E2E8F0">PRD / 可操作原型</text>
      <text x="420" y="130" text-anchor="middle" fill="#FCA5A5">定向局部锁定</text>
      <path d="M492 113H516" stroke="#FBBF24" stroke-width="1.8"/>
      <rect x="520" y="52" width="236" height="122" rx="10" fill="#1B1915" stroke="#FBBF24" stroke-opacity="0.65"/>
      <text x="638" y="84" text-anchor="middle" fill="#FDE68A" font-weight="700">04/05 影响扫描 &amp; 版本基线</text>
      <text x="638" y="108" text-anchor="middle" fill="#E2E8F0">自动高亮受波及关联章节</text>
      <text x="638" y="130" text-anchor="middle" fill="#5EEAD4">人工拍板同步 · 可回退 Diff</text>
    </g>
  </svg>
</div>

- 对话记录需求与待确认问题，明确区分讨论内容、已确认决策和仍待验证的假设；
- 成果承载 PRD 文档与可操作原型；
- 每次修改先锁定目标成果（`@生成物`），再提示关联成果可能受到的影响，由用户决定是否同步，并通过项目基线和成果修订记录回看变化。

## 3. 核心流程
建立项目 → 围绕目标持续讨论 → 查看阶段性成果 → 指定某份成果做定向修改 → 查看影响范围 → 选择同步方式 → 回看版本与历史。  
产品设计的关键是把 **“修改权限”和“影响告知”** 放在人手里，避免一次修改无声覆盖其他已经确认的内容。

## 4. 我的工作与公开边界
独立提出产品定位，设计项目工作台、成果管理、定向修改、影响分析和版本管理体验。  
- **公开在线演示**：[PMOS 在线演示](https://pmos.ldddd.eu.org/)（当前公开版为可操作演示：使用预设案例和模拟 AI 交互，版本对齐属于演示规则，不代表已完成全文内容校验；源码不对外提供）。
