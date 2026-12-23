'use strict';
const express = require('express');
const crypto = require('node:crypto');
const { hashPassword, verifyPassword, newSessionToken, hashToken } = require('./auth');

const ROLES = ['proprietario', 'funcionario', 'cliente'];
const CRM_STAGES = ['lead', 'contato', 'proposta', 'negociacao', 'cliente', 'perdido'];
const SERVICE_TYPES = ['PPCI', 'Regularização', 'Arquitetura', 'Elétricos', 'Hidráulico', 'Licitações', 'Consultoria', 'Outro'];
const PROJECT_STATUSES = ['em_desenvolvimento', 'aguardando_aprovacao', 'em_revisao', 'entregue', 'pausado'];
const TASK_PRIORITIES = ['baixa', 'media', 'alta'];
const TASK_STATUSES = ['pendente', 'em_andamento', 'concluida'];
const REQUEST_STATUSES = ['aberta', 'em_analise', 'aprovada', 'recusada', 'concluida'];
const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/bmp', 'image/svg+xml',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/zip', 'application/x-zip-compressed',
]);
const DEFAULT_ORIGINS = 'https://lbdantas-creator.github.io,http://localhost:5500,http://127.0.0.1:5500';

const nowIso = () => new Date().toISOString();
const today = () => new Date().toISOString().slice(0, 10);
const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const isEmail = (v) => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
const clean = (v) => (typeof v === 'string' ? v.trim() : v);
const emptyToNull = (v) => (v === undefined || v === '' ? null : v);

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const bad = (msg) => new HttpError(400, msg);
const forbidden = (msg = 'Você não tem permissão para esta ação.') => new HttpError(403, msg);
const notFound = (msg = 'Registro não encontrado.') => new HttpError(404, msg);

// ---------- Serializadores (nunca expõem hash de senha/token) ----------
const userOut = (r) => r && ({
  id: r.id, name: r.name, email: r.email, role: r.role,
  active: r.active !== false, createdAt: r.created_at, updatedAt: r.updated_at,
});
function parseTags(v) {
  if (Array.isArray(v)) return v;
  try { const p = JSON.parse(v || '[]'); return Array.isArray(p) ? p : []; } catch { return []; }
}
const clientOut = (r) => r && ({
  id: r.id, name: r.name, company: r.company, email: r.email, phone: r.phone,
  source: r.source, origem: r.source, stage: r.stage, tags: parseTags(r.tags),
  nextAction: r.next_action, nextActionDate: r.next_action_date, notes: r.notes,
  convertedUserId: r.converted_user_id, createdBy: r.created_by,
  createdAt: r.created_at, updatedAt: r.updated_at,
});
const noteOut = (r) => r && ({
  id: r.id, clientId: r.client_id, authorId: r.author_id, body: r.body, createdAt: r.created_at,
});
const projectOut = (r) => r && ({
  id: r.id, title: r.title, clientId: r.client_id, clientUserId: r.client_user_id,
  responsibleId: r.responsible_id, serviceType: r.service_type, status: r.status,
  summary: r.summary, details: r.details, dados: r.details,
  progress: Number(r.progress || 0), deliveryForecast: r.delivery_forecast,
  clientName: r.client_name || undefined, clientUserName: r.client_user_name || undefined,
  responsibleName: r.responsible_name || undefined,
  createdBy: r.created_by, createdAt: r.created_at, updatedAt: r.updated_at,
});
const taskOut = (r) => r && ({
  id: r.id, projectId: r.project_id, assigneeId: r.assignee_id, title: r.title,
  priority: r.priority, status: r.status, dueDate: r.due_date,
  projectTitle: r.project_title || undefined, assigneeName: r.assignee_name || undefined,
  createdBy: r.created_by, createdAt: r.created_at, updatedAt: r.updated_at,
});
const eventOut = (r) => r && ({
  id: r.id, title: r.title, startsAt: r.starts_at, endsAt: r.ends_at,
  projectId: r.project_id, clientId: r.client_id, notes: r.notes,
  projectTitle: r.project_title || undefined,
  createdBy: r.created_by, createdAt: r.created_at, updatedAt: r.updated_at,
});
const documentOut = (r) => r && ({
  id: r.id, projectId: r.project_id, name: r.name, mimeType: r.mime_type,
  sizeBytes: Number(r.size_bytes), size: Number(r.size_bytes), category: r.category,
  isApprovedDelivery: r.is_approved_delivery === true,
  uploadedBy: r.uploaded_by, uploadedByName: r.uploaded_by_name || undefined,
  createdAt: r.created_at, updatedAt: r.updated_at,
});
const requestOut = (r) => r && ({
  id: r.id, projectId: r.project_id, createdBy: r.created_by,
  createdByName: r.created_by_name || undefined,
  title: r.title, description: r.description, body: r.description,
  tipo: r.tipo || null, type: r.tipo || null,
  urgencia: r.urgencia || null, urgency: r.urgencia || null,
  arquivoNome: r.arquivo_nome || null, hasFile: !!r.arquivo_dados,
  status: r.status, response: r.response, respondedBy: r.responded_by,
  projectTitle: r.project_title || undefined,
  createdAt: r.created_at, updatedAt: r.updated_at,
});
const approvalOut = (r) => r && ({
  id: r.id, projectId: r.project_id, title: r.title, description: r.description,
  status: r.status, decision: r.status === 'pendente' ? null : r.status,
  requestedBy: r.requested_by, decidedBy: r.decided_by, decidedAt: r.decided_at,
  projectTitle: r.project_title || undefined,
  createdAt: r.created_at, updatedAt: r.updated_at,
});
const messageOut = (r) => r && ({
  id: r.id, projectId: r.project_id, authorId: r.author_id,
  authorName: r.author_name || undefined, authorRole: r.author_role || undefined,
  body: r.body, createdAt: r.created_at,
});
const historyOut = (r) => r && ({
  id: r.id, projectId: r.project_id, actorId: r.actor_id,
  actorName: r.actor_name || undefined, action: r.action,
  entityType: r.entity_type, entityId: r.entity_id,
  description: r.description, details: r.description, createdAt: r.created_at,
});
const calculationOut = (r) => r && ({
  id: r.id, projectId: r.project_id, createdBy: r.created_by,
  area: Number(r.area), pricePerM2: Number(r.price_per_m2),
  bdiPercent: Number(r.bdi_percent), marginPercent: Number(r.margin_percent),
  base: Number(r.base), bdiValue: Number(r.bdi_value), subtotal: Number(r.subtotal),
  marginValue: Number(r.margin_value), total: Number(r.total),
  estimate: true, createdAt: r.created_at,
});

function createApp({ pool, env = process.env } = {}) {
  if (!pool) throw new Error('createApp requer { pool }');
  const app = express();
  app.disable('x-powered-by');
  const allowedOrigins = String(env.ALLOWED_ORIGINS || DEFAULT_ORIGINS)
    .split(',').map((s) => s.trim()).filter(Boolean);
  const sessionDays = Number(env.SESSION_DAYS || 7);

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cache-Control', 'no-store');
    const origin = req.headers.origin;
    if (origin && allowedOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Max-Age', '86400');
    }
    if (req.method === 'OPTIONS') return res.status(204).end();
    return next();
  });
  app.use(express.json({ limit: '10mb' }));

  const q = (sql, params) => pool.query(sql, params);
  const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

  async function recordHistory(projectId, actorId, action, entityType, entityId, description) {
    await q(
      `INSERT INTO history (id, project_id, actor_id, action, entity_type, entity_id, description, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [crypto.randomUUID(), projectId || null, actorId || null, action, entityType, entityId, description, nowIso()]
    );
  }

  // ---------- Autenticação ----------
  async function requireAuth(req, res, next) {
    try {
      const header = req.headers.authorization || '';
      const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
      if (!token) throw new HttpError(401, 'Sessão não encontrada. Faça login novamente.');
      const { rows } = await q(
        `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
          WHERE s.token_hash = $1 AND s.expires_at > $2`,
        [hashToken(token), nowIso()]
      );
      if (!rows.length || rows[0].active === false) {
        throw new HttpError(401, 'Sessão expirada ou inválida. Faça login novamente.');
      }
      req.user = rows[0];
      req.tokenHash = hashToken(token);
      next();
    } catch (err) { next(err); }
  }
  const requireRole = (...roles) => (req, res, next) => {
    if (!roles.includes(req.user.role)) return next(forbidden());
    return next();
  };
  const isStaff = (u) => u.role === 'proprietario' || u.role === 'funcionario';

  // ---------- Visibilidade de projetos ----------
  const canAccessProject = (user, p) => {
    if (!p) return false;
    if (user.role === 'proprietario') return true;
    if (user.role === 'funcionario') return p.responsible_id === user.id;
    return p.client_user_id === user.id;
  };
  async function getProjectRow(id) {
    const { rows } = await q(
      `SELECT p.*, c.name AS client_name, cu.name AS client_user_name, ru.name AS responsible_name
         FROM projects p
         LEFT JOIN crm_clients c ON c.id = p.client_id
         LEFT JOIN users cu ON cu.id = p.client_user_id
         LEFT JOIN users ru ON ru.id = p.responsible_id
        WHERE p.id = $1`, [id]
    );
    return rows[0] || null;
  }
  async function requireProjectAccess(req, projectId) {
    if (!projectId) throw bad('Informe o projeto.');
    const project = await getProjectRow(projectId);
    if (!project || !canAccessProject(req.user, project)) throw notFound('Projeto não encontrado.');
    return project;
  }
  function projectScope(user) {
    if (user.role === 'proprietario') return { sql: '1=1', params: [] };
    if (user.role === 'funcionario') return { sql: 'p.responsible_id = $1', params: [user.id] };
    return { sql: 'p.client_user_id = $1', params: [user.id] };
  }
  async function listProjects(user) {
    const scope = projectScope(user);
    const { rows } = await q(
      `SELECT p.*, c.name AS client_name, cu.name AS client_user_name, ru.name AS responsible_name
         FROM projects p
         LEFT JOIN crm_clients c ON c.id = p.client_id
         LEFT JOIN users cu ON cu.id = p.client_user_id
         LEFT JOIN users ru ON ru.id = p.responsible_id
        WHERE ${scope.sql} ORDER BY p.updated_at DESC`, scope.params
    );
    return rows;
  }

  // Rate limit simples de login por IP+email
  const loginAttempts = new Map();
  function loginRateLimited(key) {
    const rec = loginAttempts.get(key);
    if (!rec) return false;
    if (Date.now() - rec.first > 15 * 60 * 1000) { loginAttempts.delete(key); return false; }
    return rec.count >= 10;
  }
  function noteLoginFailure(key) {
    const rec = loginAttempts.get(key);
    if (!rec || Date.now() - rec.first > 15 * 60 * 1000) loginAttempts.set(key, { count: 1, first: Date.now() });
    else rec.count += 1;
  }

  app.get('/api/health', (req, res) => res.json({ ok: true }));

  app.post('/api/auth/login', wrap(async (req, res) => {
    const email = clean(req.body && req.body.email);
    const password = req.body && req.body.password;
    if (!email || !password) throw bad('Informe e-mail e senha.');
    const key = `${req.ip || ''}|${String(email).toLowerCase()}`;
    if (loginRateLimited(key)) throw new HttpError(429, 'Muitas tentativas de login. Aguarde alguns minutos e tente novamente.');
    const { rows } = await q('SELECT * FROM users WHERE email = $1', [String(email).toLowerCase()]);
    const user = rows[0];
    if (!user || user.active === false || !verifyPassword(password, user.password_hash)) {
      noteLoginFailure(key);
      throw new HttpError(401, 'E-mail ou senha incorretos.');
    }
    loginAttempts.delete(key);
    const token = newSessionToken();
    const expiresAt = new Date(Date.now() + sessionDays * 24 * 60 * 60 * 1000).toISOString();
    await q('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES ($1,$2,$3,$4)',
      [hashToken(token), user.id, expiresAt, nowIso()]);
    res.json({ token, user: userOut(user) });
  }));

  app.get('/api/auth/me', requireAuth, (req, res) => res.json({ user: userOut(req.user) }));

  app.post('/api/auth/logout', requireAuth, wrap(async (req, res) => {
    await q('DELETE FROM sessions WHERE token_hash = $1', [req.tokenHash]);
    res.json({ ok: true });
  }));


  // ---------- Medição do site público (CRM) ----------
  const trackHits = new Map();
  app.post('/api/track', wrap(async (req, res) => {
    const ip = req.ip || 'sem-ip';
    const nowMs = Date.now();
    const rec = trackHits.get(ip);
    if (!rec || nowMs - rec.first > 60 * 1000) trackHits.set(ip, { count: 1, first: nowMs });
    else if (++rec.count > 120) return res.status(429).json({ ok: false });
    const body = req.body || {};
    const tipo = ['pageview', 'click', 'whatsapp'].includes(body.tipo) ? body.tipo : null;
    if (!tipo) return res.status(400).json({ ok: false });
    const cut = (v, n) => (typeof v === 'string' ? v.slice(0, n) : null);
    await q(`INSERT INTO site_events (id, tipo, pagina, topico, elemento, origem, dispositivo, sessao, created_at)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [crypto.randomUUID(), tipo, cut(body.pagina, 200), cut(body.topico, 80),
       cut(body.elemento, 160), cut(body.origem, 80), cut(body.dispositivo, 30),
       cut(body.sessao, 64), nowIso()]);
    res.json({ ok: true });
  }));

  app.use('/api', requireAuth);

  // ---------- Dashboard ----------
  app.get('/api/dashboard', wrap(async (req, res) => {
    const user = req.user;
    const projects = await listProjects(user);
    const projectIds = projects.map((p) => p.id);
    const inScope = projectIds.length ? projectIds : ['__nenhum__'];
    const placeholders = inScope.map((_, i) => `$${i + 1}`).join(',');

    const [tasksRes, eventsRes, approvalsRes, requestsRes, docsRes] = await Promise.all([
      q(`SELECT t.*, p.title AS project_title, u.name AS assignee_name FROM tasks t
           LEFT JOIN projects p ON p.id = t.project_id LEFT JOIN users u ON u.id = t.assignee_id
          WHERE t.project_id IN (${placeholders}) OR t.assignee_id = $${inScope.length + 1}
          ORDER BY t.due_date ASC NULLS LAST, t.created_at DESC`, [...inScope, user.id]),
      q(`SELECT e.*, p.title AS project_title FROM events e LEFT JOIN projects p ON p.id = e.project_id
          WHERE e.starts_at >= $1 AND (e.project_id IN (${inScope.map((_, i) => `$${i + 2}`).join(',')})
               OR ($${inScope.length + 2} = 'proprietario') OR e.created_by = $${inScope.length + 3})
          ORDER BY e.starts_at ASC LIMIT 20`, [nowIso(), ...inScope, user.role, user.id]),
      q(`SELECT a.*, p.title AS project_title FROM approvals a LEFT JOIN projects p ON p.id = a.project_id
          WHERE a.project_id IN (${placeholders}) ORDER BY a.created_at DESC`, inScope),
      q(`SELECT r.*, p.title AS project_title FROM change_requests r LEFT JOIN projects p ON p.id = r.project_id
          WHERE r.project_id IN (${placeholders}) ORDER BY r.created_at DESC`, inScope),
      q(`SELECT d.*, u.name AS uploaded_by_name FROM documents d LEFT JOIN users u ON u.id = d.uploaded_by
          WHERE d.project_id IN (${placeholders}) ORDER BY d.created_at DESC LIMIT 10`, inScope),
    ]);

    const t = today();
    const in14 = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const byStatus = {};
    for (const s of PROJECT_STATUSES) byStatus[s] = 0;
    for (const p of projects) byStatus[p.status] = (byStatus[p.status] || 0) + 1;

    const active = projects.filter((p) => p.status !== 'entregue');
    const upcomingDeadlines = active.filter((p) => p.delivery_forecast && p.delivery_forecast >= t && p.delivery_forecast <= in14);
    const overdueDeadlines = active.filter((p) => p.delivery_forecast && p.delivery_forecast < t);
    const awaitingApproval = projects.filter((p) => p.status === 'aguardando_aprovacao');
    const pendingTasks = tasksRes.rows.filter((x) => x.status !== 'concluida');
    const pendingApprovals = approvalsRes.rows.filter((x) => x.status === 'pendente');
    const openRequests = requestsRes.rows.filter((x) => ['aberta', 'em_analise'].includes(x.status));

    const pendencias = [
      ...pendingApprovals.map((a) => ({ type: 'aprovacao', id: a.id, title: a.title, projectId: a.project_id, projectTitle: a.project_title, createdAt: a.created_at })),
      ...openRequests.map((r) => ({ type: 'solicitacao', id: r.id, title: r.title || r.description, projectId: r.project_id, projectTitle: r.project_title, status: r.status, createdAt: r.created_at })),
      ...overdueDeadlines.map((p) => ({ type: 'prazo_vencido', id: p.id, title: p.title, projectId: p.id, deliveryForecast: p.delivery_forecast })),
    ];

    const counts = {
      totalProjects: projects.length,
      projectsByStatus: byStatus,
      inProgress: projects.filter((p) => ['em_desenvolvimento', 'em_revisao'].includes(p.status)).length,
      activeProjects: active.length,
      awaitingApproval: awaitingApproval.length,
      upcomingDeadlines: upcomingDeadlines.length,
      overdueDeadlines: overdueDeadlines.length,
      pendingTasks: pendingTasks.length,
      pendingApprovals: pendingApprovals.length,
      openRequests: openRequests.length,
    };
    const base = {
      role: user.role,
      summary: counts,
      counts,
      stats: counts,
      projectsByStatus: byStatus,
      awaitingApproval: awaitingApproval.map(projectOut),
      upcomingDeadlines: upcomingDeadlines.map(projectOut),
      overdueDeadlines: overdueDeadlines.map(projectOut),
      pendingTasks: pendingTasks.map(taskOut),
      recentProjects: projects.slice(0, 10).map(projectOut),
      projects: projects.map(projectOut),
      upcomingEvents: eventsRes.rows.map(eventOut),
      agenda: eventsRes.rows.map(eventOut),
      pendencias,
      pendingApprovals: pendingApprovals.map(approvalOut),
      approvalsAwaiting: pendingApprovals.map(approvalOut),
      openRequests: openRequests.map(requestOut),
    };

    if (user.role === 'cliente') {
      const main = projects[0] || null;
      return res.json({
        ...base,
        mainProject: main ? projectOut(main) : null,
        project: main ? projectOut(main) : null,
        latestDocuments: docsRes.rows.map(documentOut),
        recentDocuments: docsRes.rows.map(documentOut),
        latestRequests: requestsRes.rows.slice(0, 10).map(requestOut),
        recentRequests: requestsRes.rows.slice(0, 10).map(requestOut),
      });
    }
    return res.json(base);
  }));

  // ---------- Usuários (só proprietário) ----------
  app.get('/api/users', requireRole('proprietario'), wrap(async (req, res) => {
    const { rows } = await q('SELECT * FROM users ORDER BY name ASC');
    res.json({ users: rows.map(userOut) });
  }));

  app.post('/api/users', requireRole('proprietario'), wrap(async (req, res) => {
    const { name, email, password, role } = req.body || {};
    if (!clean(name)) throw bad('Informe o nome do usuário.');
    if (!isEmail(email)) throw bad('Informe um e-mail válido.');
    if (!password || String(password).length < 6) throw bad('A senha deve ter pelo menos 6 caracteres.');
    if (!ROLES.includes(role)) throw bad('Papel inválido. Use proprietario, funcionario ou cliente.');
    const normalized = String(email).trim().toLowerCase();
    const existing = await q('SELECT id FROM users WHERE email = $1', [normalized]);
    if (existing.rows.length) throw new HttpError(409, 'Já existe um usuário com este e-mail.');
    const id = crypto.randomUUID();
    const now = nowIso();
    await q(`INSERT INTO users (id, name, email, password_hash, role, active, created_at, updated_at)
             VALUES ($1,$2,$3,$4,$5,TRUE,$6,$6)`,
      [id, clean(name), normalized, hashPassword(password), role, now]);
    const { rows } = await q('SELECT * FROM users WHERE id = $1', [id]);
    res.status(201).json({ user: userOut(rows[0]) });
  }));

  app.patch('/api/users/:id', requireRole('proprietario'), wrap(async (req, res) => {
    const { rows } = await q('SELECT * FROM users WHERE id = $1', [req.params.id]);
    if (!rows.length) throw notFound('Usuário não encontrado.');
    const name = req.body.name !== undefined ? clean(req.body.name) : rows[0].name;
    if (!name) throw bad('Informe o nome do usuário.');
    const active = req.body.active !== undefined ? req.body.active === true : rows[0].active;
    await q('UPDATE users SET name = $1, active = $2, updated_at = $3 WHERE id = $4',
      [name, active, nowIso(), req.params.id]);
    if (!active) await q('DELETE FROM sessions WHERE user_id = $1', [req.params.id]);
    const updated = await q('SELECT * FROM users WHERE id = $1', [req.params.id]);
    res.json({ user: userOut(updated.rows[0]) });
  }));

  app.post('/api/users/:id/reset-password', requireRole('proprietario'), wrap(async (req, res) => {
    const { password } = req.body || {};
    if (!password || String(password).length < 6) throw bad('A senha deve ter pelo menos 6 caracteres.');
    const { rows } = await q('SELECT id FROM users WHERE id = $1', [req.params.id]);
    if (!rows.length) throw notFound('Usuário não encontrado.');
    await q('UPDATE users SET password_hash = $1, updated_at = $2 WHERE id = $3',
      [hashPassword(password), nowIso(), req.params.id]);
    await q('DELETE FROM sessions WHERE user_id = $1', [req.params.id]);
    res.json({ ok: true });
  }));

  // ---------- CRM ----------
  async function crmVisibleClientIds(user) {
    // Funcionário: apenas clientes dos projetos atribuídos a ele.
    const { rows } = await q(
      'SELECT DISTINCT client_id FROM projects WHERE responsible_id = $1 AND client_id IS NOT NULL',
      [user.id]
    );
    return rows.map((r) => r.client_id);
  }
  async function getCrmClient(req, id) {
    const { rows } = await q('SELECT * FROM crm_clients WHERE id = $1', [id]);
    if (!rows.length) throw notFound('Cliente do CRM não encontrado.');
    if (req.user.role === 'funcionario') {
      const visible = await crmVisibleClientIds(req.user);
      if (!visible.includes(id)) throw notFound('Cliente do CRM não encontrado.');
    }
    return rows[0];
  }
  function crmFields(body, current = {}) {
    const pick = (key, alt) => (body[key] !== undefined ? body[key] : (alt && body[alt] !== undefined ? body[alt] : current[key]));
    const stage = pick('stage');
    if (stage !== undefined && stage !== null && !CRM_STAGES.includes(stage)) {
      throw bad('Etapa inválida do CRM.');
    }
    const email = pick('email');
    if (email && !isEmail(email)) throw bad('Informe um e-mail válido.');
    let tags = pick('tags');
    if (tags !== undefined && tags !== null && !Array.isArray(tags)) throw bad('As tags devem ser uma lista.');
    return {
      name: clean(pick('name')),
      company: emptyToNull(clean(pick('company'))),
      email: email ? String(email).trim().toLowerCase() : null,
      phone: emptyToNull(clean(pick('phone'))),
      source: emptyToNull(clean(body.source !== undefined ? body.source : (body.origem !== undefined ? body.origem : current.source))),
      stage: stage || 'lead',
      tags: tags || [],
      nextAction: emptyToNull(clean(pick('nextAction'))),
      nextActionDate: emptyToNull(pick('nextActionDate')),
      notes: pick('notes') !== undefined ? pick('notes') : null,
    };
  }


  app.get('/api/crm/analytics', requireRole('proprietario'), wrap(async (req, res) => {
    const dias = [7, 30, 90].includes(Number(req.query.dias)) ? Number(req.query.dias) : 30;
    const desde = new Date(Date.now() - dias * 24 * 60 * 60 * 1000).toISOString();
    const { rows } = await q(
      'SELECT tipo, pagina, topico, elemento, origem, dispositivo, sessao, created_at FROM site_events WHERE created_at >= $1 ORDER BY created_at DESC LIMIT 50000',
      [desde]);
    const clientes = await q('SELECT stage, source, created_at FROM crm_clients');
    const conta = (lista, chave) => {
      const mapa = {};
      lista.forEach((x) => { const k = x[chave] || 'Não informado'; mapa[k] = (mapa[k] || 0) + 1; });
      return Object.entries(mapa).map(([nome, total]) => ({ nome, total }))
        .sort((x, y) => y.total - x.total);
    };
    const pageviews = rows.filter((r) => r.tipo === 'pageview');
    const clicks = rows.filter((r) => r.tipo === 'click');
    const whats = rows.filter((r) => r.tipo === 'whatsapp');
    const visitantes = new Set(pageviews.map((r) => r.sessao).filter(Boolean)).size;
    const leads = clientes.rows.filter((c) => (c.stage || 'lead') === 'lead').length;
    const emNegociacao = clientes.rows.filter((c) => ['contato', 'proposta', 'negociacao'].includes(c.stage)).length;
    const fechados = clientes.rows.filter((c) => c.stage === 'cliente').length;
    const pct = (n, d) => (d > 0 ? Math.round((n / d) * 1000) / 10 : 0);
    const topicos = conta(pageviews, 'topico');
    const topicosWhats = conta(whats, 'topico');
    const origens = conta(pageviews, 'origem');
    const origensWhats = conta(whats, 'origem');
    const insights = [];
    if (!rows.length) {
      insights.push({ titulo: 'Medição ativada agora',
        texto: 'A contagem de cliques, origens e contatos pelo WhatsApp começa a partir da publicação. Volte em alguns dias para ver os primeiros números e recomendações com dados reais.' });
    } else {
      if (topicos.length) insights.push({ titulo: 'Tópico mais procurado: ' + topicos[0].nome,
        texto: topicos[0].total + ' visitas no período. É a sua maior vitrine: reforce essa página com prova social, perguntas frequentes e um botão de WhatsApp bem visível, e produza conteúdo (Instagram/Google) apontando para ela.' });
      const taxaWhats = pct(whats.length, visitantes || pageviews.length);
      insights.push({ titulo: 'Conversão para WhatsApp: ' + taxaWhats + '%',
        texto: whats.length + ' contatos pelo WhatsApp para ' + (visitantes || pageviews.length) + ' visitantes. ' +
          (taxaWhats < 3 ? 'Está baixa: deixe o botão de WhatsApp fixo e visível, com texto de ação ("Pedir orçamento no WhatsApp") e resposta rápida — quem chama e espera, esfria.'
            : taxaWhats < 8 ? 'Está razoável: teste chamadas mais diretas nas páginas mais visitadas e responda em minutos para não perder o lead quente.'
            : 'Está forte: mantenha o atendimento rápido e registre cada contato no CRM para não perder o acompanhamento.') });
      if (origens.length) insights.push({ titulo: 'Principal origem dos cliques: ' + origens[0].nome,
        texto: origens[0].total + ' visitas vindas daí. Invista mais nesse canal e replique o formato que está trazendo gente; nos canais fracos, revise o link na bio e as postagens.' });
      if (topicosWhats.length && topicos.length && topicosWhats[0].nome !== topicos[0].nome) {
        insights.push({ titulo: 'Quem chama no WhatsApp procura: ' + topicosWhats[0].nome,
          texto: 'É o tópico que mais gera contato, mesmo não sendo o mais visitado. Destaque esse serviço na página inicial e nas redes: ele converte melhor.' });
      }
      if (leads > 0 && fechados === 0) insights.push({ titulo: leads + ' lead(s) parados no início do funil',
        texto: 'Lead sem próximo passo vira esquecimento. Para cada um: defina a próxima ação com data no CRM, envie proposta em até 48h e faça um follow-up curto no WhatsApp em 3 dias.' });
      if (emNegociacao > 0) insights.push({ titulo: emNegociacao + ' em negociação/proposta',
        texto: 'Aqui o dinheiro está mais perto: confirme a decisão com prazo ("consigo manter esse valor até sexta"), tire objeções com uma ligação curta e registre tudo nas notas do cliente.' });
      if (fechados > 0) insights.push({ titulo: fechados + ' cliente(s) fechados no CRM',
        texto: 'Peça avaliação/depoimento e indicação logo após a entrega — cliente satisfeito é a origem de lead mais barata que existe.' });
      insights.push({ titulo: 'Rotina para transformar lead em cliente',
        texto: '1) Responder o WhatsApp em minutos; 2) cadastrar o contato no CRM na hora, com origem e próxima ação; 3) proposta em até 48h; 4) follow-up em 3 e 7 dias; 5) ao fechar, gerar o login do cliente e pedir depoimento.' });
    }
    res.json({
      dias, desde,
      kpis: {
        visitas: pageviews.length, visitantes, cliques: clicks.length,
        whatsapp: whats.length, taxaWhatsApp: pct(whats.length, visitantes || pageviews.length),
        leads, emNegociacao, clientes: fechados,
        taxaFechamento: pct(fechados, clientes.rows.length)
      },
      funil: [
        { etapa: 'Visitantes do site', total: visitantes || pageviews.length },
        { etapa: 'Cliques no site', total: clicks.length },
        { etapa: 'Contatos pelo WhatsApp', total: whats.length },
        { etapa: 'Leads no CRM', total: leads },
        { etapa: 'Em negociação', total: emNegociacao },
        { etapa: 'Clientes fechados', total: fechados }
      ],
      topicos, topicosWhats, origens, origensWhats,
      paginas: conta(pageviews, 'pagina').slice(0, 10),
      elementos: conta(clicks.concat(whats), 'elemento').slice(0, 10),
      dispositivos: conta(pageviews, 'dispositivo'),
      insights
    });
  }));

  app.get('/api/crm/clients', requireRole('proprietario', 'funcionario'), wrap(async (req, res) => {
    const conditions = [];
    const params = [];
    if (req.user.role === 'funcionario') {
      const visible = await crmVisibleClientIds(req.user);
      if (!visible.length) return res.json({ clients: [] });
      params.push(...visible);
      conditions.push(`id IN (${visible.map((_, i) => `$${i + 1}`).join(',')})`);
    }
    if (req.query.stage) {
      if (!CRM_STAGES.includes(req.query.stage)) throw bad('Etapa inválida do CRM.');
      params.push(req.query.stage);
      conditions.push(`stage = $${params.length}`);
    }
    if (req.query.q) {
      params.push(`%${String(req.query.q).toLowerCase()}%`);
      const i = params.length;
      conditions.push(`(LOWER(name) LIKE $${i} OR LOWER(COALESCE(company,'')) LIKE $${i} OR LOWER(COALESCE(email,'')) LIKE $${i} OR LOWER(COALESCE(phone,'')) LIKE $${i})`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await q(`SELECT * FROM crm_clients ${where} ORDER BY updated_at DESC`, params);
    return res.json({ clients: rows.map(clientOut) });
  }));

  app.post('/api/crm/clients', requireRole('proprietario'), wrap(async (req, res) => {
    const f = crmFields(req.body || {});
    if (!f.name) throw bad('Informe o nome do cliente.');
    const id = crypto.randomUUID();
    const now = nowIso();
    await q(`INSERT INTO crm_clients (id, name, company, email, phone, source, stage, tags,
               next_action, next_action_date, notes, created_by, created_at, updated_at)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$13)`,
      [id, f.name, f.company, f.email, f.phone, f.source, f.stage, JSON.stringify(f.tags),
       f.nextAction, f.nextActionDate, f.notes, req.user.id, now]);
    const { rows } = await q('SELECT * FROM crm_clients WHERE id = $1', [id]);
    res.status(201).json({ client: clientOut(rows[0]) });
  }));

  app.get('/api/crm/clients/:id', requireRole('proprietario', 'funcionario'), wrap(async (req, res) => {
    const row = await getCrmClient(req, req.params.id);
    const notes = await q('SELECT * FROM crm_notes WHERE client_id = $1 ORDER BY created_at DESC', [row.id]);
    res.json({ client: { ...clientOut(row), notesList: notes.rows.map(noteOut), noteEntries: notes.rows.map(noteOut) } });
  }));

  app.patch('/api/crm/clients/:id', requireRole('proprietario'), wrap(async (req, res) => {
    const current = await getCrmClient(req, req.params.id);
    const f = crmFields(req.body || {}, {
      name: current.name, company: current.company, email: current.email, phone: current.phone,
      source: current.source, stage: current.stage, tags: parseTags(current.tags),
      nextAction: current.next_action, nextActionDate: current.next_action_date, notes: current.notes,
    });
    if (!f.name) throw bad('Informe o nome do cliente.');
    await q(`UPDATE crm_clients SET name=$1, company=$2, email=$3, phone=$4, source=$5, stage=$6,
               tags=$7, next_action=$8, next_action_date=$9, notes=$10, updated_at=$11 WHERE id=$12`,
      [f.name, f.company, f.email, f.phone, f.source, f.stage, JSON.stringify(f.tags),
       f.nextAction, f.nextActionDate, f.notes, nowIso(), req.params.id]);
    const { rows } = await q('SELECT * FROM crm_clients WHERE id = $1', [req.params.id]);
    res.json({ client: clientOut(rows[0]) });
  }));

  app.post('/api/crm/clients/:id/notes', requireRole('proprietario'), wrap(async (req, res) => {
    const client = await getCrmClient(req, req.params.id);
    const body = clean(req.body && req.body.body);
    if (!body) throw bad('Informe o texto da nota.');
    const id = crypto.randomUUID();
    await q('INSERT INTO crm_notes (id, client_id, author_id, body, created_at) VALUES ($1,$2,$3,$4,$5)',
      [id, client.id, req.user.id, body, nowIso()]);
    await q('UPDATE crm_clients SET updated_at = $1 WHERE id = $2', [nowIso(), client.id]);
    const { rows } = await q('SELECT * FROM crm_notes WHERE id = $1', [id]);
    res.status(201).json({ note: noteOut(rows[0]) });
  }));

  app.post('/api/crm/clients/:id/convert', requireRole('proprietario'), wrap(async (req, res) => {
    const client = await getCrmClient(req, req.params.id);
    const email = clean(req.body && req.body.email) || client.email;
    const password = req.body && req.body.password;
    if (!isEmail(email)) throw bad('Informe um e-mail válido para o acesso do cliente.');
    if (!password || String(password).length < 6) throw bad('A senha deve ter pelo menos 6 caracteres.');
    if (client.converted_user_id) throw new HttpError(409, 'Este cliente já foi convertido em usuário.');
    const normalized = String(email).trim().toLowerCase();
    const existing = await q('SELECT id FROM users WHERE email = $1', [normalized]);
    if (existing.rows.length) throw new HttpError(409, 'Já existe um usuário com este e-mail.');
    const userId = crypto.randomUUID();
    const now = nowIso();
    await q(`INSERT INTO users (id, name, email, password_hash, role, active, created_at, updated_at)
             VALUES ($1,$2,$3,$4,'cliente',TRUE,$5,$5)`,
      [userId, client.name, normalized, hashPassword(password), now]);
    await q(`UPDATE crm_clients SET converted_user_id = $1, stage = 'cliente', email = $2, updated_at = $3 WHERE id = $4`,
      [userId, normalized, now, client.id]);
    // Vincula projetos já ligados a este cliente do CRM ao novo usuário.
    await q('UPDATE projects SET client_user_id = $1, updated_at = $2 WHERE client_id = $3 AND client_user_id IS NULL',
      [userId, now, client.id]);
    const user = await q('SELECT * FROM users WHERE id = $1', [userId]);
    const updated = await q('SELECT * FROM crm_clients WHERE id = $1', [client.id]);
    res.status(201).json({ client: clientOut(updated.rows[0]), user: userOut(user.rows[0]) });
  }));

  // ---------- Projetos ----------
  async function validateProjectRefs(f) {
    if (f.clientId) {
      const { rows } = await q('SELECT id FROM crm_clients WHERE id = $1', [f.clientId]);
      if (!rows.length) throw bad('Cliente do CRM informado não existe.');
    }
    if (f.clientUserId) {
      const { rows } = await q('SELECT role FROM users WHERE id = $1', [f.clientUserId]);
      if (!rows.length) throw bad('Usuário cliente informado não existe.');
      if (rows[0].role !== 'cliente') throw bad('O usuário vinculado ao projeto deve ter papel de cliente.');
    }
    if (f.responsibleId) {
      const { rows } = await q('SELECT role FROM users WHERE id = $1', [f.responsibleId]);
      if (!rows.length) throw bad('Responsável informado não existe.');
      if (rows[0].role === 'cliente') throw bad('O responsável pelo projeto deve ser da equipe.');
    }
  }
  function projectFields(body, current = {}) {
    const pick = (key, currentKey) => (body[key] !== undefined ? body[key] : current[currentKey || key]);
    const status = pick('status');
    if (status && !PROJECT_STATUSES.includes(status)) throw bad('Status de projeto inválido.');
    const serviceType = pick('serviceType');
    if (serviceType && !SERVICE_TYPES.includes(serviceType)) throw bad('Tipo de serviço inválido.');
    let progress = pick('progress');
    if (progress !== undefined && progress !== null) {
      progress = Number(progress);
      if (!Number.isFinite(progress) || progress < 0 || progress > 100) throw bad('O progresso deve estar entre 0 e 100.');
      progress = Math.round(progress);
    }
    return {
      title: clean(pick('title')),
      clientId: emptyToNull(pick('clientId')),
      clientUserId: emptyToNull(pick('clientUserId')),
      responsibleId: emptyToNull(pick('responsibleId')),
      serviceType: emptyToNull(serviceType),
      status: status || 'em_desenvolvimento',
      summary: pick('summary') !== undefined ? pick('summary') : null,
      details: body.details !== undefined ? body.details : (body.dados !== undefined ? body.dados : current.details),
      progress: progress === undefined || progress === null ? 0 : progress,
      deliveryForecast: emptyToNull(pick('deliveryForecast')),
    };
  }

  app.get('/api/projects', wrap(async (req, res) => {
    let projects = await listProjects(req.user);
    if (req.query.status) projects = projects.filter((p) => p.status === req.query.status);
    res.json({ projects: projects.map(projectOut) });
  }));

  app.post('/api/projects', requireRole('proprietario'), wrap(async (req, res) => {
    const f = projectFields(req.body || {});
    if (!f.title) throw bad('Informe o título do projeto.');
    await validateProjectRefs(f);
    const id = crypto.randomUUID();
    const now = nowIso();
    await q(`INSERT INTO projects (id, title, client_id, client_user_id, responsible_id, service_type,
               status, summary, details, progress, delivery_forecast, created_by, created_at, updated_at)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$13)`,
      [id, f.title, f.clientId, f.clientUserId, f.responsibleId, f.serviceType, f.status,
       f.summary, f.details ?? null, f.progress, f.deliveryForecast, req.user.id, now]);
    await recordHistory(id, req.user.id, 'projeto_criado', 'project', id, `Projeto "${f.title}" criado.`);
    res.status(201).json({ project: projectOut(await getProjectRow(id)) });
  }));

  app.get('/api/projects/:id', wrap(async (req, res) => {
    const project = await requireProjectAccess(req, req.params.id);
    res.json({ project: projectOut(project) });
  }));

  app.patch('/api/projects/:id', wrap(async (req, res) => {
    if (req.user.role === 'cliente') throw forbidden('Clientes não podem editar projetos.');
    const current = await requireProjectAccess(req, req.params.id);
    let f;
    if (req.user.role === 'funcionario') {
      // Funcionário só atualiza status, progresso e resumo dos seus projetos.
      const allowed = {};
      for (const key of ['status', 'progress', 'summary']) {
        if (req.body[key] !== undefined) allowed[key] = req.body[key];
      }
      f = projectFields(allowed, {
        title: current.title, clientId: current.client_id, clientUserId: current.client_user_id,
        responsibleId: current.responsible_id, serviceType: current.service_type,
        status: current.status, summary: current.summary, details: current.details,
        progress: current.progress, deliveryForecast: current.delivery_forecast,
      });
    } else {
      f = projectFields(req.body || {}, {
        title: current.title, clientId: current.client_id, clientUserId: current.client_user_id,
        responsibleId: current.responsible_id, serviceType: current.service_type,
        status: current.status, summary: current.summary, details: current.details,
        progress: current.progress, deliveryForecast: current.delivery_forecast,
      });
      await validateProjectRefs(f);
    }
    if (!f.title) throw bad('Informe o título do projeto.');
    await q(`UPDATE projects SET title=$1, client_id=$2, client_user_id=$3, responsible_id=$4,
               service_type=$5, status=$6, summary=$7, details=$8, progress=$9,
               delivery_forecast=$10, updated_at=$11 WHERE id=$12`,
      [f.title, f.clientId, f.clientUserId, f.responsibleId, f.serviceType, f.status, f.summary,
       f.details ?? null, f.progress, f.deliveryForecast, nowIso(), req.params.id]);
    const statusChanged = current.status !== f.status;
    await recordHistory(req.params.id, req.user.id,
      statusChanged ? 'status_alterado' : 'projeto_editado', 'project', req.params.id,
      statusChanged
        ? `Status do projeto alterado de ${current.status} para ${f.status}.`
        : `Projeto "${f.title}" atualizado (progresso ${f.progress}%).`);
    res.json({ project: projectOut(await getProjectRow(req.params.id)) });
  }));

  // ---------- Tarefas ----------
  async function taskVisible(user, task) {
    if (user.role === 'proprietario') return true;
    if (task.assignee_id === user.id) return true;
    if (!task.project_id) return false;
    const project = await getProjectRow(task.project_id);
    return canAccessProject(user, project);
  }
  function taskFields(body, current = {}) {
    const pick = (k) => (body[k] !== undefined ? body[k] : current[k]);
    const priority = pick('priority');
    if (priority && !TASK_PRIORITIES.includes(priority)) throw bad('Prioridade inválida.');
    const status = pick('status');
    if (status && !TASK_STATUSES.includes(status)) throw bad('Status de tarefa inválido.');
    return {
      projectId: emptyToNull(pick('projectId')),
      assigneeId: emptyToNull(pick('assigneeId')),
      title: clean(pick('title')),
      priority: priority || 'media',
      status: status || 'pendente',
      dueDate: emptyToNull(pick('dueDate')),
    };
  }

  app.get('/api/tasks', wrap(async (req, res) => {
    const conditions = [];
    const params = [];
    if (req.query.projectId) {
      await requireProjectAccess(req, req.query.projectId);
      params.push(req.query.projectId);
      conditions.push(`t.project_id = $${params.length}`);
    }
    if (req.query.status) {
      params.push(req.query.status);
      conditions.push(`t.status = $${params.length}`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await q(
      `SELECT t.*, p.title AS project_title, u.name AS assignee_name FROM tasks t
         LEFT JOIN projects p ON p.id = t.project_id LEFT JOIN users u ON u.id = t.assignee_id
         ${where} ORDER BY t.due_date ASC NULLS LAST, t.created_at DESC`, params);
    const visible = [];
    for (const row of rows) if (await taskVisible(req.user, row)) visible.push(row);
    res.json({ tasks: visible.map(taskOut) });
  }));

  app.post('/api/tasks', requireRole('proprietario', 'funcionario'), wrap(async (req, res) => {
    const f = taskFields(req.body || {});
    if (!f.title) throw bad('Informe o título da tarefa.');
    if (f.projectId) await requireProjectAccess(req, f.projectId);
    if (f.assigneeId) {
      const { rows } = await q('SELECT id FROM users WHERE id = $1', [f.assigneeId]);
      if (!rows.length) throw bad('Responsável pela tarefa não existe.');
    }
    const id = crypto.randomUUID();
    const now = nowIso();
    await q(`INSERT INTO tasks (id, project_id, assignee_id, title, priority, status, due_date,
               created_by, created_at, updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$9)`,
      [id, f.projectId, f.assigneeId, f.title, f.priority, f.status, f.dueDate, req.user.id, now]);
    if (f.projectId) await recordHistory(f.projectId, req.user.id, 'tarefa_criada', 'task', id, `Tarefa "${f.title}" criada.`);
    const { rows } = await q('SELECT * FROM tasks WHERE id = $1', [id]);
    res.status(201).json({ task: taskOut(rows[0]) });
  }));

  app.patch('/api/tasks/:id', requireRole('proprietario', 'funcionario'), wrap(async (req, res) => {
    const { rows } = await q('SELECT * FROM tasks WHERE id = $1', [req.params.id]);
    if (!rows.length || !(await taskVisible(req.user, rows[0]))) throw notFound('Tarefa não encontrada.');
    const current = rows[0];
    const f = taskFields(req.body || {}, {
      projectId: current.project_id, assigneeId: current.assignee_id, title: current.title,
      priority: current.priority, status: current.status, dueDate: current.due_date,
    });
    if (!f.title) throw bad('Informe o título da tarefa.');
    if (f.projectId && f.projectId !== current.project_id) await requireProjectAccess(req, f.projectId);
    await q(`UPDATE tasks SET project_id=$1, assignee_id=$2, title=$3, priority=$4, status=$5,
               due_date=$6, updated_at=$7 WHERE id=$8`,
      [f.projectId, f.assigneeId, f.title, f.priority, f.status, f.dueDate, nowIso(), req.params.id]);
    if (f.projectId) {
      await recordHistory(f.projectId, req.user.id,
        current.status !== f.status ? 'tarefa_status_alterado' : 'tarefa_editada', 'task', req.params.id,
        `Tarefa "${f.title}" atualizada (status ${f.status}).`);
    }
    const updated = await q('SELECT * FROM tasks WHERE id = $1', [req.params.id]);
    res.json({ task: taskOut(updated.rows[0]) });
  }));

  // ---------- Agenda ----------
  async function eventVisible(user, event) {
    if (user.role === 'proprietario') return true;
    if (event.project_id) {
      const project = await getProjectRow(event.project_id);
      return canAccessProject(user, project);
    }
    // Sem projeto: só equipe que criou (cliente nunca vê evento sem projeto dele).
    return user.role === 'funcionario' && event.created_by === user.id;
  }
  function eventFields(body, current = {}) {
    const pick = (k) => (body[k] !== undefined ? body[k] : current[k]);
    const startsAt = pick('startsAt');
    const endsAt = emptyToNull(pick('endsAt'));
    if (startsAt && Number.isNaN(Date.parse(startsAt))) throw bad('Data/hora de início inválida.');
    if (endsAt && Number.isNaN(Date.parse(endsAt))) throw bad('Data/hora de término inválida.');
    if (startsAt && endsAt && Date.parse(endsAt) < Date.parse(startsAt)) {
      throw bad('O término deve ser depois do início.');
    }
    return {
      title: clean(pick('title')),
      startsAt,
      endsAt,
      projectId: emptyToNull(pick('projectId')),
      clientId: emptyToNull(pick('clientId')),
      notes: pick('notes') !== undefined ? pick('notes') : null,
    };
  }

  app.get('/api/events', wrap(async (req, res) => {
    const conditions = [];
    const params = [];
    if (req.query.projectId) {
      await requireProjectAccess(req, req.query.projectId);
      params.push(req.query.projectId);
      conditions.push(`e.project_id = $${params.length}`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await q(
      `SELECT e.*, p.title AS project_title FROM events e LEFT JOIN projects p ON p.id = e.project_id
         ${where} ORDER BY e.starts_at ASC`, params);
    const visible = [];
    for (const row of rows) if (await eventVisible(req.user, row)) visible.push(row);
    res.json({ events: visible.map(eventOut) });
  }));

  app.post('/api/events', requireRole('proprietario', 'funcionario'), wrap(async (req, res) => {
    const f = eventFields(req.body || {});
    if (!f.title) throw bad('Informe o título do compromisso.');
    if (!f.startsAt) throw bad('Informe a data/hora de início.');
    if (f.projectId) await requireProjectAccess(req, f.projectId);
    const id = crypto.randomUUID();
    const now = nowIso();
    await q(`INSERT INTO events (id, title, starts_at, ends_at, project_id, client_id, notes,
               created_by, created_at, updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$9)`,
      [id, f.title, f.startsAt, f.endsAt, f.projectId, f.clientId, f.notes, req.user.id, now]);
    if (f.projectId) await recordHistory(f.projectId, req.user.id, 'evento_criado', 'event', id, `Compromisso "${f.title}" agendado.`);
    const { rows } = await q('SELECT * FROM events WHERE id = $1', [id]);
    res.status(201).json({ event: eventOut(rows[0]) });
  }));

  async function loadVisibleEvent(req) {
    const { rows } = await q('SELECT * FROM events WHERE id = $1', [req.params.id]);
    if (!rows.length || !(await eventVisible(req.user, rows[0]))) throw notFound('Compromisso não encontrado.');
    return rows[0];
  }

  app.patch('/api/events/:id', requireRole('proprietario', 'funcionario'), wrap(async (req, res) => {
    const current = await loadVisibleEvent(req);
    const f = eventFields(req.body || {}, {
      title: current.title, startsAt: current.starts_at, endsAt: current.ends_at,
      projectId: current.project_id, clientId: current.client_id, notes: current.notes,
    });
    if (!f.title || !f.startsAt) throw bad('Informe título e data/hora de início.');
    if (f.projectId && f.projectId !== current.project_id) await requireProjectAccess(req, f.projectId);
    await q(`UPDATE events SET title=$1, starts_at=$2, ends_at=$3, project_id=$4, client_id=$5,
               notes=$6, updated_at=$7 WHERE id=$8`,
      [f.title, f.startsAt, f.endsAt, f.projectId, f.clientId, f.notes, nowIso(), req.params.id]);
    const { rows } = await q('SELECT * FROM events WHERE id = $1', [req.params.id]);
    res.json({ event: eventOut(rows[0]) });
  }));

  app.delete('/api/events/:id', requireRole('proprietario', 'funcionario'), wrap(async (req, res) => {
    const current = await loadVisibleEvent(req);
    await q('DELETE FROM events WHERE id = $1', [req.params.id]);
    if (current.project_id) {
      await recordHistory(current.project_id, req.user.id, 'evento_removido', 'event', req.params.id,
        `Compromisso "${current.title}" removido da agenda.`);
    }
    res.json({ ok: true });
  }));

  // ---------- Documentos ----------
  async function loadDocument(req, withContent = false) {
    const cols = withContent ? 'd.*' : `d.id, d.project_id, d.name, d.mime_type, d.size_bytes,
      d.category, d.is_approved_delivery, d.uploaded_by, d.created_at, d.updated_at`;
    const { rows } = await q(
      `SELECT ${cols}, u.name AS uploaded_by_name FROM documents d
         LEFT JOIN users u ON u.id = d.uploaded_by WHERE d.id = $1`, [req.params.id]);
    if (!rows.length) throw notFound('Documento não encontrado.');
    const project = await getProjectRow(rows[0].project_id);
    if (!canAccessProject(req.user, project)) throw notFound('Documento não encontrado.');
    return rows[0];
  }

  app.get('/api/documents', wrap(async (req, res) => {
    const conditions = [];
    const params = [];
    if (req.query.projectId) {
      await requireProjectAccess(req, req.query.projectId);
      params.push(req.query.projectId);
      conditions.push(`d.project_id = $${params.length}`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await q(
      `SELECT d.id, d.project_id, d.name, d.mime_type, d.size_bytes, d.category,
              d.is_approved_delivery, d.uploaded_by, d.created_at, d.updated_at,
              u.name AS uploaded_by_name
         FROM documents d LEFT JOIN users u ON u.id = d.uploaded_by
         ${where} ORDER BY d.created_at DESC`, params);
    const visible = [];
    for (const row of rows) {
      const project = await getProjectRow(row.project_id);
      if (canAccessProject(req.user, project)) visible.push(row);
    }
    res.json({ documents: visible.map(documentOut) });
  }));

  app.post('/api/documents', wrap(async (req, res) => {
    const { projectId, name, mimeType, contentBase64, category } = req.body || {};
    await requireProjectAccess(req, projectId);
    if (!clean(name)) throw bad('Informe o nome do documento.');
    if (!mimeType || !ALLOWED_MIME_TYPES.has(String(mimeType).toLowerCase())) {
      throw bad('Tipo de arquivo não permitido. Envie PDF, imagem, documento do Office ou ZIP.');
    }
    if (!contentBase64 || typeof contentBase64 !== 'string') throw bad('Envie o conteúdo do arquivo.');
    const base64 = contentBase64.includes(',') && contentBase64.startsWith('data:')
      ? contentBase64.slice(contentBase64.indexOf(',') + 1) : contentBase64;
    let content;
    try { content = Buffer.from(base64, 'base64'); } catch { throw bad('Conteúdo do arquivo inválido.'); }
    if (!content.length) throw bad('O arquivo está vazio.');
    if (content.length > MAX_DOCUMENT_BYTES) {
      throw new HttpError(413, 'Arquivo maior que o limite de 5 MB.');
    }
    // Marcar entrega aprovada é só da equipe; cliente sempre envia como não aprovada.
    const isApprovedDelivery = isStaff(req.user) && req.body.isApprovedDelivery === true;
    const id = crypto.randomUUID();
    const now = nowIso();
    await q(`INSERT INTO documents (id, project_id, name, mime_type, size_bytes, content, category,
               is_approved_delivery, uploaded_by, created_at, updated_at)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$10)`,
      [id, projectId, clean(name), String(mimeType).toLowerCase(), content.length, content,
       emptyToNull(clean(category)), isApprovedDelivery, req.user.id, now]);
    await recordHistory(projectId, req.user.id, 'documento_enviado', 'document', id,
      `Documento "${clean(name)}" enviado${isApprovedDelivery ? ' como entrega aprovada' : ''}.`);
    const doc = await loadDocument({ ...req, params: { id } });
    res.status(201).json({ document: documentOut(doc) });
  }));

  app.get('/api/documents/:id/download', wrap(async (req, res) => {
    const doc = await loadDocument(req, true);
    const content = Buffer.isBuffer(doc.content) ? doc.content : Buffer.from(doc.content);
    const safeName = String(doc.name).replace(/["\r\n]/g, '_');
    res.setHeader('Content-Type', doc.mime_type);
    res.setHeader('Content-Length', content.length);
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    res.send(content);
  }));

  app.patch('/api/documents/:id', requireRole('proprietario', 'funcionario'), wrap(async (req, res) => {
    const doc = await loadDocument(req);
    const isApprovedDelivery = req.body.isApprovedDelivery !== undefined
      ? req.body.isApprovedDelivery === true : doc.is_approved_delivery;
    const category = req.body.category !== undefined ? emptyToNull(clean(req.body.category)) : doc.category;
    await q('UPDATE documents SET is_approved_delivery = $1, category = $2, updated_at = $3 WHERE id = $4',
      [isApprovedDelivery, category, nowIso(), req.params.id]);
    await recordHistory(doc.project_id, req.user.id, 'documento_atualizado', 'document', req.params.id,
      `Documento "${doc.name}" ${isApprovedDelivery ? 'marcado como entrega aprovada' : 'atualizado'}.`);
    res.json({ document: documentOut(await loadDocument(req)) });
  }));

  // ---------- Solicitações de alteração ----------
  app.get('/api/requests', wrap(async (req, res) => {
    const conditions = [];
    const params = [];
    if (req.query.projectId) {
      await requireProjectAccess(req, req.query.projectId);
      params.push(req.query.projectId);
      conditions.push(`r.project_id = $${params.length}`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await q(
      `SELECT r.*, p.title AS project_title, u.name AS created_by_name
         FROM change_requests r LEFT JOIN projects p ON p.id = r.project_id
         LEFT JOIN users u ON u.id = r.created_by ${where} ORDER BY r.created_at DESC`, params);
    const visible = [];
    for (const row of rows) {
      const project = await getProjectRow(row.project_id);
      if (canAccessProject(req.user, project)) visible.push(row);
    }
    res.json({ requests: visible.map(requestOut) });
  }));

  app.post('/api/requests', wrap(async (req, res) => {
    const { projectId } = req.body || {};
    await requireProjectAccess(req, projectId);
    const title = clean(req.body.title);
    const description = clean(req.body.description || req.body.body || req.body.message);
    if (!title && !description) throw bad('Descreva a alteração solicitada.');
    const TIPOS = ['ajuste', 'correcao', 'complemento', 'duvida', 'outro'];
    const URGENCIAS = ['baixa', 'normal', 'alta', 'urgente'];
    const tipo = TIPOS.includes(req.body.tipo || req.body.type) ? (req.body.tipo || req.body.type) : 'ajuste';
    const urgencia = URGENCIAS.includes(req.body.urgencia || req.body.urgency) ? (req.body.urgencia || req.body.urgency) : 'normal';
    const arquivoNome = clean(req.body.arquivoNome || req.body.fileName) || null;
    const arquivoTipo = clean(req.body.arquivoTipo || req.body.mimeType) || null;
    let arquivoDados = typeof req.body.arquivoDados === 'string' ? req.body.arquivoDados
      : (typeof req.body.contentBase64 === 'string' ? req.body.contentBase64 : null);
    if (arquivoDados && arquivoDados.length > 7 * 1024 * 1024) throw bad('Arquivo acima do limite de 5 MB.');
    if (!arquivoNome) arquivoDados = null;
    const id = crypto.randomUUID();
    const now = nowIso();
    await q(`INSERT INTO change_requests (id, project_id, created_by, title, description, tipo, urgencia,
               arquivo_nome, arquivo_tipo, arquivo_dados, status, created_at, updated_at)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'aberta',$11,$11)`,
      [id, projectId, req.user.id, title || null, description || null, tipo, urgencia,
       arquivoNome, arquivoTipo, arquivoDados, now]);
    await recordHistory(projectId, req.user.id, 'solicitacao_criada', 'request', id,
      `Solicitação de alteração criada: "${title || description}".`);
    const { rows } = await q('SELECT * FROM change_requests WHERE id = $1', [id]);
    res.status(201).json({ request: requestOut(rows[0]) });
  }));

  app.get('/api/requests/:id/arquivo', wrap(async (req, res) => {
    const { rows } = await q('SELECT * FROM change_requests WHERE id = $1', [req.params.id]);
    if (!rows.length || !rows[0].arquivo_dados) throw notFound('Arquivo não encontrado.');
    const project = await getProjectRow(rows[0].project_id);
    if (!canAccessProject(req.user, project)) throw notFound('Arquivo não encontrado.');
    const buf = Buffer.from(rows[0].arquivo_dados, 'base64');
    res.setHeader('Content-Type', rows[0].arquivo_tipo || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${String(rows[0].arquivo_nome || 'arquivo').replace(/"/g, '')}"`);
    res.send(buf);
  }));

  app.patch('/api/requests/:id', requireRole('proprietario', 'funcionario'), wrap(async (req, res) => {
    const { rows } = await q('SELECT * FROM change_requests WHERE id = $1', [req.params.id]);
    if (!rows.length) throw notFound('Solicitação não encontrada.');
    const current = rows[0];
    const project = await getProjectRow(current.project_id);
    if (!canAccessProject(req.user, project)) throw notFound('Solicitação não encontrada.');
    const status = req.body.status !== undefined ? req.body.status : current.status;
    if (!REQUEST_STATUSES.includes(status)) throw bad('Status de solicitação inválido.');
    const response = req.body.response !== undefined ? req.body.response : current.response;
    await q(`UPDATE change_requests SET status = $1, response = $2, responded_by = $3, updated_at = $4
              WHERE id = $5`, [status, response, req.user.id, nowIso(), req.params.id]);
    await recordHistory(current.project_id, req.user.id, 'solicitacao_respondida', 'request', req.params.id,
      `Solicitação "${current.title || current.description}" atualizada para ${status}.`);
    const updated = await q('SELECT * FROM change_requests WHERE id = $1', [req.params.id]);
    res.json({ request: requestOut(updated.rows[0]) });
  }));

  // ---------- Aprovações ----------
  app.get('/api/approvals', wrap(async (req, res) => {
    const conditions = [];
    const params = [];
    if (req.query.projectId) {
      await requireProjectAccess(req, req.query.projectId);
      params.push(req.query.projectId);
      conditions.push(`a.project_id = $${params.length}`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await q(
      `SELECT a.*, p.title AS project_title FROM approvals a
         LEFT JOIN projects p ON p.id = a.project_id ${where} ORDER BY a.created_at DESC`, params);
    const visible = [];
    for (const row of rows) {
      const project = await getProjectRow(row.project_id);
      if (canAccessProject(req.user, project)) visible.push(row);
    }
    res.json({ approvals: visible.map(approvalOut) });
  }));

  app.post('/api/approvals', requireRole('proprietario', 'funcionario'), wrap(async (req, res) => {
    const { projectId, title, description } = req.body || {};
    await requireProjectAccess(req, projectId);
    if (!clean(title)) throw bad('Informe o título da aprovação.');
    const id = crypto.randomUUID();
    const now = nowIso();
    await q(`INSERT INTO approvals (id, project_id, title, description, status, requested_by,
               created_at, updated_at) VALUES ($1,$2,$3,$4,'pendente',$5,$6,$6)`,
      [id, projectId, clean(title), description || null, req.user.id, now]);
    await recordHistory(projectId, req.user.id, 'aprovacao_solicitada', 'approval', id,
      `Aprovação solicitada: "${clean(title)}".`);
    const { rows } = await q('SELECT * FROM approvals WHERE id = $1', [id]);
    res.status(201).json({ approval: approvalOut(rows[0]) });
  }));

  app.patch('/api/approvals/:id', requireRole('cliente'), wrap(async (req, res) => {
    const decision = req.body && req.body.decision;
    if (!['aprovada', 'recusada'].includes(decision)) {
      throw bad('Decisão inválida. Use aprovada ou recusada.');
    }
    const { rows } = await q('SELECT * FROM approvals WHERE id = $1', [req.params.id]);
    if (!rows.length) throw notFound('Aprovação não encontrada.');
    const current = rows[0];
    const project = await getProjectRow(current.project_id);
    if (!project || project.client_user_id !== req.user.id) throw notFound('Aprovação não encontrada.');
    if (current.status !== 'pendente') throw new HttpError(409, 'Esta aprovação já foi decidida.');
    await q(`UPDATE approvals SET status = $1, decided_by = $2, decided_at = $3, updated_at = $3
              WHERE id = $4`, [decision, req.user.id, nowIso(), req.params.id]);
    await recordHistory(current.project_id, req.user.id,
      decision === 'aprovada' ? 'aprovacao_aprovada' : 'aprovacao_recusada', 'approval', req.params.id,
      `Aprovação "${current.title}" ${decision} pelo cliente.`);
    const updated = await q('SELECT * FROM approvals WHERE id = $1', [req.params.id]);
    res.json({ approval: approvalOut(updated.rows[0]) });
  }));

  // ---------- Mensagens ----------
  app.get('/api/messages', wrap(async (req, res) => {
    const conditions = [];
    const params = [];
    if (req.query.projectId) {
      await requireProjectAccess(req, req.query.projectId);
      params.push(req.query.projectId);
      conditions.push(`m.project_id = $${params.length}`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await q(
      `SELECT m.*, u.name AS author_name, u.role AS author_role FROM messages m
         LEFT JOIN users u ON u.id = m.author_id ${where} ORDER BY m.created_at ASC`, params);
    const visible = [];
    for (const row of rows) {
      const project = await getProjectRow(row.project_id);
      if (canAccessProject(req.user, project)) visible.push(row);
    }
    res.json({ messages: visible.map(messageOut) });
  }));

  app.post('/api/messages', wrap(async (req, res) => {
    const { projectId, body } = req.body || {};
    await requireProjectAccess(req, projectId);
    if (!clean(body)) throw bad('Informe o texto da mensagem.');
    const id = crypto.randomUUID();
    await q('INSERT INTO messages (id, project_id, author_id, body, created_at) VALUES ($1,$2,$3,$4,$5)',
      [id, projectId, req.user.id, clean(body), nowIso()]);
    await recordHistory(projectId, req.user.id, 'mensagem_enviada', 'message', id, 'Nova mensagem no projeto.');
    const { rows } = await q(
      `SELECT m.*, u.name AS author_name, u.role AS author_role FROM messages m
         LEFT JOIN users u ON u.id = m.author_id WHERE m.id = $1`, [id]);
    res.status(201).json({ message: messageOut(rows[0]) });
  }));

  // ---------- Histórico ----------
  app.get('/api/history', wrap(async (req, res) => {
    const conditions = [];
    const params = [];
    if (req.query.projectId) {
      await requireProjectAccess(req, req.query.projectId);
      params.push(req.query.projectId);
      conditions.push(`h.project_id = $${params.length}`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await q(
      `SELECT h.*, u.name AS actor_name FROM history h LEFT JOIN users u ON u.id = h.actor_id
         ${where} ORDER BY h.created_at DESC LIMIT 500`, params);
    const visible = [];
    for (const row of rows) {
      if (!row.project_id) {
        if (req.user.role === 'proprietario') visible.push(row);
        continue;
      }
      const project = await getProjectRow(row.project_id);
      if (canAccessProject(req.user, project)) visible.push(row);
    }
    res.json({ history: visible.map(historyOut) });
  }));

  // ---------- Cálculos (só equipe) ----------
  app.post('/api/calculations', requireRole('proprietario', 'funcionario'), wrap(async (req, res) => {
    const { projectId } = req.body || {};
    if (projectId) await requireProjectAccess(req, projectId);
    const area = Number(req.body.area);
    const pricePerM2 = Number(req.body.pricePerM2);
    const bdiPercent = req.body.bdiPercent === undefined ? 0 : Number(req.body.bdiPercent);
    const marginPercent = req.body.marginPercent === undefined ? 0 : Number(req.body.marginPercent);
    if (!Number.isFinite(area) || area <= 0) throw bad('Informe uma área maior que zero.');
    if (!Number.isFinite(pricePerM2) || pricePerM2 < 0) throw bad('Informe o preço por m².');
    if (!Number.isFinite(bdiPercent) || bdiPercent < 0) throw bad('Informe um BDI válido.');
    if (!Number.isFinite(marginPercent) || marginPercent < 0) throw bad('Informe uma margem válida.');

    const base = round2(area * pricePerM2);
    const bdiValue = round2(base * (bdiPercent / 100));
    const subtotal = round2(base + bdiValue);
    const marginValue = round2(subtotal * (marginPercent / 100));
    const total = round2(subtotal + marginValue);

    const id = crypto.randomUUID();
    await q(`INSERT INTO calculations (id, project_id, created_by, area, price_per_m2, bdi_percent,
               margin_percent, base, bdi_value, subtotal, margin_value, total, created_at)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [id, projectId || null, req.user.id, area, pricePerM2, bdiPercent, marginPercent,
       base, bdiValue, subtotal, marginValue, total, nowIso()]);
    if (projectId) {
      await recordHistory(projectId, req.user.id, 'calculo_criado', 'calculation', id,
        `Estimativa calculada: total de R$ ${total.toFixed(2)}.`);
    }
    const { rows } = await q('SELECT * FROM calculations WHERE id = $1', [id]);
    res.status(201).json({
      ...calculationOut(rows[0]),
      calculation: calculationOut(rows[0]),
    });
  }));

  app.get('/api/calculations', requireRole('proprietario', 'funcionario'), wrap(async (req, res) => {
    const conditions = [];
    const params = [];
    if (req.query.projectId) {
      await requireProjectAccess(req, req.query.projectId);
      params.push(req.query.projectId);
      conditions.push(`project_id = $${params.length}`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await q(`SELECT * FROM calculations ${where} ORDER BY created_at DESC`, params);
    const visible = [];
    for (const row of rows) {
      if (req.user.role === 'proprietario' || row.created_by === req.user.id) { visible.push(row); continue; }
      if (row.project_id) {
        const project = await getProjectRow(row.project_id);
        if (canAccessProject(req.user, project)) visible.push(row);
      }
    }
    res.json({ calculations: visible.map(calculationOut) });
  }));

  // ---------- Relatórios (só proprietário) ----------
  app.get('/api/reports', requireRole('proprietario'), wrap(async (req, res) => {
    const projects = await listProjects(req.user);
    const t = today();
    const in14 = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    const projectsByStatus = {};
    for (const s of PROJECT_STATUSES) projectsByStatus[s] = 0;
    for (const p of projects) projectsByStatus[p.status] = (projectsByStatus[p.status] || 0) + 1;

    const active = projects.filter((p) => p.status !== 'entregue');
    const upcomingDeadlines = active.filter((p) => p.delivery_forecast && p.delivery_forecast >= t && p.delivery_forecast <= in14);
    const overdueDeadlines = active.filter((p) => p.delivery_forecast && p.delivery_forecast < t);

    const crm = await q('SELECT stage, COUNT(*) AS total FROM crm_clients GROUP BY stage');
    const crmFunnel = {};
    for (const s of CRM_STAGES) crmFunnel[s] = 0;
    for (const row of crm.rows) crmFunnel[row.stage] = Number(row.total);

    const tasks = await q(
      `SELECT t.*, u.name AS assignee_name, p.title AS project_title FROM tasks t
         LEFT JOIN users u ON u.id = t.assignee_id LEFT JOIN projects p ON p.id = t.project_id
        WHERE t.status != 'concluida' ORDER BY t.due_date ASC NULLS LAST`);
    const tasksByEmployee = {};
    for (const task of tasks.rows) {
      const key = task.assignee_id || 'sem_responsavel';
      if (!tasksByEmployee[key]) {
        tasksByEmployee[key] = {
          assigneeId: task.assignee_id, assigneeName: task.assignee_name || 'Sem responsável',
          open: 0, overdue: 0, tasks: [],
        };
      }
      tasksByEmployee[key].open += 1;
      if (task.due_date && task.due_date < t) tasksByEmployee[key].overdue += 1;
      tasksByEmployee[key].tasks.push(taskOut(task));
    }

    const approvals = await q(
      `SELECT a.*, p.title AS project_title FROM approvals a LEFT JOIN projects p ON p.id = a.project_id
        WHERE a.status = 'pendente' ORDER BY a.created_at ASC`);
    const requests = await q(
      `SELECT r.*, p.title AS project_title FROM change_requests r LEFT JOIN projects p ON p.id = r.project_id
        WHERE r.status IN ('aberta','em_analise') ORDER BY r.created_at ASC`);

    res.json({
      projectsByStatus,
      totalProjects: projects.length,
      upcomingDeadlines: upcomingDeadlines.map(projectOut),
      overdueDeadlines: overdueDeadlines.map(projectOut),
      crmFunnel,
      crmByStage: crmFunnel,
      tasksByEmployee: Object.values(tasksByEmployee),
      openTasks: tasks.rows.map(taskOut),
      overdueTasks: tasks.rows.filter((x) => x.due_date && x.due_date < t).map(taskOut),
      pendingApprovals: approvals.rows.map(approvalOut),
      openRequests: requests.rows.map(requestOut),
    });
  }));

  app.use('/api', (req, res) => res.status(404).json({ error: 'Rota não encontrada.' }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
    if (err && err.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Arquivo maior que o limite permitido (5 MB).' });
    }
    if (err && err instanceof SyntaxError && 'body' in err) {
      return res.status(400).json({ error: 'JSON inválido no corpo da requisição.' });
    }
    console.error(err);
    return res.status(500).json({ error: 'Erro interno do servidor. Tente novamente.' });
  });

  return app;
}

module.exports = { createApp };
