'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { newDb } = require('pg-mem');
const { createApp } = require('../src/app');
const { initDatabase } = require('../src/schema');

let server;
let base;
let pool;

const state = {};

async function req(method, path, { token, body } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* download binário */ }
  return { status: res.status, json, text, headers: res.headers };
}

before(async () => {
  const db = newDb();
  const pg = db.adapters.createPg();
  pool = new pg.Pool();
  await initDatabase(pool, {
    OWNER_NAME: 'Proprietária Teste',
    OWNER_EMAIL: 'dona@valis.test',
    OWNER_PASSWORD: 'senha-dona-123',
  });
  const app = createApp({ pool, env: {} });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await pool.end();
});

test('health responde ok', async () => {
  const r = await req('GET', '/health');
  assert.equal(r.status, 200);
  assert.deepEqual(r.json, { ok: true });
});

test('login errado é recusado e login certo devolve token e usuário sem hash', async () => {
  const wrong = await req('POST', '/auth/login', { body: { email: 'dona@valis.test', password: 'errada' } });
  assert.equal(wrong.status, 401);
  assert.ok(wrong.json.error);

  const ok = await req('POST', '/auth/login', { body: { email: 'dona@valis.test', password: 'senha-dona-123' } });
  assert.equal(ok.status, 200);
  assert.ok(ok.json.token);
  assert.equal(ok.json.user.role, 'proprietario');
  assert.equal(ok.json.user.password_hash, undefined);
  assert.equal(ok.json.user.passwordHash, undefined);
  state.ownerToken = ok.json.token;
  state.ownerId = ok.json.user.id;
});

test('auth/me devolve o usuário e sem token é 401', async () => {
  const me = await req('GET', '/auth/me', { token: state.ownerToken });
  assert.equal(me.status, 200);
  assert.equal(me.json.user.email, 'dona@valis.test');
  const anon = await req('GET', '/auth/me');
  assert.equal(anon.status, 401);
});

test('proprietário cadastra funcionário e clientes', async () => {
  const func = await req('POST', '/users', {
    token: state.ownerToken,
    body: { name: 'Funcionário Um', email: 'func@valis.test', password: 'senha-func-123', role: 'funcionario' },
  });
  assert.equal(func.status, 201);
  state.funcId = func.json.user.id;

  const func2 = await req('POST', '/users', {
    token: state.ownerToken,
    body: { name: 'Funcionária Dois', email: 'func2@valis.test', password: 'senha-func-123', role: 'funcionario' },
  });
  state.func2Id = func2.json.user.id;

  const cli = await req('POST', '/users', {
    token: state.ownerToken,
    body: { name: 'Cliente Um', email: 'cliente1@valis.test', password: 'senha-cli-123', role: 'cliente' },
  });
  assert.equal(cli.status, 201);
  state.client1Id = cli.json.user.id;

  const cli2 = await req('POST', '/users', {
    token: state.ownerToken,
    body: { name: 'Cliente Dois', email: 'cliente2@valis.test', password: 'senha-cli-123', role: 'cliente' },
  });
  state.client2Id = cli2.json.user.id;

  const login = async (email, password) =>
    (await req('POST', '/auth/login', { body: { email, password } })).json.token;
  state.funcToken = await login('func@valis.test', 'senha-func-123');
  state.func2Token = await login('func2@valis.test', 'senha-func-123');
  state.client1Token = await login('cliente1@valis.test', 'senha-cli-123');
  state.client2Token = await login('cliente2@valis.test', 'senha-cli-123');
  assert.ok(state.funcToken && state.client1Token);
});

test('funcionário NÃO cadastra usuário (403) e cliente não acessa CRM nem usuários', async () => {
  const r = await req('POST', '/users', {
    token: state.funcToken,
    body: { name: 'Invasor', email: 'invasor@valis.test', password: 'senha-123456', role: 'cliente' },
  });
  assert.equal(r.status, 403);

  const list = await req('GET', '/users', { token: state.funcToken });
  assert.equal(list.status, 403);

  const crm = await req('GET', '/crm/clients', { token: state.client1Token });
  assert.equal(crm.status, 403);
});

test('CRM: criar -> mudar etapa -> nota -> converter em cliente com login funcionando', async () => {
  const created = await req('POST', '/crm/clients', {
    token: state.ownerToken,
    body: {
      name: 'Lead Convertido', company: 'Empresa Lead', email: 'lead@empresa.test',
      phone: '74999990000', source: 'instagram', stage: 'lead', tags: ['ppci'],
      nextAction: 'Ligar', nextActionDate: '2027-01-10',
    },
  });
  assert.equal(created.status, 201);
  assert.equal(created.json.client.stage, 'lead');
  assert.deepEqual(created.json.client.tags, ['ppci']);
  state.crmClientId = created.json.client.id;

  const search = await req('GET', '/crm/clients?q=lead%20convertido', { token: state.ownerToken });
  assert.equal(search.json.clients.length, 1);
  const byStage = await req('GET', '/crm/clients?stage=proposta', { token: state.ownerToken });
  assert.equal(byStage.json.clients.length, 0);

  const patched = await req('PATCH', `/crm/clients/${state.crmClientId}`, {
    token: state.ownerToken, body: { stage: 'proposta' },
  });
  assert.equal(patched.status, 200);
  assert.equal(patched.json.client.stage, 'proposta');

  const note = await req('POST', `/crm/clients/${state.crmClientId}/notes`, {
    token: state.ownerToken, body: { body: 'Cliente pediu proposta revisada.' },
  });
  assert.equal(note.status, 201);

  const detail = await req('GET', `/crm/clients/${state.crmClientId}`, { token: state.ownerToken });
  assert.equal(detail.json.client.notesList.length, 1);
  assert.match(detail.json.client.notesList[0].body, /proposta revisada/);

  const converted = await req('POST', `/crm/clients/${state.crmClientId}/convert`, {
    token: state.ownerToken,
    body: { email: 'lead@empresa.test', password: 'senha-lead-123' },
  });
  assert.equal(converted.status, 201);
  assert.equal(converted.json.user.role, 'cliente');
  assert.equal(converted.json.client.stage, 'cliente');
  assert.equal(converted.json.client.convertedUserId, converted.json.user.id);
  state.convertedUserId = converted.json.user.id;

  const login = await req('POST', '/auth/login', {
    body: { email: 'lead@empresa.test', password: 'senha-lead-123' },
  });
  assert.equal(login.status, 200);
  assert.equal(login.json.user.role, 'cliente');
});

test('projetos: cliente não vê projeto alheio e funcionário não vê projeto não atribuído', async () => {
  const p1 = await req('POST', '/projects', {
    token: state.ownerToken,
    body: {
      title: 'PPCI Shopping', clientId: state.crmClientId, clientUserId: state.client1Id,
      responsibleId: state.funcId, serviceType: 'PPCI', status: 'em_desenvolvimento',
      summary: 'Projeto do cliente 1', progress: 40, deliveryForecast: '2027-02-01',
    },
  });
  assert.equal(p1.status, 201);
  state.project1Id = p1.json.project.id;

  const p2 = await req('POST', '/projects', {
    token: state.ownerToken,
    body: {
      title: 'Arquitetura Cliente 2', clientUserId: state.client2Id,
      responsibleId: state.func2Id, serviceType: 'Arquitetura', progress: 10,
    },
  });
  assert.equal(p2.status, 201);
  state.project2Id = p2.json.project.id;

  // Cliente 1: lista só o dele, detalhe do alheio é 404
  const cliList = await req('GET', '/projects', { token: state.client1Token });
  assert.deepEqual(cliList.json.projects.map((p) => p.id), [state.project1Id]);
  const cliDetailOther = await req('GET', `/projects/${state.project2Id}`, { token: state.client1Token });
  assert.ok([403, 404].includes(cliDetailOther.status));

  // Funcionário 1: só o atribuído a ele
  const funcList = await req('GET', '/projects', { token: state.funcToken });
  assert.deepEqual(funcList.json.projects.map((p) => p.id), [state.project1Id]);
  const funcDetailOther = await req('GET', `/projects/${state.project2Id}`, { token: state.funcToken });
  assert.ok([403, 404].includes(funcDetailOther.status));

  // Proprietário vê todos
  const ownerList = await req('GET', '/projects', { token: state.ownerToken });
  assert.equal(ownerList.json.projects.length, 2);

  // Cliente não cria nem edita projeto
  const cliCreate = await req('POST', '/projects', { token: state.client1Token, body: { title: 'X' } });
  assert.equal(cliCreate.status, 403);
  const cliPatch = await req('PATCH', `/projects/${state.project1Id}`, {
    token: state.client1Token, body: { progress: 99 },
  });
  assert.equal(cliPatch.status, 403);

  // Funcionário atualiza status/progresso/resumo do seu projeto, mas não o título
  const funcPatch = await req('PATCH', `/projects/${state.project1Id}`, {
    token: state.funcToken,
    body: { progress: 55, status: 'em_revisao', title: 'Título adulterado' },
  });
  assert.equal(funcPatch.status, 200);
  assert.equal(funcPatch.json.project.progress, 55);
  assert.equal(funcPatch.json.project.title, 'PPCI Shopping');
});

test('funcionário só lê CRM dos projetos atribuídos a ele', async () => {
  const list = await req('GET', '/crm/clients', { token: state.funcToken });
  assert.equal(list.status, 200);
  assert.deepEqual(list.json.clients.map((c) => c.id), [state.crmClientId]);

  const list2 = await req('GET', '/crm/clients', { token: state.func2Token });
  assert.equal(list2.json.clients.length, 0);

  const write = await req('POST', '/crm/clients', {
    token: state.funcToken, body: { name: 'Lead do funcionário' },
  });
  assert.equal(write.status, 403);
});

test('round-trip: tarefa -> documento -> solicitação -> resposta -> aprovação -> mensagem -> histórico', async () => {
  // Tarefa
  const task = await req('POST', '/tasks', {
    token: state.funcToken,
    body: {
      projectId: state.project1Id, assigneeId: state.funcId,
      title: 'Revisar planta', priority: 'alta', status: 'pendente', dueDate: '2027-01-20',
    },
  });
  assert.equal(task.status, 201);
  state.taskId = task.json.task.id;

  const taskPatch = await req('PATCH', `/tasks/${state.taskId}`, {
    token: state.funcToken, body: { status: 'em_andamento' },
  });
  assert.equal(taskPatch.json.task.status, 'em_andamento');

  const cliTasksOther = await req('GET', `/tasks?projectId=${state.project2Id}`, { token: state.client1Token });
  assert.ok([403, 404].includes(cliTasksOther.status));

  // Documento: cliente envia para o próprio projeto (não pode marcar entrega aprovada)
  const content = Buffer.from('%PDF-1.4 conteudo de teste');
  const doc = await req('POST', '/documents', {
    token: state.client1Token,
    body: {
      projectId: state.project1Id, name: 'planta.pdf', mimeType: 'application/pdf',
      contentBase64: content.toString('base64'), category: 'planta', isApprovedDelivery: true,
    },
  });
  assert.equal(doc.status, 201);
  assert.equal(doc.json.document.isApprovedDelivery, false);
  state.documentId = doc.json.document.id;

  // Tipo não permitido é recusado
  const badDoc = await req('POST', '/documents', {
    token: state.client1Token,
    body: {
      projectId: state.project1Id, name: 'virus.exe', mimeType: 'application/x-msdownload',
      contentBase64: content.toString('base64'),
    },
  });
  assert.equal(badDoc.status, 400);

  // Download pelo dono do projeto e pela equipe; outro cliente não baixa
  const download = await req('GET', `/documents/${state.documentId}/download`, { token: state.client1Token });
  assert.equal(download.status, 200);
  assert.equal(download.text, content.toString());
  const downloadOther = await req('GET', `/documents/${state.documentId}/download`, { token: state.client2Token });
  assert.ok([403, 404].includes(downloadOther.status));

  // Equipe marca entrega aprovada; cliente não pode
  const cliMark = await req('PATCH', `/documents/${state.documentId}`, {
    token: state.client1Token, body: { isApprovedDelivery: true },
  });
  assert.equal(cliMark.status, 403);
  const staffMark = await req('PATCH', `/documents/${state.documentId}`, {
    token: state.funcToken, body: { isApprovedDelivery: true },
  });
  assert.equal(staffMark.status, 200);
  assert.equal(staffMark.json.document.isApprovedDelivery, true);

  // Solicitação do cliente e resposta da equipe
  const request = await req('POST', '/requests', {
    token: state.client1Token,
    body: { projectId: state.project1Id, title: 'Mudar saída de emergência', description: 'Mover 2m para a esquerda.' },
  });
  assert.equal(request.status, 201);
  assert.equal(request.json.request.status, 'aberta');
  state.requestId = request.json.request.id;

  const cliRespond = await req('PATCH', `/requests/${state.requestId}`, {
    token: state.client1Token, body: { status: 'aprovada' },
  });
  assert.equal(cliRespond.status, 403);

  const staffRespond = await req('PATCH', `/requests/${state.requestId}`, {
    token: state.funcToken, body: { status: 'aprovada', response: 'Ajuste viável, faremos.' },
  });
  assert.equal(staffRespond.status, 200);
  assert.equal(staffRespond.json.request.status, 'aprovada');
  assert.match(staffRespond.json.request.response, /viável/);

  // Aprovação pedida pela equipe e aprovada pelo cliente dono
  const approval = await req('POST', '/approvals', {
    token: state.funcToken,
    body: { projectId: state.project1Id, title: 'Aprovar layout final', description: 'Versão 3 do layout.' },
  });
  assert.equal(approval.status, 201);
  assert.equal(approval.json.approval.status, 'pendente');
  state.approvalId = approval.json.approval.id;

  const staffDecide = await req('PATCH', `/approvals/${state.approvalId}`, {
    token: state.funcToken, body: { decision: 'aprovada' },
  });
  assert.equal(staffDecide.status, 403);

  const otherClientDecide = await req('PATCH', `/approvals/${state.approvalId}`, {
    token: state.client2Token, body: { decision: 'aprovada' },
  });
  assert.ok([403, 404].includes(otherClientDecide.status));

  const decide = await req('PATCH', `/approvals/${state.approvalId}`, {
    token: state.client1Token, body: { decision: 'aprovada' },
  });
  assert.equal(decide.status, 200);
  assert.equal(decide.json.approval.status, 'aprovada');
  assert.equal(decide.json.approval.decidedBy, state.client1Id);
  assert.ok(decide.json.approval.decidedAt);

  // Mensagens dos participantes
  const msg = await req('POST', '/messages', {
    token: state.client1Token, body: { projectId: state.project1Id, body: 'Obrigado pelo retorno!' },
  });
  assert.equal(msg.status, 201);
  const msgOther = await req('POST', '/messages', {
    token: state.client2Token, body: { projectId: state.project1Id, body: 'Intruso' },
  });
  assert.ok([403, 404].includes(msgOther.status));
  const messages = await req('GET', `/messages?projectId=${state.project1Id}`, { token: state.funcToken });
  assert.equal(messages.json.messages.length, 1);

  // Agenda: equipe cria, cliente vê o evento do projeto dele
  const event = await req('POST', '/events', {
    token: state.funcToken,
    body: {
      title: 'Reunião de alinhamento', startsAt: '2027-01-15T14:00:00.000Z',
      endsAt: '2027-01-15T15:00:00.000Z', projectId: state.project1Id,
    },
  });
  assert.equal(event.status, 201);
  const cliEvents = await req('GET', '/events', { token: state.client1Token });
  assert.equal(cliEvents.json.events.length, 1);
  const cli2Events = await req('GET', '/events', { token: state.client2Token });
  assert.equal(cli2Events.json.events.length, 0);

  // Histórico contém os eventos do round-trip
  const history = await req('GET', `/history?projectId=${state.project1Id}`, { token: state.client1Token });
  assert.equal(history.status, 200);
  const actions = history.json.history.map((h) => h.action);
  for (const expected of [
    'projeto_criado', 'tarefa_criada', 'documento_enviado', 'solicitacao_criada',
    'solicitacao_respondida', 'aprovacao_solicitada', 'aprovacao_aprovada', 'mensagem_enviada',
  ]) {
    assert.ok(actions.includes(expected), `histórico deveria conter ${expected}; contém: ${actions.join(', ')}`);
  }
  assert.ok(history.json.history.every((h) => h.createdAt && h.actorId));
});

test('dashboard por papel', async () => {
  const owner = await req('GET', '/dashboard', { token: state.ownerToken });
  assert.equal(owner.status, 200);
  assert.equal(owner.json.summary.totalProjects, 2);
  assert.ok(owner.json.projectsByStatus);
  assert.ok(Array.isArray(owner.json.recentProjects));
  assert.ok(Array.isArray(owner.json.pendencias));

  const cli = await req('GET', '/dashboard', { token: state.client1Token });
  assert.equal(cli.status, 200);
  assert.equal(cli.json.mainProject.id, state.project1Id);
  assert.ok(cli.json.latestDocuments.length >= 1);
  assert.ok(cli.json.latestRequests.length >= 1);
  assert.ok(Array.isArray(cli.json.approvalsAwaiting));
});

test('cálculo confere a conta e é só da equipe', async () => {
  const calc = await req('POST', '/calculations', {
    token: state.funcToken,
    body: { projectId: state.project1Id, area: 100, pricePerM2: 50, bdiPercent: 20, marginPercent: 10 },
  });
  assert.equal(calc.status, 201);
  assert.equal(calc.json.base, 5000);
  assert.equal(calc.json.bdiValue, 1000);
  assert.equal(calc.json.subtotal, 6000);
  assert.equal(calc.json.marginValue, 600);
  assert.equal(calc.json.total, 6600);
  assert.equal(calc.json.estimate, true);

  const list = await req('GET', `/calculations?projectId=${state.project1Id}`, { token: state.ownerToken });
  assert.equal(list.json.calculations.length, 1);

  const cliCalc = await req('POST', '/calculations', {
    token: state.client1Token, body: { area: 10, pricePerM2: 10 },
  });
  assert.equal(cliCalc.status, 403);
  const cliList = await req('GET', '/calculations', { token: state.client1Token });
  assert.equal(cliList.status, 403);
});

test('relatórios só do proprietário', async () => {
  const owner = await req('GET', '/reports', { token: state.ownerToken });
  assert.equal(owner.status, 200);
  assert.equal(owner.json.totalProjects, 2);
  assert.equal(owner.json.crmFunnel.cliente, 1);
  assert.ok(Array.isArray(owner.json.tasksByEmployee));
  assert.ok(Array.isArray(owner.json.pendingApprovals));
  assert.ok(Array.isArray(owner.json.openRequests));

  const func = await req('GET', '/reports', { token: state.funcToken });
  assert.equal(func.status, 403);
  const cli = await req('GET', '/reports', { token: state.client1Token });
  assert.equal(cli.status, 403);
});

test('reset de senha e desativação pelo proprietário', async () => {
  const reset = await req('POST', `/users/${state.client2Id}/reset-password`, {
    token: state.ownerToken, body: { password: 'nova-senha-123' },
  });
  assert.equal(reset.status, 200);
  const oldLogin = await req('POST', '/auth/login', {
    body: { email: 'cliente2@valis.test', password: 'senha-cli-123' },
  });
  assert.equal(oldLogin.status, 401);
  const newLogin = await req('POST', '/auth/login', {
    body: { email: 'cliente2@valis.test', password: 'nova-senha-123' },
  });
  assert.equal(newLogin.status, 200);

  const patch = await req('PATCH', `/users/${state.client2Id}`, {
    token: state.ownerToken, body: { name: 'Cliente Dois Renomeado', active: true },
  });
  assert.equal(patch.json.user.name, 'Cliente Dois Renomeado');
});

test('logout invalida a sessão', async () => {
  const login = await req('POST', '/auth/login', {
    body: { email: 'func@valis.test', password: 'senha-func-123' },
  });
  const token = login.json.token;
  const me = await req('GET', '/auth/me', { token });
  assert.equal(me.status, 200);
  const out = await req('POST', '/auth/logout', { token });
  assert.equal(out.status, 200);
  const meAfter = await req('GET', '/auth/me', { token });
  assert.equal(meAfter.status, 401);
});
