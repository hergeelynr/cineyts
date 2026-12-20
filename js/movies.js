const MovieUI = {
  current: null,
  image(movie) { return movie.medium_cover_image || movie.large_cover_image || ""; },
  escape(value = "") { return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); },
  card(movie) {
    const id = Number(movie.id), fav = Store.get("favorites").includes(id);
    return `<article class="movie-card" data-id="${id}">
      <div class="poster-wrap"><img loading="lazy" src="${this.escape(this.image(movie))}" alt="${this.escape(movie.title)} poster" onerror="this.style.display='none';this.nextElementSibling.style.display='grid'"><div class="poster-placeholder" style="display:none">${this.escape(movie.title)}</div><div class="poster-overlay"></div><span class="card-rating">★ ${Number(movie.rating || 0).toFixed(1)}</span><button class="heart-btn ${fav?'saved':''}" data-fav="${id}" aria-label="Toggle favorite">${fav?'♥':'♡'}</button></div>
      <div class="card-title">${this.escape(movie.title)}</div><div class="card-sub">${movie.year || "—"}${movie.genres?.[0] ? " · "+this.escape(movie.genres[0]) : ""}</div></article>`;
  },
  render(grid, movies, empty = "No movies found") {
    const el = document.getElementById(grid);
    el.innerHTML = movies?.length ? movies.map(m => this.card(m)).join("") : `<div class="empty-state"><strong>${empty}</strong>Try another search or explore the catalog.</div>`;
    el.querySelectorAll(".movie-card").forEach(card => card.addEventListener("click", e => {
      if (e.target.closest("[data-fav]")) return;
      App.openMovie(Number(card.dataset.id));
    }));
    el.querySelectorAll("[data-fav]").forEach(btn => btn.addEventListener("click", e => {
      e.stopPropagation(); Store.toggle("favorites", Number(btn.dataset.fav)); App.refreshCollections(); App.toast("Favorites updated");
      btn.classList.toggle("saved"); btn.textContent = btn.classList.contains("saved") ? "♥" : "♡";
    }));
  }
};