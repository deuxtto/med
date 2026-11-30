/* Deuxttò - uso offline.
   File dell'app: RETE PRIMA (con internet si vede sempre l'ultima versione; senza rete o con rete molto lenta si usa la copia salvata).
   Librerie su cdnjs (hanno la versione nel nome): copia salvata prima.
   Non serve più cambiare V per far arrivare un aggiornamento; V serve solo a ripulire la vecchia copia salvata. */
const V = "deuxtto-v10";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-512.png"];
self.addEventListener("install", e => {
  /* cache:"reload" salta anche la cache HTTP di GitHub Pages (circa 10 minuti) */
  e.waitUntil(caches.open(V).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: "reload" }))))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  const own = u.origin === location.origin;
  if (!own && u.hostname !== "cdnjs.cloudflare.com") return;
  if (own) {
    const net = fetch(r, { cache: "no-cache" }).then(res => {
      if (res.ok) { const cp = res.clone(), key = u.search ? new Request(u.origin + u.pathname) : r; caches.open(V).then(c => c.put(key, cp)); }   /* senza ?v=... (altrimenti la cache cresce a ogni aggiornamento) */
      return res;
    });
    const slow = new Promise((_, rej) => setTimeout(rej, 4000));     /* rete troppo lenta: si usa la copia salvata */
    e.respondWith(Promise.race([net, slow]).catch(() =>
      caches.match(r, { ignoreSearch: true }).then(h => h || (r.mode === "navigate" ? caches.match("index.html") : net))));
  } else {
    e.respondWith(caches.match(r).then(h => h || fetch(r).then(res => {
      if (res.ok) {   /* le librerie arrivano con crossorigin: mai salvare risposte opache (potrebbero essere errori) */ const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); }
      return res;
    })));
  }
});
