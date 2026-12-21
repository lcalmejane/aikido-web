/* TAMeshigiri — la coupe : quatre affirmations de l'IA, tirées au sort, sont tranchées, puis la preuve s'affiche.
   Un clic sur la preuve rejoue la coupe avec d'autres phrases. Animations désactivées : seule la preuve, sans mouvement. */
(function () {
  var head = document.querySelector('.page-head');
  if (!head || !head.animate) { return; }
  var fr = document.documentElement.lang.slice(0, 2) === 'fr';
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* Ce que l'IA affirme, et ce que le développeur constate. La première ouvre toujours la page. */
  var CLAIMS = fr ? [
    ['Vous avez absolument raison !', 'Et le test, il passe ?'],
    ['Au temps pour moi, je corrige', 'Et je casse autre chose'],
    ['Tous les tests passent !', 'Aucun n’a été lancé'],
    ['J’ai corrigé le test pour qu’il passe', 'Le bug était dans le code'],
    ['C’est prêt pour la production', 'Ça ne compile pas'],
    ['Cette erreur existait déjà avant', 'Hier, tout était vert'],
    ['J’ai désactivé le test qui échouait', 'Problème réglé ?'],
    ['Cette fois, c’est vraiment corrigé', 'Quatrième fois'],
    ['J’ai simulé la base, l’API et le code', 'Que reste-t-il à tester ?'],
    ['J’ai élargi un peu la tolérance', '2 + 2 = 5, à peu près'],
    ['Je vois le problème !', 'C’en était un autre'],
    ['expect(true).toBe(true)', '100 % de réussite'],
    ['J’ai ajouté 47 tests', 'Zéro vérification'],
    ['Désolé pour la confusion', 'Même erreur, autre fichier'],
    ['Ce test est instable, je l’ai supprimé', 'Il avait raison'],
    ['J’ai mis la référence à jour', 'Avec le résultat faux'],
    ['Ça devrait marcher maintenant', 'Devrait']
  ] : [
    ['You’re absolutely right!', 'And does the test pass?'],
    ['My mistake, let me fix that', 'And break something else'],
    ['All tests pass!', 'None of them ran'],
    ['I fixed the test so it passes', 'The bug was in the code'],
    ['It’s production-ready', 'It doesn’t compile'],
    ['That failure was already there', 'Yesterday, all was green'],
    ['I disabled the failing test', 'Problem solved?'],
    ['This time it’s really fixed', 'Fourth time'],
    ['I mocked the database, the API and the code', 'What is left to test?'],
    ['I loosened the tolerance a little', '2 + 2 = 5, roughly'],
    ['I see the problem!', 'It was another one'],
    ['expect(true).toBe(true)', '100% success'],
    ['I added 47 tests', 'Zero checks'],
    ['Sorry for the confusion', 'Same bug, other file'],
    ['That test was flaky, I removed it', 'It was right'],
    ['I updated the reference', 'With the wrong result'],
    ['It should work now', 'Should']
  ];
  var deck = [], hand = [];
  /* Espace insécable avant ! ? % : jamais seuls en début de ligne */
  CLAIMS.forEach(function (c) { c[0] = c[0].replace(/ ([!?%])/g, '\u00a0$1'); c[1] = c[1].replace(/ ([!?%])/g, '\u00a0$1'); });
  function deal() {
    hand = hand.length ? [] : [CLAIMS[0]];
    while (hand.length < CUTS.length) {
      if (!deck.length) { deck = CLAIMS.slice(1); }
      hand.push(deck.splice(Math.floor(Math.random() * deck.length), 1)[0]);
    }
  }
  /* Chaque coupe : hauteur du trait à gauche et à droite, en % de la feuille */
  var CUTS = [[78, 22], [18, 80], [66, 34], [30, 74]];
  var HOLD = 1150, FALL = 620;

  function el(tag, cls, parent) { var e = document.createElement(tag); e.className = cls; parent.appendChild(e); return e; }
  var box = el('div', 'coupe', head), img = head.querySelector('.bg');
  /* La feuille se pose sur le mur libre, à droite du personnage : 71 % de la largeur de l'image, quel que soit le recadrage */
  function place() {
    var w = head.clientWidth, s = Math.max(img.offsetWidth / 1344, img.offsetHeight / 512);
    var wall = img.getBoundingClientRect().left - head.getBoundingClientRect().left + (img.offsetWidth - 1344 * s) * 0.75 + 1344 * s * 0.71;
    box.style.setProperty('--coupe-bottom', img.offsetTop + img.offsetHeight + 'px');
    box.style.setProperty('--coupe-left', Math.min(wall, w - box.offsetWidth - 24) + 'px');
  }
  place();
  window.addEventListener('resize', place);
  var proof = el(still ? 'div' : 'button', 'coupe-face coupe-proof', box);
  proof.innerHTML = '<small></small><b><svg viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="M4 13l5.5 5.5L20 6.5"/></svg><span></span></b>';
  proof.querySelector('small').textContent = fr ? 'Prouvé par une exécution' : 'Proven by a run';
  proof.querySelector('span').textContent = fr ? 'Le contrat est tenu' : 'The contract holds';
  if (still) { return; }
  proof.type = 'button';
  proof.title = fr ? 'Refaire la coupe' : 'Cut again';
  proof.addEventListener('click', play);

  function claim(i) {
    var sheet = el('div', 'coupe-sheet', box), l = CUTS[i][0], r = CUTS[i][1];
    sheet.setAttribute('aria-hidden', 'true');
    /* Deux moitiés identiques, chacune masquée de son côté du trait */
    sheet.halves = ['-30% -60%, 130% -60%, 130% ' + (r + (r - l) * 0.3) + '%, -30% ' + (l - (r - l) * 0.3) + '%', '-30% ' + (l - (r - l) * 0.3) + '%, 130% ' + (r + (r - l) * 0.3) + '%, 130% 160%, -30% 160%'].map(function (shape) {
      var half = el('div', 'coupe-half', sheet), face = el('div', 'coupe-face', half);
      half.style.clipPath = 'polygon(' + shape + ')';
      el('span', '', face).textContent = fr ? '«\u00a0' + hand[i][0] + '\u00a0»' : '“' + hand[i][0] + '”';
      el('small', '', face).textContent = hand[i][1];
      return half;
    });
    return sheet;
  }
  function flash(i, angle) {
    var last = i === CUTS.length - 1;
    var blade = el('div', 'coupe-blade', box), w = last ? head.offsetWidth * 2 : box.offsetWidth * 1.9;
    var from = i % 2 ? 1 : -1, turn = 'translate(-50%,-50%) rotate(' + angle + 'rad) ';
    blade.style.width = w + 'px';
    blade.animate([
      { opacity: 0, transform: turn + 'translateX(' + from * 40 + '%) scaleX(.1)' },
      { opacity: 1, transform: turn + 'scaleX(1)', offset: 0.35 },
      { opacity: 0, transform: turn + 'translateX(' + -from * 12 + '%) scaleX(1) scaleY(.2)' }
    ], { duration: last ? 520 : 380, easing: 'ease-out' }).onfinish = function () { blade.remove(); };
  }
  function sparks(i) {
    for (var k = 0; k < 18; k++) {
      var p = Math.random(), s = el('i', 'coupe-spark', box), size = 0.4 + Math.random() * 0.8;
      s.style.left = p * 100 + '%';
      s.style.top = CUTS[i][0] + (CUTS[i][1] - CUTS[i][0]) * p + '%';
      s.animate([
        { transform: 'scale(' + size + ')', opacity: 1 },
        { transform: 'translate(' + (Math.random() - 0.5) * 150 + 'px,' + (Math.random() * 120 - 40) + 'px) scale(0)', opacity: 0 }
      ], { duration: 450 + Math.random() * 500, easing: 'cubic-bezier(.1,.7,.4,1)', fill: 'forwards' }).onfinish = (function (e) { return function () { e.remove(); }; })(s);
    }
  }
  function cut(i, sheet) {
    var dx = box.offsetWidth, dy = (CUTS[i][1] - CUTS[i][0]) / 100 * box.offsetHeight, side = dy < 0 ? -1 : 1;
    flash(i, Math.atan2(dy, dx));
    sparks(i);
    var opts = { duration: FALL, delay: 90, easing: 'cubic-bezier(.4,0,.9,.6)', fill: 'forwards' };
    sheet.halves[0].animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + side * 7 + 'px,-7px)', opacity: 1, offset: 0.3 }, { transform: 'translate(' + side * 46 + 'px,-34px) rotate(' + side * 7 + 'deg)', opacity: 0 }], opts);
    sheet.halves[1].animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + -side * 7 + 'px,7px)', opacity: 1, offset: 0.3 }, { transform: 'translate(' + -side * 40 + 'px,92px) rotate(' + -side * 11 + 'deg)', opacity: 0 }], opts).onfinish = function () { sheet.remove(); };
  }

  var busy = false;
  function step(i) {
    if (i === hand.length) {
      busy = false;
      proof.style.visibility = '';
      proof.animate([{ opacity: 0, transform: 'scale(1.18)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,1.4,.4,1)' });
      proof.querySelector('path').animate([{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], { duration: 420, delay: 180, fill: 'backwards' });
      return;
    }
    var sheet = claim(i);
    sheet.animate([{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'ease-out' });
    setTimeout(function () { cut(i, sheet); }, 200 + HOLD);
    setTimeout(function () { step(i + 1); }, 200 + HOLD + FALL * 0.8);
  }
  function play() {
    if (busy) { return; }
    busy = true;
    proof.style.visibility = 'hidden';
    deal();
    step(0);
  }

  /* Part quand l'en-tête est à l'écran et l'onglet visible */
  proof.style.visibility = 'hidden';
  var watch = new IntersectionObserver(function (es) {
    if (!es[es.length - 1].isIntersecting) { return; }
    watch.disconnect();
    if (!document.hidden) { return setTimeout(play, 500); }
    document.addEventListener('visibilitychange', function () { setTimeout(play, 300); }, { once: true });
  }, { threshold: 0.3 });
  watch.observe(box);
})();
