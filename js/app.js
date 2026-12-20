const App = {
  movies: [], page: 1, total: 0, currentMovie: null, toastTimer: null,
  async init() {
    this.bind(); this.updateDownloadCount();
    await this.loadHome();
    this.loadFilters();
  },
  bind() {
    document.querySelectorAll(".nav-item[data-view]").forEach(b => b.addEventListener("click", () => this.showView(b.dataset.view)));
    document.querySelectorAll("[data-goto]").forEach(b => b.addEventListener("click", () => this.showView(b.dataset.goto)));
    document.getElementById("exploreBtn").onclick = () => this.showView("movies");
    document.getElementById("surpriseBtn").onclick = () => this.surprise();
    document.getElementById("mobileMenu").onclick = () => document.getElementById("sidebar").classList.toggle("open");
    document.getElementById("modalClose").onclick = () => this.closeModal();
    document.getElementById("modalBackdrop").onclick = e => { if (e.target.id === "modalBackdrop") this.closeModal(); };
    document.getElementById("modalFavorite").onclick = () => this.toggleCurrent("favorites");
    document.getElementById("modalWatchlist").onclick = () => this.toggleCurrent("watchlist");
    document.getElementById("searchInput").addEventListener("keydown", e => { if(e.key==="Enter"){this.showView("movies");this.page=1;this.loadMovies();} });
    document.getElementById("genreFilter").onchange = () => {this.page=1;this.loadMovies();};
    document.getElementById("yearFilter").onchange = () => this.filterByYear();
    document.getElementById("sortFilter").onchange = () => {this.page=1;this.loadMovies();};
    document.getElementById("prevPage").onclick = () => {if(this.page>1){this.page--;this.loadMovies();}};
    document.getElementById("nextPage").onclick = () => {if(this.page*20<this.total){this.page++;this.loadMovies();}};
    document.getElementById("settingsBtn").onclick = () => this.toast("CineYTS stores favorites and watchlists in this browser.");
    document.addEventListener("keydown", e => {if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();document.getElementById("searchInput").focus();} if(e.key==="Escape")this.closeModal();});
  },
  async loadHome() {
    try {
      const data = await MovieAPI.list({limit:20, sort_by:"download_count"});
      this.movies = data.movies || [];
      MovieUI.render("trendingGrid", this.movies.slice(0,10), "No trending movies available");
      MovieUI.render("recentGrid", [...this.movies].sort((a,b)=>b.date_added-a.date_added).slice(0,6));
    } catch(err) {
      document.getElementById("trendingGrid").innerHTML = `<div class="empty-state"><strong>Could not connect to the movie catalog</strong>${MovieUI.escape(err.message)}. Check your connection or run this site through a local web server.</div>`;
    }
  },
  async loadMovies() {
    const grid = document.getElementById("allMoviesGrid"); grid.innerHTML = '<div class="loading"><span class="spinner"></span>Loading catalog...</div>';
    try {
      const data = await MovieAPI.list({limit:20,page:this.page,sort_by:document.getElementById("sortFilter").value,query_term:document.getElementById("searchInput").value.trim(),genre:document.getElementById("genreFilter").value});
      this.movies = data.movies || []; this.total = data.movie_count || 0;
      const year = document.getElementById("yearFilter").value;
      const list = year ? this.movies.filter(m=>String(m.year)===year) : this.movies;
      MovieUI.render("allMoviesGrid", list, "No matching movies");
      document.getElementById("resultCount").textContent = `${this.total.toLocaleString()} titles`;
      document.getElementById("pageLabel").textContent = `Page ${this.page}`;
      document.getElementById("prevPage").disabled = this.page<=1;
      document.getElementById("nextPage").disabled = this.page*20>=this.total;
    } catch(err) { grid.innerHTML = `<div class="empty-state"><strong>Catalog unavailable</strong>${MovieUI.escape(err.message)}</div>`; }
  },
  async loadFilters() {
    try {
      const data = await MovieAPI.list({limit:50});
      const genres = [...new Set((data.movies||[]).flatMap(m=>m.genres||[]))].sort();
      document.getElementById("genreFilter").innerHTML = '<option value="">All genres</option>'+genres.map(g=>`<option>${MovieUI.escape(g)}</option>`).join("");
      const years = [...new Set((data.movies||[]).map(m=>m.year).filter(Boolean))].sort((a,b)=>b-a);
      document.getElementById("yearFilter").innerHTML = '<option value="">Any year</option>'+years.map(y=>`<option>${y}</option>`).join("");
    } catch {}
  },
  filterByYear() { this.page=1; this.loadMovies(); },
  showView(name) {
    document.querySelectorAll(".view").forEach(v=>v.classList.remove("active-view"));
    document.getElementById(`${name}View`).classList.add("active-view");
    document.querySelectorAll(".nav-item[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===name));
    document.getElementById("sidebar").classList.remove("open");
    if(name==="movies") this.loadMovies();
    if(name==="favorites"||name==="watchlist") this.refreshCollections();
    if(name==="downloads") this.renderDownloads();
    window.scrollTo({top:0,behavior:"smooth"});
  },
  async openMovie(id) {
    try {
      const movie = await MovieAPI.details(id);
      if(!movie) throw new Error("Movie not found");
      this.currentMovie=movie;
      document.getElementById("modalTitle").textContent=movie.title;
      document.getElementById("modalMeta").textContent=[movie.year,movie.runtime?`${movie.runtime} min`:"",movie.genres?.join(" · "),movie.rating?`★ ${movie.rating}`:""].filter(Boolean).join("  /  ");
      document.getElementById("modalSummary").textContent=movie.description_full||movie.description_intro||"No description is available for this title.";
      const bg=movie.background_image_original||movie.background_image||movie.large_cover_image;
      document.getElementById("modalHero").style.backgroundImage=`linear-gradient(0deg,#12182422,#12182422),url("${bg}")`;
      this.renderTorrentOptions(movie);
      this.syncModalButtons();
      document.getElementById("modalBackdrop").classList.add("open");
    } catch(err) { this.toast(err.message||"Could not open movie"); }
  },
  renderTorrentOptions(movie) {
    const options=(movie.torrents||[]).filter(t=>t.hash);
    const el=document.getElementById("torrentOptions");
    el.innerHTML=options.length?options.map(t=>`<div class="torrent-row"><span class="quality">${MovieUI.escape(t.quality||"Torrent")}</span><span class="torrent-meta">${MovieUI.escape(t.type||"") } · ${MovieUI.escape(t.size||"Size n/a")} · ↑ ${t.seeds||0} seeds</span><button data-torrent="${MovieUI.escape(t.hash)}">Open magnet ↗</button></div>`).join(""):'<div class="empty-state">No torrent options were provided by the catalog.</div>';
    el.querySelectorAll("[data-torrent]").forEach(btn=>btn.onclick=()=>{const torrent=options.find(t=>t.hash===btn.dataset.torrent);if(torrent)Downloads.add(movie,torrent);});
  },
  syncModalButtons() {
    const id=Number(this.currentMovie.id);
    document.getElementById("modalFavorite").textContent=Store.get("favorites").includes(id)?"♥ In favorites":"♡ Add to favorites";
    document.getElementById("modalWatchlist").textContent=Store.get("watchlist").includes(id)?"✓ In watchlist":"＋ Watchlist";
  },
  toggleCurrent(key) {if(!this.currentMovie)return;Store.toggle(key,Number(this.currentMovie.id));this.syncModalButtons();this.refreshCollections();this.toast("Your collection has been updated");},
  closeModal(){document.getElementById("modalBackdrop").classList.remove("open");},
  async refreshCollections() {
    const ids=[...new Set([...Store.get("favorites"),...Store.get("watchlist")])];
    const found=this.movies.filter(m=>ids.includes(Number(m.id)));
    const missing=ids.filter(id=>!found.some(m=>Number(m.id)===id));
    const extras=await Promise.all(missing.slice(0,20).map(async id=>{try{return await MovieAPI.details(id)}catch{return null}}));
    const all=[...found,...extras.filter(Boolean)];
    MovieUI.render("favoritesGrid",all.filter(m=>Store.get("favorites").includes(Number(m.id))),"No favorites yet");
    MovieUI.render("watchlistGrid",all.filter(m=>Store.get("watchlist").includes(Number(m.id))),"Your watchlist is empty");
  },
  renderDownloads() {
    const items=Downloads.all(),el=document.getElementById("downloadList");
    el.innerHTML=items.length?items.map(i=>`<div class="download-item"><img class="download-thumb" src="${MovieUI.escape(i.poster||"")}" alt=""><div class="download-info"><strong>${MovieUI.escape(i.title)}</strong><small>${MovieUI.escape(i.quality)} · ${MovieUI.escape(i.size)} · Added ${new Date(i.date).toLocaleDateString()}</small></div><button class="download-open" data-open="${MovieUI.escape(i.id)}">Open again ↗</button></div>`).join(""):'<div class="empty-state"><strong>No download activity yet</strong>Open a movie and choose an available torrent option.</div>';
    el.querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>{const item=items.find(i=>i.id===b.dataset.open);if(item)Downloads.open(item);});
  },
  updateDownloadCount(){document.getElementById("downloadCount").textContent=Downloads.all().length;},
  surprise(){if(!this.movies.length){this.toast("Movie catalog is still loading");return;}this.openMovie(this.movies[Math.floor(Math.random()*this.movies.length)].id);},
  toast(message){const el=document.getElementById("toast");el.textContent=message;el.classList.add("show");clearTimeout(this.toastTimer);this.toastTimer=setTimeout(()=>el.classList.remove("show"),2400);}
};
document.addEventListener("DOMContentLoaded",()=>App.init());