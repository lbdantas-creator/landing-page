const search = document.querySelector(".search");
const searchInput = document.querySelector(".search input");
const searchToggle = document.querySelector(".search-toggle");

if (search && searchInput && searchToggle) {
    searchToggle.addEventListener("click", () => {
        if (!search.classList.contains("open")) {
            search.classList.add("open");
            searchInput.focus();
        } else if (searchInput.value.trim() !== "") {
            console.log("Pesquisar por:", searchInput.value.trim());
        }
    });
}

const formContato = document.querySelector("#form-contato");

if (formContato) {
    formContato.addEventListener("submit", (event) => {
        event.preventDefault();
        const dados = new FormData(formContato);
        const texto = [
            "Olá! Meu nome é " + dados.get("nome") + ".",
            "Serviço desejado: " + dados.get("servico") + ".",
            dados.get("mensagem")
        ].join("\n");
        window.open("https://wa.me/5574988570957?text=" + encodeURIComponent(texto), "_blank");
    });
}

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
