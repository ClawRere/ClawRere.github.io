# 🤖 Agent 内容更新与协同指南 (Agent Update Guide)

本文档用于指导 **AI Coding Agent** 或 **自动化工作流** 安全、高效地更新 **主站 (`ClawRere.github.io`)** 与 **AI Wiki (`aiwiki`)** 的内容。

---

## 一、主站文章直发与增量更新 API（推荐）

主站内置了支持 **Bearer Token 鉴权** 的本地文章守护服务 [`scripts/agent-post-api.mjs`](../scripts/agent-post-api.mjs)：

- **启动服务**：`npm run api`（默认监听 `http://127.0.0.1:4322`）
- **查看 / 轮换密钥**：`npm run api:token`（密钥持久化保存在 `.agent-api-token.json`，已被 `.gitignore` 忽略）
- **OpenAPI 3.1 契约**：[`public/agent-api-openapi.json`](../public/agent-api-openapi.json)

### 1. 新建或覆盖文章 (`POST /api/v1/posts`)
```bash
curl -X POST http://127.0.0.1:4322/api/v1/posts \
  -H "Authorization: Bearer <YOUR_AGENT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "slug": "my-new-essay",
    "title": "文章标题",
    "description": "一句话核心摘要",
    "categories": ["AI 产品思考", "FDE"],
    "tags": ["Agent", "Evals"],
    "content": "## 1. 核心洞察\n\n支持标准 Markdown 与内嵌矢量 SVG 架构图。",
    "mode": "upsert",
    "autoBuild": true
  }'
```

### 2. 增量追加章节 (`PATCH /api/v1/posts/:slug`)
```bash
curl -X PATCH http://127.0.0.1:4322/api/v1/posts/my-new-essay \
  -H "Authorization: Bearer <YOUR_AGENT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"appendContent": "## 2. 补充实测结论\n\n新增段落内容..."}'
```

---

## 二、主站静态资产直接编辑规范

| 更新目标 | 目标文件 | 规范要求 |
| :--- | :--- | :--- |
| **新增季刊/笔记** | `src/content/posts/<slug>.md` | 必须包含 `title`、`date`、`description`；`sticky: 8` 以上将进入季刊顶部 `2×2 Flagship` 聚光灯区 |
| **新增作品集** | `src/content/projects/<slug>.md` | 包含 `coCreation`（`humanShare`/`aiShare`/`models`），建议在正文首段嵌入矢量 `<svg>` 架构图 |
| **新增友链/工具** | `src/data/links.json` | 在对应分类的 `links` 数组追加 `{ name, link, avatar, descr }` |
| **新增原生动效** | `public/effects/<slug>/index.html` + `src/data/effects.json` | 必须确保 `public/effects/<slug>/index.html` 真实存在（构建期会自动校验零 404） |

修改完成后执行 `npm run build` 验证全部静态路由无报错。

---

## 三、AI Wiki (`D:\self\aiwiki`) 同步与扩充规范

AI Wiki 采用 **统一构建脚本 (`scripts/build-catalog.mjs`)** 汇总两类数据源：
1. **上游词条库 (`origin/main`)**：`motion.html`、`video.html`、`image.html`、`method.html`；
2. **主站原生特效 (`ClawRere.github.io/src/data/effects.json`)**：自动去重并复制至 `aiwiki/effects/`；
3. **额外精选条目 (`EXTRA_CURATED_ITEMS`)**：在 `scripts/build-catalog.mjs` 中直接追加（如设计工具、生成器等）。

### 标准更新步骤
```bash
# 1. 拉取上游最新词条
git -C D:\self\aiwiki fetch origin

# 2. 若需手动新增精选工具，编辑 D:\self\aiwiki\scripts\build-catalog.mjs 中的 EXTRA_CURATED_ITEMS

# 3. 一键重建 data/catalog.json 与 search-index.json
node D:\self\aiwiki\scripts\build-catalog.mjs
```
> 注：AI Wiki 顶栏与各专页的计数徽标由 `assets/app.js` 在加载 `data/catalog.json` 后自动动态同步，无需手动逐页修改数字。

---

## 四、兼容 Action RPC 风格接口 (`POST /api/v1/action`)

为兼容小七 / 晚晴侧的 Action 调用习惯，守护服务同时提供 `POST /api/v1/action`（Token 放在 `args.apiToken` 中）：

```json
{
  "action": "apiListItems",
  "args": { "apiToken": "<YOUR_AGENT_TOKEN>", "query": "FDE", "limit": 20 }
}
```
支持动作：`apiListItems`、`apiGetItem`、`apiCreateItem`、`apiUpdateItem`、`apiDeleteItem`。
