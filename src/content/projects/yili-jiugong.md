---
title: "易理九宫｜卦象规则与卡牌策略网页游戏原型"
description: "将抽象卦象与天象方位规则转化为「选牌—九宫移位—方位生克结算—AI 对手响应」的可玩回合制棋盘策略原型。"
category: "GenAI Interactive"
date: 2026-11-21
featured: false
cover: "/img/covers/yili-cover.svg"
githubUrl: "https://github.com/ClawRere/yili-jiugong"
coCreation:
  humanShare: 60
  aiShare: 40
  models:
    - "规则状态机"
    - "单机博弈 AI"
  humanRole: "九宫洛书棋盘规则建模、卦象联动结算公式与单回合信息透明度设计"
  aiRole: "前端九宫棋盘交互渲染与启发式单机对手评估逻辑"
tags:
  - "策略游戏"
  - "九宫棋盘"
  - "状态机原型"
---

## 1. 规则抽象：把玄奥概念变成可直观博弈的棋盘机制

传统文化题材游戏极易陷入“规则说明书过长、玩家看不懂结算因果”的误区。**易理九宫**的产品实验目标，是将复杂的方位与卦象互动压缩为每回合仅需 3 秒即可预判收益的 **3×3 九宫格空间状态机**：

<div class="my-7 p-5 rounded-2xl bg-[#0E121D] border border-white/10 shadow-lg">
  <svg viewBox="0 0 760 200" class="w-full h-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="760" height="200" rx="14" fill="#0E121D"/>
    <g font-family="ui-monospace, monospace" font-size="11">
      <text x="24" y="28" fill="#FBBF24" font-weight="700">3x3 NINE-PALACE TACTICAL TURN LOOP</text>
      <g transform="translate(36,48)" stroke="#FBBF24" stroke-opacity="0.5">
        <rect width="120" height="120" rx="10" fill="#171D2E"/>
        <path d="M40 0V120M80 0V120M0 40H120M0 80H120"/>
        <circle cx="60" cy="60" r="11" fill="#F07152" stroke="none"/>
        <circle cx="100" cy="20" r="9" fill="#5EEAD4" stroke="none"/>
        <path d="M60 60L92 28" stroke="#FDE047" stroke-width="2" stroke-dasharray="3 2"/>
      </g>
      <rect x="192" y="54" width="124" height="108" rx="10" fill="#171F32" stroke="#38BDF8"/>
      <text x="254" y="84" text-anchor="middle" fill="#38BDF8" font-weight="700">1. 手牌择策</text>
      <text x="254" y="108" text-anchor="middle" fill="#E2E8F0">步法 + 卦象增益</text>
      <text x="254" y="128" text-anchor="middle" fill="#94A3B8">高亮合法落点</text>
      <path d="M320 108H344" stroke="#38BDF8" stroke-width="1.8"/>
      <rect x="348" y="54" width="132" height="108" rx="10" fill="#251817" stroke="#F07152"/>
      <text x="414" y="84" text-anchor="middle" fill="#F07152" font-weight="700">2. 落宫生克结算</text>
      <text x="414" y="108" text-anchor="middle" fill="#E2E8F0">宫位天象倍率触发</text>
      <text x="414" y="128" text-anchor="middle" fill="#FDE68A">即时浮动数值反馈</text>
      <path d="M484 108H508" stroke="#2DD4BF" stroke-width="1.8"/>
      <rect x="512" y="54" width="218" height="108" rx="10" fill="#10282B" stroke="#2DD4BF"/>
      <text x="621" y="84" text-anchor="middle" fill="#5EEAD4" font-weight="700">3. 单机 AI 启发式应手</text>
      <text x="621" y="108" text-anchor="middle" fill="#E2E8F0">评估攻防权重自动走子</text>
      <text x="621" y="128" text-anchor="middle" fill="#94A3B8">独立闭环验证核心乐趣</text>
    </g>
  </svg>
</div>

## 2. 核心设计验证点

- **决策前馈可视化**：选中任意手牌时，棋盘同步预演可移动宫位及落点将触发的生克增益，消除盲猜挫败感。
- **确定性回合日志**：右侧实时记录每步「出牌 → 位移 → 卦象触发 → 积分变动」，便于快速调平卡牌数值权重。
