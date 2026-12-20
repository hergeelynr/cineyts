const Store = {
  get(key, fallback = []) { try { return JSON.parse(localStorage.getItem(`cineyts_${key}`)) ?? fallback; } catch { return fallback; } },
  set(key, value) { localStorage.setItem(`cineyts_${key}`, JSON.stringify(value)); },
  toggle(key, id) { const list = this.get(key); const next = list.includes(id) ? list.filter(x => x !== id) : [...list, id]; this.set(key, next); return next; }
};