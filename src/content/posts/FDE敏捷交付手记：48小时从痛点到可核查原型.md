---
title: "FDE 敏捷交付手记：48 小时从模糊业务痛点到可核查原型的 Spec-Driven 工作流"
description: "面对跨行业企业客户模糊而紧迫的 AI 诉求，如何在 48 小时内穿透伪需求、完成规格建模并交付可交互高保真沙盒？分享一套经过实战检验的 Spec-Driven Prototyping 方法论。"
author: "余磊 (Larry)"
date: 2026-12-04
categories: "AI 产品 × FDE"
tags:
  - "FDE"
  - "Spec-Driven"
  - "敏捷原型"
  - "5W1H"
cover: "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?q=80&w=1200&auto=format&fit=crop"
sticky: 7
---

在企业服务前线，客户最初提出来的需求往往长这样：*“我们想给全国门店上线一个 AI 智能巡检/客诉分析助手，下周能看看效果吗？”*

如果按部就班排调研计划、画几十页静态线框图，等两周后端出 PPT 时，业务窗口期早已错过，而且讨论依然停留在抽象想象层面。结合 AI 编码工具链（Claude / Cursor / Astro / React）与结构化产品方法论，我沉淀了一套 **48 小时 Spec-Driven（规格驱动）前线交付工作流**。

<div style="margin: 2rem 0; padding: 1.5rem; border-radius: 16px; background: linear-gradient(135deg, rgba(245,158,11,0.08), rgba(200,90,50,0.06)); border: 1px solid rgba(245,158,11,0.28);">
  <svg viewBox="0 0 720 175" width="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
    <text x="24" y="26" fill="#B45309" font-family="monospace" font-size="11" font-weight="bold">48-HOUR SPEC-DRIVEN FDE SPRINT</text>
    <line x1="40" y1="78" x2="680" y2="78" stroke="#D6D3D1" stroke-width="2"/>

    <circle cx="95" cy="78" r="9" fill="#C85A32"/>
    <text x="95" y="56" text-anchor="middle" fill="#C85A32" font-family="monospace" font-size="11" font-weight="bold">0–6h</text>
    <text x="95" y="110" text-anchor="middle" fill="#1C1917" font-size="12" font-weight="bold">5W1H 穿透拆解</text>
    <text x="95" y="128" text-anchor="middle" fill="#78716C" font-size="10">锁定 1 个高价值闭环</text>

    <circle cx="265" cy="78" r="9" fill="#D97706"/>
    <text x="265" y="56" text-anchor="middle" fill="#D97706" font-family="monospace" font-size="11" font-weight="bold">6–16h</text>
    <text x="265" y="110" text-anchor="middle" fill="#1C1917" font-size="12" font-weight="bold">数据契约与 Spec</text>
    <text x="265" y="128" text-anchor="middle" fill="#78716C" font-size="10">先定 JSON 字段与边界</text>

    <circle cx="445" cy="78" r="9" fill="#0D9488"/>
    <text x="445" y="56" text-anchor="middle" fill="#0D9488" font-family="monospace" font-size="11" font-weight="bold">16–36h</text>
    <text x="445" y="110" text-anchor="middle" fill="#1C1917" font-size="12" font-weight="bold">高保真可操作沙盒</text>
    <text x="445" y="128" text-anchor="middle" fill="#78716C" font-size="10">灌入 20 条脱敏真实样本</text>

    <circle cx="620" cy="78" r="9" fill="#1C1917"/>
    <text x="620" y="56" text-anchor="middle" fill="#1C1917" font-family="monospace" font-size="11" font-weight="bold">36–48h</text>
    <text x="620" y="110" text-anchor="middle" fill="#1C1917" font-size="12" font-weight="bold">现场共创与指标对齐</text>
    <text x="620" y="128" text-anchor="middle" fill="#78716C" font-size="10">锁定验收口径与二期边界</text>
  </svg>
</div>

## 第一阶段（0–6h）：5W1H 减法手术，砍掉 80% 伪装饰

拿到模糊诉求的第一步不是打开 IDE，而是连问三个穿透性问题：
1. **Who & When**：最终每天打开这个界面超过 5 次的一线角色是谁？他在哪个具体动作卡住了？
2. **Input Reality**：现在手头能立刻拿到的真实历史数据长什么样（Excel 导出表、通话转写文本还是工单截图）？
3. **Decision Action**：看到 AI 输出后，业务人员下一步要点的那个“动作按钮”是什么（派单整改、驳回重审、还是导出汇报）？

**砍掉所有管理后台配置页、权限树和花哨大屏**，48 小时冲刺只聚焦最核心的「真实输入 → AI 推理与溯源展示 → 人工拍板动作」这一条黄金主干。

## 第二阶段（6–16h）：先写数据建模与 Spec，再写 UI（Vibe Coding 的解毒剂）

很多人用 AI 写原型容易陷入“Vibe Coding（凭感觉乱生成）”——界面看着花哨，字段却前后矛盾，客户一换真实数据就散架。

正确的顺序是 **Schema-First（数据契约先行）**：
- 先用一页精炼的 Markdown Spec 定死核心实体的 TypeScript Interface / JSON 结构（必含：`原始证据片段`、`模型置信度/核实状态`、`结构化分类枚举`、`人工修正覆盖字段`）；
- 先拿 20 条脱敏真实业务样本跑通 Prompt 并固化成结构化 JSON 数据集，确保模型输出真能撑起业务判断，再去画外层组件。

## 第三阶段（16–36h）：交付“带真实业务呼吸感”的可操作原型

把上面跑出来的 20 条真实业务推理结果灌入前端组件库（Tailwind + Radix / shadcn），重点打磨三个建立信任的细节：
- **所有异常态齐全**：包含低置信度待人工复核态（浅黄/虚线提示）、原文一键溯源抽屉、人工一键纠偏与撤销；
- **零环境依赖**：打包成单链接可直达或离线可打开的交互原型，让客户高管和一线业务员在手机或会议大屏上都能直接上手点按。

## 第四阶段（36–48h）：在真实操作中锁定验收口径

当客户在原型上亲自点开自己熟悉的门店工单、看到 AI 提炼的痛点与原文对照时，讨论会瞬间从“AI 能不能做”变成极具建设性的**“这条判责口径应该加上冷链特例”“准确率达到 88% 且支持一键驳回我们就能先在华东区试点”**。

用 48 小时的极速前线原型换取高度确定的商业与工程契约——这就是 AI 时代产品与工程合一的杠杆率。
