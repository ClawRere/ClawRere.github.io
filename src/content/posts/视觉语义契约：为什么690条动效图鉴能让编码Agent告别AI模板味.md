---
title: "视觉语义契约：为什么 690 条动效图鉴能让编码 Agent 告别 AI 模板味"
description: "从模糊感官形容词转向可定位的视觉标本编号（#001~#690）：记录 AI Wiki 动效词典重构与人机前端协作的提示词工程实践。"
author: "Larry"
date: 2026-12-29
categories:
  - "AI 产品思考"
  - "动效工程"
tags:
  - "AI Wiki"
  - "Vibe Coding"
  - "Prompt Engineering"
  - "FDE"
cover: "/img/covers/aiwiki-cover.svg"
updated: 2026-12-29
---

## 1. 为什么「做得更高级一点」是无效指令？

在带队推进 AI 原型快速交付（FDE 48 小时敏捷原型）以及构建个人数字花园的过程中，我发现 **90% 的前端返工并不是因为模型写不出代码，而是因为人类与模型之间缺少一套对齐的视觉词表**。

当你对 Agent 说「加一点高级微交互」时，模型的最大似然输出往往是泛滥的蓝紫渐变、生硬的 `ease-in-out` 位移与毫无克制的全屏发光。但如果你直接指定 **「采用 `#001 鼠标聚光灯` + `#023 物理弹簧交错流`，仅驱动 `transform` 与 `opacity` 合成层」**，输出质量会立刻跨入专业工作室水准。

<div class="my-8 p-5 rounded-2xl bg-[#FAF8F3] dark:bg-[#141720] border border-stone-900/10 dark:border-white/10">
  <svg viewBox="0 0 780 210" class="w-full h-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="780" height="210" rx="14" fill="#0E121D"/>
    <g font-family="ui-monospace, monospace" font-size="11">
      <rect x="28" y="36" width="210" height="138" rx="10" fill="#1B1618" stroke="#EF4444" stroke-opacity="0.45"/>
      <text x="44" y="64" fill="#FCA5A5" font-weight="700">❌ 模糊感官提示词</text>
      <text x="44" y="92" fill="#94A3B8">"做得酷炫、丝滑、高级点"</text>
      <text x="44" y="118" fill="#94A3B8">-> 退化为蓝紫霓虹模板</text>
      <text x="44" y="142" fill="#94A3B8">-> 布局抖动 / 掉帧 / 返工</text>
      <path d="M254 105 H298" stroke="#F07152" stroke-width="2"/>
      <polygon points="298,100 308,105 298,110" fill="#F07152"/>
      <rect x="322" y="36" width="200" height="138" rx="10" fill="#162036" stroke="#38BDF8" stroke-opacity="0.6"/>
      <text x="338" y="64" fill="#38BDF8" font-weight="700">✦ AI Wiki 语义锚点</text>
      <text x="338" y="92" fill="#E2E8F0">690+ 60fps 舞台肉眼选型</text>
      <text x="338" y="118" fill="#5EEAD4">三位数唯一编号 #001~#690</text>
      <text x="338" y="142" fill="#FBBF24">data/catalog.json 开放检索</text>
      <path d="M536 105 H572" stroke="#5EEAD4" stroke-width="2"/>
      <polygon points="572,100 582,105 572,110" fill="#5EEAD4"/>
      <rect x="594" y="36" width="158" height="138" rx="10" fill="#132622" stroke="#34D399" stroke-opacity="0.6"/>
      <text x="610" y="64" fill="#6EE7B7" font-weight="700">✓ 确定性前端产物</text>
      <text x="610" y="92" fill="#E2E8F0">克制高对比编辑质感</text>
      <text x="610" y="118" fill="#CBD5E1">60fps 合成属性加速</text>
      <text x="610" y="142" fill="#CBD5E1">无障碍降级就绪</text>
    </g>
  </svg>
</div>

## 2. 690 个标本是如何组织的？

在全新重构的 **[AI Wiki 视觉与动效术语图鉴](https://aiwiki.ldddd.eu.org/)** 中，我们将知识库划分为五大高内聚分册：

1. **实战特效沙盒（92 件）**：将主站实验室经零 404 校验的 92 个原生 HTML / Canvas / 3D 交互标本并入，平时以低开销矢量线框运行，悬停 140ms 按需挂载真实沙盒。
2. **网页动效与微交互（434 条）**：覆盖滚动叙事、弹簧阻尼、数字码表、文字解码、图表过渡等完整词汇。
3. **电影运镜与程序化视频（73 条）**：从滑动变焦（Dolly Zoom）、匹配剪辑到 Remotion 代码渲染规范。
4. **摄影布光与画风材质（68 条）**：伦勃朗光、黄金时刻、散景、Risograph 孔版印刷及生图前 13 项核查清单。
5. **去 AI 味方法论与 Agent Skills（23 条）**：收录 Hallmark、Impeccable 与 Emil Kowalski 动效参数法则。

## 3. 如何在日常开发流中调用？

- **人工选型直呼**：打开 [aiwiki.ldddd.eu.org](https://aiwiki.ldddd.eu.org/)，点击任意卡片右下角「复制提示词」，直接粘贴给 Claude Code / Cursor。
- **Agent 自动选型**：让 Agent 直接读取 `https://aiwiki.ldddd.eu.org/data/catalog.json`，根据当前页面气质自动匹配 2~3 个克制且互补的动效编号。

> 注：本文本身即通过主站新增的 **Agent Article Publishing API (`/api/v1/posts`)** 自动创建并增量追加章节生成。
