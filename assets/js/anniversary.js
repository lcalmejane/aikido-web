/* AI-KIDO — les 2 ans : l'arbre du héros fleurit, une fleur par mois depuis janvier 2025.
   Jouée une fois par visiteur ; ensuite l'arbre est déjà fleuri et le sceau « 2 ans » la rejoue.
   Animations désactivées : arbre fleuri, sans mouvement, et le sceau mène à l'historique. */
(function () {
  var hero = document.querySelector('.hero');
  var img = hero && hero.querySelector('.bg');
  if (!img || !window.requestAnimationFrame) { return; }

  var fr = document.documentElement.lang.slice(0, 2) === 'fr';
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var KEY = 'aikido-2-ans';
  var W = 1344, H = 768; /* taille de l'image : toutes les positions ci-dessous sont dans ce repère */

  /* Mois : page, français, anglais, 1 = mois marquant. Un mois sans fait daté n'affiche que son nom. */
  var idea = ['history.html#origins', 'L’idée prend forme', 'The idea takes shape'];
  var training = ['history.html#training', 'Formation, publication, observabilité', 'Training, publishing, observability'];
  var MONTHS = [
    idea, idea, idea, idea,
    ['history.html#first-repository', 'Le premier dépôt', 'The first repository', 1],
    ['history.html#shared-foundation', 'Un socle commun', 'A shared foundation'],
    null, training, training,
    ['history.html#refocus', 'Une méthode, pas une collection de copies', 'One method, not a collection of copies'],
    ['history.html#version-1-2', 'La première version numérotée', 'The first numbered version', 1],
    ['history.html#version-1-2-1', 'Prêt pour Claude Code', 'Ready for Claude Code'],
    ['history.html#version-1-3-1', 'Connecté aux outils des équipes', 'Connected to team tools'],
    ['history.html#version-1-3-3', 'Des skills avec un cycle de vie complet', 'Skills with a full lifecycle'],
    null, null, null, null, null, null,
    ['tameshigiri.html#tam-playwright', 'Déjà des contrats de test', 'Test contracts, already'],
    ['history.html#version-1-4', 'La première version publique, et Kimono RAG MCP', 'The first public release, and Kimono RAG MCP', 1],
    ['history.html#version-1-5-4', 'Un CLI public', 'A public CLI'],
    ['history.html#tameshigiri-public', 'TAMeshigiri partagé avec tous', 'TAMeshigiri shared with everyone', 1]
  ];
  /* Fleurs, du bas de la ramure vers la cime */
  var SPOTS = [[852, 492], [884, 512], [916, 497], [1008, 500], [1046, 510], [1080, 488], [1052, 470], [1012, 462], [972, 474], [934, 456], [894, 462], [858, 448],
    [872, 414], [908, 424], [948, 420], [986, 432], [1026, 428], [1066, 436], [1048, 396], [1006, 392], [962, 382], [918, 386], [940, 354], [984, 352]];
  var ROOT = [963, 642], FORK = [962, 530], RING = [963, 494, 186], SEAL = [796, 672];
  var SAP = 1.1, STEP = 0.13, LAST = SAP + STEP * 23, ENSO = LAST + 0.35, STAMP = ENSO + 1.0, END = STAMP + 0.75, CALM = 20;

  var name = new Intl.DateTimeFormat(fr ? 'fr-FR' : 'en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  function monthName(i) { var s = name.format(new Date(Date.UTC(2025, i, 15))); return s.charAt(0).toUpperCase() + s.slice(1); }
  function el(tag, cls, parent) { var e = document.createElement(tag); e.className = cls; parent.appendChild(e); return e; }
  function fill(box, title, text) { box.textContent = ''; var b = document.createElement('b'); b.textContent = title; box.appendChild(b); box.appendChild(document.createTextNode(text)); }

  var layer = document.createElement('div');
  layer.className = 'anniv';
  layer.setAttribute('role', 'group');
  layer.setAttribute('aria-label', fr ? 'Les 2 ans d’AI-KIDO, mois par mois' : 'Two years of AI-KIDO, month by month');
  var canvas = document.createElement('canvas');
  canvas.className = 'anniv-sky';
  canvas.setAttribute('aria-hidden', 'true');
  hero.appendChild(canvas);
  hero.appendChild(layer);
  var ctx = canvas.getContext('2d');
  if (!ctx) { return; }

  var tip = el('div', 'anniv-tip', layer), count = el('div', 'anniv-count', layer);
  tip.setAttribute('aria-hidden', 'true');
  count.setAttribute('aria-hidden', 'true');
  var links = [];
  var buds = MONTHS.map(function (m, i) {
    var a = el(m ? 'a' : 'span', 'anniv-month', layer);
    if (m) {
      a.href = m[0];
      a.setAttribute('aria-label', monthName(i) + (fr ? ' : ' : ': ') + m[fr ? 1 : 2]);
      a.tabIndex = links.length ? -1 : 0;
      links.push(a);
    }
    a.addEventListener('mouseenter', function () { show(i); });
    a.addEventListener('mouseleave', hide);
    a.addEventListener('focus', function () { show(i); });
    a.addEventListener('blur', hide);
    return a;
  });
  /* Un seul arrêt de tabulation : les flèches passent d'un mois à l'autre */
  layer.addEventListener('keydown', function (e) {
    var at = links.indexOf(document.activeElement);
    var move = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (at < 0 || !move) { return; }
    e.preventDefault();
    var next = links[(at + move + links.length) % links.length];
    links[at].tabIndex = -1; next.tabIndex = 0; next.focus();
  });
  var seal = el(still ? 'a' : 'button', 'anniv-seal', layer);
  el('b', '', seal).textContent = '2';
  el('span', '', seal).textContent = fr ? 'ans' : 'years';
  if (still) {
    seal.href = 'history.html';
    seal.setAttribute('aria-label', fr ? '2 ans : voir l’historique' : '2 years: see the history');
  } else {
    seal.type = 'button';
    seal.setAttribute('aria-label', fr ? '2 ans : revoir l’arbre fleurir' : '2 years: watch the tree bloom again');
    seal.title = fr ? 'Revoir l’arbre fleurir' : 'Watch the tree bloom again';
    seal.addEventListener('click', play);
  }

  /* ---------- repère : suit le recadrage de l'image (object-fit: cover) */
  var s = 1, ox = 0, oy = 0, vw = 0, vh = 0;
  function place() {
    var pos = getComputedStyle(img).objectPosition.split(' ').map(parseFloat);
    var iw = img.offsetWidth, ih = img.offsetHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    vw = hero.clientWidth; vh = hero.clientHeight;
    s = Math.max(iw / W, ih / H);
    ox = img.getBoundingClientRect().left - hero.getBoundingClientRect().left + (iw - W * s) * pos[0] / 100;
    oy = img.offsetTop + (ih - H * s) * pos[1] / 100;
    canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buds.forEach(function (a, i) { a.style.left = X(SPOTS[i][0]) + 'px'; a.style.top = Y(SPOTS[i][1]) + 'px'; });
    seal.style.left = X(SEAL[0]) + 'px'; seal.style.top = Y(SEAL[1]) + 'px';
  }
  function X(x) { return ox + x * s; }
  function Y(y) { return oy + y * s; }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function back(p) { p -= 1; return 1 + 2.7 * p * p * p + 1.7 * p * p; }

  /* ---------- dessin */
  function glow(x, y, r, a, rgb) {
    if (a <= 0) { return; }
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function petal(r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-r * 0.75, -r * 0.35, -r * 0.55, -r * 1.08, -r * 0.12, -r);
    ctx.lineTo(0, -r * 0.86);
    ctx.lineTo(r * 0.12, -r);
    ctx.bezierCurveTo(r * 0.55, -r * 1.08, r * 0.75, -r * 0.35, 0, 0);
    ctx.fill();
  }
  function flower(i, open) {
    if (open <= 0) { return; }
    var big = MONTHS[i] && MONTHS[i][3], on = i === hot;
    var x = X(SPOTS[i][0]), y = Y(SPOTS[i][1]);
    var r = Math.max((big ? 19 : 12.5) * s, big ? 8 : 5) * open * (on ? 1.3 : 1);
    glow(x, y, r * (big ? 3 : 2.2), big || on ? 0.75 : 0.4, '255,214,120');
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(i * 1.1 + (1 - open) * 1.6);
    for (var k = 0; k < 5; k++) {
      ctx.rotate(Math.PI * 0.4);
      petal(r * 1.1, big ? '#8f2a1a' : '#b9543c');
      petal(r, big ? '#e2674a' : '#f6b8a4');
      petal(r * 0.55, big ? '#f8a98d' : '#fde3d6');
    }
    ctx.fillStyle = '#f7cf6b';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.24, 0, 7); ctx.fill();
    ctx.restore();
  }
  /* Point de la sève : du pied au tronc, puis vers la fleur */
  function along(i, p) {
    if (p < 0.45) { p /= 0.45; return [ROOT[0] + Math.sin(p * 9 + i) * 5, ROOT[1] + (FORK[1] - ROOT[1]) * p]; }
    p = (p - 0.45) / 0.55;
    var q = 1 - p, t = SPOTS[i], cx = FORK[0] + (t[0] - FORK[0]) * 0.35, cy = t[1] + 28;
    return [q * q * FORK[0] + 2 * q * p * cx + p * p * t[0], q * q * FORK[1] + 2 * q * p * cy + p * p * t[1]];
  }
  /* Ensō de lumière : halo ambré, fins filaments d'or et étincelles, comme l'arbre de l'image */
  function noise(n) { n = Math.sin(n * 127.1) * 43758.5; return n - Math.floor(n); }
  var FROM = 2.25, TURN = 5.75, PARTS = 40, threads = [], sparks = [];
  for (var b = 0; b < 11; b++) { threads.push({ off: (noise(b + 1) - 0.5) * 15, end: 0.7 + 0.3 * noise(b + 30), phase: noise(b + 60) * 6, wave: 1.5 + noise(b + 90) * 3, alpha: 0.3 + 0.45 * noise(b + 140) }); }
  for (b = 0; b < 46; b++) { sparks.push({ at: noise(b + 300), off: (noise(b + 400) - 0.5) * 34, r: 0.7 + 1.5 * noise(b + 500), alpha: 0.35 + 0.6 * noise(b + 600) }); }
  function ringPoint(at, off) { var a = FROM + at * TURN, r = RING[2] + off; return [X(RING[0] + Math.cos(a) * r), Y(RING[1] + Math.sin(a) * r)]; }
  function arc(p, off, width, rgb, alpha, h) {
    ctx.lineWidth = width;
    for (var k = 0; k < PARTS && k / PARTS < p; k++) {
      var from = k / PARTS, to = Math.min((k + 1) / PARTS, p), mid = (from + to) / 2;
      /* naît et s'éteint en douceur, avec des passages plus pâles */
      var fade = Math.min(1, mid * 9, (h.end - mid) * 4) * (0.62 + 0.38 * Math.sin(mid * 17 + h.phase));
      if (fade <= 0) { continue; }
      ctx.beginPath();
      for (var n = 0; n <= 4; n++) {
        var at = from + (to - from) * n / 4, xy = ringPoint(at, off * (1 - 0.5 * at) + h.wave * Math.sin(at * 14 + h.phase));
        ctx.lineTo(xy[0], xy[1]);
      }
      ctx.strokeStyle = 'rgba(' + rgb + ',' + alpha * fade + ')';
      ctx.stroke();
    }
  }
  function enso(p) {
    if (p <= 0) { return; }
    var halo = { end: 1, phase: 1, wave: 1.5 };
    ctx.save();
    [[30, 0.07], [19, 0.1], [10, 0.16]].forEach(function (g) { arc(p, 0, g[0] * s, '236,160,44', g[1], halo); });
    threads.forEach(function (h) {
      arc(p, h.off, Math.max(2.2 * s, 1), '214,138,30', h.alpha * 0.55, h);
      arc(p, h.off, Math.max(0.9 * s, 0.5), '255,232,160', h.alpha, h);
    });
    sparks.forEach(function (k) {
      if (k.at > p) { return; }
      var xy = ringPoint(k.at, k.off);
      glow(xy[0], xy[1], k.r * 4 * s, k.alpha, '255,222,140');
    });
    if (p < 1) { var tipAt = ringPoint(p, 0); glow(tipAt[0], tipAt[1], 34 * s, 0.9, '255,226,150'); }
    ctx.restore();
  }

  /* ---------- pétales */
  var petals = [];
  function drop(x, y, vx, vy, life, size) {
    petals.push({ x: x, y: y, vx: vx, vy: vy, t: 0, life: life, r: size, a: Math.random() * 6, w: 1 + Math.random() * 2.5, c: ['#f6b8a4', '#e2674a', '#f2c65f', '#fbd9cb'][Math.floor(Math.random() * 4)] });
  }
  function shed(i, n) {
    for (var k = 0; k < n; k++) { drop(X(SPOTS[i][0]), Y(SPOTS[i][1]), (Math.random() - 0.35) * 46, -12 - Math.random() * 26, 1.6 + Math.random(), (3 + Math.random() * 3) * Math.max(s, 0.7)); }
  }
  function gust() {
    var n = Math.round(Math.min(90, 34 + vw / 24));
    for (var k = 0; k < n; k++) { drop(-Math.random() * vw * 0.55, Math.random() * vh * 0.85, vw * (0.26 + Math.random() * 0.2), 8 + Math.random() * 34, 6, 5 + Math.random() * 6); }
  }
  function fly(dt) {
    petals = petals.filter(function (p) { return p.t < p.life && p.x < vw + 30 && p.y < vh + 20; });
    petals.forEach(function (p) {
      p.t += dt; p.a += p.w * dt;
      p.vy += 10 * dt;
      p.x += (p.vx + Math.sin(p.a * 1.7) * 16) * dt;
      p.y += (p.vy + Math.cos(p.a) * 14) * dt;
      ctx.save();
      ctx.globalAlpha = clamp((p.life - p.t) * 1.4) * 0.95;
      ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.scale(1, 0.45 + 0.55 * Math.abs(Math.cos(p.a * 1.3)));
      petal(p.r * 1.7, p.c);
      ctx.restore();
    });
  }

  /* ---------- déroulé */
  var hot = -1, time = END, last = 0, frame = 0, seen = true, bloomed = 24, blown = true, nextDrop = 0;
  function playing() { return time < END; }
  function draw(dt) {
    ctx.clearRect(0, 0, vw, vh);
    enso(clamp((time - ENSO) / 1.0));
    var sap = clamp(time / SAP) * clamp((LAST + 0.8 - time) / 0.8);
    if (playing()) {
      glow(X(ROOT[0]), Y(ROOT[1]), 150 * s, 0.75 * sap, '255,205,96');
      for (var i = 0; i < 24; i++) {
        for (var k = 0; k < 7; k++) {
          var p = (time - (SAP + STEP * i) + 1.0) - k * 0.035;
          if (p > 0 && p < 1) { var at = along(i, p); glow(X(at[0]), Y(at[1]), (15 - k * 1.5) * Math.max(s, 0.6), 0.95 - k * 0.12, '255,240,190'); }
        }
      }
    }
    for (var j = 0; j < 24; j++) {
      var q = clamp((time - SAP - STEP * j) / 0.55);
      flower(j, q <= 0 ? 0 : back(q));
    }
    fly(dt);
  }
  function tick(now) {
    frame = 0;
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    var was = playing();
    time += dt;
    while (bloomed < 24 && time >= SAP + STEP * bloomed) {
      shed(bloomed, MONTHS[bloomed] && MONTHS[bloomed][3] ? 7 : 2);
      bloomed++;
      fill(count, monthName(bloomed - 1), fr ? bloomed + ' mois' : bloomed + (bloomed > 1 ? ' months' : ' month'));
    }
    if (!blown && time >= STAMP) { blown = true; layer.classList.remove('is-waiting'); gust(); }
    if (was && !playing()) { layer.classList.remove('is-playing'); }
    if (time > END && time < END + CALM && time > nextDrop) { nextDrop = time + 0.7 + Math.random(); shed(Math.floor(Math.random() * 24), 1); }
    draw(dt);
    run();
  }
  /* La boucle s'arrête d'elle-même : héros hors de l'écran, onglet caché, ou plus rien à animer */
  function run() {
    if (frame || still || !seen || document.hidden || (time >= END + CALM && !petals.length)) { return; }
    frame = requestAnimationFrame(tick);
  }
  function wake() { last = performance.now(); run(); }
  function play() {
    hide();
    petals = []; time = 0; bloomed = 0; blown = false; nextDrop = 0;
    fill(count, fr ? 'Janvier 2025' : 'January 2025', fr ? 'Une graine' : 'A seed');
    layer.classList.add('is-playing', 'is-waiting');
    wake();
  }
  function show(i) {
    if (playing()) { return; }
    hot = i;
    var m = MONTHS[i], x = X(SPOTS[i][0]), y = Y(SPOTS[i][1]);
    fill(tip, monthName(i), m ? m[fr ? 1 : 2] : (fr ? (i + 1) + 'e mois' : 'Month ' + (i + 1)));
    tip.style.left = Math.max(8, Math.min(x - tip.offsetWidth / 2, vw - tip.offsetWidth - 8)) + 'px';
    tip.style.top = Math.max(8, y - tip.offsetHeight - 26 * s) + 'px';
    tip.classList.add('is-on');
    if (!frame) { draw(0); }
  }
  function hide() { hot = -1; tip.classList.remove('is-on'); if (!frame && !playing()) { draw(0); } }

  function start() {
    var before = false;
    try { before = localStorage.getItem(KEY) === '1'; } catch (e) { /* stockage refusé : l'animation se joue à chaque visite */ }
    place();
    if (still || before) { time = still ? END + CALM : END; draw(0); if (!still) { wake(); } }
    else { try { localStorage.setItem(KEY, '1'); } catch (e) { /* idem */ } play(); }
    if ('ResizeObserver' in window) { new ResizeObserver(function () { place(); hide(); draw(0); }).observe(hero); }
    if ('IntersectionObserver' in window) { new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; if (seen) { wake(); } }).observe(hero); }
    document.addEventListener('visibilitychange', wake);
  }
  if (img.complete) { start(); } else { img.addEventListener('load', start, { once: true }); }
})();
