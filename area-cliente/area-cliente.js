'use strict';
/* Área do Cliente — Valis Engenharia
   HTML/CSS/JS puro. Toda a comunicação é com a API definida em config.js.
   Dados vindos da API são sempre renderizados como texto (textContent). */

var API_BASE = (window.VALIS_API_BASE || 'http://localhost:3000/api').replace(/\/+$/, '');
var WHATSAPP_URL = 'https://wa.me/5574988570957';
var MAX_FILE_BYTES = 5 * 1024 * 1024;

var state = {
  token: sessionStorage.getItem('valis_token') || '',
  user: null,
  view: '',
  projects: [],
  users: [],
  crmClients: [],
  selectedProjectId: sessionStorage.getItem('valis_project') || ''
};

try {
  var savedUser = sessionStorage.getItem('valis_user');
  if (savedUser) state.user = JSON.parse(savedUser);
} catch (e) { state.user = null; }

/* ---------------- Ícones SVG desenhados (dourado) ---------------- */
var ICONS = {
  home: ['M3 10.5 12 3l9 7.5', 'M5 9.5V21h14V9.5', 'M9.5 21v-6h5v6'],
  folder: ['M3 7a2 2 0 0 1 2-2h4l2 2.5h8A2 2 0 0 1 21 9.5V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'],
  doc: ['M6 2.5h8L19 7.5V21a.5.5 0 0 1-.5.5h-12A.5.5 0 0 1 6 21z', 'M14 2.5v5h5', 'M9 13h6', 'M9 17h6'],
  request: ['M12 20h9', 'M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z'],
  check: ['M20 6 9 17l-5-5'],
  checkCircle: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'm8.5 12.2 2.4 2.4 4.6-5'],
  history: ['M3.5 12a8.5 8.5 0 1 1 2.5 6', 'M3.5 12H7M3.5 12l2-3.5', 'M12 7.5V12l3 2'],
  message: ['M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.6A8.5 8.5 0 1 1 21 11.5z'],
  info: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 11v5', 'M12 7.8h.01'],
  logout: ['M9 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3', 'm16 17 5-5-5-5', 'M21 12H9'],
  users: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M22 21v-2a4 4 0 0 0-3-3.9', 'M16 3.1a4 4 0 0 1 0 7.8'],
  tasks: ['m3 6 2 2 4-4', 'M11 6h10', 'm3 12 2 2 4-4', 'M11 12h10', 'm3 18 2 2 4-4', 'M11 18h10'],
  calendar: ['M5 4.5h14a2 2 0 0 1 2 2V20a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 20V6.5a2 2 0 0 1 2-2z', 'M3 9.5h18', 'M8 2.5v4', 'M16 2.5v4'],
  calc: ['M6 2.5h12a1.5 1.5 0 0 1 1.5 1.5v17a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 21V4A1.5 1.5 0 0 1 6 2.5z', 'M8 7h8', 'M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01'],
  chart: ['M4 20.5h17', 'M7 20v-6', 'M12 20V9', 'M17 20v-10'],
  team: ['M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4 21v-1.5A6.5 6.5 0 0 1 17.5 15', 'M19 15.5a5.5 5.5 0 0 1 2 4.3V21', 'M17.5 4.6a4 4 0 0 1 0 6.8'],
  whatsapp: ['M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.6A8.5 8.5 0 1 1 21 11.5z', 'M9 8.8c.3 2.6 3.6 5.9 6.2 6.2l1.1-1.6 2.4 1.2c-.3 1.5-1.6 2.4-3.1 2.2C11 16.2 7.8 13 7.2 8.4 7 6.9 7.9 5.6 9.4 5.3l1.2 2.4z'],
  mail: ['M3 5.5h18v13H3z', 'm3.5 6.5 8.5 6 8.5-6'],
  clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7v5l3.5 2'],
  plus: ['M12 5v14', 'M5 12h14'],
  search: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z', 'm20.5 20.5-4.8-4.8'],
  download: ['M12 3v12', 'm6.5 10.5 5.5 5.5 5.5-5.5', 'M4 21h16'],
  upload: ['M12 15V3', 'm6.5 8 5.5-5.5L17.5 8', 'M4 21h16'],
  x: ['M18 6 6 18', 'm6 6 12 12'],
  menu: ['M4 6.5h16', 'M4 12h16', 'M4 17.5h16'],
  eye: ['M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7S2.5 12 2.5 12z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'],
  eyeOff: ['M4 4l16 16', 'M9.9 5.2A9.6 9.6 0 0 1 12 5c6 0 9.5 7 9.5 7a17 17 0 0 1-3 3.9M6 7.5A16.6 16.6 0 0 0 2.5 12S6 19 12 19c1.2 0 2.3-.3 3.3-.7', 'M9.9 9.9a3 3 0 0 0 4.2 4.2'],
  alert: ['M12 3.5 22 20.5H2z', 'M12 10v4.5', 'M12 17.6h.01'],
  refresh: ['M20.5 12a8.5 8.5 0 1 1-2.5-6', 'M20.5 3.5v5h-5'],
  send: ['m21 3-9.5 9.5', 'M21 3 14 21l-2.5-8.5L3 10z'],
  key: ['M14.5 10.5a4.5 4.5 0 1 0-4.4 5.6L3 21v-4h4v-4h4l1.6-1.6a4.5 4.5 0 0 0 1.9-.9z', 'M16.5 7.5h.01'],
  trash: ['M4 7h16', 'M9 7V4h6v3', 'M6.5 7l1 14h9l1-14', 'M10 11v6M14 11v6'],
  award: ['M12 14.5a6 6 0 1 0 0-12 6 6 0 0 0 0 12z', 'm8.8 13.8-2.3 7.7 5.5-3 5.5 3-2.3-7.7'],
  building: ['M5 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16', 'M16 9h3a2 2 0 0 1 2 2v10', 'M3 21h18', 'M8.5 7h.01M12 7h.01M8.5 11h.01M12 11h.01M8.5 15h.01M12 15h.01']
};

function icon(name) {
  var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  (ICONS[name] || ICONS.info).forEach(function (d) {
    var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
  });
  return svg;
}

/* ---------------- Helpers de DOM (sempre texto, nunca HTML de dado) ---------------- */
function el(tag, className, text) {
  var node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}
function $(id) { return document.getElementById(id); }
function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
function appendAll(parent, children) {
  children.forEach(function (c) { if (c) parent.appendChild(c); });
  return parent;
}
function btn(label, className, iconName, onClick) {
  var b = el('button', 'btn ' + (className || ''));
  b.type = 'button';
  if (iconName) b.appendChild(icon(iconName));
  b.appendChild(el('span', '', label));
  if (onClick) b.addEventListener('click', onClick);
  return b;
}
function linkBtn(label, href, className, iconName) {
  var a = el('a', 'btn ' + (className || ''));
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener';
  if (iconName) a.appendChild(icon(iconName));
  a.appendChild(el('span', '', label));
  return a;
}
function badge(text, kind) { return el('span', 'badge' + (kind ? ' badge-' + kind : ''), text); }

function toast(message, isError) {
  var t = el('div', 'toast' + (isError ? ' toast-error' : ''), message);
  $('toastRoot').appendChild(t);
  setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 5200);
}

function emptyState(iconName, title, message) {
  var box = el('div', 'empty');
  box.appendChild(icon(iconName || 'info'));
  box.appendChild(el('h3', '', title));
  if (message) box.appendChild(el('p', '', message));
  return box;
}
function loadingState(message) {
  var box = el('div', 'loading');
  box.appendChild(el('div', 'spinner'));
  box.appendChild(el('p', '', message || 'Carregando informações...'));
  return box;
}
function errorState(message, onRetry) {
  var box = el('div', 'error-box');
  box.appendChild(icon('alert'));
  box.appendChild(el('h3', '', 'Não foi possível carregar'));
  box.appendChild(el('p', '', message));
  if (onRetry) {
    var actions = el('div', 'card-actions');
    actions.style.justifyContent = 'center';
    actions.appendChild(btn('Tentar novamente', '', 'refresh', onRetry));
    box.appendChild(actions);
  }
  return box;
}
function card(iconName, title) {
  var c = el('section', 'card');
  var head = el('div', 'card-head');
  head.appendChild(icon(iconName));
  head.appendChild(el('h2', '', title));
  c.appendChild(head);
  var body = el('div', 'card-body');
  c.appendChild(body);
  c._body = body;
  c._actions = el('div', 'card-actions');
  return c;
}
function finishCard(c) {
  if (c._actions.childNodes.length) c.appendChild(c._actions);
  return c;
}

/* ---------------- Formatação e rótulos ---------------- */
var ROLE_LABELS = { proprietario: 'Proprietário', funcionario: 'Funcionário', cliente: 'Cliente Valis' };
var PROJECT_STATUS = {
  em_desenvolvimento: 'Em desenvolvimento',
  aguardando_aprovacao: 'Aguardando aprovação',
  em_revisao: 'Em revisão',
  entregue: 'Entregue',
  pausado: 'Pausado'
};
var TASK_STATUS = { pendente: 'Pendente', em_andamento: 'Em andamento', concluida: 'Concluída' };
var TASK_PRIORITY = { baixa: 'Baixa', media: 'Média', alta: 'Alta', urgente: 'Urgente' };
var REQUEST_STATUS = {
  aberta: 'Aberta', pendente: 'Pendente', em_analise: 'Em análise',
  em_andamento: 'Em andamento', respondida: 'Respondida',
  concluida: 'Concluída', recusada: 'Recusada', cancelada: 'Cancelada'
};
var APPROVAL_STATUS = {
  pendente: 'Aguardando sua aprovação', aguardando: 'Aguardando sua aprovação',
  aprovada: 'Aprovada', recusada: 'Recusada'
};
var REQUEST_TYPES = {
  ajuste: 'Ajuste', correcao: 'Correção', complemento: 'Complemento',
  duvida: 'Dúvida', outro: 'Outro'
};
var REQUEST_URGENCY = {
  baixa: 'Baixa', normal: 'Normal', alta: 'Alta', urgente: 'Urgente'
};
var CRM_STAGES = [
  ['lead', 'Lead'], ['contato', 'Contato'], ['proposta', 'Proposta'],
  ['negociacao', 'Negociação'], ['cliente', 'Cliente'], ['perdido', 'Perdido']
];
function labelOf(map, value) {
  if (!value) return '—';
  return map[value] || String(value).replace(/_/g, ' ');
}
function statusBadgeKind(status) {
  if (['entregue', 'concluida', 'aprovada', 'respondida', 'cliente'].indexOf(status) >= 0) return 'ok';
  if (['recusada', 'cancelada', 'perdido', 'pausado'].indexOf(status) >= 0) return 'danger';
  if (['pendente', 'aberta', 'aguardando_aprovacao', 'aguardando'].indexOf(status) >= 0) return '';
  return 'muted';
}
function parseDate(value) {
  if (!value) return null;
  var d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
}
function fmtDate(value) {
  var d = parseDate(value);
  if (!d) return value ? String(value) : 'A definir';
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
function fmtDateTime(value) {
  var d = parseDate(value);
  if (!d) return value ? String(value) : '—';
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
    ' às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}
function fmtBRL(value) {
  var n = Number(value);
  if (!isFinite(n)) return '—';
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
function firstName(name) {
  return name ? String(name).trim().split(/\s+/)[0] : '';
}
function initials(name) {
  if (!name) return 'V';
  var parts = String(name).trim().split(/\s+/);
  var out = parts[0].charAt(0);
  if (parts.length > 1) out += parts[parts.length - 1].charAt(0);
  return out.toUpperCase();
}
function asArray(data, keys) {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== 'object') return [];
  var candidates = keys || ['items', 'data', 'results'];
  for (var i = 0; i < candidates.length; i++) {
    if (Array.isArray(data[candidates[i]])) return data[candidates[i]];
  }
  return [];
}
function pick(obj, keys) {
  if (!obj || typeof obj !== 'object') return undefined;
  for (var i = 0; i < keys.length; i++) {
    if (obj[keys[i]] !== undefined && obj[keys[i]] !== null) return obj[keys[i]];
  }
  return undefined;
}

/* ---------------- API ---------------- */
var OFFLINE_MSG = 'Não foi possível conectar à API da área do cliente. ' +
  'Isso geralmente significa que a área ainda não foi publicada ou configurada ' +
  '(endereço do servidor em config.js). Nenhum dado foi inventado — tente novamente ' +
  'mais tarde ou fale com a Valis pelo WhatsApp (74) 98857-0957.';

function api(path, options) {
  options = options || {};
  var headers = {};
  if (state.token) headers['Authorization'] = 'Bearer ' + state.token;
  var init = { method: options.method || 'GET', headers: headers };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(options.body);
  }
  return fetch(API_BASE + path, init).then(function (res) {
    if (options.blob) {
      if (!res.ok) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          throw new Error(data.error || 'Não foi possível baixar o arquivo.');
        });
      }
      return res.blob();
    }
    return res.text().then(function (text) {
      var data = null;
      if (text) { try { data = JSON.parse(text); } catch (e) { data = null; } }
      if (!res.ok) {
        var msg = (data && data.error) || ('Erro ' + res.status + ' ao falar com o servidor.');
        var err = new Error(msg);
        err.status = res.status;
        throw err;
      }
      return data;
    });
  }).catch(function (err) {
    if (err && err.status) throw err;
    if (err && err.message && err.message !== 'Failed to fetch') throw err;
    throw new Error(OFFLINE_MSG);
  });
}
function apiSoft(path) {
  return api(path).catch(function () { return null; });
}

/* ---------------- Modal genérico com formulário ----------------
   fields: [{name,label,type,required,value,placeholder,hint,options,span,accept,step,min}]
   Resolve com objeto de valores ou null se cancelar. */
function openModal(opts) {
  return new Promise(function (resolve) {
    var root = $('modalRoot');
    clear(root);
    var backdrop = el('div', 'modal-backdrop');
    var modal = el('div', 'modal' + (opts.wide ? ' modal-wide' : ''));
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', opts.title);

    var head = el('div', 'modal-head');
    var headText = el('div');
    headText.style.flex = '1 1 auto';
    headText.appendChild(el('h2', '', opts.title));
    if (opts.subtitle) headText.appendChild(el('p', '', opts.subtitle));
    var closeBtn = el('button', 'icon-btn');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Fechar');
    closeBtn.appendChild(icon('x'));
    head.appendChild(headText);
    head.appendChild(closeBtn);
    modal.appendChild(head);

    var form = el('form');
    form.noValidate = true;
    var grid = el('div', 'form-grid');
    var inputs = {};

    (opts.fields || []).forEach(function (f) {
      var wrap = el('div', 'field' + (f.span === 2 || f.type === 'textarea' ? ' span-2' : '') +
        (f.type === 'checkbox' ? ' checkbox-field' : ''));
      var id = 'field-' + f.name;
      var input;
      if (f.type === 'select') {
        input = el('select');
        (f.options || []).forEach(function (o) {
          var opt = el('option', '', o.label);
          opt.value = o.value;
          input.appendChild(opt);
        });
        if (f.value !== undefined) input.value = String(f.value);
      } else if (f.type === 'textarea') {
        input = el('textarea');
        input.value = f.value || '';
      } else {
        input = el('input');
        input.type = f.type || 'text';
        if (f.type === 'checkbox') input.checked = !!f.value;
        else if (f.value !== undefined && f.value !== null) input.value = f.value;
        if (f.accept) input.accept = f.accept;
        if (f.step) input.step = f.step;
        if (f.min !== undefined) input.min = f.min;
        if (f.autocomplete) input.autocomplete = f.autocomplete;
      }
      input.id = id;
      input.name = f.name;
      if (f.placeholder) input.placeholder = f.placeholder;
      if (f.required) input.required = true;
      inputs[f.name] = input;

      var label = el('label', '', f.label + (f.required ? ' *' : ''));
      label.htmlFor = id;
      if (f.type === 'checkbox') {
        clear(label);
        label.appendChild(input);
        label.appendChild(el('span', '', f.label));
        wrap.appendChild(label);
      } else {
        wrap.appendChild(label);
        wrap.appendChild(input);
      }
      if (f.hint) wrap.appendChild(el('span', 'hint', f.hint));
      grid.appendChild(wrap);
    });
    form.appendChild(grid);

    if (opts.bodyNode) form.appendChild(opts.bodyNode);

    var errorBox = el('p', 'form-error');
    errorBox.setAttribute('role', 'alert');
    errorBox.hidden = true;
    form.appendChild(errorBox);

    var actions = el('div', 'modal-actions');
    var cancelBtn = btn(opts.cancelLabel || 'Cancelar', '', null, function () { done(null); });
    var submitBtn = btn(opts.submitLabel || 'Salvar', 'btn-gold', opts.submitIcon || 'check');
    submitBtn.type = 'submit';
    actions.appendChild(cancelBtn);
    if (!opts.hideSubmit) actions.appendChild(submitBtn);
    form.appendChild(actions);
    modal.appendChild(form);
    backdrop.appendChild(modal);
    root.appendChild(backdrop);

    var finished = false;
    function done(value) {
      if (finished) return;
      finished = true;
      document.removeEventListener('keydown', onKey);
      clear(root);
      resolve(value);
    }
    function onKey(e) { if (e.key === 'Escape') done(null); }
    document.addEventListener('keydown', onKey);
    closeBtn.addEventListener('click', function () { done(null); });
    backdrop.addEventListener('click', function (e) { if (e.target === backdrop) done(null); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var values = {};
      var missing = null;
      (opts.fields || []).forEach(function (f) {
        var input = inputs[f.name];
        var v;
        if (f.type === 'checkbox') v = input.checked;
        else if (f.type === 'file') v = input.files && input.files[0] ? input.files[0] : null;
        else if (f.type === 'number') v = input.value === '' ? '' : Number(input.value);
        else v = input.value.trim ? input.value.trim() : input.value;
        values[f.name] = v;
        if (f.required && (v === '' || v === null || v === undefined) && !missing) missing = f.label;
      });
      if (missing) {
        errorBox.textContent = 'Preencha o campo obrigatório: ' + missing + '.';
        errorBox.hidden = false;
        return;
      }
      if (opts.onSubmit) {
        submitBtn.disabled = true;
        Promise.resolve()
          .then(function () { return opts.onSubmit(values); })
          .then(function (result) { done(result === undefined ? values : result); })
          .catch(function (err) {
            submitBtn.disabled = false;
            errorBox.textContent = err.message || 'Não foi possível concluir. Tente novamente.';
            errorBox.hidden = false;
          });
      } else {
        done(values);
      }
    });

    var firstInput = form.querySelector('input, select, textarea');
    if (firstInput) firstInput.focus();
  });
}

function confirmModal(title, message, confirmLabel, danger) {
  var body = el('p', '', message);
  body.style.color = 'var(--muted)';
  body.style.margin = '0 0 6px';
  return openModal({
    title: title, fields: [], bodyNode: body,
    submitLabel: confirmLabel || 'Confirmar',
    submitIcon: danger ? 'trash' : 'check'
  }).then(function (v) { return v !== null; });
}

/* ---------------- Menus por papel ---------------- */
var MENUS = {
  cliente: [
    ['inicio', 'Meu Projeto', 'home', 'Sua área exclusiva na Valis'],
    ['documentos', 'Documento do Projeto', 'doc', 'Arquivos enviados pela equipe Valis'],
    ['solicitacoes', 'Solicitações de Alterações', 'request', 'Peça ajustes e acompanhe as respostas'],
    ['entregas', 'Entregas Aprovadas', 'checkCircle', 'Entregas finais aprovadas do seu projeto'],
    ['historico', 'Histórico de Revisões', 'history', 'Tudo o que já aconteceu no seu projeto'],
    ['mensagens', 'Mensagens', 'message', 'Converse com a equipe do seu projeto'],
    ['dados', 'Dados do Projeto', 'info', 'Informações gerais do seu projeto']
  ],
  proprietario: [
    ['home', 'Home', 'home', 'Resumo dos projetos e prazos'],
    ['clientes', 'Clientes', 'users', 'CRM: funil, etiquetas, notas e próximas ações'],
    ['solicitacoes', 'Solicitações', 'request', 'Solicitações de alterações dos clientes'],
    ['projetos', 'Projetos', 'folder', 'Todos os projetos da Valis'],
    ['tarefas', 'Tarefas', 'tasks', 'Tarefas da equipe e prazos'],
    ['agenda', 'Agenda', 'calendar', 'Compromissos e reuniões'],
    ['documentos', 'Documentos', 'doc', 'Arquivos dos projetos'],
    ['aprovacoes', 'Aprovações', 'checkCircle', 'Aprovações aguardando o cliente'],
    ['calculos', 'Cálculos', 'calc', 'Estimativas de investimento'],
    ['relatorios', 'Relatórios', 'chart', 'Números reais da operação'],
    ['equipe', 'Equipe e acessos', 'team', 'Funcionários, clientes e senhas']
  ],
  funcionario: [
    ['home', 'Home', 'home', 'Resumo dos seus projetos e prazos'],
    ['clientes', 'Clientes', 'users', 'Clientes dos seus projetos: documentos e solicitações'],
    ['solicitacoes', 'Solicitações', 'request', 'Solicitações dos projetos atribuídos a você'],
    ['projetos', 'Projetos', 'folder', 'Projetos atribuídos a você'],
    ['tarefas', 'Tarefas', 'tasks', 'Suas tarefas e prazos'],
    ['agenda', 'Agenda', 'calendar', 'Compromissos e reuniões'],
    ['documentos', 'Documentos', 'doc', 'Arquivos dos seus projetos'],
    ['aprovacoes', 'Aprovações', 'checkCircle', 'Aprovações dos seus projetos'],
    ['calculos', 'Cálculos', 'calc', 'Estimativas de investimento']
  ]
};

function menuFor(role) { return MENUS[role] || MENUS.cliente; }
function isStaff() { return state.user && state.user.role !== 'cliente'; }
function isOwner() { return state.user && state.user.role === 'proprietario'; }

function buildNav() {
  var nav = $('navMenu');
  clear(nav);
  menuFor(state.user.role).forEach(function (item) {
    var b = el('button', 'nav-item' + (state.view === item[0] ? ' active' : ''));
    b.type = 'button';
    b.dataset.view = item[0];
    b.appendChild(icon(item[2]));
    b.appendChild(el('span', '', item[1]));
    b.addEventListener('click', function () { go(item[0]); closeSidebarMobile(); });
    nav.appendChild(b);
  });
  var logout = $('logoutBtn');
  clear(logout);
  logout.appendChild(icon('logout'));
  logout.appendChild(el('span', '', 'Sair'));
  $('sidebarRole').textContent = ROLE_LABELS[state.user.role] || state.user.role;
  $('userName').textContent = state.user.name || '';
  $('userRole').textContent = ROLE_LABELS[state.user.role] || state.user.role;
  $('userInitials').textContent = initials(state.user.name);
}

function go(view) {
  var menu = menuFor(state.user.role);
  var item = null;
  menu.forEach(function (m) { if (m[0] === view) item = m; });
  if (!item) item = menu[0];
  state.view = item[0];
  $('pageTitle').textContent = item[1];
  $('pageSubtitle').textContent = item[3];
  buildNav();
  var main = $('mainContent');
  clear(main);
  main.appendChild(loadingState());
  var render = VIEWS[state.user.role + ':' + state.view] || VIEWS[state.view];
  Promise.resolve()
    .then(function () { return render(main); })
    .catch(function (err) {
      clear(main);
      main.appendChild(errorState(err.message, function () { go(state.view); }));
    });
}

var VIEWS = {};

/* ---------------- Autenticação ---------------- */
function showLogin() {
  document.title = 'Área do Cliente — Valis Engenharia';
  $('appView').hidden = true;
  $('loginView').hidden = false;
}
function showApp() {
  var titulos = {
    proprietario: 'Painel do Proprietário — Valis Engenharia',
    funcionario: 'Painel do Funcionário — Valis Engenharia',
    cliente: 'Área do Cliente — Valis Engenharia'
  };
  document.title = titulos[state.user.role] || titulos.cliente;
  $('loginView').hidden = true;
  $('appView').hidden = false;
  go(menuFor(state.user.role)[0][0]);
}
function saveSession(token, user) {
  state.token = token;
  state.user = user;
  sessionStorage.setItem('valis_token', token);
  sessionStorage.setItem('valis_user', JSON.stringify(user));
}
function clearSession() {
  state.token = '';
  state.user = null;
  state.projects = [];
  state.users = [];
  state.crmClients = [];
  sessionStorage.removeItem('valis_token');
  sessionStorage.removeItem('valis_user');
  sessionStorage.removeItem('valis_project');
  state.selectedProjectId = '';
}

function initAuth() {
  var toggle = $('togglePassword');
  toggle.appendChild(icon('eye'));
  toggle.addEventListener('click', function () {
    var input = $('loginPassword');
    var show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    toggle.setAttribute('aria-label', show ? 'Ocultar senha' : 'Mostrar senha');
    toggle.setAttribute('aria-pressed', show ? 'true' : 'false');
    clear(toggle);
    toggle.appendChild(icon(show ? 'eyeOff' : 'eye'));
    input.focus();
  });

  document.querySelectorAll('[data-icon]').forEach(function (node) {
    node.appendChild(icon(node.dataset.icon));
  });
  $('menuBtn').appendChild(icon('menu'));
  $('closeSidebar').appendChild(icon('x'));
  $('menuBtn').addEventListener('click', openSidebarMobile);
  $('closeSidebar').addEventListener('click', closeSidebarMobile);
  $('sidebarOverlay').addEventListener('click', closeSidebarMobile);

  $('logoutBtn').addEventListener('click', function () {
    api('/auth/logout', { method: 'POST' }).catch(function () { return null; })
      .then(function () {
        clearSession();
        showLogin();
        toast('Você saiu da área do cliente. Até logo!');
      });
  });

  $('loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var email = $('loginEmail').value.trim();
    var password = $('loginPassword').value;
    var errorBox = $('loginError');
    var submit = $('loginSubmit');
    errorBox.hidden = true;
    if (!email || !password) {
      errorBox.textContent = 'Informe seu e-mail e sua senha para entrar.';
      errorBox.hidden = false;
      return;
    }
    submit.disabled = true;
    submit.textContent = 'Entrando...';
    api('/auth/login', { method: 'POST', body: { email: email, password: password } })
      .then(function (data) {
        if (!data || !data.token || !data.user) throw new Error('Resposta inesperada do servidor ao entrar.');
        saveSession(data.token, data.user);
        $('loginPassword').value = '';
        showApp();
      })
      .catch(function (err) {
        errorBox.textContent = err.message;
        errorBox.hidden = false;
      })
      .then(function () {
        submit.disabled = false;
        submit.textContent = 'Entrar';
      });
  });

  if (state.token) {
    api('/auth/me')
      .then(function (data) {
        var user = (data && data.user) || data;
        if (!user || !user.role) throw new Error('Sessão inválida.');
        state.user = user;
        sessionStorage.setItem('valis_user', JSON.stringify(user));
        showApp();
      })
      .catch(function () {
        clearSession();
        showLogin();
      });
  } else {
    showLogin();
  }
}

function openSidebarMobile() {
  $('sidebar').classList.add('open');
  $('sidebarOverlay').hidden = false;
  $('menuBtn').setAttribute('aria-expanded', 'true');
}
function closeSidebarMobile() {
  $('sidebar').classList.remove('open');
  $('sidebarOverlay').hidden = true;
  $('menuBtn').setAttribute('aria-expanded', 'false');
}

/* ---------------- Carregamentos compartilhados ---------------- */
function loadProjects(force) {
  if (state.projects.length && !force) return Promise.resolve(state.projects);
  return api('/projects').then(function (data) {
    state.projects = asArray(data, ['projects', 'items', 'data']);
    return state.projects;
  });
}
function loadUsers(force) {
  if (!isOwner()) return Promise.resolve([]);
  if (state.users.length && !force) return Promise.resolve(state.users);
  return api('/users').then(function (data) {
    state.users = asArray(data, ['users', 'items', 'data']);
    return state.users;
  }).catch(function () { return state.users; });
}
function loadCrm(force) {
  if (!isOwner()) return Promise.resolve([]);
  if (state.crmClients.length && !force) return Promise.resolve(state.crmClients);
  return api('/crm/clients').then(function (data) {
    state.crmClients = asArray(data, ['clients', 'items', 'data']);
    return state.crmClients;
  }).catch(function () { return state.crmClients; });
}
function projectTitle(project) {
  return (project && (project.title || project.name)) || 'Projeto sem título';
}
function projectOptions(projects, includeEmpty) {
  var opts = includeEmpty ? [{ value: '', label: 'Selecione o projeto' }] : [];
  projects.forEach(function (p) { opts.push({ value: String(p.id), label: projectTitle(p) }); });
  return opts;
}
function selectedProject() {
  var found = null;
  state.projects.forEach(function (p) {
    if (String(p.id) === String(state.selectedProjectId)) found = p;
  });
  return found || state.projects[0] || null;
}
function projectSelector(onChange) {
  if (state.projects.length < 2) return null;
  var wrap = el('div', 'toolbar');
  var field = el('div', 'field field-narrow');
  var label = el('label', '', 'Projeto selecionado');
  label.htmlFor = 'projectSelector';
  var select = el('select');
  select.id = 'projectSelector';
  state.projects.forEach(function (p) {
    var opt = el('option', '', projectTitle(p));
    opt.value = String(p.id);
    select.appendChild(opt);
  });
  var current = selectedProject();
  if (current) select.value = String(current.id);
  select.addEventListener('change', function () {
    state.selectedProjectId = select.value;
    sessionStorage.setItem('valis_project', select.value);
    onChange();
  });
  field.appendChild(label);
  field.appendChild(select);
  wrap.appendChild(field);
  return wrap;
}
function filterByProject(list, projectId) {
  if (!projectId) return list;
  var filtered = list.filter(function (item) {
    return item.projectId === undefined || item.projectId === null ||
      String(item.projectId) === String(projectId);
  });
  return filtered;
}
function progressBar(value) {
  var n = Math.max(0, Math.min(100, Number(value) || 0));
  var wrap = el('div');
  var bar = el('div', 'progress');
  var fill = el('div', 'progress-bar');
  fill.style.width = n + '%';
  bar.appendChild(fill);
  bar.setAttribute('role', 'progressbar');
  bar.setAttribute('aria-valuenow', String(n));
  bar.setAttribute('aria-valuemin', '0');
  bar.setAttribute('aria-valuemax', '100');
  bar.setAttribute('aria-label', 'Progresso do projeto: ' + n + '%');
  wrap.appendChild(bar);
  wrap.appendChild(el('p', 'item-meta', n + '% concluído'));
  return wrap;
}
function kvGrid(pairs) {
  var grid = el('div', 'kv');
  pairs.forEach(function (pair) {
    var cell = el('div');
    cell.appendChild(el('p', 'label', pair[0]));
    var value = el('p', 'value');
    if (pair[1] && pair[1].nodeType) value.appendChild(pair[1]);
    else value.textContent = pair[1] === undefined || pair[1] === null || pair[1] === '' ? '—' : String(pair[1]);
    cell.appendChild(value);
    grid.appendChild(cell);
  });
  return grid;
}
function simpleList(items, renderItem, emptyTitle, emptyMsg) {
  if (!items.length) return emptyState('info', emptyTitle, emptyMsg);
  var ul = el('ul', 'item-list');
  items.forEach(function (item) { ul.appendChild(renderItem(item)); });
  return ul;
}
function listItem(title, meta, badgeNode) {
  var li = el('li');
  var row = el('div', 'item-row');
  var grow = el('div', 'grow');
  grow.appendChild(el('span', 'item-title', title));
  if (meta) grow.appendChild(el('div', 'item-meta', meta));
  row.appendChild(grow);
  if (badgeNode) row.appendChild(badgeNode);
  li.appendChild(row);
  return li;
}

/* Documentos: baixar (blob autenticado) e enviar (base64, até 5 MB) */
function downloadDocument(doc) {
  toast('Preparando o download de "' + (doc.name || 'documento') + '"...');
  api('/documents/' + encodeURIComponent(doc.id) + '/download', { blob: true })
    .then(function (blob) {
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = doc.name || 'documento';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    })
    .catch(function (err) { toast(err.message, true); });
}
function fileToBase64(file) {
  return new Promise(function (resolve, reject) {
    var reader = new FileReader();
    reader.onload = function () {
      var result = String(reader.result || '');
      resolve(result.indexOf(',') >= 0 ? result.split(',')[1] : result);
    };
    reader.onerror = function () { reject(new Error('Não foi possível ler o arquivo selecionado.')); };
    reader.readAsDataURL(file);
  });
}
function uploadDocumentModal(projectId, projects, onDone) {
  var fields = [];
  if (!projectId) {
    fields.push({
      name: 'projectId', label: 'Projeto', type: 'select', required: true, span: 2,
      options: projectOptions(projects, true)
    });
  }
  fields.push(
    { name: 'name', label: 'Nome do documento', required: true, span: 2, placeholder: 'Ex.: Planta baixa — revisão 2' },
    { name: 'category', label: 'Categoria', placeholder: 'Ex.: Projeto, contrato, foto da obra' },
    { name: 'file', label: 'Arquivo (até 5 MB)', type: 'file', required: true, hint: 'Limite de 5 MB por arquivo.' }
  );
  if (isStaff()) {
    fields.push({
      name: 'isApprovedDelivery', type: 'checkbox',
      label: 'É uma entrega aprovada (aparece em Entregas Aprovadas do cliente)'
    });
  }
  return openModal({
    title: 'Enviar documento',
    subtitle: 'O arquivo fica disponível na área do projeto.',
    fields: fields,
    submitLabel: 'Enviar documento',
    submitIcon: 'upload',
    onSubmit: function (values) {
      var file = values.file;
      if (!file) throw new Error('Selecione um arquivo para enviar.');
      if (file.size > MAX_FILE_BYTES) {
        throw new Error('O arquivo tem ' + (file.size / 1024 / 1024).toFixed(1) +
          ' MB e passa do limite de 5 MB. Escolha um arquivo menor.');
      }
      return fileToBase64(file).then(function (base64) {
        return api('/documents', {
          method: 'POST',
          body: {
            projectId: projectId || values.projectId,
            name: values.name,
            mimeType: file.type || 'application/octet-stream',
            contentBase64: base64,
            category: values.category || '',
            isApprovedDelivery: !!values.isApprovedDelivery
          }
        });
      }).then(function () {
        toast('Documento enviado com sucesso.');
        if (onDone) onDone();
      });
    }
  });
}
function documentListItem(doc, extraActions) {
  var li = el('li');
  var row = el('div', 'item-row');
  var grow = el('div', 'grow');
  grow.appendChild(el('span', 'item-title', doc.name || 'Documento'));
  var meta = [];
  if (doc.category) meta.push(doc.category);
  if (doc.createdAt) meta.push('Enviado em ' + fmtDate(doc.createdAt));
  if (doc.projectTitle) meta.push(doc.projectTitle);
  if (meta.length) grow.appendChild(el('div', 'item-meta', meta.join(' · ')));
  row.appendChild(grow);
  if (doc.isApprovedDelivery) row.appendChild(badge('Entrega aprovada', 'ok'));
  row.appendChild(btn('Baixar', 'btn-small', 'download', function () { downloadDocument(doc); }));
  (extraActions || []).forEach(function (a) { row.appendChild(a); });
  li.appendChild(row);
  return li;
}

/* ---------------- Telas do cliente ---------------- */
function clientProjectOrEmpty(main, view) {
  return loadProjects(true).then(function (projects) {
    clear(main);
    if (!projects.length) {
      main.appendChild(emptyState('folder', 'Nenhum projeto vinculado ainda',
        'Quando a Valis vincular um projeto ao seu acesso, ele aparecerá aqui. ' +
        'Se você já contratou um projeto, fale com a equipe pelo WhatsApp (74) 98857-0957.'));
      return null;
    }
    var selector = projectSelector(function () { go(view); });
    if (selector) main.appendChild(selector);
    return selectedProject();
  });
}

VIEWS['cliente:inicio'] = function (main) {
  return Promise.all([loadProjects(true), apiSoft('/dashboard')]).then(function (results) {
    var projects = results[0];
    clear(main);
    main.appendChild(el('h2', 'greeting', 'Olá, ' + firstName(state.user.name) + '!'));
    main.appendChild(el('p', 'greeting-sub', 'Bem-vindo(a) à sua área exclusiva. Aqui você acompanha seu projeto com a Valis.'));
    if (!projects.length) {
      main.appendChild(emptyState('folder', 'Nenhum projeto vinculado ainda',
        'Quando a Valis vincular um projeto ao seu acesso, ele aparecerá aqui. ' +
        'Se você já contratou um projeto, fale com a equipe pelo WhatsApp (74) 98857-0957.'));
      return;
    }
    var selector = projectSelector(function () { go('inicio'); });
    if (selector) main.appendChild(selector);
    var project = selectedProject();

    var hero = el('section', 'card hero-card');
    var heroHead = el('div', 'card-head');
    heroHead.appendChild(icon('building'));
    heroHead.appendChild(el('h2', '', 'Meu Projeto'));
    hero.appendChild(heroHead);
    var cols = el('div', 'hero-cols');
    [['Projeto', projectTitle(project)],
     ['Status do Projeto', labelOf(PROJECT_STATUS, project.status)],
     ['Previsão de entrega', fmtDate(project.deliveryForecast)]].forEach(function (pair) {
      var cell = el('div');
      cell.appendChild(el('p', 'label', pair[0]));
      cell.appendChild(el('p', 'value', pair[1]));
      cols.appendChild(cell);
    });
    hero.appendChild(cols);
    if (project.progress !== undefined && project.progress !== null) {
      hero.appendChild(progressBar(project.progress));
    }
    main.appendChild(hero);

    var grid = el('div', 'grid');
    main.appendChild(grid);
    var loadingCard = card('info', 'Carregando seu projeto...');
    loadingCard._body.appendChild(el('p', '', 'Buscando documentos, solicitações e aprovações.'));
    grid.appendChild(finishCard(loadingCard));

    return Promise.all([
      apiSoft('/documents?projectId=' + encodeURIComponent(project.id)),
      apiSoft('/requests'),
      apiSoft('/approvals')
    ]).then(function (data) {
      clear(grid);
      var documents = asArray(data[0], ['documents', 'items', 'data']);
      var requests = filterByProject(asArray(data[1], ['requests', 'items', 'data']), project.id);
      var approvals = filterByProject(asArray(data[2], ['approvals', 'items', 'data']), project.id);
      var pendingApprovals = approvals.filter(function (a) {
        return ['pendente', 'aguardando'].indexOf(a.status) >= 0 || !a.status;
      });
      var openRequests = requests.filter(function (r) {
        return ['concluida', 'recusada', 'cancelada'].indexOf(r.status) < 0;
      });

      var resumo = card('folder', 'Resumo do projeto');
      resumo._body.appendChild(el('p', '', project.summary ||
        'A equipe Valis ainda não cadastrou um resumo para este projeto.'));
      if (project.serviceType) {
        var svc = el('p');
        svc.appendChild(el('strong', '', 'Serviço: '));
        svc.appendChild(el('span', '', project.serviceType));
        resumo._body.appendChild(svc);
      }
      resumo._actions.appendChild(btn('Ver dados do projeto', '', 'info', function () { go('dados'); }));
      grid.appendChild(finishCard(resumo));

      var docs = card('doc', 'Últimos documentos enviados');
      docs._body.appendChild(simpleList(documents.slice(0, 4), function (d) {
        return documentListItem(d);
      }, 'Nenhum documento ainda', 'Os arquivos do seu projeto aparecerão aqui.'));
      docs._actions.appendChild(btn('Ver todos os documentos', '', 'doc', function () { go('documentos'); }));
      grid.appendChild(finishCard(docs));

      var reqs = card('request', 'Últimas solicitações');
      reqs._body.appendChild(simpleList(requests.slice(0, 4), function (r) {
        return listItem(r.title || 'Solicitação',
          r.createdAt ? 'Enviada em ' + fmtDate(r.createdAt) : '',
          badge(labelOf(REQUEST_STATUS, r.status), statusBadgeKind(r.status)));
      }, 'Nenhuma solicitação', 'Você ainda não pediu alterações neste projeto.'));
      reqs._actions.appendChild(btn('Nova solicitação', 'btn-gold', 'plus', function () {
        newRequestModal(project, function () { go('inicio'); });
      }));
      reqs._actions.appendChild(btn('Ver solicitações', '', 'request', function () { go('solicitacoes'); }));
      grid.appendChild(finishCard(reqs));

      var pend = card('alert', 'Pendências');
      var pendItems = [];
      pendingApprovals.forEach(function (a) {
        pendItems.push(listItem(a.title || 'Aprovação aguardando você', 'Aprovação do projeto', badge('Aguardando aprovação')));
      });
      openRequests.forEach(function (r) {
        pendItems.push(listItem(r.title || 'Solicitação em aberto',
          'Solicitação de alteração', badge(labelOf(REQUEST_STATUS, r.status), statusBadgeKind(r.status))));
      });
      if (pendItems.length) {
        var ul = el('ul', 'item-list');
        pendItems.slice(0, 5).forEach(function (li) { ul.appendChild(li); });
        pend._body.appendChild(ul);
      } else {
        pend._body.appendChild(emptyState('checkCircle', 'Nada pendente',
          'Você não tem aprovações nem solicitações em aberto neste projeto.'));
      }
      pend._actions.appendChild(btn('Ver histórico', '', 'history', function () { go('historico'); }));
      grid.appendChild(finishCard(pend));

      var aprov = card('award', 'Aprovação do Projeto');
      if (pendingApprovals.length) {
        var first = pendingApprovals[0];
        aprov._body.appendChild(el('p', '', first.title || 'A equipe Valis aguarda sua aprovação.'));
        if (first.description) aprov._body.appendChild(el('p', '', first.description));
        aprov._actions.appendChild(btn('Aprovar Projeto', 'btn-gold', 'check', function () {
          decideApproval(first, 'aprovada', function () { go('inicio'); });
        }));
        aprov._actions.appendChild(btn('Recusar', 'btn-danger', 'x', function () {
          decideApproval(first, 'recusada', function () { go('inicio'); });
        }));
      } else {
        aprov._body.appendChild(emptyState('checkCircle', 'Nenhuma aprovação aguardando',
          'Quando uma etapa estiver pronta para sua aprovação, ela aparecerá aqui.'));
        aprov._actions.appendChild(btn('Ver entregas aprovadas', '', 'checkCircle', function () { go('entregas'); }));
      }
      grid.appendChild(finishCard(aprov));

      var atendimento = card('whatsapp', 'Atendimento rápido');
      atendimento._body.appendChild(el('p', '',
        'Precisa falar com a equipe agora? Chame no WhatsApp (74) 98857-0957, ' +
        'de segunda a sexta, das 09h às 17h, ou envie uma mensagem por aqui.'));
      atendimento._actions.appendChild(linkBtn('Abrir conversa', WHATSAPP_URL, 'btn-gold', 'whatsapp'));
      atendimento._actions.appendChild(btn('Enviar mensagem', '', 'message', function () { go('mensagens'); }));
      grid.appendChild(finishCard(atendimento));
    });
  });
};

function newRequestModal(project, onDone) {
  return openModal({
    title: 'Solicitar alteração',
    subtitle: 'Descreva o que você quer ajustar em "' + projectTitle(project) + '".',
    fields: [
      { name: 'title', label: 'Título da solicitação', required: true, span: 2, placeholder: 'Ex.: Ajustar a posição da janela da sala' },
      {
        name: 'tipo', label: 'Tipo de alteração', type: 'select', required: true, value: 'ajuste',
        options: Object.keys(REQUEST_TYPES).map(function (k) { return { value: k, label: REQUEST_TYPES[k] }; })
      },
      {
        name: 'urgencia', label: 'Caráter de urgência', type: 'select', required: true, value: 'normal',
        options: Object.keys(REQUEST_URGENCY).map(function (k) { return { value: k, label: REQUEST_URGENCY[k] }; })
      },
      { name: 'description', label: 'Descrição', type: 'textarea', required: true, span: 2, placeholder: 'Conte os detalhes do ajuste que você precisa.' },
      { name: 'file', label: 'Arquivo (opcional, até 5 MB)', type: 'file', span: 2, hint: 'Foto, PDF ou documento que ajude a entender o pedido.' }
    ],
    submitLabel: 'Enviar solicitação',
    submitIcon: 'send',
    onSubmit: function (values) {
      var body = {
        projectId: project.id, title: values.title, description: values.description,
        tipo: values.tipo, urgencia: values.urgencia
      };
      var prep = Promise.resolve();
      if (values.file) {
        if (values.file.size > MAX_FILE_BYTES) throw new Error('Arquivo acima do limite de 5 MB.');
        prep = fileToBase64(values.file).then(function (base64) {
          body.arquivoNome = values.file.name;
          body.arquivoTipo = values.file.type || 'application/octet-stream';
          body.arquivoDados = base64;
        });
      }
      return prep.then(function () {
        return api('/requests', { method: 'POST', body: body });
      }).then(function () {
        toast('Solicitação enviada. A equipe Valis vai analisar e responder por aqui.');
        if (onDone) onDone();
      });
    }
  });
}

function decideApproval(approval, decision, onDone) {
  var verb = decision === 'aprovada' ? 'aprovar' : 'recusar';
  return confirmModal(
    decision === 'aprovada' ? 'Aprovar projeto' : 'Recusar aprovação',
    'Você confirma que deseja ' + verb + ' "' + (approval.title || 'esta etapa') + '"? ' +
    (decision === 'aprovada'
      ? 'A equipe Valis será avisada e seguirá com o projeto.'
      : 'A equipe Valis será avisada para revisar. Se quiser, detalhe o motivo em Mensagens.'),
    decision === 'aprovada' ? 'Sim, aprovar' : 'Sim, recusar',
    decision !== 'aprovada'
  ).then(function (confirmed) {
    if (!confirmed) return;
    return api('/approvals/' + encodeURIComponent(approval.id), {
      method: 'PATCH', body: { decision: decision }
    }).then(function () {
      toast(decision === 'aprovada' ? 'Projeto aprovado. Obrigado!' : 'Recusa registrada. A equipe vai revisar.');
      if (onDone) onDone();
    }).catch(function (err) { toast(err.message, true); });
  });
}

VIEWS['cliente:documentos'] = function (main) {
  return clientProjectOrEmpty(main, 'documentos').then(function (project) {
    if (!project) return;
    var toolbar = el('div', 'toolbar');
    toolbar.appendChild(btn('Enviar documento', 'btn-gold', 'upload', function () {
      uploadDocumentModal(project.id, state.projects, function () { go('documentos'); });
    }));
    main.appendChild(toolbar);
    var holder = el('div');
    holder.appendChild(loadingState('Carregando documentos...'));
    main.appendChild(holder);
    return api('/documents?projectId=' + encodeURIComponent(project.id)).then(function (data) {
      clear(holder);
      var documents = asArray(data, ['documents', 'items', 'data']);
      if (!documents.length) {
        holder.appendChild(emptyState('doc', 'Nenhum documento ainda',
          'Os arquivos enviados pela equipe Valis — e os que você enviar — aparecerão aqui.'));
        return;
      }
      var c = card('doc', 'Documentos de ' + projectTitle(project));
      var ul = el('ul', 'item-list');
      documents.forEach(function (d) { ul.appendChild(documentListItem(d)); });
      c._body.appendChild(ul);
      holder.appendChild(finishCard(c));
    });
  });
};

VIEWS['cliente:entregas'] = function (main) {
  return clientProjectOrEmpty(main, 'entregas').then(function (project) {
    if (!project) return;
    var holder = el('div');
    holder.appendChild(loadingState('Carregando entregas aprovadas...'));
    main.appendChild(holder);
    return api('/documents?projectId=' + encodeURIComponent(project.id)).then(function (data) {
      clear(holder);
      var documents = asArray(data, ['documents', 'items', 'data'])
        .filter(function (d) { return d.isApprovedDelivery; });
      if (!documents.length) {
        holder.appendChild(emptyState('checkCircle', 'Nenhuma entrega aprovada ainda',
          'Quando uma entrega do seu projeto for aprovada, o arquivo final ficará disponível aqui para baixar.'));
        return;
      }
      var grid = el('div', 'grid');
      documents.forEach(function (d) {
        var c = card('award', d.name || 'Entrega aprovada');
        if (d.category) c._body.appendChild(el('p', '', d.category));
        if (d.createdAt) c._body.appendChild(el('p', '', 'Disponível desde ' + fmtDate(d.createdAt) + '.'));
        c._actions.appendChild(btn('Baixar entrega', 'btn-gold', 'download', function () { downloadDocument(d); }));
        grid.appendChild(finishCard(c));
      });
      holder.appendChild(grid);
    });
  });
};

VIEWS['cliente:solicitacoes'] = function (main) {
  return clientProjectOrEmpty(main, 'solicitacoes').then(function (project) {
    if (!project) return;
    var toolbar = el('div', 'toolbar');
    toolbar.appendChild(btn('Nova solicitação de alteração', 'btn-gold', 'plus', function () {
      newRequestModal(project, function () { go('solicitacoes'); });
    }));
    main.appendChild(toolbar);
    var holder = el('div');
    holder.appendChild(loadingState('Carregando solicitações...'));
    main.appendChild(holder);
    return api('/requests').then(function (data) {
      clear(holder);
      var requests = filterByProject(asArray(data, ['requests', 'items', 'data']), project.id);
      if (!requests.length) {
        holder.appendChild(emptyState('request', 'Nenhuma solicitação ainda',
          'Use o botão acima para pedir um ajuste no seu projeto.'));
        return;
      }
      var grid = el('div', 'grid');
      requests.forEach(function (r) { grid.appendChild(requestCard(r, false, function () { go('solicitacoes'); })); });
      holder.appendChild(grid);
    });
  });
};

function requestCard(request, staffMode, onDone) {
  var c = card('request', request.title || 'Solicitação');
  var meta = [];
  if (request.projectTitle) meta.push(request.projectTitle);
  if (request.createdAt) meta.push('Enviada em ' + fmtDate(request.createdAt));
  if (request.clientName) meta.push('Cliente: ' + request.clientName);
  if (meta.length) c._body.appendChild(el('p', 'item-meta', meta.join(' · ')));
  var statusLine = el('p');
  if (request.tipo) statusLine.appendChild(badge(labelOf(REQUEST_TYPES, request.tipo), 'muted'));
  if (request.urgencia) {
    statusLine.appendChild(el('span', '', ' '));
    statusLine.appendChild(badge('Urgência: ' + labelOf(REQUEST_URGENCY, request.urgencia),
      request.urgencia === 'urgente' ? 'danger' : (request.urgencia === 'alta' ? 'warn' : 'muted')));
  }
  statusLine.appendChild(el('span', '', ' '));
  statusLine.appendChild(badge(labelOf(REQUEST_STATUS, request.status), statusBadgeKind(request.status)));
  c._body.appendChild(statusLine);
  if (request.hasFile && request.arquivoNome) {
    var arqLine = el('p');
    arqLine.appendChild(el('span', '', 'Arquivo: ' + request.arquivoNome + ' '));
    arqLine.appendChild(btn('Baixar arquivo', 'btn-small', 'download', function () {
      api('/requests/' + encodeURIComponent(request.id) + '/arquivo', { blob: true }).then(function (blob) {
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url; a.download = request.arquivoNome;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      }).catch(function (err) { toast(err.message, true); });
    }));
    c._body.appendChild(arqLine);
  }
  if (request.description) c._body.appendChild(el('p', '', request.description));
  if (request.response) {
    var resp = el('p');
    resp.appendChild(el('strong', '', 'Resposta da Valis: '));
    resp.appendChild(el('span', '', request.response));
    c._body.appendChild(resp);
  }
  if (staffMode) {
    c._actions.appendChild(btn('Responder / atualizar', 'btn-gold', 'request', function () {
      openModal({
        title: 'Responder solicitação',
        subtitle: request.title || '',
        fields: [
          {
            name: 'status', label: 'Status', type: 'select', value: request.status || 'aberta',
            options: Object.keys(REQUEST_STATUS).map(function (k) {
              return { value: k, label: REQUEST_STATUS[k] };
            })
          },
          { name: 'response', label: 'Resposta para o cliente', type: 'textarea', value: request.response || '' }
        ],
        submitLabel: 'Salvar resposta',
        onSubmit: function (values) {
          return api('/requests/' + encodeURIComponent(request.id), {
            method: 'PATCH', body: { status: values.status, response: values.response }
          }).then(function () {
            toast('Solicitação atualizada.');
            if (onDone) onDone();
          });
        }
      });
    }));
  }
  return finishCard(c);
}

VIEWS['cliente:historico'] = function (main) {
  return clientProjectOrEmpty(main, 'historico').then(function (project) {
    if (!project) return;
    var holder = el('div');
    holder.appendChild(loadingState('Carregando histórico...'));
    main.appendChild(holder);
    return api('/history?projectId=' + encodeURIComponent(project.id)).then(function (data) {
      clear(holder);
      var entries = asArray(data, ['history', 'items', 'data', 'entries']);
      if (!entries.length) {
        holder.appendChild(emptyState('history', 'Nenhum registro ainda',
          'Revisões, aprovações e movimentações do seu projeto aparecerão aqui.'));
        return;
      }
      var c = card('history', 'Histórico de revisões — ' + projectTitle(project));
      var ul = el('ul', 'item-list');
      entries.forEach(function (entry) {
        var title = entry.title || entry.action || entry.description || 'Registro';
        var metaParts = [];
        if (entry.createdAt) metaParts.push(fmtDateTime(entry.createdAt));
        if (entry.userName || entry.authorName) metaParts.push(entry.userName || entry.authorName);
        var li = listItem(title, metaParts.join(' · '),
          entry.status ? badge(labelOf(REQUEST_STATUS, entry.status), statusBadgeKind(entry.status)) : null);
        if (entry.description && entry.title) {
          li.appendChild(el('p', 'item-meta', entry.description));
        }
        ul.appendChild(li);
      });
      c._body.appendChild(ul);
      holder.appendChild(finishCard(c));
    });
  });
};

VIEWS['cliente:mensagens'] = function (main) {
  return clientProjectOrEmpty(main, 'mensagens').then(function (project) {
    if (!project) return;
    var holder = el('div');
    holder.appendChild(loadingState('Carregando mensagens...'));
    main.appendChild(holder);
    return api('/messages?projectId=' + encodeURIComponent(project.id)).then(function (data) {
      clear(holder);
      var messages = asArray(data, ['messages', 'items', 'data']);
      var thread = el('div', 'thread');
      if (!messages.length) {
        thread.appendChild(emptyState('message', 'Nenhuma mensagem ainda',
          'Envie a primeira mensagem para a equipe do seu projeto abaixo.'));
      }
      messages.forEach(function (m) {
        var mine = String(m.senderId || m.userId || '') === String(state.user.id) ||
          m.senderRole === 'cliente' || m.fromClient === true;
        var bubble = el('div', 'bubble' + (mine ? ' mine' : ''));
        bubble.appendChild(el('p', 'who', m.senderName || m.userName || (mine ? 'Você' : 'Equipe Valis')));
        bubble.appendChild(el('p', '', m.body || m.text || ''));
        if (m.createdAt) bubble.appendChild(el('p', 'when', fmtDateTime(m.createdAt)));
        thread.appendChild(bubble);
      });
      holder.appendChild(thread);

      var form = el('form', 'composer');
      var field = el('div', 'field');
      var label = el('label', '', 'Sua mensagem');
      label.htmlFor = 'messageBody';
      var textarea = el('textarea');
      textarea.id = 'messageBody';
      textarea.placeholder = 'Escreva para a equipe do seu projeto...';
      textarea.required = true;
      field.appendChild(label);
      field.appendChild(textarea);
      var send = btn('Enviar mensagem', 'btn-gold', 'send');
      send.type = 'submit';
      form.appendChild(field);
      form.appendChild(send);
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var body = textarea.value.trim();
        if (!body) return;
        send.disabled = true;
        api('/messages', { method: 'POST', body: { projectId: project.id, body: body } })
          .then(function () { toast('Mensagem enviada.'); go('mensagens'); })
          .catch(function (err) { toast(err.message, true); send.disabled = false; });
      });
      holder.appendChild(form);
      var quick = el('p', 'disclaimer');
      quick.appendChild(el('span', '', 'Prefere falar agora? '));
      var link = el('a', '', 'Abrir conversa no WhatsApp (74) 98857-0957');
      link.href = WHATSAPP_URL;
      link.target = '_blank';
      link.rel = 'noopener';
      quick.appendChild(link);
      quick.appendChild(el('span', '', ' — segunda a sexta, das 09h às 17h.'));
      holder.appendChild(quick);
    });
  });
};

VIEWS['cliente:dados'] = function (main) {
  return clientProjectOrEmpty(main, 'dados').then(function (project) {
    if (!project) return;
    var grid = el('div', 'grid');
    var dados = card('info', 'Dados do Projeto');
    dados._body.appendChild(kvGrid([
      ['Projeto', projectTitle(project)],
      ['Serviço', project.serviceType],
      ['Status', labelOf(PROJECT_STATUS, project.status)],
      ['Previsão de entrega', fmtDate(project.deliveryForecast)],
      ['Responsável na Valis', project.responsibleName],
      ['Cliente', project.clientName || state.user.name]
    ]));
    if (project.progress !== undefined && project.progress !== null) {
      dados._body.appendChild(progressBar(project.progress));
    }
    dados._actions.appendChild(btn('Ver documentos', '', 'doc', function () { go('documentos'); }));
    grid.appendChild(finishCard(dados));

    var detalhes = card('folder', 'Resumo e detalhes');
    detalhes._body.appendChild(el('p', '', project.summary || 'Resumo ainda não cadastrado pela equipe.'));
    if (project.details) detalhes._body.appendChild(el('p', '', project.details));
    detalhes._actions.appendChild(btn('Solicitar alteração', 'btn-gold', 'request', function () {
      newRequestModal(project, function () { go('solicitacoes'); });
    }));
    grid.appendChild(finishCard(detalhes));

    var contato = card('whatsapp', 'Atendimento Valis');
    contato._body.appendChild(el('p', '', 'WhatsApp: (74) 98857-0957'));
    contato._body.appendChild(el('p', '', 'E-mail: contato@valisengenharia.com.br'));
    contato._body.appendChild(el('p', '', 'Horário: segunda a sexta, das 09h às 17h.'));
    contato._actions.appendChild(linkBtn('Abrir conversa', WHATSAPP_URL, 'btn-gold', 'whatsapp'));
    grid.appendChild(finishCard(contato));
    main.appendChild(grid);
  });
};

/* ---------------- Telas da equipe (proprietário e funcionário) ---------------- */
function staffHome(main) {
  return Promise.all([
    apiSoft('/dashboard'),
    loadProjects(true),
    apiSoft('/tasks'),
    apiSoft('/events')
  ]).then(function (results) {
    var dashboard = results[0] || {};
    var projects = results[1];
    var tasks = asArray(results[2], ['tasks', 'items', 'data']);
    var events = asArray(results[3], ['events', 'items', 'data']);
    clear(main);
    main.appendChild(el('h2', 'greeting', 'Olá, ' + firstName(state.user.name) + '!'));
    main.appendChild(el('p', 'greeting-sub', 'Confira o resumo dos seus projetos e prazos.'));

    var counts = dashboard.counts || dashboard.stats || dashboard;
    function countOf(keys, fallback) {
      var v = pick(counts, keys);
      return v === undefined ? fallback : v;
    }
    var inProgress = projects.filter(function (p) { return p.status === 'em_desenvolvimento' || p.status === 'em_revisao'; }).length;
    var awaiting = projects.filter(function (p) { return p.status === 'aguardando_aprovacao'; }).length;
    var soon = projects.filter(function (p) {
      var d = parseDate(p.deliveryForecast);
      if (!d || p.status === 'entregue') return false;
      var diff = (d.getTime() - Date.now()) / 86400000;
      return diff >= -1 && diff <= 14;
    }).length;

    var stats = el('div', 'grid grid-stats');
    [
      ['folder', 'Em andamento', countOf(['inProgress', 'emAndamento', 'projectsInProgress', 'activeProjects'], inProgress)],
      ['checkCircle', 'Aguardando aprovação', countOf(['awaitingApproval', 'aguardandoAprovacao', 'pendingApprovals'], awaiting)],
      ['clock', 'Prazos próximos (14 dias)', countOf(['upcomingDeadlines', 'prazosProximos', 'dueSoon'], soon)]
    ].forEach(function (s) {
      var c = card(s[0], s[1]);
      c.classList.add('stat-card');
      c._body.appendChild(el('div', 'stat-value', s[2]));
      c._body.appendChild(el('div', 'stat-label', s[1]));
      stats.appendChild(finishCard(c));
    });
    main.appendChild(stats);

    var pendingTasks = asArray(dashboard, ['pendingTasks', 'tarefasPendentes']);
    if (!pendingTasks.length) {
      pendingTasks = tasks.filter(function (t) { return t.status !== 'concluida'; });
    }
    var recentProjects = asArray(dashboard, ['recentProjects', 'projetosRecentes', 'projects']);
    if (!recentProjects.length) recentProjects = projects;
    var upcoming = asArray(dashboard, ['upcomingEvents', 'agenda', 'events']);
    if (!upcoming.length) {
      upcoming = events.filter(function (e) {
        var d = parseDate(e.startsAt);
        return !d || d.getTime() >= Date.now() - 86400000;
      }).sort(function (a, b) {
        return String(a.startsAt || '').localeCompare(String(b.startsAt || ''));
      });
    }

    var grid = el('div', 'grid');
    var tarefas = card('tasks', 'Tarefas pendentes');
    tarefas._body.appendChild(simpleList(pendingTasks.slice(0, 5), function (t) {
      return listItem(t.title || 'Tarefa',
        [t.projectTitle, t.dueDate ? 'Prazo: ' + fmtDate(t.dueDate) : ''].filter(Boolean).join(' · '),
        badge(labelOf(TASK_STATUS, t.status), statusBadgeKind(t.status)));
    }, 'Nenhuma tarefa pendente', 'Quando houver tarefas em aberto, elas aparecerão aqui.'));
    tarefas._actions.appendChild(btn('Ver tarefas', 'btn-gold', 'tasks', function () { go('tarefas'); }));
    grid.appendChild(finishCard(tarefas));

    var projetos = card('folder', 'Projetos recentes');
    projetos._body.appendChild(simpleList(recentProjects.slice(0, 5), function (p) {
      return listItem(projectTitle(p),
        [p.clientName, p.deliveryForecast ? 'Entrega: ' + fmtDate(p.deliveryForecast) : ''].filter(Boolean).join(' · '),
        badge(labelOf(PROJECT_STATUS, p.status), statusBadgeKind(p.status)));
    }, 'Nenhum projeto ainda', isOwner()
      ? 'Cadastre o primeiro projeto na tela Projetos.'
      : 'Nenhum projeto foi atribuído a você ainda.'));
    projetos._actions.appendChild(btn('Ver projetos', 'btn-gold', 'folder', function () { go('projetos'); }));
    grid.appendChild(finishCard(projetos));

    var agenda = card('calendar', 'Agenda');
    agenda._body.appendChild(simpleList(upcoming.slice(0, 5), function (e) {
      return listItem(e.title || 'Compromisso', fmtDateTime(e.startsAt), null);
    }, 'Nada na agenda', 'Nenhum compromisso próximo cadastrado.'));
    agenda._actions.appendChild(btn('Ver agenda', 'btn-gold', 'calendar', function () { go('agenda'); }));
    grid.appendChild(finishCard(agenda));
    main.appendChild(grid);
  });
}
VIEWS['proprietario:home'] = staffHome;
VIEWS['funcionario:home'] = staffHome;

function projectFormFields(project) {
  var fields = [
    { name: 'title', label: 'Título do projeto', required: true, span: 2, value: project ? project.title : '' },
    { name: 'serviceType', label: 'Tipo de serviço', value: project ? project.serviceType : '', placeholder: 'Ex.: PPCI, arquitetura, regularização' },
    {
      name: 'status', label: 'Status', type: 'select',
      value: project ? project.status : 'em_desenvolvimento',
      options: Object.keys(PROJECT_STATUS).map(function (k) { return { value: k, label: PROJECT_STATUS[k] }; })
    },
    { name: 'progress', label: 'Progresso (%)', type: 'number', min: 0, step: 1, value: project ? project.progress : 0 },
    {
      name: 'deliveryForecast', label: 'Previsão de entrega', type: 'date',
      value: project && project.deliveryForecast ? String(project.deliveryForecast).slice(0, 10) : ''
    },
    { name: 'summary', label: 'Resumo (visível para o cliente)', type: 'textarea', value: project ? project.summary : '' },
    { name: 'details', label: 'Detalhes', type: 'textarea', value: project ? project.details : '' }
  ];
  if (isOwner()) {
    var clientUsers = state.users.filter(function (u) { return u.role === 'cliente'; });
    var staffUsers = state.users.filter(function (u) { return u.role !== 'cliente'; });
    fields.splice(2, 0,
      {
        name: 'clientUserId', label: 'Cliente com acesso', type: 'select',
        value: project && project.clientUserId ? String(project.clientUserId) : '',
        options: [{ value: '', label: 'Sem cliente vinculado' }].concat(
          clientUsers.map(function (u) { return { value: String(u.id), label: u.name + ' (' + u.email + ')' }; }))
      },
      {
        name: 'clientId', label: 'Cliente do CRM', type: 'select',
        value: project && project.clientId ? String(project.clientId) : '',
        options: [{ value: '', label: 'Sem vínculo com o CRM' }].concat(
          state.crmClients.map(function (c) { return { value: String(c.id), label: c.name + (c.company ? ' — ' + c.company : '') }; }))
      },
      {
        name: 'responsibleId', label: 'Responsável', type: 'select',
        value: project && project.responsibleId ? String(project.responsibleId) : '',
        options: [{ value: '', label: 'Sem responsável definido' }].concat(
          staffUsers.map(function (u) { return { value: String(u.id), label: u.name }; }))
      });
  }
  return fields;
}
function projectPayload(values) {
  var payload = {
    title: values.title,
    serviceType: values.serviceType || '',
    status: values.status,
    summary: values.summary || '',
    details: values.details || '',
    progress: Math.max(0, Math.min(100, Number(values.progress) || 0)),
    deliveryForecast: values.deliveryForecast || null
  };
  if (isOwner()) {
    payload.clientUserId = values.clientUserId || null;
    payload.clientId = values.clientId || null;
    payload.responsibleId = values.responsibleId || null;
  }
  return payload;
}
function projectModal(project, onDone) {
  return Promise.all([loadUsers(), loadCrm()]).then(function () {
    return openModal({
      title: project ? 'Editar projeto' : 'Novo projeto',
      fields: projectFormFields(project),
      submitLabel: project ? 'Salvar alterações' : 'Criar projeto',
      wide: true,
      onSubmit: function (values) {
        var payload = projectPayload(values);
        var request = project
          ? api('/projects/' + encodeURIComponent(project.id), { method: 'PATCH', body: payload })
          : api('/projects', { method: 'POST', body: payload });
        return request.then(function () {
          toast(project ? 'Projeto atualizado.' : 'Projeto criado.');
          if (onDone) onDone();
        });
      }
    });
  });
}

/* ---------------- Análise PPCI: classificação e relatório ---------------- */
/* Base detalhada por estado — pesquisa em fontes oficiais dos Corpos de Bombeiros (dez/2026).
   Campos: norma, simplificado (nome/limites/licença), completo, dispensa, fonte.
   "confirmado:false" = limite não confirmado em fonte oficial acessível; tratar como preliminar. */
var PPCI_ESTADOS = {
  AC: { nome: 'Acre', corpo: 'CBMAC', norma: 'Lei Estadual nº 1.137/1994, Decreto nº 3.867/2019 e Normas Técnicas do CBMAC (NT 01/2025)',
    simplificado: { nome: 'Procedimento Simplificado', areaMax: 500, pavMax: 3, lotacaoMax: 100, liqMax: 250, glpMax: 65, licenca: 'Certificado de Aprovação (CA) — certificação simplificada' },
    completo: { nome: 'Processo Técnico', licenca: 'Certificado de Aprovação (CA)' },
    fonte: 'https://www.cbmac.ac.gov.br/wp-content/uploads/2025/10/NT-01-Procedimentos-administrativos_R02.pdf' },
  AL: { nome: 'Alagoas', corpo: 'CBMAL', norma: 'Lei Estadual nº 7.456/2013, Decreto nº 55.175/2017 (COSCIE) e Instruções Técnicas do CBMAL (IT 01 e IT 02/2021)',
    simplificado: { nome: 'Processo Simplificado (PS)', areaMax: 750, pavMax: 3, licenca: 'ASCB — Alvará Simplificado do Corpo de Bombeiros' },
    intermediario: { nome: 'Processo Técnico Simplificado (PTS)', areaMax: 2000, alturaMax: 12, licenca: 'AVCB — Alvará de Vistoria do Corpo de Bombeiros' },
    completo: { nome: 'Processo Técnico (PT)', licenca: 'AVCB — Alvará de Vistoria do Corpo de Bombeiros' },
    fonte: 'https://saps-nova.cbm.al.gov.br/legislacao' },
  AP: { nome: 'Amapá', corpo: 'CBMAP', norma: 'Lei Estadual nº 871/2004 (CSIP-AP) e Normas Técnicas do CBMAP (NT 003/2023 e NT 004/2023)',
    simplificado: { nome: 'Processo Simplificado (certificação prévia)', areaMax: 750, pavMax: 3, licenca: 'Auto de Conformidade de Processo Simplificado', confirmado: false },
    completo: { nome: 'Processo Técnico', licenca: 'Alvará de Vistoria do Corpo de Bombeiros' },
    fonte: 'https://sistec.cbm.ap.gov.br/fluxos' },
  AM: { nome: 'Amazonas', corpo: 'CBMAM', norma: 'Lei Estadual nº 2.812/2003, Decreto nº 24.054/2004 e Normas Técnicas do CBMAM (NT 02/2016 e NT 03/2024)',
    simplificado: { nome: 'Processo Simplificado (PS)', areaMax: 750, pavMax: 3, lotacaoMax: 100, liqMax: 1000, glpMax: 190, licenca: 'ACPS — Auto de Conformidade do Processo Simplificado' },
    completo: { nome: 'PSCIP / Projeto Técnico', licenca: 'AVCB — Auto de Vistoria do Corpo de Bombeiros' },
    fonte: 'https://sisgat.cbm.am.gov.br/legislacaos/download/175' },
  BA: { nome: 'Bahia', corpo: 'CBMBA', norma: 'Lei Estadual nº 12.929/2013, Decreto nº 16.302/2015 e Instruções Técnicas do CBMBA (IT 01 e IT 42/2024)',
    simplificado: { nome: 'Projeto Técnico Simplificado (PTS)', areaMax: 750, pavMax: 3, lotacaoMax: 100, glpMax: 190, licenca: 'CLCB — Certificado de Licença do Corpo de Bombeiros' },
    completo: { nome: 'Projeto Técnico (PT)', licenca: 'AVCB — Auto de Vistoria do Corpo de Bombeiros' },
    fonte: 'http://www.ba.gov.br/bombeiros/sites/site-cbmba/files/migracao_2024/arquivos/files/2025-09/it_42-2024_-_projeto_tecnico_simplificado.pdf' },
  CE: { nome: 'Ceará', corpo: 'CBMCE', norma: 'Lei Estadual nº 13.556/2004 (alterada pela Lei nº 16.361/2017), Normas Técnicas do CBMCE (NT 01/2024) e Portaria CBMCE nº 303/2024',
    simplificado: { nome: 'Certificado de Conformidade Simplificado (autodeclaração)', areaMax: 750, pavMax: 3, cargaMax: 1200, licenca: 'CCS — Certificado de Conformidade Simplificado', confirmado: false },
    completo: { nome: 'Projeto Técnico (PT)', licenca: 'Certificado de Conformidade (CC)' },
    fonte: 'https://www.bombeiros.ce.gov.br/2024/09/18/comando-de-engenharia-intensifica-fiscalizacao-em-edificacoes-autodeclaradas/' },
  DF: { nome: 'Distrito Federal', corpo: 'CBMDF', norma: 'Decreto nº 21.361/2000 (RSIP-DF), Normas Técnicas do CBMDF (NT 01/2016) e IN nº 01/2021-DESEG',
    simplificado: { nome: 'PSCIP Simplificado', areaMax: 750, pavMax: 3, licenca: 'Parecer de Aprovação do PSCIP / vistoria para Licença de Funcionamento', confirmado: false,
      obs: 'No DF o enquadramento simplificado depende das medidas exigidas pela NT 01 (saídas, sinalização, iluminação e extintores), não de um teto único de área.' },
    completo: { nome: 'PSCIP (análise de projeto)', licenca: 'Parecer de Aprovação do PSCIP + Laudo para Habite-se / Licença de Funcionamento' },
    fonte: 'https://segurancacontraincendio.cbm.df.gov.br/em-vigor/' },
  ES: { nome: 'Espírito Santo', corpo: 'CBMES', norma: 'Lei Estadual nº 9.269/2009, Decreto nº 2.423-R/2009 (COSCIP) e Normas Técnicas do CBMES (NT 01)',
    dispensa: { nome: 'Dispensa de alvará (risco I)', areaMax: 200, pavMax: 1, lotacaoMax: 60, liqMax: 150, glpMax: 39, licenca: 'Dispensado de alvará (medidas básicas obrigatórias)' },
    simplificado: { nome: 'Processo Simplificado', areaMax: 900, alturaMax: 9, lotacaoMax: 100, liqMax: 1000, glpMax: 190, licenca: 'AAFCB (declaratório) ou ALCB (com vistoria)' },
    completo: { nome: 'Projeto Técnico', licenca: 'ALCB — Alvará de Licença do Corpo de Bombeiros' },
    fonte: 'https://cb.es.gov.br/casos-de-exigibilidade-de-projeto-tecnico' },
  GO: { nome: 'Goiás', corpo: 'CBMGO', norma: 'Lei Estadual nº 15.802/2006 (Código Estadual de Segurança Contra Incêndio e Pânico) e Normas Técnicas do CBMGO (NT 01/2022)',
    simplificado: { nome: 'Processo Simplificado (Certificação Prévia/Facilitada)', areaMax: 750, pavMax: 3, lotacaoMax: 199, liqMax: 500, glpMax: 190, licenca: 'CERCON — Certificado de Conformidade do Corpo de Bombeiros' },
    completo: { nome: 'Processo Técnico', licenca: 'CERCON — Certificado de Conformidade do Corpo de Bombeiros' },
    fonte: 'https://www.bombeiros.go.gov.br/wp-content/uploads/2022/03/NT-01-2022-Procedimentos-Administrativos-1-1.pdf' },
  MA: { nome: 'Maranhão', corpo: 'CBMMA', norma: 'Lei Estadual nº 11.390/2020 e Normas Técnicas do CBMMA (NT 01 e NT 42)',
    dispensa: { nome: 'Baixo risco (declaração)', areaMax: 200, pavMax: 2, licenca: 'Dispensado de licenciamento (medidas básicas obrigatórias)', confirmado: false },
    simplificado: { nome: 'Processo Técnico Simplificado (PTS) — médio risco', areaMax: 750, alturaMax: 12, licenca: 'CA — Certificado de Aprovação', confirmado: false },
    completo: { nome: 'Processo Técnico', licenca: 'CAP (projeto) + CA — Certificado de Aprovação' },
    fonte: 'https://cbm.ssp.ma.gov.br/unidades-bm/unidades-administrativas/dat/legislacao-tecnica-dat/' },
  MT: { nome: 'Mato Grosso', corpo: 'CBMMT', norma: 'Lei Estadual nº 12.149/2023 e Normas Técnicas do CBMMT (NTCB 01/2025)',
    simplificado: { nome: 'Procedimento Simplificado (PS)', areaMax: 750, alturaMax: 12, licenca: 'CSCIP — Certificado de Segurança Contra Incêndio e Pânico' },
    completo: { nome: 'PSCIP — Projeto Técnico (PTec)', licenca: 'ASCIP — Alvará de Segurança Contra Incêndio e Pânico' },
    fonte: 'https://www.bombeiros.mt.gov.br/como-regularizar-sua-edificacao' },
  MS: { nome: 'Mato Grosso do Sul', corpo: 'CBMMS', norma: 'Lei Estadual nº 4.335/2013 (Código de Segurança Contra Incêndio, Pânico e Outros Riscos) e Normas Técnicas do CBMMS (NT 01/2020 e NT 42/2019)',
    dispensa: { nome: 'Dispensa de certificação (baixo risco)', areaMax: 200, lotacaoMax: 100, licenca: 'Dispensado de certificação (medidas básicas obrigatórias)' },
    simplificado: { nome: 'Processo Técnico Simplificado (PTS) — PSCIP Tipo 2', areaMax: 900, pavMax: 3, alturaMax: 10, lotacaoMax: 100, liqMax: 1000, glpMax: 190, licenca: 'CVCBM — Certificado de Vistoria do Corpo de Bombeiros Militar' },
    completo: { nome: 'PSCIP Tipo 1 (com projeto técnico)', licenca: 'CVCBM — Certificado de Vistoria do Corpo de Bombeiros Militar' },
    fonte: 'https://www.bombeiros.ms.gov.br/cbmms-desburocratiza-processos-e-reduz-custo-de-vistoria-aos-estabelecimentos-com-publicacao-de-norma-tecnica/' },
  MG: { nome: 'Minas Gerais', corpo: 'CBMMG', norma: 'Lei Estadual nº 14.130/2001, Decreto nº 47.998/2020 e Instruções Técnicas do CBMMG (IT 01)',
    dispensa: { nome: 'Risco I — dispensa de licenciamento', areaMax: 200, licenca: 'Dispensado de licenciamento (medidas básicas obrigatórias)' },
    simplificado: { nome: 'PTD — Projeto Técnico Declaratório (risco II)', areaMax: 930, licenca: 'CLCB — Certificado de Licença do Corpo de Bombeiros' },
    intermediario: { nome: 'PTS — Projeto Técnico Simplificado (risco III, com vistoria)', areaMax: 930, alturaMax: 12, licenca: 'AVCB — Auto de Vistoria do Corpo de Bombeiros' },
    completo: { nome: 'PT — Projeto Técnico', licenca: 'AVCB — Auto de Vistoria do Corpo de Bombeiros' },
    fonte: 'https://bombeiros.mg.gov.br/regularize-edificacao' },
  PA: { nome: 'Pará', corpo: 'CBMPA', norma: 'Lei Estadual nº 9.234/2021 (Código Estadual de Segurança contra Incêndios e Emergências), Decreto nº 2.247/2022 (RSCIE) e Instruções Técnicas do CBMPA (IT 01)',
    simplificado: { nome: 'Processo Simplificado', areaMax: 750, pavMax: 3, licenca: 'ACPS — Auto de Conformidade de Processo Simplificado' },
    completo: { nome: 'Processo de Análise e Vistoria Técnica (Projeto Técnico)', licenca: 'AVCB — Auto de Vistoria do Corpo de Bombeiros' },
    fonte: 'https://www.bombeiros.pa.gov.br/revista/it01/parte-II/files/basic-html/page8.html' },
  PB: { nome: 'Paraíba', corpo: 'CBMPB', norma: 'Lei Estadual nº 9.625/2011 (Código Estadual de Proteção contra Incêndio, Explosão e Controle de Pânico) e Normas Técnicas do CBMPB (NT 04/2023, NT 07/2023 e NT 11)',
    simplificado: { nome: 'Processo Técnico Simplificado (PTS)', areaMax: 930, pavMax: 3, lotacaoMax: 100, liqMax: 1000, glpMax: 190, licenca: 'ACPS — Auto de Conformidade de Processo Simplificado' },
    completo: { nome: 'PCI — Processo de Análise de Medidas de Segurança', licenca: 'AVCB — Auto de Vistoria do Corpo de Bombeiros' },
    fonte: 'https://bravo.bombeiros.pb.gov.br/portal/wp-content/uploads/2026/02/NT-07-CBMPB.pdf' },
  PR: { nome: 'Paraná', corpo: 'CBMPR', norma: 'Lei Estadual nº 19.449/2018, Decreto nº 11.868/2018, CSCIP e Normas de Procedimento Técnico/Administrativo do CBMPR (NPTs e NPAs)',
    dispensa: { nome: 'Baixo risco — dispensa de licenciamento', areaMax: 200, licenca: 'Documento de dispensa de licenciamento (medidas básicas obrigatórias)' },
    simplificado: { nome: 'Memorial Simplificado / licenciamento simplificado (médio risco)', areaMax: 1500, alturaMax: 9, liqMax: 250, glpMax: 190, licenca: 'CLCB — Certificado de Licenciamento do Corpo de Bombeiros Militar' },
    completo: { nome: 'PTPID — Projeto Técnico de Prevenção a Incêndio e a Desastres', licenca: 'CVCB — Certificado de Vistoria do Corpo de Bombeiros Militar' },
    fonte: 'https://www.migra.pr.gov.br/servicos/Servicos/Licenciamento/Solicitar-licenciamento-do-Corpo-de-Bombeiros-MD3PPn36' },
  PE: { nome: 'Pernambuco', corpo: 'CBMPE', norma: 'Lei Estadual nº 11.186/1994, Decreto nº 19.644/1997 (COSCIP) e Normas Técnicas do CBMPE (NT 1.01)',
    simplificado: { nome: 'Processo Simplificado — Risco II (médio)', areaMax: 750, pavMax: 3, lotacaoMax: 100, licenca: 'AR/AVCB — Atestado de Regularidade / de Vistoria', confirmado: false },
    completo: { nome: 'Projeto de Segurança Contra Incêndio e Pânico (PCI) — Risco III', licenca: 'AC (projeto) + AR/AVCB' },
    fonte: 'https://www.bombeiros.pe.gov.br/index.php/informacoes/atestado-de-vistoria' },
  PI: { nome: 'Piauí', corpo: 'CBMEPI', norma: 'Lei Estadual nº 5.483/2005, Decreto nº 17.688/2018 e Instruções Técnicas do CBMEPI (IT 01 e IT 42)',
    simplificado: { nome: 'Projeto Técnico Simplificado (PTS)', areaMax: 900, pavMax: 3, lotacaoMax: 250, liqMax: 20000, licenca: 'CLCB (sem vistoria) ou ARCB (com vistoria)' },
    completo: { nome: 'Projeto Técnico (PT)', licenca: 'ARCB — Atestado de Regularidade do Corpo de Bombeiros' },
    fonte: 'http://www.cbm.pi.gov.br/download/201907/CBM01_9862594410.pdf' },
  RJ: { nome: 'Rio de Janeiro', corpo: 'CBMERJ', norma: 'Decreto-Lei Estadual nº 247/1975, Decreto nº 42/2018 (COSCIP) e Notas Técnicas do CBMERJ (NT 1-01 e NT 1-04)',
    simplificado: { nome: 'Procedimento simplificado — risco diferenciado', areaMax: 900, pavMax: 2, liqMax: 200, glpMax: 90, licenca: 'CAS — Certificado de Aprovação Simplificado',
      obs: 'Exclui atividade de reunião de público, posto de combustível e materiais perigosos.' },
    completo: { nome: 'PSCIP — Projeto de Segurança Contra Incêndio e Pânico', licenca: 'CA — Certificado de Aprovação (ou CAA, assistido)' },
    fonte: 'https://www.cbmerj.rj.gov.br/notas-tecnicas/' },
  RN: { nome: 'Rio Grande do Norte', corpo: 'CBMRN', norma: 'Lei Complementar Estadual nº 601/2017 (CESIP, alterada pela LC nº 704/2022) e Instruções Técnicas do CBMRN (IT 01 e IT 42)',
    dispensa: { nome: 'Baixo risco — dispensa de licenciamento', areaMax: 200, licenca: 'Dispensado de licenciamento (medidas básicas obrigatórias)', confirmado: false },
    simplificado: { nome: 'Processo Técnico Simplificado (PTS) — médio risco', areaMax: 930, pavMax: 3, lotacaoMax: 100, liqMax: 1000, glpMax: 190, licenca: 'CLCB — Certificado de Licenciamento do Corpo de Bombeiros', confirmado: false },
    completo: { nome: 'Processo de alto risco (análise + vistoria)', licenca: 'AVCB — Auto de Vistoria do Corpo de Bombeiros' },
    fonte: 'https://www.cbm.rn.gov.br/materia/codigo-de-seguranca-contra-incendio-e-panico-entenda-o-grau-de-risco-da-area/' },
  RS: { nome: 'Rio Grande do Sul', corpo: 'CBMRS', norma: 'Lei Complementar nº 14.376/2013, Decreto nº 51.803/2014 e Resoluções Técnicas do CBMRS (RT 05)',
    dispensa: { nome: 'Dispensa de APPCI por baixo risco', areaMax: 200, pavMax: 2, glpMax: 26, licenca: 'Dispensado de APPCI (medidas básicas obrigatórias)' },
    simplificado: { nome: 'PSPCI — Plano Simplificado de Prevenção e Proteção Contra Incêndio', areaMax: 750, pavMax: 3, licenca: 'APPCI — Alvará de Prevenção e Proteção Contra Incêndios' },
    completo: { nome: 'PPCI na forma completa', licenca: 'APPCI — Alvará de Prevenção e Proteção Contra Incêndios' },
    fonte: 'https://www.bombeiros.rs.gov.br/sistema-integrado-redesim-e-sol-cbmrs' },
  RO: { nome: 'Rondônia', corpo: 'CBMRO', norma: 'Lei Estadual nº 3.924/2016, Decreto nº 21.425/2016 e Instruções Técnicas do CBMRO (IT 01/2023)',
    simplificado: { nome: 'Procedimento Simplificado', areaMax: 750, pavMax: 3, lotacaoMax: 99, liqMax: 1000, glpMax: 190, licenca: 'ACPS — Auto de Conformidade de Procedimento Simplificado' },
    completo: { nome: 'Processo Técnico', licenca: 'AVCIP — Auto de Vistoria Contra Incêndio e Pânico' },
    fonte: 'https://www.cbm.ro.gov.br/wp-content/uploads/2024/01/5.IT_01___PROCEDIMENTOS_ADMINISTRATIVOS.pdf' },
  RR: { nome: 'Roraima', corpo: 'CBMRR', norma: 'Lei Complementar Estadual nº 82/2004 (CEPCIE) e Normas Técnicas do CBMRR (NT 01 e NT 40/2019)',
    simplificado: { nome: 'Projeto Técnico Simplificado (PTS)', areaMax: 750, pavMax: 3, licenca: 'CLCB — Certificado de Licença do Corpo de Bombeiros', confirmado: false },
    completo: { nome: 'Projeto Técnico (PT)', licenca: 'AVCB — Auto de Vistoria do Corpo de Bombeiros' },
    fonte: 'https://cbm.rr.gov.br/servicos/avcb' },
  SC: { nome: 'Santa Catarina', corpo: 'CBMSC', norma: 'Lei Estadual nº 16.157/2013, Decreto nº 1.908/2022 e Instruções Normativas do CBMSC (IN 1)',
    dispensa: { nome: 'Risco I — dispensa de atos de liberação', areaMax: 200, licenca: 'Dispensado de liberação do CBMSC (exigências de segurança mantidas)' },
    simplificado: { nome: 'Processo simplificado — riscos II e III', areaMax: 750, pavMax: 3, lotacaoMax: 200, liqMax: 250, glpMax: 190, licenca: 'RPCI (risco II) / atestado para funcionamento (risco III)' },
    completo: { nome: 'Processo ordinário com PPCI (riscos IV e V)', licenca: 'Atestado para habite-se / funcionamento do CBMSC' },
    fonte: 'https://documentoscbmsc.cbm.sc.gov.br/uploads/ab8c2bdadfee54d4097ac6cf1e1be128.pdf' },
  SP: { nome: 'São Paulo', corpo: 'CBPMESP', norma: 'Lei Complementar Estadual nº 1.257/2015, Decreto nº 69.118/2024 e Instruções Técnicas do CBPMESP (IT 01 e IT 42)',
    simplificado: { nome: 'PTS — Projeto Técnico Simplificado (com CLCB)', areaMax: 750, pavMax: 3, liqMax: 1000, glpMax: 190, licenca: 'CLCB — Certificado de Licença do Corpo de Bombeiros' },
    intermediario: { nome: 'PTS com AVCB (vistoria, sem análise de plantas)', areaMax: 1500, alturaMax: 6, licenca: 'AVCB — Auto de Vistoria do Corpo de Bombeiros' },
    completo: { nome: 'PT — Projeto Técnico', licenca: 'AVCB — Auto de Vistoria do Corpo de Bombeiros' },
    fonte: 'https://doe.sp.gov.br/executivo/secretaria-da-seguranca-publica/portaria-n-ccb-021-812-2026-de-7-de-dezembro-de-2026-20261204113816712142336633' },
  SE: { nome: 'Sergipe', corpo: 'CBMSE', norma: 'Lei Estadual nº 8.151/2016, Decreto nº 40.637/2020 e Instruções Técnicas do CBMSE (IT 01/2021 e IT 42/2020)',
    simplificado: { nome: 'Processo Simplificado (PS) — risco médio', areaMax: 750, pavMax: 3, licenca: 'ACPS — Auto de Conformidade de Processo Simplificado' },
    completo: { nome: 'Processo Completo (PC) com PSCIP', licenca: 'ARCB — Atestado de Regularidade do Corpo de Bombeiros' },
    fonte: 'https://www.cbm.se.gov.br/wp-content/uploads/2020/08/decreto_40.637-1.pdf' },
  TO: { nome: 'Tocantins', corpo: 'CBMTO', norma: 'Lei Estadual nº 3.798/2021 (Código de Segurança Contra Incêndio e Emergência) e Normas Técnicas do CBMTO (NT 01 e NT 32)',
    simplificado: { nome: 'Processo Técnico Simplificado (PTS / PTS Digital)', areaMax: 750, pavMax: 3, licenca: 'Alvará de Segurança Contra Incêndio e Emergência Simplificado', confirmado: false },
    completo: { nome: 'ProTec — Projeto Técnico de Segurança Contra Incêndio e Emergência', licenca: 'Alvará de Segurança Contra Incêndio e Emergência' },
    fonte: 'https://prevenir.bombeiros.to.gov.br/files/pdf/nt/nova/NT_01.pdf' }
};
var PPCI_OCUPACOES = [
  ['A', 'Residencial'], ['B', 'Hospedagem'], ['C', 'Comercial'], ['D', 'Serviços profissionais / escritórios'],
  ['E', 'Educacional / cultura física'], ['F', 'Local de reunião de público'], ['G', 'Serviços automotivos e assemelhados'],
  ['H', 'Serviços de saúde e institucionais'], ['I', 'Industrial'], ['J', 'Depósito'], ['L', 'Explosivos'], ['M', 'Especial']
];

/* Ocupações por grupo com carga de incêndio específica (MJ/m²) — tabela IT 14 (CBMBA/CBPMESP) */
var PPCI_OCUPACOES_DETALHE = {
  A: [['A-1', 'Casas térreas ou sobrados', 300], ['A-2', 'Apartamentos / edifício residencial', 300],
      ['A-3', 'Habitação coletiva / pensionato / alojamento', 300]],
  B: [['B-1', 'Hotel / motel / albergue', 500], ['B-2', 'Apart-hotel / flat', 500]],
  C: [['C-1', 'Comércio com baixa carga (automóveis, ferragens, eletrodomésticos)', 300],
      ['C-2', 'Loja / comércio em geral', 600], ['C-2', 'Shopping / loja de departamentos', 600],
      ['C-2', 'Drogaria / farmácia com depósito', 1000], ['C-2', 'Materiais de construção', 800],
      ['C-3', 'Centro de compras', 600]],
  D: [['D-1', 'Escritório / repartição', 700], ['D-2', 'Agência bancária', 300],
      ['D-1', 'Agência de correios / copiadora', 400], ['D-3', 'Serviço de reparação (oficina)', 300],
      ['D-4', 'Laboratório', 300], ['D-4', 'Laboratório químico', 500]],
  E: [['E-1', 'Escola de ensino fundamental/médio', 300], ['E-2', 'Escola especial / cursos', 300],
      ['E-3', 'Academia / espaço de cultura física', 300], ['E-4', 'Centro de treinamento profissional', 300],
      ['E-5', 'Pré-escola / creche', 300], ['E-6', 'Escola para pessoas com deficiência', 300]],
  F: [['F-1', 'Biblioteca / museu / arquivo', 2000], ['F-2', 'Igreja / templo / velório', 200],
      ['F-3', 'Centro esportivo / estádio', 150], ['F-4', 'Estação / terminal de passageiros', 200],
      ['F-5', 'Teatro / cinema', 600], ['F-6', 'Casa noturna / boate', 600],
      ['F-7', 'Salão de festas / auditório', 300], ['F-8', 'Restaurante / lanchonete', 300],
      ['F-9', 'Recreação pública / parque', 200], ['F-10', 'Exposição / feira', 500],
      ['F-11', 'Clube social', 300], ['F-12', 'Show / evento temporário', 300]],
  G: [['G-1', 'Garagem sem acesso de público', 200], ['G-2', 'Garagem com acesso de público', 200],
      ['G-3', 'Posto de abastecimento de combustível', 400], ['G-4', 'Oficina / manutenção de veículos', 300],
      ['G-5', 'Hangar', 200], ['G-6', 'Estacionamento de veículos de carga', 300]],
  H: [['H-1', 'Hospital veterinário', 300], ['H-2', 'Clínica / consultório sem internação', 300],
      ['H-3', 'Hospital com internação', 300], ['H-4', 'Repartição pública / quartel', 300],
      ['H-5', 'Asilo / orfanato / instituição assistencial', 300], ['H-6', 'Presídio / instituição penal', 300]],
  I: [['I-1', 'Indústria de baixo risco', 300], ['I-2', 'Indústria de médio risco', 700],
      ['I-3', 'Indústria de alto risco', 1200]],
  J: [['J-1', 'Depósito de baixo risco', 300], ['J-2', 'Depósito de médio risco', 700],
      ['J-3', 'Depósito de alto risco', 1200], ['J-4', 'Depósito de líquidos inflamáveis', 2000]],
  L: [['L-1', 'Comércio de explosivos', 1200], ['L-2', 'Indústria de explosivos', 1200],
      ['L-3', 'Depósito de explosivos', 1200]],
  M: [['M-1', 'Túnel', 300], ['M-2', 'Central de GLP / gás', 500], ['M-3', 'Central de energia', 300],
      ['M-5', 'Silo', 700], ['M-7', 'Pátio de contêineres', 700], ['M-8', 'Agronegócio / fazenda', 300]]
};

function ppciClassificar(d) {
  var uf = d.uf || 'BA';
  var est = PPCI_ESTADOS[uf] || PPCI_ESTADOS.BA;
  var area = Number(d.area) || 0;
  var pav = Number(d.pavimentos) || 1;
  var altura = Number(d.altura) || 0;
  var lot = Number(d.lotacao) || 0;
  var carga = Number(d.carga) || 0;
  var glp = d.temGlp ? (Number(d.glp) || 0) : 0;
  var liq = d.temLiquidos ? (Number(d.liquidos) || 0) : 0;
  var riscoCarga = carga <= 0 ? 'A confirmar em vistoria'
    : (carga <= 300 ? 'Baixa' : (carga <= 1200 ? 'Média' : 'Alta'));

  function foraDoLimite(tier) {
    var motivos = [];
    if (!tier) return ['sem faixa definida'];
    if (tier.areaMax && area > tier.areaMax) motivos.push('área de ' + area + ' m² acima do limite de ' + tier.areaMax + ' m²');
    if (tier.pavMax && pav > tier.pavMax) motivos.push(pav + ' pavimentos acima do limite de ' + tier.pavMax);
    if (tier.alturaMax && altura > tier.alturaMax) motivos.push('altura de ' + altura + ' m acima do limite de ' + tier.alturaMax + ' m');
    if (tier.lotacaoMax && lot > tier.lotacaoMax) motivos.push('lotação de ' + lot + ' pessoas acima do limite de ' + tier.lotacaoMax);
    if (tier.glpMax !== undefined && glp > tier.glpMax) motivos.push('GLP de ' + glp + ' kg acima do limite de ' + tier.glpMax + ' kg');
    if (tier.liqMax !== undefined && liq > tier.liqMax) motivos.push('líquidos inflamáveis de ' + liq + ' L acima do limite de ' + tier.liqMax + ' L');
    if (tier.cargaMax && carga > tier.cargaMax) motivos.push('carga de incêndio de ' + carga + ' MJ/m² acima do limite de ' + tier.cargaMax + ' MJ/m²');
    return motivos;
  }
  var agravantes = [];
  if (d.ocupacaoGrupo === 'L') agravantes.push('ocupação do Grupo L (explosivos)');
  if (d.subsolo === 'ocupado') agravantes.push('subsolo com ocupação diversa de estacionamento');
  if (carga > 1200) agravantes.push('carga de incêndio alta (acima de 1.200 MJ/m²)');
  if (d.patrimonio && uf === 'MG') agravantes.push('patrimônio histórico-cultural (eleva o risco em MG)');

  var criterios = [];
  var escolhido = null;
  var faixas = [];
  if (est.dispensa) faixas.push(est.dispensa);
  faixas.push(est.simplificado);
  if (est.intermediario) faixas.push(est.intermediario);
  if (!agravantes.length && area > 0) {
    for (var i = 0; i < faixas.length; i++) {
      if (!foraDoLimite(faixas[i]).length) { escolhido = faixas[i]; break; }
    }
  }
  var tipo, licenca, descricao;
  if (escolhido) {
    tipo = escolhido.nome;
    licenca = escolhido.licenca;
    descricao = escolhido === est.dispensa
      ? 'Edificação de baixo risco dispensada do licenciamento prévio, mantidas as medidas básicas de segurança e a fiscalização do Corpo de Bombeiros.'
      : 'Processo simplificado perante o ' + est.corpo + ', nos termos de ' + est.norma + '.';
    var lim = [];
    if (escolhido.areaMax) lim.push('área até ' + escolhido.areaMax + ' m²');
    if (escolhido.pavMax) lim.push('até ' + escolhido.pavMax + ' pavimento(s)');
    if (escolhido.alturaMax) lim.push('altura até ' + escolhido.alturaMax + ' m');
    if (escolhido.lotacaoMax) lim.push('lotação até ' + escolhido.lotacaoMax + ' pessoas');
    if (escolhido.glpMax !== undefined) lim.push('GLP até ' + escolhido.glpMax + ' kg');
    if (escolhido.liqMax !== undefined) lim.push('líquidos inflamáveis até ' + escolhido.liqMax + ' L');
    criterios.push('Enquadrado nos limites do ' + est.corpo + ' para esta faixa: ' + lim.join(', ') + '.');
    if (escolhido.obs) criterios.push(escolhido.obs);
    if (escolhido.confirmado === false) {
      criterios.push('Atenção: os limites desta faixa não foram confirmados em fonte oficial acessível na pesquisa; conferir na norma vigente do ' + est.corpo + ' antes do protocolo.');
    }
  } else {
    tipo = est.completo.nome;
    licenca = est.completo.licenca;
    descricao = 'Projeto completo, com análise prévia do ' + est.corpo + ' e vistoria para emissão da licença, nos termos de ' + est.norma + '.';
    var motivos = agravantes.slice();
    var ultima = faixas[faixas.length - 1];
    foraDoLimite(ultima).forEach(function (m) { motivos.push(m); });
    if (area <= 0) motivos.push('área construída não informada');
    criterios.push('Fora dos limites do processo simplificado em ' + est.nome + ': ' +
      (motivos.length ? motivos.join('; ') : 'características de maior risco') + '.');
  }
  if (d.subsolo === 'estacionamento') criterios.push('Subsolo exclusivamente para estacionamento.');
  if (glp > 0) criterios.push('GLP de ' + glp + ' kg a atender à norma específica do estado.');
  if (liq > 0) criterios.push('Líquidos inflamáveis de ' + liq + ' L a atender à norma específica do estado.');

  var medidas = [
    'Acesso de viatura na edificação',
    'Saídas de emergência dimensionadas conforme a norma aplicável',
    'Sinalização de emergência',
    'Iluminação de emergência',
    'Extintores portáteis distribuídos conforme o risco e a distância máxima de percurso',
    'Controle de materiais de acabamento e revestimento (CMAR)'
  ];
  if (area > 750 || pav > 3 || carga > 300) medidas.push('Sistema de hidrantes e mangotinhos (quando exigido)');
  if (lot > 100 || d.ocupacaoGrupo === 'F' || area > 750) {
    medidas.push('Sistema de detecção e alarme de incêndio (quando exigido)');
    medidas.push('Brigada de incêndio conforme população e ocupação');
  }
  if (pav > 1) medidas.push('Segurança estrutural contra incêndio, quando aplicável');
  if (glp > 0) medidas.push('Central de GLP conforme a norma específica, com afastamentos e ventilação');
  if (liq > 0) medidas.push('Armazenamento de líquidos inflamáveis conforme a norma específica');
  return {
    uf: uf, estado: est.nome, corpo: est.corpo, norma: est.norma, fonte: est.fonte,
    tipo: tipo, licenca: licenca, descricao: descricao, criterios: criterios,
    medidas: medidas, riscoCarga: riscoCarga
  };
}
function ppciRelatorioHtml(d, r) {
  function esc(s) {
    return String(s === undefined || s === null || s === '' ? 'Não informado' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  var hoje = new Date().toLocaleDateString('pt-BR');
  var ocup = (PPCI_OCUPACOES.filter(function (o) { return o[0] === d.ocupacaoGrupo; })[0] || [])[1] || '';
  var sub = { nao: 'Não possui', estacionamento: 'Exclusivamente estacionamento', ocupado: 'Com ocupação' }[d.subsolo] || 'Não informado';
  function linha(k, v) {
    return '<tr><td class="k">' + esc(k) + '</td><td>' + esc(v) + '</td></tr>';
  }
  return '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">' +
    '<title>Relatório Técnico de Classificação PPCI — Valis Engenharia</title><style>' +
    'body{font-family:Arial,Helvetica,sans-serif;color:#222;background:#fff;margin:40px}' +
    'h1{color:#8a6d2f;letter-spacing:2px;margin:0}.sub{color:#666;font-size:12px;margin:4px 0 14px}' +
    '.linha{border-top:3px solid #c8b272;margin-bottom:22px}h2{text-align:center;font-size:18px;letter-spacing:1px}' +
    '.centro{text-align:center;color:#666;font-size:12px;margin-bottom:20px}' +
    '.secao{background:#c8b272;color:#181819;font-weight:bold;padding:7px 10px;border-radius:4px;margin:18px 0 0}' +
    'table{width:100%;border-collapse:collapse}td{border:1px solid #ccc;padding:8px 10px;font-size:14px}' +
    'td.k{font-weight:bold;width:38%;background:#f7f3e8}.caixa{border:1px solid #ccc;border-radius:6px;padding:12px 14px;margin-top:8px}' +
    'ul{font-size:14px;line-height:1.7}.assinatura{text-align:center;margin-top:44px;font-size:14px}' +
    '.assinatura .risco{border-top:1px solid #222;width:320px;margin:0 auto 8px}' +
    '.rodape{border-top:1px solid #ccc;margin-top:34px;padding-top:8px;color:#777;font-size:11px;text-align:center}' +
    '@media print{body{margin:18px}.noprint{display:none}}' +
    '.btn{background:#c8b272;border:none;border-radius:24px;padding:13px 34px;font-size:15px;font-weight:bold;cursor:pointer}' +
    '</style></head><body>' +
    '<h1>VALIS ENGENHARIA</h1><p class="sub">Projetos • Regularização • PPCI • Segurança Contra Incêndio</p><div class="linha"></div>' +
    '<h2>RELATÓRIO TÉCNICO DE CLASSIFICAÇÃO PPCI</h2>' +
    '<p class="centro">Análise preliminar de enquadramento conforme ' + esc(r.norma) + ' (' + esc(r.corpo) + ')</p>' +
    '<div class="secao">1. Identificação do Cliente</div><table>' +
    linha('Cliente', d.cliente) + linha('CPF / CNPJ', d.documento) +
    linha('Endereço da Edificação', d.endereco) +
    linha('Município / UF', (d.cidade || 'Não informado') + ' / ' + r.uf) + '</table>' +
    '<div class="secao">2. Caracterização da Edificação</div><table>' +
    linha('Tipo de Ocupação', d.ocupacao || ocup) +
    linha('Grupo / Divisão', (d.divisao || d.ocupacaoGrupo) + ' — ' + ocup) +
    linha('Área Construída', d.area ? d.area + ' m²' : '') +
    linha('Altura', d.altura ? d.altura + ' m' : '') +
    linha('Número de Pavimentos', d.pavimentos ? d.pavimentos + ' pavimento(s)' : '') +
    linha('População Estimada', d.lotacao ? d.lotacao + ' pessoas' : '') +
    linha('Subsolo', sub) +
    linha('Patrimônio Histórico', d.patrimonio ? 'Sim' : 'Não') + '</table>' +
    '<div class="secao">3. Carga de Incêndio e Riscos Específicos</div><table>' +
    linha('Carga de Incêndio Estimada', d.carga ? d.carga + ' MJ/m² — risco ' + r.riscoCarga : r.riscoCarga + ' (a confirmar em vistoria)') +
    linha('GLP', d.temGlp ? (d.glp || 0) + ' kg' : 'Não possui') +
    linha('Líquidos Inflamáveis', d.temLiquidos ? (d.liquidos || 0) + ' L' : 'Não possui') +
    linha('Sistema Hidráulico Existente', 'A verificar em vistoria') +
    linha('Casa de Máquinas / Áreas Técnicas', 'A verificar em vistoria') + '</table>' +
    '<div class="secao">4. Resultado do Enquadramento</div><div class="caixa">' +
    '<p><strong>Classificação:</strong> ' + esc(r.tipo) + '</p>' +
    '<p><strong>Documento Aplicável:</strong> ' + esc(r.licenca) + '</p>' +
    '<p><strong>Descrição:</strong> ' + esc(r.descricao) + '</p>' +
    '<p><strong>Justificativa:</strong> ' + esc(r.criterios.join(' ')) + '</p></div>' +
    '<div class="secao">5. Medidas de Proteção Contra Incêndio Requeridas</div><ul>' +
    r.medidas.map(function (m) { return '<li>' + esc(m) + ';</li>'; }).join('') + '</ul>' +
    '<div class="secao">6. Conclusão Técnica</div><div class="caixa"><p>Conclui-se, com base nas informações ' +
    'fornecidas e nos critérios preliminares de ' + esc(r.norma) + ', que a edificação enquadra-se como ' +
    esc(r.tipo) + ', sendo aplicável o documento ' + esc(r.licenca) + '. A confirmação definitiva do ' +
    'enquadramento e das medidas de proteção depende de vistoria técnica presencial, análise de projetos e ' +
    'verificação das condições reais da edificação, bem como da edição vigente da norma estadual no protocolo.</p></div>' +
    '<div class="assinatura"><div class="risco"></div>' + esc(d.responsavel || 'Ellen Libório') +
    '<br>Engenheira Civil — ' + esc(d.registro || 'CREA-BA nº 0520187083') + '<br>Valis Engenharia</div>' +
    '<p class="rodape">Relatório emitido em ' + hoje + '. Documento técnico preliminar de referência interna — Valis Engenharia.</p>' +
    '<p class="noprint" style="text-align:center"><button class="btn" onclick="window.print()">Baixar PDF / Imprimir</button></p>' +
    '</body></html>';
}
function ppciForm(main, projects, prefill) {
  clear(main);
  var top = el('div', 'toolbar');
  top.appendChild(btn('Voltar para projetos', '', 'home', function () { go('projetos'); }));
  main.appendChild(top);
  main.appendChild(el('h2', 'section-title', 'Análise de classificação PPCI'));
  main.appendChild(el('p', 'greeting-sub',
    'Preencha os dados da edificação. Ao selecionar o estado, o sistema aplica a norma do Corpo de Bombeiros ' +
    'daquele estado, classifica o tipo de projeto e gera o relatório no padrão Valis para baixar ou imprimir.'));

  var form = el('form', 'ppci-form');
  form.addEventListener('submit', function (ev) { ev.preventDefault(); });
  function campo(label, input, span) {
    var f = el('div', 'field' + (span ? ' span-2' : ''));
    var id = 'ppci-' + Math.random().toString(36).slice(2, 9);
    input.id = id;
    var l = el('label', '', label);
    l.htmlFor = id;
    f.appendChild(l);
    f.appendChild(input);
    return f;
  }
  function texto(placeholder, value) {
    var i = el('input'); i.type = 'text'; i.placeholder = placeholder || '';
    if (value) i.value = value;
    return i;
  }
  function numero(placeholder, value) {
    var i = el('input'); i.type = 'number'; i.min = '0'; i.step = 'any'; i.placeholder = placeholder || '';
    if (value !== undefined && value !== null) i.value = value;
    return i;
  }
  function selecao(opcoes, value) {
    var s = el('select');
    opcoes.forEach(function (o) {
      var opt = el('option', '', o[1]); opt.value = o[0]; s.appendChild(opt);
    });
    if (value) s.value = value;
    return s;
  }
  function secao(titulo, campos) {
    var c = card('doc', titulo);
    var grid = el('div', 'form-grid');
    campos.forEach(function (x) { grid.appendChild(x); });
    c._body.appendChild(grid);
    form.appendChild(finishCard(c));
    return c;
  }

  var inCliente = texto('Digite o nome do cliente', prefill && prefill.clientName);
  var inDocumento = texto('CPF ou CNPJ do cliente');
  var inEndereco = texto('Endereço da edificação');
  var inCidade = texto('Município');
  var inUf = selecao(Object.keys(PPCI_ESTADOS).map(function (uf) {
    return [uf, PPCI_ESTADOS[uf].nome + ' (' + uf + ')'];
  }), 'BA');
  var inOcupacao = el('select');
  var inGrupo = selecao(PPCI_OCUPACOES.map(function (o) { return [o[0], o[0] + ' — ' + o[1]]; }), 'D');
  var inCarga = numero('Digite o valor em MJ/m²');
  var normaInfo = el('p', 'item-meta');
  secao('Dados gerais', [
    campo('Nome do cliente', inCliente, true),
    campo('CPF / CNPJ', inDocumento), campo('Município', inCidade),
    campo('Endereço da edificação', inEndereco, true),
    campo('Selecione o estado', inUf), campo('Grupo de ocupação', inGrupo),
    campo('Ocupação (carrega conforme o grupo)', inOcupacao, true),
    campo('Carga de incêndio (MJ/m²)', inCarga)
  ]);
  form.appendChild(normaInfo);

  var inArea = numero('Ex.: 850');
  var inAltura = numero('Ex.: 6');
  var inPav = numero('', 1);
  var inLotacao = numero('Ex.: 50');
  var inSubsolo = selecao([
    ['nao', 'Não possui'], ['estacionamento', 'Só estacionamento'], ['ocupado', 'Com ocupação']
  ], 'nao');
  var inPatrimonio = selecao([['nao', 'Não'], ['sim', 'Sim']], 'nao');
  var inLiquidos = numero('Litros');
  var inGlp = numero('Quilos');
  var chkLiquidos = el('input'); chkLiquidos.type = 'checkbox';
  var chkGlp = el('input'); chkGlp.type = 'checkbox';
  function risco(label, hint, chk, input) {
    var row = el('div', 'ppci-risco');
    var grow = el('div', 'grow');
    grow.appendChild(el('span', 'item-title', label));
    grow.appendChild(el('span', 'item-meta', hint));
    row.appendChild(grow);
    row.appendChild(input);
    var sw = el('label', 'ppci-switch');
    sw.appendChild(chk);
    sw.appendChild(el('span', 'ppci-slider'));
    row.appendChild(sw);
    input.disabled = true;
    chk.addEventListener('change', function () { input.disabled = !chk.checked; atualizar(); });
    return row;
  }
  var carac = secao('Características da edificação', [
    campo('Área construída (m²)', inArea), campo('Altura (m)', inAltura),
    campo('Nº de pavimentos', inPav, true),
    campo('Lotação (pessoas)', inLotacao), campo('Tipo de subsolo', inSubsolo),
    campo('Patrimônio histórico', inPatrimonio)
  ]);
  carac._body.appendChild(el('p', 'ppci-riscos-titulo', 'Riscos específicos e sistemas'));
  carac._body.appendChild(risco('Líquidos inflamáveis', 'Possui armazenamento?', chkLiquidos, inLiquidos));
  carac._body.appendChild(risco('Gás (GLP)', 'Possui central de gás?', chkGlp, inGlp));

  var inResponsavel = texto('Responsável técnico', 'Ellen Libório');
  var inRegistro = texto('Registro profissional', 'CREA-BA nº 0520187083');
  var inProjeto = selecao([['', 'Criar projeto novo para este relatório']].concat(
    (projects || []).map(function (p) { return [p.id, projectTitle(p)]; })),
    prefill ? prefill.id : '');
  secao('Relatório', [
    campo('Responsável técnico', inResponsavel), campo('Registro profissional', inRegistro),
    campo('Documento salvo em (obrigatório)', inProjeto, true)
  ]);

  var resultado = el('div', 'ppci-resultado');
  form.appendChild(resultado);
  main.appendChild(form);

  function carregarOcupacoes() {
    var lista = PPCI_OCUPACOES_DETALHE[inGrupo.value] || [];
    clear(inOcupacao);
    lista.forEach(function (o, i) {
      var opt = el('option', '', o[0] + ' — ' + o[1] + ' (' + o[2] + ' MJ/m²)');
      opt.value = String(i);
      inOcupacao.appendChild(opt);
    });
    aplicarCarga();
  }
  function ocupacaoSelecionada() {
    var lista = PPCI_OCUPACOES_DETALHE[inGrupo.value] || [];
    return lista[Number(inOcupacao.value) || 0] || null;
  }
  function aplicarCarga() {
    var o = ocupacaoSelecionada();
    if (o) inCarga.value = o[2];
  }
  inGrupo.addEventListener('change', function () { carregarOcupacoes(); atualizar(); });
  inOcupacao.addEventListener('change', function () { aplicarCarga(); atualizar(); });
  carregarOcupacoes();

  function dados() {
    return {
      cliente: inCliente.value.trim(), documento: inDocumento.value.trim(),
      endereco: inEndereco.value.trim(), cidade: inCidade.value.trim(), uf: inUf.value,
      ocupacao: (ocupacaoSelecionada() ? ocupacaoSelecionada()[1] : ''),
      divisao: (ocupacaoSelecionada() ? ocupacaoSelecionada()[0] : ''),
      ocupacaoGrupo: inGrupo.value, carga: inCarga.value,
      area: inArea.value, altura: inAltura.value, pavimentos: inPav.value,
      lotacao: inLotacao.value, subsolo: inSubsolo.value,
      patrimonio: inPatrimonio.value === 'sim',
      temLiquidos: chkLiquidos.checked, liquidos: inLiquidos.value,
      temGlp: chkGlp.checked, glp: inGlp.value,
      responsavel: inResponsavel.value.trim(), registro: inRegistro.value.trim()
    };
  }
  function atualizar() {
    var d = dados();
    var r = ppciClassificar(d);
    normaInfo.textContent = 'Norma aplicada: ' + r.norma + ' — ' + r.corpo + '.';
    clear(resultado);
    var head = el('div', 'ppci-resultado-head');
    head.appendChild(el('span', 'ppci-resultado-titulo', 'Resultado da análise'));
    head.appendChild(badge(r.uf, 'muted'));
    resultado.appendChild(head);
    resultado.appendChild(el('p', 'ppci-resultado-label', 'Tipo de enquadramento'));
    resultado.appendChild(el('p', 'ppci-resultado-tipo', r.tipo));
    var lic = el('div', 'ppci-licenca');
    var licLine = el('p');
    licLine.appendChild(el('strong', 'ppci-licenca-nome', 'Licença:  '));
    licLine.appendChild(el('strong', '', r.licenca));
    lic.appendChild(licLine);
    lic.appendChild(el('p', '', 'Descrição: ' + r.descricao));
    resultado.appendChild(lic);
    resultado.appendChild(el('p', 'ppci-resultado-label', 'Critérios aplicados (' + r.corpo + ')'));
    r.criterios.forEach(function (c) {
      resultado.appendChild(el('p', 'ppci-criterio', c));
    });
    var actions = el('div', 'card-actions');
    actions.appendChild(btn('Gerar relatório em PDF (salva no projeto)', 'btn-gold btn-block', 'doc', function () {
      var dd = dados();
      if (!dd.cliente) { toast('Informe o nome do cliente para salvar o relatório.', true); return; }
      var html = ppciRelatorioHtml(dd, ppciClassificar(dd));
      var w = window.open('', '_blank');
      if (!w) { toast('Permita pop-ups para abrir o relatório.', true); return; }
      w.document.write(html);
      w.document.close();
      var nome = 'Relatório de classificação PPCI — ' + dd.cliente + '.html';
      var garantirProjeto = inProjeto.value
        ? Promise.resolve(inProjeto.value)
        : api('/projects', {
            method: 'POST',
            body: {
              title: 'PPCI — ' + dd.cliente, serviceType: 'PPCI', status: 'em_andamento',
              summary: 'Análise de classificação PPCI gerada no sistema.'
            }
          }).then(function (res) {
            var id = res.project && res.project.id;
            if (id) {
              var opt = el('option', '', 'PPCI — ' + dd.cliente);
              opt.value = id;
              inProjeto.appendChild(opt);
              inProjeto.value = id;
            }
            return id;
          });
      garantirProjeto.then(function (projectId) {
        if (!projectId) throw new Error('Não foi possível criar o projeto para salvar.');
        return api('/documents', {
          method: 'POST',
          body: {
            projectId: projectId, name: nome, mimeType: 'text/html',
            contentBase64: btoa(unescape(encodeURIComponent(html))),
            category: 'PPCI', isApprovedDelivery: false
          }
        });
      }).then(function () {
        toast('Relatório gerado e salvo nos documentos do projeto.');
      }).catch(function (err) {
        toast('Relatório aberto, mas não salvou: ' + err.message, true);
      });
    }));
    var fonteLine = el('p', 'item-meta');
    fonteLine.appendChild(el('span', '', 'Fonte oficial da norma: '));
    var fonteLink = el('a', '', r.corpo);
    fonteLink.href = r.fonte; fonteLink.target = '_blank'; fonteLink.rel = 'noopener';
    fonteLine.appendChild(fonteLink);
    resultado.appendChild(fonteLine);
    resultado.appendChild(actions);
  }
  form.addEventListener('input', atualizar);
  form.addEventListener('change', atualizar);
  atualizar();
}

function staffProjects(main) {
  return loadProjects(true).then(function (projects) {
    clear(main);
    var toolbar = el('div', 'toolbar');
    if (isOwner()) {
      toolbar.appendChild(btn('Novo projeto', 'btn-gold', 'plus', function () {
        projectModal(null, function () { go('projetos'); });
      }));
    }
    toolbar.appendChild(btn('Nova análise PPCI', '', 'doc', function () {
      ppciForm(main, projects, null);
    }));
    main.appendChild(toolbar);
    if (!projects.length) {
      main.appendChild(emptyState('folder', 'Nenhum projeto ainda', isOwner()
        ? 'Use "Novo projeto" para cadastrar o primeiro.'
        : 'Nenhum projeto foi atribuído a você ainda. Fale com o proprietário se isso não estiver certo.'));
      return;
    }
    var grid = el('div', 'grid');
    projects.forEach(function (p) {
      var c = card('folder', projectTitle(p));
      var statusLine = el('p');
      statusLine.appendChild(badge(labelOf(PROJECT_STATUS, p.status), statusBadgeKind(p.status)));
      c._body.appendChild(statusLine);
      c._body.appendChild(kvGrid([
        ['Cliente', p.clientName],
        ['Responsável', p.responsibleName],
        ['Serviço', p.serviceType],
        ['Previsão de entrega', fmtDate(p.deliveryForecast)]
      ]));
      if (p.summary) c._body.appendChild(el('p', '', p.summary));
      if (p.progress !== undefined && p.progress !== null) c._body.appendChild(progressBar(p.progress));
      c._actions.appendChild(btn('Editar', 'btn-gold', 'request', function () {
        projectModal(p, function () { go('projetos'); });
      }));
      c._actions.appendChild(btn('Documentos', '', 'doc', function () { go('documentos'); }));
      c._actions.appendChild(btn('Análise PPCI', '', 'checkCircle', function () {
        ppciForm(main, projects, p);
      }));
      grid.appendChild(finishCard(c));
    });
    main.appendChild(grid);
  });
}
VIEWS['proprietario:projetos'] = staffProjects;
VIEWS['funcionario:projetos'] = staffProjects;

function taskModal(task, projects, onDone) {
  return loadUsers().then(function () {
    var fields = [
      { name: 'title', label: 'Título da tarefa', required: true, span: 2, value: task ? task.title : '' },
      {
        name: 'projectId', label: 'Projeto', type: 'select',
        value: task && task.projectId ? String(task.projectId) : '',
        options: [{ value: '', label: 'Sem projeto' }].concat(projectOptions(projects))
      },
      {
        name: 'priority', label: 'Prioridade', type: 'select',
        value: task ? task.priority || 'media' : 'media',
        options: Object.keys(TASK_PRIORITY).map(function (k) { return { value: k, label: TASK_PRIORITY[k] }; })
      },
      {
        name: 'status', label: 'Status', type: 'select',
        value: task ? task.status || 'pendente' : 'pendente',
        options: Object.keys(TASK_STATUS).map(function (k) { return { value: k, label: TASK_STATUS[k] }; })
      },
      {
        name: 'dueDate', label: 'Prazo', type: 'date',
        value: task && task.dueDate ? String(task.dueDate).slice(0, 10) : ''
      }
    ];
    if (isOwner()) {
      var staffUsers = state.users.filter(function (u) { return u.role !== 'cliente'; });
      fields.splice(2, 0, {
        name: 'assigneeId', label: 'Responsável', type: 'select',
        value: task && task.assigneeId ? String(task.assigneeId) : '',
        options: [{ value: '', label: 'Sem responsável' }].concat(
          staffUsers.map(function (u) { return { value: String(u.id), label: u.name }; }))
      });
    }
    return openModal({
      title: task ? 'Editar tarefa' : 'Nova tarefa',
      fields: fields,
      submitLabel: task ? 'Salvar alterações' : 'Criar tarefa',
      onSubmit: function (values) {
        var payload = {
          title: values.title,
          projectId: values.projectId || null,
          priority: values.priority,
          status: values.status,
          dueDate: values.dueDate || null
        };
        if (isOwner()) payload.assigneeId = values.assigneeId || null;
        else if (!task) payload.assigneeId = state.user.id;
        var request = task
          ? api('/tasks/' + encodeURIComponent(task.id), { method: 'PATCH', body: payload })
          : api('/tasks', { method: 'POST', body: payload });
        return request.then(function () {
          toast(task ? 'Tarefa atualizada.' : 'Tarefa criada.');
          if (onDone) onDone();
        });
      }
    });
  });
}

function staffTasks(main) {
  return Promise.all([api('/tasks'), loadProjects(true)]).then(function (results) {
    var tasks = asArray(results[0], ['tasks', 'items', 'data']);
    var projects = results[1];
    clear(main);
    var toolbar = el('div', 'toolbar');
    toolbar.appendChild(btn('Nova tarefa', 'btn-gold', 'plus', function () {
      taskModal(null, projects, function () { go('tarefas'); });
    }));
    main.appendChild(toolbar);
    if (!tasks.length) {
      main.appendChild(emptyState('tasks', 'Nenhuma tarefa ainda',
        'Use "Nova tarefa" para organizar o trabalho da equipe.'));
      return;
    }
    var groups = [['pendente', 'Pendentes'], ['em_andamento', 'Em andamento'], ['concluida', 'Concluídas']];
    groups.forEach(function (group) {
      var groupTasks = tasks.filter(function (t) { return (t.status || 'pendente') === group[0]; });
      if (!groupTasks.length) return;
      main.appendChild(el('h2', 'section-title', group[1] + ' (' + groupTasks.length + ')'));
      var grid = el('div', 'grid');
      groupTasks.forEach(function (t) {
        var c = card('tasks', t.title || 'Tarefa');
        var line = el('p');
        line.appendChild(badge(labelOf(TASK_STATUS, t.status), statusBadgeKind(t.status)));
        line.appendChild(el('span', '', ' '));
        line.appendChild(badge('Prioridade ' + labelOf(TASK_PRIORITY, t.priority || 'media'),
          t.priority === 'alta' || t.priority === 'urgente' ? 'danger' : 'muted'));
        c._body.appendChild(line);
        c._body.appendChild(kvGrid([
          ['Projeto', t.projectTitle],
          ['Responsável', t.assigneeName],
          ['Prazo', t.dueDate ? fmtDate(t.dueDate) : 'Sem prazo']
        ]));
        if (t.status !== 'concluida') {
          c._actions.appendChild(btn('Concluir', 'btn-gold', 'check', function () {
            api('/tasks/' + encodeURIComponent(t.id), { method: 'PATCH', body: { status: 'concluida' } })
              .then(function () { toast('Tarefa concluída.'); go('tarefas'); })
              .catch(function (err) { toast(err.message, true); });
          }));
        }
        c._actions.appendChild(btn('Editar', '', 'request', function () {
          taskModal(t, projects, function () { go('tarefas'); });
        }));
        grid.appendChild(finishCard(c));
      });
      main.appendChild(grid);
    });
  });
}
VIEWS['proprietario:tarefas'] = staffTasks;
VIEWS['funcionario:tarefas'] = staffTasks;

function eventModal(event, projects, onDone, presetDate) {
  function toLocalInput(value) {
    var d = parseDate(value);
    if (!d) return '';
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
      'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  return openModal({
    title: event ? 'Editar compromisso' : 'Novo compromisso',
    fields: [
      { name: 'title', label: 'Título', required: true, span: 2, value: event ? event.title : '', placeholder: 'Ex.: Reunião com o cliente' },
      { name: 'startsAt', label: 'Início', type: 'datetime-local', required: true, value: event ? toLocalInput(event.startsAt) : (presetDate || '') },
      { name: 'endsAt', label: 'Término', type: 'datetime-local', value: event ? toLocalInput(event.endsAt) : '' },
      {
        name: 'projectId', label: 'Projeto relacionado', type: 'select',
        value: event && event.projectId ? String(event.projectId) : '',
        options: [{ value: '', label: 'Sem projeto' }].concat(projectOptions(projects))
      },
      { name: 'notes', label: 'Observações', type: 'textarea', value: event ? event.notes : '' }
    ],
    submitLabel: event ? 'Salvar alterações' : 'Agendar',
    submitIcon: 'calendar',
    onSubmit: function (values) {
      var payload = {
        title: values.title,
        startsAt: values.startsAt ? new Date(values.startsAt).toISOString() : null,
        endsAt: values.endsAt ? new Date(values.endsAt).toISOString() : null,
        projectId: values.projectId || null,
        notes: values.notes || ''
      };
      var request = event
        ? api('/events/' + encodeURIComponent(event.id), { method: 'PATCH', body: payload })
        : api('/events', { method: 'POST', body: payload });
      return request.then(function () {
        toast(event ? 'Compromisso atualizado.' : 'Compromisso agendado.');
        if (onDone) onDone();
      });
    }
  });
}

function staffAgenda(main) {
  return Promise.all([api('/events'), loadProjects(true)]).then(function (results) {
    var events = asArray(results[0], ['events', 'items', 'data'])
      .sort(function (a, b) { return String(a.startsAt || '').localeCompare(String(b.startsAt || '')); });
    var projects = results[1];
    clear(main);
    var hoje = new Date();
    var cursor = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    var selecionado = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());

    var toolbar = el('div', 'toolbar agenda-toolbar');
    toolbar.appendChild(el('p', 'greeting-sub', 'Gerencie compromissos e tarefas importantes.'));
    toolbar.appendChild(btn('Adicionar compromisso', 'btn-gold agenda-add', 'plus', function () {
      eventModal(null, projects, function () { go('agenda'); });
    }));
    main.appendChild(toolbar);

    var layout = el('div', 'agenda-layout');
    var calCard = card('calendar', 'Calendário');
    var sideCard = card('calendar', 'Próximos compromissos');
    layout.appendChild(calCard);
    layout.appendChild(sideCard);
    main.appendChild(layout);
    var diaHolder = el('div');
    main.appendChild(diaHolder);

    function chaveDia(d) {
      return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    }
    var porDia = {};
    events.forEach(function (e) {
      var d = parseDate(e.startsAt);
      if (!d) return;
      var k = chaveDia(d);
      (porDia[k] = porDia[k] || []).push(e);
    });
    var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho',
      'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

    function eventActions(c, e) {
      c._actions.appendChild(btn('Editar', 'btn-gold btn-small', 'request', function () {
        eventModal(e, projects, function () { go('agenda'); });
      }));
      c._actions.appendChild(btn('Excluir', 'btn-danger btn-small', 'trash', function () {
        confirmModal('Excluir compromisso',
          'Excluir "' + (e.title || 'este compromisso') + '" da agenda?', 'Sim, excluir', true)
          .then(function (confirmed) {
            if (!confirmed) return;
            return api('/events/' + encodeURIComponent(e.id), { method: 'DELETE' })
              .then(function () { toast('Compromisso excluído.'); go('agenda'); })
              .catch(function (err) { toast(err.message, true); });
          });
      }));
    }
    function renderDia() {
      clear(diaHolder);
      var lista = porDia[chaveDia(selecionado)] || [];
      diaHolder.appendChild(el('h2', 'section-title',
        'Compromissos de ' + selecionado.getDate() + ' de ' + MESES[selecionado.getMonth()] +
        ' de ' + selecionado.getFullYear()));
      if (!lista.length) {
        diaHolder.appendChild(emptyState('calendar', 'Nenhum compromisso neste dia',
          'Clique em "Adicionar compromisso" ou em outro dia do calendário.'));
        return;
      }
      var grid = el('div', 'grid');
      lista.forEach(function (e) {
        var c = card('calendar', e.title || 'Compromisso');
        c._body.appendChild(kvGrid([
          ['Início', fmtDateTime(e.startsAt)],
          ['Término', e.endsAt ? fmtDateTime(e.endsAt) : '—'],
          ['Projeto', e.projectTitle]
        ]));
        if (e.notes) c._body.appendChild(el('p', '', e.notes));
        eventActions(c, e);
        grid.appendChild(finishCard(c));
      });
      diaHolder.appendChild(grid);
    }
    function renderCalendario() {
      clear(calCard._body);
      var nav = el('div', 'agenda-nav');
      nav.appendChild(btn('‹', 'btn-small', null, function () {
        cursor = new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1); renderCalendario();
      }));
      nav.appendChild(el('strong', 'agenda-mes',
        MESES[cursor.getMonth()] + ' de ' + cursor.getFullYear()));
      nav.appendChild(btn('›', 'btn-small', null, function () {
        cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1); renderCalendario();
      }));
      nav.appendChild(btn('Hoje', 'btn-small', null, function () {
        cursor = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
        selecionado = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
        renderCalendario(); renderDia();
      }));
      calCard._body.appendChild(nav);
      var grade = el('div', 'agenda-grade');
      ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].forEach(function (d) {
        grade.appendChild(el('span', 'agenda-semana', d));
      });
      var primeiro = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
      var diasNoMes = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
      for (var v = 0; v < primeiro.getDay(); v++) grade.appendChild(el('span', 'agenda-dia vazio'));
      for (var dia = 1; dia <= diasNoMes; dia++) {
        (function (dia) {
          var data = new Date(cursor.getFullYear(), cursor.getMonth(), dia);
          var temEvento = !!(porDia[chaveDia(data)] || []).length;
          var b = el('button', 'agenda-dia' + (temEvento ? ' com-compromisso' : '') +
            (chaveDia(data) === chaveDia(hoje) ? ' hoje' : '') +
            (chaveDia(data) === chaveDia(selecionado) ? ' selecionado' : ''));
          b.type = 'button';
          b.appendChild(el('span', '', String(dia)));
          if (temEvento) b.appendChild(el('span', 'agenda-ponto'));
          b.title = temEvento
            ? (porDia[chaveDia(data)].length + ' compromisso(s) — clique para ver')
            : 'Clique para agendar neste dia';
          b.addEventListener('click', function () {
            selecionado = data;
            renderCalendario(); renderDia();
            if (!temEvento) {
              function pad(n) { return (n < 10 ? '0' : '') + n; }
              eventModal(null, projects, function () { go('agenda'); },
                data.getFullYear() + '-' + pad(data.getMonth() + 1) + '-' + pad(data.getDate()) + 'T09:00');
            }
          });
          grade.appendChild(b);
        })(dia);
      }
      calCard._body.appendChild(grade);
      calCard._body.appendChild(el('p', 'item-meta',
        'Dias dourados têm compromisso. Clique num dia para ver ou agendar.'));
    }
    function renderProximos() {
      clear(sideCard._body);
      var agora = new Date();
      var proximos = events.filter(function (e) {
        var d = parseDate(e.startsAt);
        return d && d >= new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
      }).slice(0, 5);
      if (!proximos.length) {
        sideCard._body.appendChild(emptyState('calendar', 'Nada por aqui',
          'Nenhum compromisso próximo. Adicione o primeiro pelo botão acima.'));
        return;
      }
      proximos.forEach(function (e) {
        var item = el('div', 'agenda-proximo');
        var d = parseDate(e.startsAt);
        var dataBox = el('div', 'agenda-proximo-data');
        dataBox.appendChild(el('strong', '', String(d.getDate())));
        dataBox.appendChild(el('span', '', MESES[d.getMonth()].slice(0, 3)));
        item.appendChild(dataBox);
        var grow = el('div', 'grow');
        grow.appendChild(el('span', 'item-title', e.title || 'Compromisso'));
        grow.appendChild(el('span', 'item-meta',
          fmtDateTime(e.startsAt) + (e.projectTitle ? ' · ' + e.projectTitle : '')));
        item.appendChild(grow);
        item.addEventListener('click', function () {
          selecionado = new Date(d.getFullYear(), d.getMonth(), d.getDate());
          cursor = new Date(d.getFullYear(), d.getMonth(), 1);
          renderCalendario(); renderDia();
        });
        sideCard._body.appendChild(item);
      });
    }
    renderCalendario();
    renderProximos();
    renderDia();
  });
}
VIEWS['proprietario:agenda'] = staffAgenda;
VIEWS['funcionario:agenda'] = staffAgenda;

function staffDocuments(main) {
  return loadProjects(true).then(function (projects) {
    clear(main);
    var currentProjectId = state.selectedProjectId && projects.some(function (p) {
      return String(p.id) === String(state.selectedProjectId);
    }) ? state.selectedProjectId : '';
    var toolbar = el('div', 'toolbar');
    var field = el('div', 'field field-narrow');
    var label = el('label', '', 'Filtrar por projeto');
    label.htmlFor = 'docProjectFilter';
    var select = el('select');
    select.id = 'docProjectFilter';
    var allOpt = el('option', '', 'Todos os projetos');
    allOpt.value = '';
    select.appendChild(allOpt);
    projects.forEach(function (p) {
      var opt = el('option', '', projectTitle(p));
      opt.value = String(p.id);
      select.appendChild(opt);
    });
    select.value = currentProjectId;
    field.appendChild(label);
    field.appendChild(select);
    toolbar.appendChild(field);
    toolbar.appendChild(btn('Enviar documento', 'btn-gold', 'upload', function () {
      uploadDocumentModal(select.value || null, projects, function () { go('documentos'); });
    }));
    main.appendChild(toolbar);

    var holder = el('div');
    main.appendChild(holder);
    function load() {
      clear(holder);
      holder.appendChild(loadingState('Carregando documentos...'));
      var path = '/documents' + (select.value ? '?projectId=' + encodeURIComponent(select.value) : '');
      api(path).then(function (data) {
        clear(holder);
        var documents = asArray(data, ['documents', 'items', 'data']);
        if (!documents.length) {
          holder.appendChild(emptyState('doc', 'Nenhum documento',
            'Nenhum arquivo encontrado para este filtro. Envie o primeiro documento pelo botão acima.'));
          return;
        }
        var c = card('doc', 'Documentos (' + documents.length + ')');
        var ul = el('ul', 'item-list');
        documents.forEach(function (d) {
          var toggle = btn(d.isApprovedDelivery ? 'Remover de Entregas Aprovadas' : 'Marcar como entrega aprovada',
            'btn-small', 'checkCircle', function () {
              api('/documents/' + encodeURIComponent(d.id), {
                method: 'PATCH', body: { isApprovedDelivery: !d.isApprovedDelivery }
              }).then(function () {
                toast(d.isApprovedDelivery
                  ? 'Documento removido das Entregas Aprovadas.'
                  : 'Documento marcado como entrega aprovada.');
                load();
              }).catch(function (err) { toast(err.message, true); });
            });
          ul.appendChild(documentListItem(d, [toggle]));
        });
        c._body.appendChild(ul);
        holder.appendChild(finishCard(c));
      }).catch(function (err) {
        clear(holder);
        holder.appendChild(errorState(err.message, load));
      });
    }
    select.addEventListener('change', function () {
      state.selectedProjectId = select.value;
      sessionStorage.setItem('valis_project', select.value);
      load();
    });
    load();
  });
}
VIEWS['proprietario:documentos'] = staffDocuments;
VIEWS['funcionario:documentos'] = staffDocuments;

function staffRequests(main) {
  return api('/requests').then(function (data) {
    var requests = asArray(data, ['requests', 'items', 'data']);
    clear(main);
    if (!requests.length) {
      main.appendChild(emptyState('request', 'Nenhuma solicitação',
        'Quando um cliente pedir uma alteração, ela aparecerá aqui.'));
      return;
    }
    var open = requests.filter(function (r) {
      return ['concluida', 'recusada', 'cancelada'].indexOf(r.status) < 0;
    });
    var closed = requests.filter(function (r) {
      return ['concluida', 'recusada', 'cancelada'].indexOf(r.status) >= 0;
    });
    [['Em aberto', open], ['Encerradas', closed]].forEach(function (group) {
      if (!group[1].length) return;
      main.appendChild(el('h2', 'section-title', group[0] + ' (' + group[1].length + ')'));
      var grid = el('div', 'grid');
      group[1].forEach(function (r) {
        grid.appendChild(requestCard(r, true, function () { go('solicitacoes'); }));
      });
      main.appendChild(grid);
    });
  });
}
VIEWS['proprietario:solicitacoes'] = staffRequests;
VIEWS['funcionario:solicitacoes'] = staffRequests;

function staffApprovals(main) {
  return Promise.all([api('/approvals'), loadProjects(true)]).then(function (results) {
    var approvals = asArray(results[0], ['approvals', 'items', 'data']);
    var projects = results[1];
    clear(main);
    var toolbar = el('div', 'toolbar');
    toolbar.appendChild(btn('Solicitar aprovação do cliente', 'btn-gold', 'plus', function () {
      openModal({
        title: 'Solicitar aprovação',
        subtitle: 'O cliente verá o pedido na área dele e poderá aprovar ou recusar.',
        fields: [
          {
            name: 'projectId', label: 'Projeto', type: 'select', required: true, span: 2,
            options: projectOptions(projects, true)
          },
          { name: 'title', label: 'Título', required: true, span: 2, placeholder: 'Ex.: Aprovação da planta baixa — revisão 2' },
          { name: 'description', label: 'Descrição para o cliente', type: 'textarea' }
        ],
        submitLabel: 'Enviar para aprovação',
        submitIcon: 'send',
        onSubmit: function (values) {
          return api('/approvals', {
            method: 'POST',
            body: { projectId: values.projectId, title: values.title, description: values.description || '' }
          }).then(function () {
            toast('Pedido de aprovação enviado ao cliente.');
            go('aprovacoes');
          });
        }
      });
    }));
    main.appendChild(toolbar);
    if (!approvals.length) {
      main.appendChild(emptyState('checkCircle', 'Nenhuma aprovação ainda',
        'Solicite a aprovação de uma etapa pelo botão acima.'));
      return;
    }
    var grid = el('div', 'grid');
    approvals.forEach(function (a) {
      var c = card('checkCircle', a.title || 'Aprovação');
      var line = el('p');
      line.appendChild(badge(labelOf(APPROVAL_STATUS, a.status || 'pendente'),
        statusBadgeKind(a.status || 'pendente')));
      c._body.appendChild(line);
      c._body.appendChild(kvGrid([
        ['Projeto', a.projectTitle],
        ['Cliente', a.clientName],
        ['Solicitada em', a.createdAt ? fmtDate(a.createdAt) : '—'],
        ['Decisão em', a.decidedAt ? fmtDateTime(a.decidedAt) : '—']
      ]));
      if (a.description) c._body.appendChild(el('p', '', a.description));
      grid.appendChild(finishCard(c));
    });
    main.appendChild(grid);
  });
}
VIEWS['proprietario:aprovacoes'] = staffApprovals;
VIEWS['funcionario:aprovacoes'] = staffApprovals;

/* ---------------- Cálculos ---------------- */
function staffCalculations(main) {
  return loadProjects(true).then(function (projects) {
    clear(main);
    var grid = el('div', 'grid');
    var formCard = card('calc', 'Nova estimativa');
    var form = el('form');
    form.noValidate = true;
    var fieldsDef = [
      ['calcProject', 'Projeto', 'select'],
      ['calcArea', 'Área (m²)', 'number'],
      ['calcPrice', 'Preço por m² (R$)', 'number'],
      ['calcBdi', 'BDI (%)', 'number'],
      ['calcMargin', 'Margem (%)', 'number']
    ];
    var inputs = {};
    fieldsDef.forEach(function (def) {
      var field = el('div', 'field');
      var label = el('label', '', def[1] + (def[0] === 'calcProject' ? '' : ' *'));
      label.htmlFor = def[0];
      var input;
      if (def[2] === 'select') {
        input = el('select');
        var empty = el('option', '', 'Sem projeto vinculado');
        empty.value = '';
        input.appendChild(empty);
        projects.forEach(function (p) {
          var opt = el('option', '', projectTitle(p));
          opt.value = String(p.id);
          input.appendChild(opt);
        });
      } else {
        input = el('input');
        input.type = 'number';
        input.min = '0';
        input.step = '0.01';
        input.required = true;
      }
      input.id = def[0];
      inputs[def[0]] = input;
      field.appendChild(label);
      field.appendChild(input);
      form.appendChild(field);
    });
    var errorBox = el('p', 'form-error');
    errorBox.setAttribute('role', 'alert');
    errorBox.hidden = true;
    form.appendChild(errorBox);
    var submit = btn('Calcular estimativa', 'btn-gold', 'calc');
    submit.type = 'submit';
    form.appendChild(submit);
    formCard._body.appendChild(form);
    var resultHolder = el('div');
    formCard._body.appendChild(resultHolder);
    grid.appendChild(finishCard(formCard));

    var historyCard = card('history', 'Cálculos anteriores');
    var historyHolder = el('div');
    historyHolder.appendChild(loadingState('Carregando cálculos...'));
    historyCard._body.appendChild(historyHolder);
    grid.appendChild(finishCard(historyCard));
    main.appendChild(grid);

    function loadHistory() {
      var projectId = inputs.calcProject.value;
      var path = '/calculations' + (projectId ? '?projectId=' + encodeURIComponent(projectId) : '');
      api(path).then(function (data) {
        clear(historyHolder);
        var calcs = asArray(data, ['calculations', 'items', 'data']);
        if (!calcs.length) {
          historyHolder.appendChild(emptyState('calc', 'Nenhum cálculo ainda',
            'As estimativas feitas aqui ficam registradas nesta lista.'));
          return;
        }
        var ul = el('ul', 'item-list');
        calcs.slice(0, 12).forEach(function (c) {
          ul.appendChild(listItem(fmtBRL(c.total),
            [c.projectTitle,
             c.area ? c.area + ' m²' : '',
             c.createdAt ? fmtDate(c.createdAt) : ''].filter(Boolean).join(' · '),
            null));
        });
        historyHolder.appendChild(ul);
      }).catch(function (err) {
        clear(historyHolder);
        historyHolder.appendChild(emptyState('alert', 'Não foi possível carregar', err.message));
      });
    }
    inputs.calcProject.addEventListener('change', loadHistory);
    loadHistory();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      errorBox.hidden = true;
      var area = Number(inputs.calcArea.value);
      var pricePerM2 = Number(inputs.calcPrice.value);
      var bdiPercent = Number(inputs.calcBdi.value);
      var marginPercent = Number(inputs.calcMargin.value);
      if (!(area > 0) || !(pricePerM2 > 0) || inputs.calcBdi.value === '' || inputs.calcMargin.value === '') {
        errorBox.textContent = 'Informe área e preço por m² maiores que zero, além de BDI e margem (podem ser 0).';
        errorBox.hidden = false;
        return;
      }
      submit.disabled = true;
      api('/calculations', {
        method: 'POST',
        body: {
          projectId: inputs.calcProject.value || null,
          area: area, pricePerM2: pricePerM2,
          bdiPercent: bdiPercent, marginPercent: marginPercent
        }
      }).then(function (result) {
        clear(resultHolder);
        var box = el('div', 'calc-result');
        box.appendChild(el('h3', '', 'Resultado da estimativa'));
        box.appendChild(kvGrid([
          ['Base (área × preço/m²)', fmtBRL(result.base)],
          ['BDI', fmtBRL(result.bdiValue)],
          ['Subtotal', fmtBRL(result.subtotal)],
          ['Margem', fmtBRL(result.marginValue)]
        ]));
        var total = el('p');
        total.appendChild(el('span', '', 'Total estimado: '));
        total.appendChild(el('span', 'total', fmtBRL(result.total)));
        box.appendChild(total);
        box.appendChild(el('p', 'disclaimer',
          'Valor de estimativa para referência comercial. O orçamento final depende do ' +
          'levantamento completo do projeto e deve ser confirmado pela equipe Valis.'));
        resultHolder.appendChild(box);
        loadHistory();
      }).catch(function (err) {
        errorBox.textContent = err.message;
        errorBox.hidden = false;
      }).then(function () { submit.disabled = false; });
    });
  });
}
VIEWS['proprietario:calculos'] = staffCalculations;
VIEWS['funcionario:calculos'] = staffCalculations;

/* ---------------- Relatórios (proprietário) ---------------- */
var REPORT_LABELS = {
  totalProjects: 'Projetos no total', projects: 'Projetos',
  inProgress: 'Em andamento', emAndamento: 'Em andamento',
  awaitingApproval: 'Aguardando aprovação', aguardandoAprovacao: 'Aguardando aprovação',
  delivered: 'Entregues', entregues: 'Entregues',
  totalClients: 'Clientes no CRM', clients: 'Clientes',
  totalUsers: 'Usuários com acesso', users: 'Usuários',
  pendingTasks: 'Tarefas pendentes', completedTasks: 'Tarefas concluídas',
  openRequests: 'Solicitações em aberto', totalRequests: 'Solicitações no total',
  pendingApprovals: 'Aprovações pendentes', approvedApprovals: 'Aprovações aprovadas',
  documents: 'Documentos', totalDocuments: 'Documentos no total',
  events: 'Compromissos', calculations: 'Cálculos realizados',
  leads: 'Leads', lost: 'Perdidos',
  projectsByStatus: 'Projetos', crmFunnel: 'Funil do CRM',
  lead: 'Lead', contato: 'Contato', proposta: 'Proposta',
  negociacao: 'Negociação', cliente: 'Cliente', perdido: 'Perdido',
  em_desenvolvimento: 'Em desenvolvimento', aguardando_aprovacao: 'Aguardando aprovação',
  em_revisao: 'Em revisão', entregue: 'Entregue', pausado: 'Pausado'
};
function reportLabel(key) {
  if (REPORT_LABELS[key]) return REPORT_LABELS[key];
  return key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ')
    .replace(/^./, function (c) { return c.toUpperCase(); });
}
VIEWS['proprietario:relatorios'] = function (main) {
  return api('/reports').then(function (data) {
    clear(main);
    var report = data && data.report ? data.report : data;
    if (!report || typeof report !== 'object' || !Object.keys(report).length) {
      main.appendChild(emptyState('chart', 'Sem dados de relatório ainda',
        'Quando houver projetos, clientes e tarefas cadastrados, os números aparecerão aqui.'));
      return;
    }
    var stats = el('div', 'grid grid-stats');
    var lists = [];
    Object.keys(report).forEach(function (key) {
      var value = report[key];
      if (typeof value === 'number' || typeof value === 'string') {
        var c = card('chart', reportLabel(key));
        c.classList.add('stat-card');
        c._body.appendChild(el('div', 'stat-value', value));
        c._body.appendChild(el('div', 'stat-label', 'Total'));
        stats.appendChild(finishCard(c));
      } else if (Array.isArray(value) && value.length) {
        lists.push([key, value]);
      } else if (value && typeof value === 'object') {
        Object.keys(value).forEach(function (subKey) {
          var sub = value[subKey];
          if (typeof sub === 'number' || typeof sub === 'string') {
            var c2 = card('chart', reportLabel(key) + ' — ' + (labelOf(PROJECT_STATUS, subKey) !== subKey ? labelOf(PROJECT_STATUS, subKey) : reportLabel(subKey)));
            c2.classList.add('stat-card');
            c2._body.appendChild(el('div', 'stat-value', sub));
            c2._body.appendChild(el('div', 'stat-label', reportLabel(key)));
            stats.appendChild(finishCard(c2));
          }
        });
      }
    });
    if (stats.childNodes.length) main.appendChild(stats);
    else {
      main.appendChild(emptyState('chart', 'Sem números para mostrar',
        'A API não retornou indicadores neste momento.'));
    }
    lists.forEach(function (pair) {
      main.appendChild(el('h2', 'section-title', reportLabel(pair[0])));
      var c = card('chart', reportLabel(pair[0]));
      var ul = el('ul', 'item-list');
      pair[1].slice(0, 20).forEach(function (item) {
        if (item && typeof item === 'object') {
          var title = item.title || item.name || item.label || reportLabel(pair[0]);
          var meta = [];
          Object.keys(item).forEach(function (k) {
            if (['title', 'name', 'label', 'id'].indexOf(k) >= 0) return;
            var v = item[k];
            if (typeof v === 'number' || typeof v === 'string') {
              meta.push(reportLabel(k) + ': ' + (k.toLowerCase().indexOf('status') >= 0 ? labelOf(PROJECT_STATUS, v) : v));
            }
          });
          ul.appendChild(listItem(title, meta.join(' · '), null));
        } else {
          ul.appendChild(listItem(String(item), '', null));
        }
      });
      c._body.appendChild(ul);
      main.appendChild(finishCard(c));
    });
  });
};

/* ---------------- Equipe e acessos (proprietário) ---------------- */
VIEWS['proprietario:equipe'] = function (main) {
  return loadUsers(true).then(function (users) {
    clear(main);
    var toolbar = el('div', 'toolbar');
    toolbar.appendChild(btn('Cadastrar funcionário', 'btn-gold', 'plus', function () {
      openModal({
        title: 'Novo acesso',
        subtitle: 'A pessoa entra com o e-mail e a senha definidos aqui.',
        fields: [
          { name: 'name', label: 'Nome completo', required: true, span: 2 },
          { name: 'email', label: 'E-mail', type: 'email', required: true },
          { name: 'password', label: 'Senha inicial', type: 'password', required: true, autocomplete: 'new-password', hint: 'Combine a senha com a pessoa e peça para trocar depois.' },
          {
            name: 'role', label: 'Tipo de acesso', type: 'select', required: true,
            options: [
              { value: 'funcionario', label: 'Funcionário' },
              { value: 'proprietario', label: 'Proprietário' }
            ]
          }
        ],
        submitLabel: 'Criar acesso',
        submitIcon: 'team',
        onSubmit: function (values) {
          return api('/users', {
            method: 'POST',
            body: { name: values.name, email: values.email, password: values.password, role: values.role }
          }).then(function () {
            toast('Acesso criado para ' + values.name + '.');
            go('equipe');
          });
        }
      });
    }));
    main.appendChild(toolbar);
    if (!users.length) {
      main.appendChild(emptyState('team', 'Nenhum usuário cadastrado',
        'Cadastre funcionários e clientes pelo botão acima.'));
      return;
    }
    var grid = el('div', 'grid');
    users.filter(function (u) { return u.role !== 'cliente'; }).forEach(function (u) {
      var active = u.active !== false;
      var c = card('team', u.name || 'Usuário');
      var line = el('p');
      line.appendChild(badge(ROLE_LABELS[u.role] || u.role, 'muted'));
      line.appendChild(el('span', '', ' '));
      line.appendChild(badge(active ? 'Ativo' : 'Desativado', active ? 'ok' : 'danger'));
      c._body.appendChild(line);
      c._body.appendChild(kvGrid([['E-mail', u.email]]));
      c._actions.appendChild(btn('Editar nome', '', 'request', function () {
        openModal({
          title: 'Editar usuário',
          fields: [{ name: 'name', label: 'Nome completo', required: true, span: 2, value: u.name || '' }],
          submitLabel: 'Salvar',
          onSubmit: function (values) {
            return api('/users/' + encodeURIComponent(u.id), {
              method: 'PATCH', body: { name: values.name }
            }).then(function () { toast('Usuário atualizado.'); go('equipe'); });
          }
        });
      }));
      c._actions.appendChild(btn(active ? 'Desativar' : 'Ativar', active ? 'btn-danger' : '', active ? 'x' : 'check', function () {
        confirmModal(active ? 'Desativar acesso' : 'Ativar acesso',
          active
            ? '"' + (u.name || u.email) + '" não conseguirá mais entrar na área do cliente.'
            : '"' + (u.name || u.email) + '" voltará a conseguir entrar.',
          active ? 'Sim, desativar' : 'Sim, ativar', active)
          .then(function (confirmed) {
            if (!confirmed) return;
            return api('/users/' + encodeURIComponent(u.id), {
              method: 'PATCH', body: { active: !active }
            }).then(function () {
              toast(active ? 'Acesso desativado.' : 'Acesso ativado.');
              go('equipe');
            }).catch(function (err) { toast(err.message, true); });
          });
      }));
      c._actions.appendChild(btn('Redefinir senha', '', 'key', function () {
        openModal({
          title: 'Redefinir senha',
          subtitle: 'Nova senha para ' + (u.name || u.email) + '. Avise a pessoa depois de salvar.',
          fields: [
            { name: 'password', label: 'Nova senha', type: 'password', required: true, span: 2, autocomplete: 'new-password' }
          ],
          submitLabel: 'Salvar nova senha',
          submitIcon: 'key',
          onSubmit: function (values) {
            return api('/users/' + encodeURIComponent(u.id) + '/reset-password', {
              method: 'POST', body: { password: values.password }
            }).then(function () { toast('Senha redefinida.'); });
          }
        });
      }));
      grid.appendChild(finishCard(c));
    });
    main.appendChild(grid);
  });
};

/* ---------------- CRM de clientes (proprietário) ---------------- */

/* Login e senha gerados automaticamente para o cliente */
function gerarSenha() {
  var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  var out = '';
  var buf = new Uint32Array(10);
  (window.crypto || {}).getRandomValues ? window.crypto.getRandomValues(buf) : buf.forEach(function (_, i) { buf[i] = Math.floor(Math.random() * 4294967296); });
  for (var i = 0; i < 10; i++) out += chars[buf[i] % chars.length];
  return out;
}
function gerarLogin(nome) {
  var base = String(nome || 'cliente').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z ]/g, '').trim().split(/\s+/).slice(0, 2).join('.') || 'cliente';
  return base + Math.floor(1000 + Math.random() * 9000) + '@cliente.valisengenharia.com.br';
}
function mostrarCredenciais(nome, login, senha, onDone) {
  var body = el('div');
  body.appendChild(el('p', '', 'Acesso criado para ' + nome + '. Guarde e envie estes dados para o cliente:'));
  body.appendChild(kvGrid([['Login', login], ['Senha', senha]]));
  body.appendChild(el('p', 'field-hint', 'Você pode alterar a senha depois, no card do cliente no CRM, em "Alterar senha do acesso".'));
  return openModal({
    title: 'Login e senha do cliente',
    bodyNode: body,
    fields: [],
    submitLabel: 'Copiar login e senha',
    submitIcon: 'key',
    onSubmit: function () {
      var texto = 'Login: ' + login + '\nSenha: ' + senha;
      if (navigator.clipboard) navigator.clipboard.writeText(texto);
      toast('Login e senha copiados.');
      if (onDone) onDone();
      return Promise.resolve();
    }
  });
}
function criarAcessoCliente(clientId, nome, email, onDone) {
  var login = email || gerarLogin(nome);
  var senha = gerarSenha();
  return api('/crm/clients/' + encodeURIComponent(clientId) + '/convert', {
    method: 'POST', body: { email: login, password: senha }
  }).then(function () {
    return mostrarCredenciais(nome, login, senha, onDone);
  });
}

function crmFormFields(client) {
  return [
    { name: 'name', label: 'Nome', required: true, value: client ? client.name : '' },
    { name: 'company', label: 'Empresa', value: client ? client.company : '' },
    { name: 'email', label: 'E-mail', type: 'email', value: client ? client.email : '' },
    { name: 'phone', label: 'Telefone / WhatsApp', value: client ? client.phone : '', placeholder: '(74) 90000-0000' },
    { name: 'source', label: 'Origem', value: client ? client.source : '', placeholder: 'Ex.: Instagram, indicação, site' },
    {
      name: 'stage', label: 'Etapa do funil', type: 'select',
      value: client ? client.stage || 'lead' : 'lead',
      options: CRM_STAGES.map(function (s) { return { value: s[0], label: s[1] }; })
    },
    {
      name: 'tags', label: 'Etiquetas (separadas por vírgula)', span: 2,
      value: client && Array.isArray(client.tags) ? client.tags.join(', ') : '',
      placeholder: 'Ex.: PPCI, urgente, Juazeiro'
    },
    { name: 'nextAction', label: 'Próxima ação', value: client ? client.nextAction : '', placeholder: 'Ex.: Enviar proposta' },
    {
      name: 'nextActionDate', label: 'Data da próxima ação', type: 'date',
      value: client && client.nextActionDate ? String(client.nextActionDate).slice(0, 10) : ''
    }
  ];
}
function crmPayload(values) {
  return {
    name: values.name,
    company: values.company || '',
    email: values.email || '',
    phone: values.phone || '',
    source: values.source || '',
    stage: values.stage,
    tags: String(values.tags || '').split(',').map(function (t) { return t.trim(); }).filter(Boolean),
    nextAction: values.nextAction || '',
    nextActionDate: values.nextActionDate || null
  };
}
function crmClientModal(client, onDone) {
  return openModal({
    title: client ? 'Editar cliente do CRM' : 'Novo cliente no CRM',
    fields: crmFormFields(client),
    submitLabel: client ? 'Salvar alterações' : 'Cadastrar',
    wide: true,
    onSubmit: function (values) {
      var payload = crmPayload(values);
      var request = client
        ? api('/crm/clients/' + encodeURIComponent(client.id), { method: 'PATCH', body: payload })
        : api('/crm/clients', { method: 'POST', body: payload });
      return request.then(function (data) {
        if (client) {
          toast('Cliente atualizado.');
          if (onDone) onDone();
          return null;
        }
        var criado = (data && (data.client || data)) || {};
        if (!criado.id) { toast('Cliente cadastrado no CRM.'); if (onDone) onDone(); return null; }
        return criarAcessoCliente(criado.id, payload.name, payload.email, onDone)
          .catch(function (err) {
            toast('Cliente cadastrado, mas o acesso não foi criado: ' + err.message, true);
            if (onDone) onDone();
          });
      });
    }
  });
}
function crmNotesModal(client, onDone) {
  return api('/crm/clients/' + encodeURIComponent(client.id)).then(function (data) {
    var full = (data && data.client) || data || client;
    var notes = Array.isArray(full.notes) ? full.notes : [];
    var body = el('div');
    if (!notes.length) {
      body.appendChild(emptyState('message', 'Nenhuma nota ainda',
        'Registre aqui o histórico de conversas com este cliente.'));
    } else {
      var ul = el('ul', 'item-list');
      notes.forEach(function (note) {
        if (note && typeof note === 'object') {
          ul.appendChild(listItem(note.body || note.text || '',
            note.createdAt ? fmtDateTime(note.createdAt) : '', null));
        } else {
          ul.appendChild(listItem(String(note), '', null));
        }
      });
      body.appendChild(ul);
    }
    return openModal({
      title: 'Notas — ' + (full.name || client.name || 'Cliente'),
      fields: [{ name: 'body', label: 'Nova nota', type: 'textarea', required: true }],
      bodyNode: body,
      submitLabel: 'Adicionar nota',
      submitIcon: 'plus',
      onSubmit: function (values) {
        return api('/crm/clients/' + encodeURIComponent(client.id) + '/notes', {
          method: 'POST', body: { body: values.body }
        }).then(function () {
          toast('Nota adicionada.');
          if (onDone) onDone();
        });
      }
    });
  }).catch(function (err) { toast(err.message, true); });
}
function crmConvertModal(client, onDone) {
  return openModal({
    title: 'Converter em cliente com acesso',
    subtitle: '"' + (client.name || 'Este contato') + '" passará a entrar na área do cliente ' +
      'com o e-mail e a senha abaixo, e a etapa do funil vira Cliente.',
    fields: [
      { name: 'email', label: 'E-mail de acesso', type: 'email', required: true, value: client.email || '' },
      { name: 'password', label: 'Senha gerada (pode alterar)', type: 'text', required: true, value: gerarSenha(), autocomplete: 'off' }
    ],
    submitLabel: 'Criar acesso do cliente',
    submitIcon: 'key',
    onSubmit: function (values) {
      return api('/crm/clients/' + encodeURIComponent(client.id) + '/convert', {
        method: 'POST', body: { email: values.email, password: values.password }
      }).then(function () {
        return mostrarCredenciais(client.name || 'Cliente', values.email, values.password, onDone);
      });
    }
  });
}


/* Ficha completa do cliente: projetos, documentos e solicitações */
function crmClientDetail(holder, client, backToList) {
  clear(holder);
  var isOwner = state.user.role === 'proprietario';
  var top = el('div', 'toolbar');
  top.appendChild(btn('Voltar para clientes', '', 'home', backToList));
  if (isOwner) {
    top.appendChild(btn('Editar', 'btn-gold', 'request', function () {
      crmClientModal(client, function () { crmClientDetail(holder, client, backToList); });
    }));
  }
  top.appendChild(btn('Notas', '', 'message', function () { crmNotesModal(client, null); }));
  if (isOwner && client.convertedUserId) {
    top.appendChild(btn('Alterar senha do acesso', '', 'key', function () {
      openModal({
        title: 'Alterar senha do acesso',
        subtitle: 'Nova senha para ' + (client.name || 'este cliente') + '. Avise o cliente depois de salvar.',
        fields: [{ name: 'password', label: 'Nova senha (gerada, pode alterar)', type: 'text', required: true, span: 2, value: gerarSenha(), autocomplete: 'off' }],
        submitLabel: 'Salvar nova senha',
        submitIcon: 'key',
        onSubmit: function (values) {
          return api('/users/' + encodeURIComponent(client.convertedUserId) + '/reset-password', {
            method: 'POST', body: { password: values.password }
          }).then(function () {
            return mostrarCredenciais(client.name || 'Cliente', client.email || '', values.password, null);
          });
        }
      });
    }));
  } else if (isOwner && !client.convertedUserId) {
    top.appendChild(btn('Gerar login e senha', '', 'key', function () {
      criarAcessoCliente(client.id, client.name, client.email, function () {
        crmClientDetail(holder, client, backToList);
      }).catch(function (err) { toast(err.message, true); });
    }));
  }
  holder.appendChild(top);

  var info = card('users', client.name || 'Cliente');
  var line = el('p');
  line.appendChild(badge(labelOf(Object.fromEntries(CRM_STAGES), client.stage || 'lead'),
    statusBadgeKind(client.stage || 'lead')));
  info._body.appendChild(line);
  info._body.appendChild(kvGrid([
    ['Empresa', client.company], ['E-mail', client.email],
    ['Telefone', client.phone], ['Origem', client.source],
    ['Próxima ação', client.nextAction
      ? client.nextAction + (client.nextActionDate ? ' — ' + fmtDate(client.nextActionDate) : '')
      : (client.nextActionDate ? fmtDate(client.nextActionDate) : '')]
  ]));
  if (Array.isArray(client.tags) && client.tags.length) {
    var tags = el('p');
    client.tags.forEach(function (tag) { tags.appendChild(el('span', 'tag', tag)); });
    info._body.appendChild(tags);
  }
  holder.appendChild(finishCard(info));

  var loading = loadingState('Carregando projetos, documentos e solicitações...');
  holder.appendChild(loading);
  Promise.all([
    loadProjects(true),
    apiSoft('/documents'),
    apiSoft('/requests')
  ]).then(function (results) {
    loading.remove();
    var projects = results[0].filter(function (p) {
      return String(p.clientId || '') === String(client.id) ||
        (client.convertedUserId && String(p.clientUserId || '') === String(client.convertedUserId));
    });
    var projectIds = projects.map(function (p) { return String(p.id); });
    var docs = asArray(results[1], ['documents', 'items', 'data'])
      .filter(function (d) { return projectIds.indexOf(String(d.projectId)) >= 0; });
    var reqs = asArray(results[2], ['requests', 'items', 'data'])
      .filter(function (r) { return projectIds.indexOf(String(r.projectId)) >= 0; });

    var projCard = card('folder', 'Projetos do cliente');
    if (!projects.length) {
      projCard._body.appendChild(el('p', '', 'Nenhum projeto vinculado a este cliente ainda. Vincule em Projetos, escolhendo este cliente no cadastro do projeto.'));
    } else {
      var ul = el('ul', 'item-list');
      projects.forEach(function (p) {
        ul.appendChild(listItem(p.title || 'Projeto',
          [p.serviceType, p.deliveryForecast ? 'Entrega: ' + fmtDate(p.deliveryForecast) : '']
            .filter(Boolean).join(' · '),
          badge(labelOf(PROJECT_STATUS, p.status), statusBadgeKind(p.status))));
      });
      projCard._body.appendChild(ul);
    }
    holder.appendChild(finishCard(projCard));

    var docCard = card('doc', 'Documentos do cliente');
    if (!docs.length) {
      docCard._body.appendChild(el('p', '', 'Nenhum documento enviado ainda.'));
    } else {
      var dul = el('ul', 'item-list');
      docs.forEach(function (d) { dul.appendChild(documentListItem(d)); });
      docCard._body.appendChild(dul);
    }
    if (projects.length) {
      docCard._actions.appendChild(btn('Enviar documento', 'btn-gold', 'upload', function () {
        uploadDocumentModal(projects.length === 1 ? projects[0].id : null, projects, function () {
          crmClientDetail(holder, client, backToList);
        });
      }));
    }
    holder.appendChild(finishCard(docCard));

    holder.appendChild(el('h2', 'section-title', 'Solicitações do cliente'));
    if (!reqs.length) {
      holder.appendChild(emptyState('request', 'Nenhuma solicitação ainda',
        'Quando o cliente pedir uma alteração, ela aparece aqui com tipo e urgência.'));
    } else {
      var grid = el('div', 'grid');
      reqs.forEach(function (r) {
        grid.appendChild(requestCard(r, true, function () { crmClientDetail(holder, client, backToList); }));
      });
      holder.appendChild(grid);
    }
  }).catch(function (err) {
    loading.remove();
    holder.appendChild(errorState(err.message, function () { crmClientDetail(holder, client, backToList); }));
  });
}

/* Painel comercial do CRM (estilo Salesforce): KPIs, funil, origens, tópicos e recomendações */
function crmDashboard(holder, dias) {
  clear(holder);
  holder.appendChild(loadingState('Carregando painel comercial...'));
  return apiSoft('/crm/analytics?dias=' + dias).then(function (d) {
    clear(holder);
    if (!d || !d.kpis) return;
    var k = d.kpis;
    var kpis = el('div', 'crm-kpis');
    [
      ['Visitantes do site', k.visitantes, k.visitas + ' visitas'],
      ['Cliques no site', k.cliques, 'em botões e links'],
      ['Contatos pelo WhatsApp', k.whatsapp, k.taxaWhatsApp + '% dos visitantes'],
      ['Leads no CRM', k.leads, k.emNegociacao + ' em negociação'],
      ['Clientes fechados', k.clientes, k.taxaFechamento + '% de fechamento']
    ].forEach(function (item) {
      var c = el('div', 'crm-kpi');
      c.appendChild(el('span', 'crm-kpi-label', item[0]));
      c.appendChild(el('strong', 'crm-kpi-valor', String(item[1])));
      c.appendChild(el('span', 'crm-kpi-sub', item[2]));
      kpis.appendChild(c);
    });
    holder.appendChild(kpis);

    function ranking(titulo, lista, vazio) {
      var c = card('chart', titulo);
      if (!lista || !lista.length) {
        c._body.appendChild(el('p', '', vazio));
      } else {
        var max = lista[0].total || 1;
        lista.slice(0, 6).forEach(function (item) {
          var row = el('div', 'crm-rank');
          row.appendChild(el('span', 'crm-rank-nome', item.nome));
          var bar = el('span', 'crm-rank-bar');
          var fill = el('span', 'crm-rank-fill');
          fill.style.width = Math.max(4, Math.round(item.total / max * 100)) + '%';
          bar.appendChild(fill);
          row.appendChild(bar);
          row.appendChild(el('strong', 'crm-rank-total', String(item.total)));
          c._body.appendChild(row);
        });
      }
      return finishCard(c);
    }
    var grid = el('div', 'grid');
    var funilCard = card('chart', 'Funil de conversão');
    var maxFunil = Math.max.apply(null, d.funil.map(function (f) { return f.total; }).concat([1]));
    d.funil.forEach(function (f, i) {
      var row = el('div', 'crm-rank');
      row.appendChild(el('span', 'crm-rank-nome', f.etapa));
      var bar = el('span', 'crm-rank-bar');
      var fill = el('span', 'crm-rank-fill');
      fill.style.width = Math.max(3, Math.round(f.total / maxFunil * 100)) + '%';
      fill.style.opacity = String(1 - i * 0.12);
      bar.appendChild(fill);
      row.appendChild(bar);
      row.appendChild(el('strong', 'crm-rank-total', String(f.total)));
      funilCard._body.appendChild(row);
    });
    grid.appendChild(finishCard(funilCard));
    grid.appendChild(ranking('Tópico mais procurado no site', d.topicos,
      'Ainda sem visitas medidas. A contagem começa a partir da publicação.'));
    grid.appendChild(ranking('De onde vieram os cliques', d.origens,
      'Ainda sem origens medidas. Compartilhe o site com ?utm_source=instagram para separar as campanhas.'));
    grid.appendChild(ranking('Quem chamou no WhatsApp procurava', d.topicosWhats,
      'Nenhum contato pelo WhatsApp medido ainda.'));
    grid.appendChild(ranking('Botões e links mais clicados', d.elementos,
      'Ainda sem cliques medidos.'));
    grid.appendChild(ranking('Dispositivos dos visitantes', d.dispositivos,
      'Ainda sem visitas medidas.'));
    holder.appendChild(grid);

    var insightsCard = card('checkCircle', 'Como transformar leads em clientes');
    (d.insights || []).forEach(function (ins) {
      var bloco = el('div', 'crm-insight');
      bloco.appendChild(el('strong', '', ins.titulo));
      bloco.appendChild(el('p', '', ins.texto));
      insightsCard._body.appendChild(bloco);
    });
    holder.appendChild(finishCard(insightsCard));
  });
}

VIEWS['proprietario:clientes'] = VIEWS['funcionario:clientes'] = function (main) {
  clear(main);
  var searchField = el('div', 'field');
  var searchLabel = el('label', '', 'Buscar cliente');
  searchLabel.htmlFor = 'crmSearch';
  var searchInput = el('input');
  searchInput.id = 'crmSearch';
  searchInput.type = 'search';
  searchInput.placeholder = 'Nome, empresa, e-mail ou telefone';
  searchField.appendChild(searchLabel);
  searchField.appendChild(searchInput);

  var stageField = el('div', 'field field-narrow');
  var stageLabel = el('label', '', 'Etapa do funil');
  stageLabel.htmlFor = 'crmStage';
  var stageSelect = el('select');
  stageSelect.id = 'crmStage';
  var allOpt = el('option', '', 'Todas as etapas');
  allOpt.value = '';
  stageSelect.appendChild(allOpt);
  CRM_STAGES.forEach(function (s) {
    var opt = el('option', '', s[1]);
    opt.value = s[0];
    stageSelect.appendChild(opt);
  });
  stageField.appendChild(stageLabel);
  stageField.appendChild(stageSelect);

  var toolbar = el('div', 'toolbar');
  toolbar.appendChild(searchField);
  toolbar.appendChild(stageField);
  if (state.user.role === 'proprietario') {
    toolbar.appendChild(btn('Novo cliente', 'btn-gold', 'plus', function () {
      crmClientModal(null, load);
    }));
  }
  main.appendChild(toolbar);

  var dashHolder = el('div');
  var periodo = 30;
  if (state.user.role === 'proprietario') {
    var dashToolbar = el('div', 'toolbar');
    dashToolbar.appendChild(el('h2', 'section-title', 'Painel comercial'));
    [7, 30, 90].forEach(function (d) {
      dashToolbar.appendChild(btn(d + ' dias', d === periodo ? 'btn-gold btn-small' : 'btn-small', null, function () {
        periodo = d;
        crmDashboard(dashHolder, periodo);
      }));
    });
    main.appendChild(dashToolbar);
    main.appendChild(dashHolder);
    crmDashboard(dashHolder, periodo);
  }
  var funnelHolder = el('div');
  main.appendChild(funnelHolder);
  var modoPipeline = false;
  var holder = el('div');
  main.appendChild(holder);

  function renderFunnel(all) {
    clear(funnelHolder);
    var funnel = el('div', 'funnel');
    CRM_STAGES.forEach(function (stage) {
      var count = all.filter(function (c) { return (c.stage || 'lead') === stage[0]; }).length;
      var cell = el('button', 'funnel-stage' + (stageSelect.value === stage[0] ? ' active' : ''));
      cell.type = 'button';
      cell.setAttribute('aria-label', 'Filtrar etapa ' + stage[1] + ' (' + count + ')');
      cell.appendChild(el('span', 'count', count));
      cell.appendChild(el('span', 'name', stage[1]));
      cell.addEventListener('click', function () {
        stageSelect.value = stageSelect.value === stage[0] ? '' : stage[0];
        load();
      });
      funnel.appendChild(cell);
    });
    funnelHolder.appendChild(funnel);
  }

  function load() {
    clear(holder);
    holder.appendChild(loadingState('Carregando clientes do CRM...'));
    var params = [];
    if (searchInput.value.trim()) params.push('q=' + encodeURIComponent(searchInput.value.trim()));
    if (stageSelect.value) params.push('stage=' + encodeURIComponent(stageSelect.value));
    var path = '/crm/clients' + (params.length ? '?' + params.join('&') : '');
    Promise.all([api(path), apiSoft('/crm/clients')]).then(function (results) {
      var clients = asArray(results[0], ['clients', 'items', 'data']);
      var all = asArray(results[1], ['clients', 'items', 'data']);
      state.crmClients = all.length ? all : clients;
      renderFunnel(all.length ? all : clients);
      clear(holder);
      if (!clients.length) {
        holder.appendChild(emptyState('users', 'Nenhum cliente encontrado',
          searchInput.value.trim() || stageSelect.value
            ? 'Nenhum cliente bate com a busca/filtro. Limpe os filtros ou cadastre um novo.'
            : 'Cadastre o primeiro contato pelo botão "Novo cliente".'));
        return;
      }
      var toggle = el('div', 'toolbar');
      toggle.appendChild(btn('Lista', modoPipeline ? 'btn-small' : 'btn-gold btn-small', 'users', function () {
        modoPipeline = false; load();
      }));
      toggle.appendChild(btn('Pipeline', modoPipeline ? 'btn-gold btn-small' : 'btn-small', 'chart', function () {
        modoPipeline = true; load();
      }));
      holder.appendChild(toggle);
      if (modoPipeline) {
        var board = el('div', 'crm-pipeline');
        CRM_STAGES.forEach(function (stage) {
          var col = el('div', 'crm-coluna');
          var daEtapa = clients.filter(function (c) { return (c.stage || 'lead') === stage[0]; });
          var head = el('div', 'crm-coluna-head');
          head.appendChild(el('strong', '', stage[1]));
          head.appendChild(badge(String(daEtapa.length), 'muted'));
          col.appendChild(head);
          daEtapa.forEach(function (client) {
            var cardEl = el('div', 'crm-card-cliente');
            cardEl.draggable = state.user.role === 'proprietario';
            cardEl.appendChild(el('strong', '', client.name || 'Cliente'));
            var meta = [client.company, client.phone].filter(Boolean).join(' · ');
            if (meta) cardEl.appendChild(el('span', 'item-meta', meta));
            if (client.nextAction) {
              cardEl.appendChild(el('span', 'item-meta', 'Próxima ação: ' + client.nextAction +
                (client.nextActionDate ? ' — ' + fmtDate(client.nextActionDate) : '')));
            }
            cardEl.addEventListener('click', function () { crmClientDetail(holder, client, load); });
            cardEl.addEventListener('dragstart', function (ev) {
              ev.dataTransfer.setData('text/plain', String(client.id));
            });
            col.appendChild(cardEl);
          });
          col.addEventListener('dragover', function (ev) { ev.preventDefault(); col.classList.add('arrastando'); });
          col.addEventListener('dragleave', function () { col.classList.remove('arrastando'); });
          col.addEventListener('drop', function (ev) {
            ev.preventDefault();
            col.classList.remove('arrastando');
            var id = ev.dataTransfer.getData('text/plain');
            if (!id) return;
            api('/crm/clients/' + encodeURIComponent(id), {
              method: 'PATCH', body: { stage: stage[0] }
            }).then(function () { toast('Etapa atualizada.'); load(); })
              .catch(function (err) { toast(err.message, true); });
          });
          board.appendChild(col);
        });
        holder.appendChild(board);
        holder.appendChild(el('p', 'item-meta',
          'Arraste o card do cliente para outra coluna para mudar a etapa. Clique no card para abrir a ficha completa.'));
      } else {
      var list = el('ul', 'item-list client-compact-list');
      clients.forEach(function (client) {
        var li = el('li');
        var rowBtn = el('button', 'client-compact-row');
        rowBtn.type = 'button';
        var grow = el('span', 'grow');
        grow.appendChild(el('span', 'item-title', client.name || 'Cliente'));
        var meta = [client.company, client.phone].filter(Boolean).join(' · ');
        if (meta) grow.appendChild(el('span', 'item-meta', meta));
        rowBtn.appendChild(grow);
        rowBtn.appendChild(badge(labelOf(Object.fromEntries(CRM_STAGES), client.stage || 'lead'),
          statusBadgeKind(client.stage || 'lead')));
        rowBtn.addEventListener('click', function () { crmClientDetail(holder, client, load); });
        li.appendChild(rowBtn);
        list.appendChild(li);
      });
      holder.appendChild(list);
      }
    }).catch(function (err) {
      clear(holder);
      holder.appendChild(errorState(err.message, load));
    });
  }

  var debounce = null;
  searchInput.addEventListener('input', function () {
    clearTimeout(debounce);
    debounce = setTimeout(load, 350);
  });
  stageSelect.addEventListener('change', load);
  load();
  return Promise.resolve();
};

/* ---------------- Início ---------------- */
document.addEventListener('DOMContentLoaded', initAuth);
