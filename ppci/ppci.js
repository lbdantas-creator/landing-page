

// Header transparente no topo; ganha a cor do site ao descer a página
(function () {
  var header = document.querySelector('header');
  if (!header) return;
  function atualizarHeader() {
    header.classList.toggle('com-fundo', window.scrollY > 40);
  }
  window.addEventListener('scroll', atualizarHeader, { passive: true });
  atualizarHeader();
})();
