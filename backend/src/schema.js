'use strict';
const { hashPassword } = require('./auth');
const crypto = require('node:crypto');

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS crm_clients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  company TEXT,
  email TEXT,
  phone TEXT,
  source TEXT,
  stage TEXT NOT NULL DEFAULT 'lead',
  tags TEXT NOT NULL DEFAULT '[]',
  next_action TEXT,
  next_action_date TEXT,
  notes TEXT,
  converted_user_id TEXT,
  created_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS crm_notes (
  id TEXT PRIMARY KEY,
  client_id TEXT NOT NULL,
  author_id TEXT,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  client_id TEXT,
  client_user_id TEXT,
  responsible_id TEXT,
  service_type TEXT,
  status TEXT NOT NULL DEFAULT 'em_desenvolvimento',
  summary TEXT,
  details TEXT,
  progress INTEGER NOT NULL DEFAULT 0,
  delivery_forecast TEXT,
  created_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  project_id TEXT,
  assignee_id TEXT,
  title TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'media',
  status TEXT NOT NULL DEFAULT 'pendente',
  due_date TEXT,
  created_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  starts_at TEXT NOT NULL,
  ends_at TEXT,
  project_id TEXT,
  client_id TEXT,
  notes TEXT,
  created_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  content BYTEA NOT NULL,
  category TEXT,
  is_approved_delivery BOOLEAN NOT NULL DEFAULT FALSE,
  uploaded_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS change_requests (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  created_by TEXT,
  title TEXT,
  description TEXT,
  tipo TEXT,
  urgencia TEXT,
  arquivo_nome TEXT,
  arquivo_tipo TEXT,
  arquivo_dados TEXT,
  status TEXT NOT NULL DEFAULT 'aberta',
  response TEXT,
  responded_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS approvals (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'pendente',
  requested_by TEXT,
  decided_by TEXT,
  decided_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  author_id TEXT,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS history (
  id TEXT PRIMARY KEY,
  project_id TEXT,
  actor_id TEXT,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  description TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS calculations (
  id TEXT PRIMARY KEY,
  project_id TEXT,
  created_by TEXT,
  area DOUBLE PRECISION NOT NULL,
  price_per_m2 DOUBLE PRECISION NOT NULL,
  bdi_percent DOUBLE PRECISION NOT NULL DEFAULT 0,
  margin_percent DOUBLE PRECISION NOT NULL DEFAULT 0,
  base DOUBLE PRECISION NOT NULL,
  bdi_value DOUBLE PRECISION NOT NULL,
  subtotal DOUBLE PRECISION NOT NULL,
  margin_value DOUBLE PRECISION NOT NULL,
  total DOUBLE PRECISION NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_crm_clients_stage ON crm_clients(stage);
CREATE INDEX IF NOT EXISTS idx_crm_notes_client ON crm_notes(client_id);
CREATE INDEX IF NOT EXISTS idx_projects_client_user ON projects(client_user_id);
CREATE INDEX IF NOT EXISTS idx_projects_responsible ON projects(responsible_id);
CREATE INDEX IF NOT EXISTS idx_projects_client ON projects(client_id);
CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_assignee ON tasks(assignee_id);
CREATE INDEX IF NOT EXISTS idx_events_project ON events(project_id);
CREATE INDEX IF NOT EXISTS idx_documents_project ON documents(project_id);
CREATE TABLE IF NOT EXISTS site_events (
  id TEXT PRIMARY KEY,
  tipo TEXT NOT NULL,
  pagina TEXT,
  topico TEXT,
  elemento TEXT,
  origem TEXT,
  dispositivo TEXT,
  sessao TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_site_events_created ON site_events(created_at);
CREATE INDEX IF NOT EXISTS idx_requests_project ON change_requests(project_id);
ALTER TABLE change_requests ADD COLUMN IF NOT EXISTS tipo TEXT;
ALTER TABLE change_requests ADD COLUMN IF NOT EXISTS urgencia TEXT;
ALTER TABLE change_requests ADD COLUMN IF NOT EXISTS arquivo_nome TEXT;
ALTER TABLE change_requests ADD COLUMN IF NOT EXISTS arquivo_tipo TEXT;
ALTER TABLE change_requests ADD COLUMN IF NOT EXISTS arquivo_dados TEXT;

CREATE INDEX IF NOT EXISTS idx_approvals_project ON approvals(project_id);
CREATE INDEX IF NOT EXISTS idx_messages_project ON messages(project_id);
CREATE INDEX IF NOT EXISTS idx_history_project ON history(project_id);
CREATE INDEX IF NOT EXISTS idx_calculations_project ON calculations(project_id);
`;

async function initSchema(pool) {
  await pool.query(SCHEMA_SQL);
}

// Cria o proprietário a partir das variáveis de ambiente, apenas se ainda
// não existir nenhum usuário com papel "proprietario".
async function seedOwner(pool, env = process.env) {
  const { rows } = await pool.query(
    "SELECT id FROM users WHERE role = 'proprietario' LIMIT 1"
  );
  if (rows.length > 0) return null;
  const name = env.OWNER_NAME;
  const email = env.OWNER_EMAIL;
  const password = env.OWNER_PASSWORD;
  if (!name || !email || !password) return null;
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  await pool.query(
    `INSERT INTO users (id, name, email, password_hash, role, active, created_at, updated_at)
     VALUES ($1,$2,$3,$4,'proprietario',TRUE,$5,$5)`,
    [id, name, String(email).trim().toLowerCase(), hashPassword(password), now]
  );
  return id;
}

async function initDatabase(pool, env = process.env) {
  await initSchema(pool);
  await seedOwner(pool, env);
}

module.exports = { SCHEMA_SQL, initSchema, seedOwner, initDatabase };

