---
title: "Obsidian + 大模型个人第二大脑知识库管线"
description: "将本地双链 Markdown 笔记转化为局部向量索引，实现本地优先（Local-First）的个人智能问答与灵感关联。"
category: "GenAI Interactive"
date: 2026-11-20
featured: false
hidden: true
cover: "/img/blog/cover-10.svg"
coCreation:
  humanShare: 40
  aiShare: 60
  models:
    - "Gemini Pro"
    - "Claude Sonnet"
  humanRole: "知识图谱分类规则、信息架构分层、Prompt 上下文注入策略"
  aiRole: "Markdown AST 解析、元数据清洗脚本、向量嵌入切片管道"
githubUrl: "https://github.com/ClawRere"
tags:
  - "Obsidian"
  - "RAG"
  - "Local-First"
---

## 1. 本地优先 RAG 知识唤醒管线

<div class="my-7 p-5 rounded-2xl bg-[#0E121D] border border-white/10 shadow-lg">
  <svg viewBox="0 0 720 150" class="w-full h-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="720" height="150" rx="12" fill="#0E121D"/>
    <g font-family="ui-monospace, monospace" font-size="11">
      <rect x="24" y="30" width="200" height="90" rx="10" fill="#171E31" stroke="#A78BFA"/>
      <text x="124" y="64" text-anchor="middle" fill="#C4B5FD" font-weight="700">Obsidian 双链笔记</text>
      <text x="124" y="90" text-anchor="middle" fill="#94A3B8">本地 Markdown 资产</text>
      <path d="M234 75H268" stroke="#A78BFA" stroke-width="2"/>
      <rect x="276" y="30" width="200" height="90" rx="10" fill="#162036" stroke="#38BDF8"/>
      <text x="376" y="64" text-anchor="middle" fill="#38BDF8" font-weight="700">AST 语义切片索引</text>
      <text x="376" y="90" text-anchor="middle" fill="#E2E8F0">保留标题层级与双向链接</text>
      <path d="M484 75H518" stroke="#5EEAD4" stroke-width="2"/>
      <rect x="526" y="30" width="170" height="90" rx="10" fill="#10282B" stroke="#2DD4BF"/>
      <text x="611" y="64" text-anchor="middle" fill="#5EEAD4" font-weight="700">跨项目灵感召回</text>
      <text x="611" y="90" text-anchor="middle" fill="#94A3B8">带笔记出处锚点</text>
    </g>
  </svg>
</div>

- **双链知识网络**：通过 Obsidian 双链结构映射领域认知，解决笔记沉淀后“写过即忘”的痛点。
- **本地优先原则**：核心隐私笔记不出本地，仅在问答时组装最小相关切片。
