import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { exec } from 'node:child_process';
import { promisify } from 'node:util';

const execAsync = promisify(exec);

const ROOT = path.resolve(import.meta.dirname, '..');
const POSTS_DIR = path.join(ROOT, 'src', 'content', 'posts');
const PROJECTS_DIR = path.join(ROOT, 'src', 'content', 'projects');
const TRASH_DIR = path.join(ROOT, '.trash-posts');
const TOKEN_FILE = path.join(ROOT, '.agent-api-token.json');
const PORT = Number(process.env.AGENT_API_PORT || 4322);
const HOST = process.env.AGENT_API_HOST || '127.0.0.1';

function loadOrCreateToken(forceRotate = false) {
  if (!forceRotate && process.env.AGENT_API_TOKEN) {
    return { token: process.env.AGENT_API_TOKEN.trim(), source: 'env' };
  }
  if (!forceRotate && fs.existsSync(TOKEN_FILE)) {
    try {
      const saved = JSON.parse(fs.readFileSync(TOKEN_FILE, 'utf8'));
      if (saved?.token && typeof saved.token === 'string' && saved.token.length >= 24) {
        return { token: saved.token, createdAt: saved.createdAt, source: 'file' };
      }
    } catch {}
  }
  const token = `ag_live_${crypto.randomBytes(24).toString('hex')}`;
  const payload = {
    token,
    createdAt: new Date().toISOString(),
    endpoint: `http://${HOST}:${PORT}/api/v1/posts`,
    note: 'Keep secret. Used by AI Agents & QuickPostButton via Authorization: Bearer <token>',
  };
  fs.writeFileSync(TOKEN_FILE, JSON.stringify(payload, null, 2), 'utf8');
  return { ...payload, source: 'generated' };
}

const rotateFlag = process.argv.includes('--rotate-token');
const printOnlyFlag = process.argv.includes('--print-token');
const tokenMeta = loadOrCreateToken(rotateFlag);

if (printOnlyFlag) {
  console.log(JSON.stringify(tokenMeta, null, 2));
  process.exit(0);
}

function sanitizeSlug(input, fallbackTitle = '') {
  const raw = (input || fallbackTitle || `post-${Date.now()}`).trim();
  const clean = raw
    .replace(/\.mdx?$/i, '')
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return clean || `post-${Date.now()}`;
}

function parseMarkdownFile(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { frontmatterRaw: '', meta: {}, body: raw };
  const fm = match[1];
  const body = match[2];
  const meta = {};

  const titleM = fm.match(/^title:\s*["']?(.+?)["']?\s*$/m);
  const descM = fm.match(/^description:\s*["']?(.+?)["']?\s*$/m);
  const dateM = fm.match(/^date:\s*["']?(.+?)["']?\s*$/m);
  const updatedM = fm.match(/^updated:\s*["']?(.+?)["']?\s*$/m);
  const authorM = fm.match(/^author:\s*["']?(.+?)["']?\s*$/m);
  const coverM = fm.match(/^cover:\s*["']?(.+?)["']?\s*$/m);

  if (titleM) meta.title = titleM[1];
  if (descM) meta.description = descM[1];
  if (dateM) meta.date = dateM[1];
  if (updatedM) meta.updated = updatedM[1];
  if (authorM) meta.author = authorM[1];
  if (coverM) meta.cover = coverM[1];

  return { frontmatterRaw: fm, meta, body };
}

function yamlQuote(str) {
  return `"${String(str ?? '').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, ' ')}"`;
}

function buildPostMarkdown({
  title,
  description = '',
  date,
  updated,
  author = 'Larry',
  categories = 'AI 产品思考',
  tags = [],
  cover = '',
  sticky,
  content = '',
}) {
  const lines = ['---'];
  lines.push(`title: ${yamlQuote(title)}`);
  if (description) lines.push(`description: ${yamlQuote(description)}`);
  lines.push(`author: ${yamlQuote(author)}`);
  lines.push(`date: ${date || new Date().toISOString().slice(0, 10)}`);
  if (updated) lines.push(`updated: ${updated}`);

  if (Array.isArray(categories) && categories.length > 0) {
    lines.push('categories:');
    categories.forEach((c) => lines.push(`  - ${yamlQuote(c)}`));
  } else if (typeof categories === 'string' && categories.trim()) {
    lines.push(`categories: ${yamlQuote(categories.trim())}`);
  }

  const tagList = Array.isArray(tags)
    ? tags
    : typeof tags === 'string'
    ? tags.split(/[,，]/).map((t) => t.trim()).filter(Boolean)
    : [];
  if (tagList.length > 0) {
    lines.push('tags:');
    tagList.forEach((t) => lines.push(`  - ${yamlQuote(t)}`));
  }

  if (cover) lines.push(`cover: ${yamlQuote(cover)}`);
  if (sticky !== undefined && sticky !== null && sticky !== false) {
    lines.push(`sticky: ${typeof sticky === 'number' ? sticky : 1}`);
  }
  lines.push('---', '', content.trim(), '');
  return lines.join('\n');
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Agent-Token',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  });
  res.end(JSON.stringify(data, null, 2));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (c) => {
      total += c.length;
      if (total > 4 * 1024 * 1024) {
        reject(new Error('Payload exceeds 4MB limit'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON request body'));
      }
    });
    req.on('error', reject);
  });
}

function verifyAuth(req) {
  const auth = req.headers.authorization || '';
  const xToken = req.headers['x-agent-token'] || '';
  const candidate = auth.startsWith('Bearer ')
    ? auth.slice(7).trim()
    : typeof xToken === 'string'
    ? xToken.trim()
    : '';
  if (!candidate || candidate.length !== tokenMeta.token.length) return false;
  return crypto.timingSafeEqual(Buffer.from(candidate), Buffer.from(tokenMeta.token));
}

async function maybeBuildAndCommit({ autoBuild, autoGitCommit, filePath, slug, actionLabel }) {
  const postHooks = {};
  if (autoBuild) {
    const { stdout } = await execAsync('npm run build', { cwd: ROOT });
    postHooks.built = true;
    postHooks.buildTail = stdout.trim().split(/\r?\n/).slice(-3).join(' | ');
  }
  if (autoGitCommit) {
    const rel = path.relative(ROOT, filePath).replace(/\\/g, '/');
    await execAsync(`git add "${rel}" && git commit -m "content(agent-api): ${actionLabel} ${slug}"`, {
      cwd: ROOT,
    });
    postHooks.gitCommitted = true;
  }
  return postHooks;
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    sendJson(res, 200, { ok: true });
    return;
  }

  const parsedUrl = new URL(req.url || '/', `http://${HOST}:${PORT}`);
  const pathname = decodeURIComponent(parsedUrl.pathname);

  // Public Health Check
  if (req.method === 'GET' && pathname === '/api/v1/health') {
    const postsCount = fs.existsSync(POSTS_DIR)
      ? fs.readdirSync(POSTS_DIR).filter((f) => /\.mdx?$/i.test(f)).length
      : 0;
    const projectsCount = fs.existsSync(PROJECTS_DIR)
      ? fs.readdirSync(PROJECTS_DIR).filter((f) => /\.mdx?$/i.test(f)).length
      : 0;
    sendJson(res, 200, {
      ok: true,
      service: 'clawrere-agent-post-api',
      version: '1.0.0',
      postsCount,
      projectsCount,
      openapi: '/agent-api-openapi.json',
      authRequired: 'Authorization: Bearer <AGENT_API_TOKEN>',
    });
    return;
  }

  // Action RPC compatibility endpoint (matches Xiaoqi / Wanqing { action, args: { apiToken } } style)
  if (req.method === 'POST' && pathname === '/api/v1/action') {
    try {
      const { action, args = {} } = await readJsonBody(req);
      if (String(args.apiToken || '').trim() !== tokenMeta.token) {
        sendJson(res, 401, { ok: false, error: 'invalid_token' });
        return;
      }
      const files = fs.existsSync(POSTS_DIR) ? fs.readdirSync(POSTS_DIR).filter((f) => /\.mdx?$/i.test(f)) : [];
      if (action === 'apiListItems') {
        const q = String(args.query || '').trim().toLowerCase();
        const limit = Math.min(200, Math.max(1, Number(args.limit || 100)));
        const items = files
          .map((file) => {
            const raw = fs.readFileSync(path.join(POSTS_DIR, file), 'utf8');
            const { meta, body } = parseMarkdownFile(raw);
            return { slug: file.replace(/\.mdx?$/i, ''), title: meta.title || file, description: meta.description || '', date: meta.date || '', body: body.slice(0, 400) };
          })
          .filter((it) => !q || `${it.title} ${it.description} ${it.body}`.toLowerCase().includes(q))
          .slice(0, limit);
        sendJson(res, 200, { ok: true, items });
        return;
      }
      if (action === 'apiGetItem') {
        const slug = sanitizeSlug(String(args.slug || args.id || ''));
        const fp = path.join(POSTS_DIR, `${slug}.md`);
        if (!fs.existsSync(fp)) {
          sendJson(res, 200, { ok: true, item: null });
          return;
        }
        const { meta, body } = parseMarkdownFile(fs.readFileSync(fp, 'utf8'));
        sendJson(res, 200, { ok: true, item: { slug, ...meta, body } });
        return;
      }
      if (action === 'apiCreateItem' || action === 'apiUpdateItem') {
        const slug = sanitizeSlug(String(args.slug || ''), String(args.title || ''));
        const md = buildPostMarkdown({
          title: args.title || slug,
          description: args.description || '',
          categories: args.category || args.categories || 'AI 产品思考',
          tags: args.tags || [],
          content: args.body || args.content || '',
        });
        fs.mkdirSync(POSTS_DIR, { recursive: true });
        fs.writeFileSync(path.join(POSTS_DIR, `${slug}.md`), md, 'utf8');
        sendJson(res, 200, { ok: true, slug });
        return;
      }
      if (action === 'apiDeleteItem') {
        const slug = sanitizeSlug(String(args.slug || args.id || ''));
        const fp = path.join(POSTS_DIR, `${slug}.md`);
        if (fs.existsSync(fp)) {
          fs.mkdirSync(TRASH_DIR, { recursive: true });
          fs.renameSync(fp, path.join(TRASH_DIR, `${slug}-${Date.now()}.md`));
        }
        sendJson(res, 200, { ok: true });
        return;
      }
      sendJson(res, 400, { ok: false, error: `Unknown action: ${action}` });
      return;
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err?.message || 'Bad action payload' });
      return;
    }
  }

  // Require Bearer Token for all content read/write operations
  if (!verifyAuth(req)) {
    sendJson(res, 401, {
      ok: false,
      error: 'Unauthorized: missing or invalid Bearer token. Pass header `Authorization: Bearer <token>`.',
    });
    return;
  }

  try {
    // GET /api/v1/posts -> List posts
    if (req.method === 'GET' && pathname === '/api/v1/posts') {
      const q = (parsedUrl.searchParams.get('q') || '').trim().toLowerCase();
      const limit = Math.min(200, Math.max(1, Number(parsedUrl.searchParams.get('limit') || 50)));
      const files = fs.readdirSync(POSTS_DIR).filter((f) => /\.mdx?$/i.test(f));

      const items = files.map((file) => {
        const full = path.join(POSTS_DIR, file);
        const stat = fs.statSync(full);
        const raw = fs.readFileSync(full, 'utf8');
        const { meta } = parseMarkdownFile(raw);
        const slug = file.replace(/\.mdx?$/i, '');
        return {
          slug,
          file,
          title: meta.title || slug,
          description: meta.description || '',
          date: meta.date || stat.mtime.toISOString().slice(0, 10),
          updated: meta.updated || null,
          sizeBytes: stat.size,
        };
      });

      const filtered = items
        .filter((it) => !q || `${it.slug} ${it.title} ${it.description}`.toLowerCase().includes(q))
        .sort((a, b) => String(b.date).localeCompare(String(a.date)))
        .slice(0, limit);

      sendJson(res, 200, { ok: true, total: items.length, returned: filtered.length, posts: filtered });
      return;
    }

    // GET /api/v1/posts/:slug -> Inspect single post
    if (req.method === 'GET' && pathname.startsWith('/api/v1/posts/')) {
      const slug = sanitizeSlug(pathname.slice('/api/v1/posts/'.length));
      const filePath = path.join(POSTS_DIR, `${slug}.md`);
      if (!fs.existsSync(filePath)) {
        sendJson(res, 404, { ok: false, error: `Post '${slug}' not found` });
        return;
      }
      const raw = fs.readFileSync(filePath, 'utf8');
      const { meta, body } = parseMarkdownFile(raw);
      sendJson(res, 200, { ok: true, slug, meta, body, markdown: raw });
      return;
    }

    // POST /api/v1/posts -> Create, Upsert, or Append post (also compatible with QuickPostButton webhook!)
    if (req.method === 'POST' && pathname === '/api/v1/posts') {
      const payload = await readJsonBody(req);
      fs.mkdirSync(POSTS_DIR, { recursive: true });

      // Mode 1: Raw markdown webhook (QuickPostButton.tsx format `{ type: 'post', slug, markdown }`)
      if (typeof payload.markdown === 'string' && payload.markdown.trim().startsWith('---')) {
        const { meta } = parseMarkdownFile(payload.markdown);
        if (!meta.title) {
          sendJson(res, 400, { ok: false, error: 'Raw markdown frontmatter must include `title:`' });
          return;
        }
        const slug = sanitizeSlug(payload.slug, meta.title);
        const filePath = path.join(POSTS_DIR, `${slug}.md`);
        const existed = fs.existsSync(filePath);
        fs.writeFileSync(filePath, payload.markdown, 'utf8');
        const hooks = await maybeBuildAndCommit({
          autoBuild: Boolean(payload.autoBuild),
          autoGitCommit: Boolean(payload.autoGitCommit),
          filePath,
          slug,
          actionLabel: existed ? 'update' : 'create',
        });
        sendJson(res, existed ? 200 : 201, {
          ok: true,
          action: existed ? 'updated' : 'created',
          slug,
          url: `/posts/${encodeURIComponent(slug)}/`,
          file: `src/content/posts/${slug}.md`,
          ...hooks,
        });
        return;
      }

      // Mode 2: Structured Agent JSON payload
      const mode = payload.mode || 'upsert'; // 'create' | 'upsert' | 'append'
      if (!payload.title && mode !== 'append') {
        sendJson(res, 400, { ok: false, error: 'Field `title` is required when creating/upserting a post' });
        return;
      }

      const slug = sanitizeSlug(payload.slug, payload.title);
      const filePath = path.join(POSTS_DIR, `${slug}.md`);
      const existed = fs.existsSync(filePath);

      if (mode === 'create' && existed) {
        sendJson(res, 409, { ok: false, error: `Post '${slug}' already exists. Use mode='upsert' or PATCH.` });
        return;
      }

      if (mode === 'append' && existed) {
        const existingRaw = fs.readFileSync(filePath, 'utf8');
        const today = new Date().toISOString().slice(0, 10);
        let updatedRaw = existingRaw;
        if (/^updated:\s*.+$/m.test(updatedRaw)) {
          updatedRaw = updatedRaw.replace(/^updated:\s*.+$/m, `updated: ${today}`);
        } else {
          updatedRaw = updatedRaw.replace(/^(date:\s*.+)$/m, `$1\nupdated: ${today}`);
        }
        updatedRaw = `${updatedRaw.trimEnd()}\n\n${String(payload.content || '').trim()}\n`;
        fs.writeFileSync(filePath, updatedRaw, 'utf8');
      } else {
        const md = buildPostMarkdown({
          title: payload.title || slug,
          description: payload.description,
          date: payload.date,
          updated: existed ? new Date().toISOString().slice(0, 10) : payload.updated,
          author: payload.author || 'Larry',
          categories: payload.categories || 'AI 产品思考',
          tags: payload.tags || [],
          cover: payload.cover || '',
          sticky: payload.sticky,
          content: payload.content || '',
        });
        fs.writeFileSync(filePath, md, 'utf8');
      }

      const hooks = await maybeBuildAndCommit({
        autoBuild: Boolean(payload.autoBuild),
        autoGitCommit: Boolean(payload.autoGitCommit),
        filePath,
        slug,
        actionLabel: mode === 'append' ? 'append' : existed ? 'update' : 'create',
      });

      sendJson(res, existed ? 200 : 201, {
        ok: true,
        action: mode === 'append' && existed ? 'appended' : existed ? 'updated' : 'created',
        slug,
        url: `/posts/${encodeURIComponent(slug)}/`,
        file: `src/content/posts/${slug}.md`,
        ...hooks,
      });
      return;
    }

    // PATCH /api/v1/posts/:slug -> Incremental supplement / patch body or frontmatter
    if (req.method === 'PATCH' && pathname.startsWith('/api/v1/posts/')) {
      const slug = sanitizeSlug(pathname.slice('/api/v1/posts/'.length));
      const filePath = path.join(POSTS_DIR, `${slug}.md`);
      if (!fs.existsSync(filePath)) {
        sendJson(res, 404, { ok: false, error: `Post '${slug}' not found` });
        return;
      }

      const payload = await readJsonBody(req);
      const raw = fs.readFileSync(filePath, 'utf8');
      const { frontmatterRaw, meta, body } = parseMarkdownFile(raw);
      const today = new Date().toISOString().slice(0, 10);

      let nextFm = frontmatterRaw;
      if (payload.title) {
        nextFm = /^title:/m.test(nextFm)
          ? nextFm.replace(/^title:\s*.+$/m, `title: ${yamlQuote(payload.title)}`)
          : `title: ${yamlQuote(payload.title)}\n${nextFm}`;
      }
      if (payload.description !== undefined) {
        nextFm = /^description:/m.test(nextFm)
          ? nextFm.replace(/^description:\s*.+$/m, `description: ${yamlQuote(payload.description)}`)
          : `${nextFm}\ndescription: ${yamlQuote(payload.description)}`;
      }
      if (payload.cover !== undefined) {
        nextFm = /^cover:/m.test(nextFm)
          ? nextFm.replace(/^cover:\s*.+$/m, `cover: ${yamlQuote(payload.cover)}`)
          : `${nextFm}\ncover: ${yamlQuote(payload.cover)}`;
      }
      nextFm = /^updated:/m.test(nextFm)
        ? nextFm.replace(/^updated:\s*.+$/m, `updated: ${today}`)
        : `${nextFm}\nupdated: ${today}`;

      let nextBody = body;
      if (typeof payload.content === 'string') {
        nextBody = payload.content;
      } else if (typeof payload.appendContent === 'string') {
        nextBody = `${body.trimEnd()}\n\n${payload.appendContent.trim()}\n`;
      }

      const finalMd = `---\n${nextFm.trim()}\n---\n\n${nextBody.trim()}\n`;
      fs.writeFileSync(filePath, finalMd, 'utf8');

      const hooks = await maybeBuildAndCommit({
        autoBuild: Boolean(payload.autoBuild),
        autoGitCommit: Boolean(payload.autoGitCommit),
        filePath,
        slug,
        actionLabel: 'patch',
      });

      sendJson(res, 200, {
        ok: true,
        action: 'patched',
        slug,
        title: payload.title || meta.title || slug,
        updated: today,
        file: `src/content/posts/${slug}.md`,
        ...hooks,
      });
      return;
    }

    // DELETE /api/v1/posts/:slug -> Safe archive to .trash-posts/
    if (req.method === 'DELETE' && pathname.startsWith('/api/v1/posts/')) {
      const slug = sanitizeSlug(pathname.slice('/api/v1/posts/'.length));
      const filePath = path.join(POSTS_DIR, `${slug}.md`);
      if (!fs.existsSync(filePath)) {
        sendJson(res, 404, { ok: false, error: `Post '${slug}' not found` });
        return;
      }
      fs.mkdirSync(TRASH_DIR, { recursive: true });
      const archivePath = path.join(TRASH_DIR, `${slug}-${Date.now()}.md`);
      fs.renameSync(filePath, archivePath);
      sendJson(res, 200, {
        ok: true,
        action: 'archived',
        slug,
        archivedTo: path.relative(ROOT, archivePath).replace(/\\/g, '/'),
      });
      return;
    }

    sendJson(res, 404, { ok: false, error: `Unknown endpoint: ${req.method} ${pathname}` });
  } catch (err) {
    sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : String(err) });
  }
});

server.listen(PORT, HOST, () => {
  console.log('================================================================');
  console.log(`🤖 ClawRere Agent Article Publishing API running!`);
  console.log(`   Base URL : http://${HOST}:${PORT}/api/v1`);
  console.log(`   Health   : http://${HOST}:${PORT}/api/v1/health`);
  console.log(`   Token    : ${tokenMeta.token} (${tokenMeta.source})`);
  console.log('================================================================');
});
