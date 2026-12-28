---
title: "Context Engineering 的产品化架构：如何为复杂业务设计“不失忆、不越界”的 AI 工作台"
description: "提示词工程只是单次调用的修辞学，而上下文工程（Context Engineering）才是复杂多轮 AI 系统的状态架构学。结合 PMOS 工作台实践，解析假设/事实分层、定向修改契约与影响传播分析的设计范式。"
author: "余磊 (Larry)"
date: 2026-12-12
categories: "Agent 架构设计"
tags:
  - "Context Engineering"
  - "PMOS"
  - "状态机"
  - "人机协同"
cover: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?q=80&w=1200&auto=format&fit=crop"
sticky: 8
---

如果用通用聊天框（Chat UI）去做一份复杂的企业级产品方案或长周期业务决策，几乎所有人都会在第 15 轮对话左右撞上一堵墙：**上下文越来越长、模型开始遗忘早期约束、改了第 3 节却把第 1 节已经敲定的结论悄悄改坏了。**

这并不是模型不够聪明，而是**“纯线性聊天流”根本不适合承载有结构、有版本基线的严肃生产任务**。从单点 Prompt Engineering 迈向系统级 **Context Engineering（上下文工程）**，正是新一代 AI 原生工作台的核心命题。

<div style="margin: 2rem 0; padding: 1.5rem; border-radius: 16px; background: linear-gradient(135deg, rgba(20,184,166,0.07), rgba(245,158,11,0.07)); border: 1px solid rgba(20,184,166,0.24);">
  <svg viewBox="0 0 720 200" width="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
    <text x="24" y="26" fill="#0F766E" font-family="monospace" font-size="11" font-weight="bold">STATEFUL CONTEXT ARCHITECTURE (PMOS 5-LAYER MODEL)</text>
    <rect x="24" y="52" width="122" height="110" rx="12" fill="rgba(255,255,255,0.65)" stroke="#94A3B8"/>
    <text x="85" y="92" text-anchor="middle" fill="#334155" font-size="12" font-weight="bold">1. 探索对话流</text>
    <text x="85" y="114" text-anchor="middle" fill="#64748B" font-size="10">发散讨论 / 追问</text>
    <text x="85" y="132" text-anchor="middle" fill="#94A3B8" font-size="9.5">瞬态工作记忆</text>

    <path d="M150 107 H178" stroke="#0D9488" stroke-width="1.8"/>

    <rect x="182" y="52" width="136" height="110" rx="12" fill="rgba(20,184,166,0.12)" stroke="#0D9488" stroke-width="1.5"/>
    <text x="250" y="88" text-anchor="middle" fill="#0F766E" font-size="12" font-weight="bold">2. 事实 / 假设分层</text>
    <text x="250" y="110" text-anchor="middle" fill="#0F766E" font-size="10">✓ 已确认基线事实</text>
    <text x="250" y="128" text-anchor="middle" fill="#D97706" font-size="10">? 待核验风险假设</text>

    <path d="M322 107 H350" stroke="#C85A32" stroke-width="1.8"/>

    <rect x="354" y="52" width="144" height="110" rx="12" fill="rgba(200,90,50,0.12)" stroke="#C85A32" stroke-width="1.6"/>
    <text x="426" y="88" text-anchor="middle" fill="#C85A32" font-size="12" font-weight="bold">3. @生成物 定向锁</text>
    <text x="426" y="110" text-anchor="middle" fill="#78716C" font-size="10">局部作用域修改</text>
    <text x="426" y="128" text-anchor="middle" fill="#78716C" font-size="10">严禁无声覆盖全局</text>

    <path d="M502 107 H530" stroke="#C85A32" stroke-width="1.8"/>

    <rect x="534" y="52" width="162" height="110" rx="12" fill="#1C1917"/>
    <text x="615" y="88" text-anchor="middle" fill="#FAF7F2" font-size="12" font-weight="bold">4. 影响传播与基线</text>
    <text x="615" y="110" text-anchor="middle" fill="#FBBF24" font-size="10">⚠ 关联文档受影响提示</text>
    <text x="615" y="128" text-anchor="middle" fill="#94A3B8" font-size="10">人工拍板同步 &amp; Diff</text>
  </svg>
</div>

## 一、上下文工程的三条黄金法则

在从 0 到 1 设计 **PMOS（AI 产品经理工作台）** 的过程中，我将杂乱的长对话重构成了一套受状态机约束的上下文供给架构：

### 1. 瞬态对话与持久状态解耦（Ephemeral Chat vs. Canonical State）
永远不要把过去 30 轮完整的聊天历史原封不动塞进下一次推理窗口——那里面充满了已被推翻的废案和噪音。
正确的做法是在每轮阶段性收敛后，提炼出一份极度精炼的 **结构化基线状态（Canonical State JSON）**，其中严格分栏维护：
- **已锁定决策（Confirmed Facts）**：未经用户显式解锁，模型在后续任何生成中不得违背；
- **待验证假设（Open Hypotheses）**：显式透出风险提示，驱动下一步调研或实验；
- **开放问题清单（Pending Questions）**。

每次推理时，只组装「当前任务指令 + Canonical State + 目标生成物的局部切片」，既大幅降低 Token 消耗，又让推理注意力高度聚焦。

### 2. 局部作用域锁定（Scoped Mutation）与影响传播提示
在真实工作流中，一份需求的改动往往牵一发而动全身（改了权限角色定义，流程图、接口契约和验收用例都会受波及）。
如果让 AI 自动全量重写所有关联文档，极易造成灾难性的“静默篡改”；如果完全不管，文档之间又会迅速腐化失步。

**产品化的解法是「定向修改 + 显式影响分析」**：
1. 每次修改必须显式锁定单一目标生成物（如 `@PRD-权限章节`）；
2. 修改落盘后，后台轻量触发一次 **Impact Analyzer（影响扫描）**，对比新旧 Diff 与其他成果的依赖关系；
3. 在界面上温柔亮起黄色影响提示卡（例如：`检测到角色枚举变更，可能影响「交互原型 v0.3」与「验收清单」，是否查看并同步？`）——**把感知交给 AI，把拍板权留给人类。**

### 3. 可回滚的版本基线（Versioned Baselines）
任何严肃的生产级 AI 工具都必须具备 Git 式的安全感。每一次关键阶段收敛都对应一个带快照的基线版本号（`v0.1 → v0.2`），用户可以随时对比两版之间的核心决策增量，不再害怕“多聊两句把好不容易调对的方案聊崩了”。

## 二、总结

未来的 AI 原生软件，表层是极简优雅的自然语言与图形混合界面，底层则是一台精密调度的 **Context 状态机**。当我们把“上下文供给的精准度”与“修改边界的可控性”当成一等公民来设计时，AI 才能真正从玩具进化为值得托付核心业务的搭档。
