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
