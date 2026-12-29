---
title: "AI Wiki｜690+ 视觉与动效术语图鉴 & 实战交互沙盒"
description: "解决人机协作中『审美意图无法对齐』的编辑级可视化术语词典：收录 598 条网页微交互、电影运镜与摄影光影术语，并融合 92 个零 404 原生 HTML/Canvas/3D 实战交互标本，支持视口感知 60fps 动态预览、三位数编号直呼与一键复制 AI 提示词。"
category: "AI Product Systems"
date: 2026-12-29
featured: true
cover: "/img/covers/aiwiki-cover.svg"
demoUrl: "https://aiwiki.ldddd.eu.org/"
githubUrl: "https://github.com/ClawRere/aiwiki"
coCreation:
  humanShare: 50
  aiShare: 50
  models:
    - "Claude 3.7 Sonnet"
    - "Gemini 2.5 Pro"
    - "Canvas 2D Procedural Engine"
  humanRole: "定义『先看动态样式认准专名、再用编号直呼喂给 AI』的产品范式，规划五大视觉分册分类学与 2077tech 编辑杂志风视觉规范"
  aiRole: "构建 20+ 种程序化 Canvas 2D 矢量动效渲染器、IntersectionObserver 视口帧率调度器与 690 条结构化开放索引"
tags:
  - "AI 视觉词典"
  - "动效工程"
  - "Prompt 系统"
  - "690+ 标本"
---

## 1. 痛点洞察：为什么让 AI 写前端总会出现「廉价 AI 模板味」？

在日常产品原型交付与 Vibe Coding 实践中，产品经理或开发者最常踩的坑是用模糊形容词下达视觉指令——例如 *「帮我把卡片做得高级一点、带点丝滑微交互」*。模型在缺乏精确专业术语锚点时，往往会退化到平均概率最高的「蓝紫霓虹渐变 + 僵硬线性位移」。

**AI Wiki（[aiwiki.ldddd.eu.org](https://aiwiki.ldddd.eu.org/)）** 的核心产品定位，就是把原本散落在前端动效工程、电影摄影与平面版式里的隐性知识，整理成一套 **「肉眼先挑中动态效果 → 锁定唯一 `#编号` 与中英专名 → 一键复制工程级约束提示词」** 的可视化对齐系统。

<div class="my-8 p-5 rounded-2xl bg-[#FAF8F3] dark:bg-[#141720] border border-stone-900/10 dark:border-white/10">
  <svg viewBox="0 0 820 220" class="w-full h-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="820" height="220" rx="16" fill="#0E121D"/>
    <g font-family="ui-monospace, monospace" font-size="11">
      <!-- Node 1 -->
      <rect x="28" y="46" width="168" height="128" rx="12" fill="#171E31" stroke="#38BDF8" stroke-opacity="0.5"/>
      <text x="44" y="74" fill="#38BDF8" font-weight="700">01 · 视觉直觉选型</text>
      <text x="44" y="100" fill="#E2E8F0">60fps 午夜舞台预览</text>
      <text x="44" y="122" fill="#94A3B8">598 术语 + 92 实战沙盒</text>
      <text x="44" y="148" fill="#5EEAD4">锁定 #001 ~ #690</text>

      <!-- Arrow 1 -->
      <path d="M204 110 H236" stroke="#F07152" stroke-width="2" stroke-dasharray="4 3"/>
      <polygon points="236,105 246,110 236,115" fill="#F07152"/>

      <!-- Node 2 -->
      <rect x="252" y="46" width="180" height="128" rx="12" fill="#171E31" stroke="#F07152" stroke-opacity="0.65"/>
      <text x="268" y="74" fill="#F07152" font-weight="700">02 · 语义契约编译</text>
      <text x="268" y="100" fill="#E2E8F0">中英标准术语锚定</text>
      <text x="268" y="122" fill="#94A3B8">合成属性约束 (transform)</text>
      <text x="268" y="148" fill="#FBBF24">无障碍降级保护</text>

      <!-- Arrow 2 -->
      <path d="M440 110 H472" stroke="#F07152" stroke-width="2" stroke-dasharray="4 3"/>
      <polygon points="472,105 482,110 472,115" fill="#F07152"/>

      <!-- Node 3 -->
      <rect x="488" y="46" width="144" height="128" rx="12" fill="#171E31" stroke="#5EEAD4" stroke-opacity="0.5"/>
      <text x="504" y="74" fill="#5EEAD4" font-weight="700">03 · Agent 消费</text>
      <text x="504" y="100" fill="#E2E8F0">单卡一键复制</text>
      <text x="504" y="122" fill="#94A3B8">或拉取开放索引</text>
      <text x="504" y="148" fill="#38BDF8">data/catalog.json</text>

      <!-- Arrow 3 -->
      <path d="M640 110 H668" stroke="#5EEAD4" stroke-width="2"/>
      <polygon points="668,105 678,110 668,115" fill="#5EEAD4"/>

      <!-- Node 4 -->
      <rect x="684" y="46" width="110" height="128" rx="12" fill="#F07152" fill-opacity="0.16" stroke="#F07152"/>
      <text x="700" y="76" fill="#F07152" font-weight="700">04 · 交付物</text>
      <text x="700" y="104" fill="#F8FAFC">一次命中审美</text>
      <text x="700" y="126" fill="#CBD5E1">零无效返工</text>
      <text x="700" y="148" fill="#FDE68A">去 AI 模板感</text>
    </g>
  </svg>
</div>

## 2. 信息架构：五大专业分册（690 个可检索标本）

| 分册名称 | 标本数量 | 核心覆盖范畴与典型词条 |
| :--- | :--- | :--- |
| **实战特效沙盒 (Live Lab)** | **92** | 融合主站实验室的原生 HTML / Canvas / 3D / WebGL 微程序（悬停自动挂载实时 `iframe`，移开自动卸载零内存泄漏） |
| **动效字典 (Motion)** | **434** | 网页滚动叙事（160）、UI 微交互（134）、动效组件（35）、语义动效（28）、图表动效（24）、PPT 入场（45） |
| **视频镜头 (Video)** | **73** | 推拉摇移、滑动变焦（Dolly Zoom）、匹配剪辑、J/L 型声画剪辑及 Remotion / Motion Canvas 程序化渲染规范 |
| **图片与光影 (Image)** | **68** | 伦勃朗光、蝴蝶光、黄金/蓝调时刻、散景、Risograph 孔版印刷、层叠纸雕及 AI 生图 13 项出图核查表 |
| **方法与工具 (Method)** | **23** | Hallmark 57 条去 AI 味准则、Impeccable 设计词汇表、Emil Kowalski 物理阻尼参数体系与精选设计工具链 |

## 3. 性能与交互工程细节

1. **视口感知 60fps 程序化舞台（Zero-Lag Canvas Scheduler）**：如果同屏同时运行 690 个 DOM 动画或 `iframe`，任何浏览器都会瞬间掉帧。我们提炼了 **20+ 种高辨识度 Canvas 2D 矢量动画原型**，通过单一 `requestAnimationFrame` 主循环配合 `IntersectionObserver`（仅绘制视口周边 `120px` 内的画布），实现 690 张标本快速滚动依然满帧丝滑。
2. **编辑杂志风视觉系统（Editorial Paper & Midnight Stage）**：借鉴 `2077tech` 编辑美学，外层采用温暖棉纸色（`#f3f1ec`）/ 深墨黑（`#101114`）承载高可读性排版与 `tabular-nums` 等宽编号；内层统一使用 `16:10` 深午夜蓝舞台（`#0c1428`），确保光晕、散景与粒子对比度纯粹清晰。
3. **双通道消费体验**：既支持人类设计师通过大类/小类双层吸顶胶囊秒级筛选、全屏检视沙盒；也开放结构化 [`data/catalog.json`](https://aiwiki.ldddd.eu.org/data/catalog.json) 供编码 Agent 自动检索调用。
