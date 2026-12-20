const Downloads = {
  all() { return Store.get("downloads", []); },
  add(movie, torrent) {
    const item = { id: `${movie.id}-${torrent.hash}`, movieId: movie.id, title: movie.title, year: movie.year, quality: torrent.quality, size: torrent.size, hash: torrent.hash, date: new Date().toISOString(), poster: MovieUI.image(movie) };
    const list = this.all().filter(x => x.id !== item.id); list.unshift(item); Store.set("downloads", list.slice(0, 100));
    App.updateDownloadCount(); App.renderDownloads();
    const magnet = `magnet:?xt=urn:btih:${torrent.hash}&dn=${encodeURIComponent(movie.title)}&tr=${(torrent.seeds ? "udp://tracker.openbittorrent.com:80/announce" : "")}`;
    window.location.href = magnet;
    App.toast("Opening magnet link in your torrent client");
  },
  open(item) {
    window.location.href = `magnet:?xt=urn:btih:${item.hash}&dn=${encodeURIComponent(item.title)}`;
  }
};