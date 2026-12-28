---
title: "拒绝“抽卡式”交付：企业级 AI Agent 的 Evals 评测体系与幻觉治理实战"
description: "没有 Evals 基线的 Prompt 调优就是蒙眼走钢丝。结合企业级 AI 访谈主持与 RAG 知识库实战，系统梳理从确定性规则断言、原文溯源核验到 LLM-as-a-Judge 评分量表的四层评测飞轮。"
author: "余磊 (Larry)"
date: 2026-12-20
categories: "AI 工程与评测"
tags:
  - "AI Evals"
  - "幻觉治理"
  - "AI Agent"
  - "RAG"
cover: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=1200&auto=format&fit=crop"
sticky: 9
---

很多团队在开发 AI Agent 的第一个星期进展神速：写一段精巧的 System Prompt，挑 3 个理想 Case 一跑，效果惊人；但到了第 4 周准备上线给企业客户时，却陷入了**“改好 Case A，崩掉 Case B；换个底层模型版本，全局语气失控”**的泥潭。

根本原因只有一个：**把生成式 AI 当成了靠感觉调参的“抽卡游戏”，而没有建立工程化的 Evals（评测基线）体系。** 在 AI 产品经理与 FDE 的工具箱里，**写 Evals 用例集与评分量表（Rubric），就是新时代的写 PRD。**

<div style="margin: 2rem 0; padding: 1.5rem; border-radius: 16px; background: linear-gradient(135deg, rgba(30,27,75,0.06), rgba(200,90,50,0.07)); border: 1px solid rgba(99,102,241,0.22);">
  <svg viewBox="0 0 700 240" width="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
    <text x="24" y="26" fill="#6366F1" font-family="monospace" font-size="11" font-weight="bold">4-LAYER ENTERPRISE AGENT EVALS PYRAMID</text>
    <!-- Layer 4 Top -->
    <polygon points="350,42 440,86 260,86" fill="rgba(200,90,50,0.22)" stroke="#C85A32" stroke-width="1.5"/>
    <text x="350" y="73" text-anchor="middle" fill="#C85A32" font-size="11.5" font-weight="bold">L4 线上业务采纳率飞轮</text>
    <!-- Layer 3 -->
    <polygon points="252,92 448,92 496,136 204,136" fill="rgba(245,158,11,0.18)" stroke="#D97706" stroke-width="1.5"/>
    <text x="350" y="119" text-anchor="middle" fill="#B45309" font-size="12" font-weight="bold">L3 LLM-as-a-Judge 多维量表 (追问深度 / 语气克制)</text>
    <!-- Layer 2 -->
    <polygon points="196,142 504,142 554,186 146,186" fill="rgba(20,184,166,0.16)" stroke="#0D9488" stroke-width="1.5"/>
    <text x="350" y="169" text-anchor="middle" fill="#0F766E" font-size="12" font-weight="bold">L2 事实锚定与忠实度校验 (Citation 命中率 / 零无中生有)</text>
    <!-- Layer 1 Base -->
    <polygon points="138,192 562,192 610,232 90,232" fill="rgba(99,102,241,0.16)" stroke="#4F46E5" stroke-width="1.5"/>
    <text x="350" y="217" text-anchor="middle" fill="#4338CA" font-size="12" font-weight="bold">L1 确定性代码断言 (Schema 合法性 / 禁词护栏 / P95 延迟)</text>
  </svg>
</div>

## 一、企业级 Agent 的四层 Evals 架构

不要试图用一个笼统的“回答打分（1~10 分）”来评测模型——LLM 对模糊打分的方差极大。真正可落地的评测必须拆解为从硬到软的四个层级：

### L1：确定性代码断言（Code-Based Assertions，每次提交必跑）
凡是能用代码写死校验的，绝不浪费算力让大模型评判：
- **结构契约**：JSON / Tool Call 参数是否 100% 符合 Zod Schema？
- **边界红线**：在 AI 访谈主持场景中，单轮追问字数是否超过 65 字（过长会让受访者产生阅读压迫感）？是否泄露了内部提示词术语？对同一子话题的连续追问是否严格控制在 `≤ 2` 轮以内？
- **性能基线**：首字响应延迟（TTFT）与端到端耗时是否突破业务容忍阈值？

### L2：事实忠实度与溯源核验（Faithfulness & Citation Grounding）
针对洞察报告与 RAG 问答，幻觉治理的核心不是祈祷模型不犯错，而是**强制输出引用锚点并做双向核验**：
1. 要求模型输出的每条结论必须携带 `source_msg_ids: [number]`；
2. 评测脚本自动将结论句与对应的原始消息片段送入轻量级 NLI（自然语言推理）/ 交叉核验提示词，只问一个二元问题：**“仅凭上述原文片段，能否在不添加外部猜测的前提下直接推导出该结论？（PASS / FAIL）”**

### L3：分维度二元量表（Binary Rubric Judge）
在评估“追问质量”这类主观指标时，放弃 1–5 分制，改用 **3~5 个正交的 Yes/No 检查项**：
- `[ ]` 当受访者回答“还行、挺好”等笼统词时，是否追问了具体发生场景或原因？
- `[ ]` 是否避免了带有诱导性立场的提问（如“您是不是觉得价格太贵？”）？
- `[ ]` 是否未重复询问上文已经明确回答过的事实信息？

二元检查项不仅让裁判模型与人类专家的一致率（Agreement Rate）提升到 85% 以上，更能让团队一眼看清当前版本到底短板在哪一维。

### L4：把产品 UI 设计成“天然标注器”
最高明的评测数据采集，藏在日常交互里：
- 当研究员在后台**手动删除某条 AI 提炼的标签**、**修改说话人归属**、或在实时访谈中点击**「停止追问，切下一题」**时，系统会自动脱敏捕获这一刻的上下文快照，直接流入本周的 **Badcase 黄金回归集（Golden Dataset）**。

## 二、幻觉治理的“产品+工程”组合拳

在真实客户交付中，单靠算法调优往往边际成本极高，而加上一层精巧的产品交互设计就能四两拨千斤：

1. **原文高亮同屏联动**：结论卡片旁直接显示 `定位至第 4 条对话`，点击即滚动并高亮原始语料——哪怕偶发偏差，研究员也能 1 秒纠偏，建立极强的系统掌控感。
2. **明确表达“信息不足”的体面出口**：在 Prompt 与输出 Schema 中显式提供 `insufficient_evidence` 状态，奖励模型在语料不足时诚实留白，严惩强行脑补。

> **核心信条**：只有当你拥有一套包含 50~100 个真实棘手边缘样本、能在 3 分钟内自动跑出回归对比报表的 Evals 管线时，你的每一次模型升级与 Prompt 重构才真正拥有了“复利”。
