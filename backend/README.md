# Backend da Área do Cliente — Valis Engenharia

API REST (Node + Express + Postgres) da área do cliente do site da Valis
Engenharia, com três papéis — `proprietario`, `funcionario` e `cliente` — e
CRM de clientes/leads. Em produção usa apenas `express` e `pg`; os testes
rodam com `pg-mem` (Postgres em memória), sem banco externo.

## Como rodar local

Pré-requisitos: Node 18+ e um Postgres acessível (pode ser um projeto Neon
de desenvolvimento).

```bash
cd backend
npm install
cp .env.example .env   # preencha DATABASE_URL e o seed do proprietário
set -a; . ./.env; set +a
npm start              # sobe em http://localhost:3000 (PORT configurável)
```

Na subida, o servidor aplica o schema de forma idempotente
(`CREATE TABLE IF NOT EXISTS` + índices) e cria o proprietário inicial a
partir de `OWNER_NAME`/`OWNER_EMAIL`/`OWNER_PASSWORD`, **apenas se ainda não
existir nenhum proprietário**. Depois do primeiro login, a variável
`OWNER_PASSWORD` pode ser removida do ambiente.

Verificação rápida: `GET http://localhost:3000/api/health` → `{"ok":true}`.

## Testes

```bash
npm test
```

Usa `node:test` + `pg-mem`, sem rede externa: login/logout, isolamento entre
clientes e funcionários, CRM completo (criar → etapa → nota → converter com
login), round-trip projeto → tarefa → documento → solicitação → aprovação →
mensagem → histórico, cálculo e relatórios.

## Variáveis de ambiente

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `DATABASE_URL` | sim | URL do Postgres (Neon), ex. `postgresql://usuario:senha@host/banco?sslmode=require` |
| `PORT` | não | Porta do servidor (padrão `3000`; no Render é automática) |
| `ALLOWED_ORIGINS` | não | Origens do CORS separadas por vírgula. Padrão: `https://lbdantas-creator.github.io,http://localhost:5500,http://127.0.0.1:5500` |
| `OWNER_NAME` | seed | Nome do proprietário inicial |
| `OWNER_EMAIL` | seed | E-mail de login do proprietário inicial |
| `OWNER_PASSWORD` | seed | Senha inicial do proprietário (remover após o primeiro login) |
| `SESSION_DAYS` | não | Validade da sessão em dias (padrão `7`) |

Nenhum segredo fica no código: senhas são guardadas com `scrypt` + salt e as
sessões são tokens opacos dos quais só o hash SHA-256 vai para o banco.

## Deploy (Render + Neon novo)

1. **Neon**: crie um projeto **novo** (separado de qualquer outro banco),
   copie a connection string (`DATABASE_URL`) do painel.
2. **Render**: crie um **Web Service** apontando para este repositório com:
   - Root Directory: `backend`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Variáveis de ambiente: `DATABASE_URL` (do Neon novo),
     `ALLOWED_ORIGINS` (inclua a origem onde o site está publicado),
     `OWNER_NAME`, `OWNER_EMAIL` e `OWNER_PASSWORD` para o seed inicial.
3. Faça o deploy e confira `https://<seu-servico>.onrender.com/api/health`.
4. Faça login com o proprietário do seed, cadastre funcionários/clientes e
   depois remova `OWNER_PASSWORD` das variáveis do Render.

> No plano gratuito do Render o serviço "dorme" após um tempo sem uso e a
> primeira requisição pode demorar alguns segundos.

## Apontar o frontend para a API

No frontend da área do cliente, edite `area-cliente/config.js` e troque a
URL local pela URL pública do Render, mantendo o sufixo `/api`:

```js
window.VALIS_API_BASE = 'https://<seu-servico>.onrender.com/api';
```

Garanta que a origem do site publicado esteja em `ALLOWED_ORIGINS` no
Render, senão o navegador bloqueia as chamadas (CORS).

## API (base `/api`)

Autenticação por `Authorization: Bearer <token>` em todas as rotas, exceto
`GET /health` e `POST /auth/login`. Erros retornam `{ "error": "mensagem" }`.

- `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`
- `GET /dashboard` — agregados e listas conforme o papel
- Usuários (só proprietário): `GET/POST /users`, `PATCH /users/:id`,
  `POST /users/:id/reset-password`
- CRM: `GET/POST /crm/clients` (`?q=`, `?stage=`), `GET/PATCH /crm/clients/:id`,
  `POST /crm/clients/:id/notes`, `POST /crm/clients/:id/convert`
  (funcionário só lê clientes dos projetos atribuídos a ele; cliente não acessa)
- Projetos: `GET/POST /projects`, `GET/PATCH /projects/:id`
  (cliente só os próprios; funcionário só os atribuídos e só atualiza
  status/progresso/resumo)
- Tarefas: `GET/POST /tasks`, `PATCH /tasks/:id`
- Agenda: `GET/POST /events`, `PATCH/DELETE /events/:id`
- Documentos: `GET /documents?projectId=`, `POST /documents` (base64, até
  5 MB; PDF, imagens, Office e ZIP), `GET /documents/:id/download`,
  `PATCH /documents/:id` (marcar entrega aprovada é só da equipe)
- Solicitações: `GET/POST /requests`, `PATCH /requests/:id` (só equipe responde)
- Aprovações: `GET/POST /approvals`, `PATCH /approvals/:id` (só o cliente dono decide)
- Mensagens: `GET /messages?projectId=`, `POST /messages`
- Histórico: `GET /history?projectId=`
- Cálculos (só equipe): `POST /calculations`, `GET /calculations?projectId=`
- Relatórios (só proprietário): `GET /reports`

## Estrutura

```
backend/
  package.json
  .env.example
  src/
    server.js   # sobe o servidor (schema + seed + listen)
    app.js      # createApp({ pool }) — rotas, papéis e validações
    db.js       # pool do Postgres a partir de DATABASE_URL
    schema.js   # schema idempotente + seed do proprietário
    auth.js     # scrypt (senhas) e tokens de sessão (hash SHA-256)
  test/
    api.test.js # testes com node:test + pg-mem
```
