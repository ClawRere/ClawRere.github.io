---
title: "90 件原生 Web 动效与交互沙盒陈列室"
description: "收录 3D 视觉、趣味微交互、粒子物理与复古小游戏的本机原生动效实验室。采用静态轻量渐变海报防卡顿，悬停按需挂载实时沙盒，点击全屏独立把玩。"
category: "Visual Effects"
date: 2026-11-22
featured: false
cover: "/img/covers/effects-cover.svg"
coCreation:
  humanShare: 35
  aiShare: 65
  models:
    - "Claude Sonnet"
    - "WebGL / Three.js"
    - "Canvas 2D"
  humanRole: "动效策展与零 404 构建门控、悬停懒加载沙盒架构与分类视觉体系"
  aiRole: "Canvas 粒子物理模拟、CSS 3D 关键帧调优与几何轨迹推导"
demoUrl: "/effects"
githubUrl: "https://github.com/ClawRere/ClawRere.github.io"
tags:
  - "Canvas"
  - "WebGL"
  - "90 件标本"
  - "零卡顿沙盒"
---

## 1. 架构痛点：如何在同一页面陈列 90 个重型动效而不掉帧？

如果在一个页面同时挂载 90 个包含 WebGL、GSAP 与高频 Canvas 粒子循环的 `<iframe>`，浏览器主线程与显存会瞬间过载崩溃。因此我们设计了 **「构建期实存校验 + 静止态分类海报 + 悬停态按需沙盒挂载」** 三级加载管线：

<div class="my-7 p-5 rounded-2xl bg-[#0E121D] border border-white/10 shadow-lg">
  <svg viewBox="0 0 760 190" class="w-full h-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="760" height="190" rx="14" fill="#0E121D"/>
    <g font-family="ui-monospace, monospace" font-size="11">
      <text x="24" y="28" fill="#818CF8" font-weight="700">ZERO-404 &amp; ZERO-LAG SANDBOX LIFECYCLE</text>
      <rect x="24" y="48" width="212" height="114" rx="10" fill="#171B30" stroke="#818CF8"/>
      <text x="40" y="76" fill="#A5B4FC" font-weight="700">1. 构建期 fs 门控</text>
      <text x="40" y="100" fill="#E2E8F0">校验 index.html 物理实存</text>
      <text x="40" y="122" fill="#5EEAD4">剔除失效项 · 90/90 零 404</text>
      <path d="M244 105H272" stroke="#818CF8" stroke-width="1.8"/>
      <rect x="278" y="48" width="212" height="114" rx="10" fill="#162033" stroke="#38BDF8"/>
      <text x="294" y="76" fill="#38BDF8" font-weight="700">2. 静止态轻量海报</text>
      <text x="294" y="100" fill="#E2E8F0">六大主题纯 CSS 渐变封面</text>
      <text x="294" y="122" fill="#94A3B8">全量平铺浏览 0 GPU 负担</text>
      <path d="M498 105H526" stroke="#F07152" stroke-width="1.8"/>
      <rect x="532" y="48" width="204" height="114" rx="10" fill="#251817" stroke="#F07152"/>
      <text x="548" y="76" fill="#F07152" font-weight="700">3. 悬停唤醒 &amp; 灯箱</text>
      <text x="548" y="100" fill="#F8FAFC">Hover 即时挂载独立 iframe</text>
      <text x="548" y="122" fill="#FDE68A">移开即销毁释放内存</text>
    </g>
  </svg>
</div>

## 2. 六大分类展区

- **3D 视觉与互动游戏**：可射击 3D 直升机、3D 警车模型、碰撞穿马路与复古马里奥/赛车小游戏。
- **UI 微交互与实用组件**：脉冲烟花点赞、3D 悬浮视差卡片、路径动画复选框、罗盘时钟与摆钟。
- **趣味动效与创意加载**：阅后即焚粒子焚烧、生态天气卡片、拉花卡布奇诺、巫师加载与猫咪洗衣机。
