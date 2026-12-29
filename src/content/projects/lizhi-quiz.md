---
title: "荔枝竞答小程序｜四主题互动竞答与成就体系（脱敏版）"
description: "面向校园知识竞答与安全素养普及场景设计的轻量化小程序交互样机：支持四套视觉主题切换、倒计时限时竞答、好友邀请点亮成长勋章与电子证书/分享海报生成。"
category: "GenAI Interactive"
date: 2026-11-20
featured: true
cover: "/img/covers/lizhi-quiz-cover.svg"
coCreation:
  humanShare: 60
  aiShare: 40
  models:
    - "HTML5 Prototype"
    - "四主题设计令牌"
    - "互动游戏化机制"
  humanRole: "活动链路设计、四主题视觉切换机制、勋章裂变规则与题目交互校验"
  aiRole: "四套主题配色 CSS 变量生成、倒计时与证书海报前端样机辅助"
tags:
  - "小程序样机"
  - "四主题切换"
  - "知识竞答"
  - "勋章裂变"
---

## 1. 背景与目标
面向校园安全、阅读素养与心理知识普及活动，将传统单调的问卷式答题改造为具备收集感与社交传播力的轻量化小程序样机。

## 2. 核心设计模块与活动裂变链路

<div class="my-7 p-5 rounded-2xl bg-[#0E121D] border border-white/10 shadow-lg">
  <svg viewBox="0 0 760 190" class="w-full h-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="760" height="190" rx="14" fill="#0E121D"/>
    <g font-family="ui-monospace, monospace" font-size="11">
      <text x="24" y="28" fill="#FBBF24" font-weight="700">4-THEME DESIGN TOKENS × GAMIFIED CAMPUS QUIZ LOOP</text>
      <rect x="24" y="48" width="164" height="114" rx="10" fill="#171E31" stroke="#A78BFA"/>
      <text x="106" y="76" text-anchor="middle" fill="#C4B5FD" font-weight="700">四主题令牌引擎</text>
      <circle cx="62" cy="106" r="9" fill="#F07152"/><circle cx="92" cy="106" r="9" fill="#10B981"/><circle cx="122" cy="106" r="9" fill="#38BDF8"/><circle cx="152" cy="106" r="9" fill="#A855F7"/>
      <text x="106" y="138" text-anchor="middle" fill="#94A3B8">安全 / 阅读 / 心理一键换肤</text>
      <path d="M196 105H222" stroke="#FBBF24" stroke-width="1.8"/>
      <rect x="228" y="48" width="232" height="114" rx="10" fill="#251E14" stroke="#FBBF24"/>
      <text x="344" y="76" text-anchor="middle" fill="#FDE68A" font-weight="700">限时闯关 &amp; 题表导航</text>
      <text x="344" y="102" text-anchor="middle" fill="#E2E8F0">前置身份校验 · 单题倒计时环</text>
      <text x="344" y="126" text-anchor="middle" fill="#CBD5E1">题号状态矩阵 · 即时解析纠错</text>
      <path d="M468 105H494" stroke="#2DD4BF" stroke-width="1.8"/>
      <rect x="500" y="48" width="236" height="114" rx="10" fill="#10282B" stroke="#2DD4BF"/>
      <text x="618" y="76" text-anchor="middle" fill="#5EEAD4" font-weight="700">勋章墙 &amp; 电子证书裂变</text>
      <text x="618" y="102" text-anchor="middle" fill="#E2E8F0">好友助力解锁限定成长勋章</text>
      <text x="618" y="126" text-anchor="middle" fill="#6EE7B7">Canvas 合成荣誉证书海报</text>
    </g>
  </svg>
</div>

- **四主题皮肤引擎**：一套底层逻辑无缝切换 4 套视觉主题与 IP 陪伴形象，适配不同专题活动。
- **限时竞答与题表导航**：包含信息校验前置、题目倒计时、题号状态导航与即时解析反馈。
- **裂变与成就体系**：支持「邀请好友赢勋章」、成长勋章墙、专属电子证书（心理/校园安全/阅读素养）与分享海报生成。

## 3. 脱敏说明与边界
公开版本已移除具体主办机构名称与真实学生数据，仅保留脱敏后的交互逻辑与通用安全竞答样例。
