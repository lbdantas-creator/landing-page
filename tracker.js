/* Medição do site Valis: visitas, cliques, origem e WhatsApp para o CRM */
(function () {
  var API = 'https://valis-api.onrender.com/api/track';
  var TOPICOS = {
    '': 'Página inicial', 'index.html': 'Página inicial', 'sobre': 'Sobre a Valis',
    'ppci': 'PPCI', 'clube-valis': 'Clube Valis', 'licitacoes': 'Licitações',
    'contato': 'Contato', 'arquitetura': 'Arquitetura', 'eletricos': 'Projetos Elétricos',
    'hidraulico': 'Projetos Hidráulicos', 'regular': 'Regularização', 'consultoria': 'Consultoria'
  };
  function topico() {
    var partes = location.pathname.split('/').filter(Boolean);
    for (var i = partes.length - 1; i >= 0; i--) {
      if (TOPICOS[partes[i]]) return TOPICOS[partes[i]];
    }
    return 'Página inicial';
  }
  function origem() {
    var params = new URLSearchParams(location.search);
    var utm = params.get('utm_source');
    if (utm) return utm.charAt(0).toUpperCase() + utm.slice(1);
    if (!document.referrer) return 'Direto';
    try {
      var host = new URL(document.referrer).hostname.toLowerCase();
      if (host.indexOf('google') >= 0) return 'Google';
      if (host.indexOf('instagram') >= 0) return 'Instagram';
      if (host.indexOf('facebook') >= 0 || host.indexOf('fb.') >= 0) return 'Facebook';
      if (host.indexOf('bing') >= 0) return 'Bing';
      if (host.indexOf('linkedin') >= 0) return 'LinkedIn';
      if (host.indexOf('whatsapp') >= 0) return 'WhatsApp';
      if (host === location.hostname) return 'Navegação interna';
      return host.replace(/^www\./, '');
    } catch (e) { return 'Direto'; }
  }
  function sessao() {
    try {
      var id = localStorage.getItem('valis-sessao');
      if (!id) {
        id = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
        localStorage.setItem('valis-sessao', id);
      }
      return id;
    } catch (e) { return 'sem-sessao'; }
  }
  function enviar(tipo, elemento) {
    var dados = JSON.stringify({
      tipo: tipo, pagina: location.pathname, topico: topico(), elemento: elemento || '',
      origem: origem(), sessao: sessao(),
      dispositivo: /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'Celular' : 'Computador'
    });
    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon(API, new Blob([dados], { type: 'application/json' }));
      } else {
        fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: dados, keepalive: true });
      }
    } catch (e) { /* medição nunca quebra o site */ }
  }
  enviar('pageview');
  document.addEventListener('click', function (ev) {
    var alvo = ev.target.closest ? ev.target.closest('a, button') : null;
    if (!alvo) return;
    var href = alvo.getAttribute('href') || '';
    var texto = (alvo.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 80) || href.slice(0, 80);
    if (/wa\.me|whatsapp/i.test(href)) enviar('whatsapp', texto || 'Botão WhatsApp');
    else enviar('click', texto);
  }, true);
})();
