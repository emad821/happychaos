/* The home page's little games. Vanilla JS, no libraries, nothing stored, nothing sent. */
(function () {
  'use strict';
  var D = window.DECK || {};
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function pick(arr, not) {
    if (!arr || !arr.length) return '';
    var x, n = 0;
    do { x = arr[Math.floor(Math.random() * arr.length)]; } while (x === not && arr.length > 1 && ++n < 12);
    return x;
  }
  function restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  function lowerFirst(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
  function inView(el) { var r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= (window.innerHeight || document.documentElement.clientHeight); }
  function pageUrl() { return location.href.split('#')[0]; }

  /* Share text and a link: the share sheet if there is one, otherwise copy it. */
  function share(text, note) {
    var url = pageUrl();
    var say = function (msg) { if (note) note.textContent = msg; };
    var fallback = function () {
      if (!note) return;
      note.textContent = 'Copy this into the chat:';
      var input = document.createElement('input');
      input.type = 'text'; input.readOnly = true; input.value = text + ' ' + url; input.setAttribute('aria-label', 'Text to copy');
      note.appendChild(input);
      input.select();
    };
    var copy = function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text + ' ' + url).then(function () { say('Copied. Paste it in the group chat.'); }, fallback);
      } else { fallback(); }
    };
    if (navigator.share) {
      /* Cancelling the share sheet is fine; any other failure falls back to copying. */
      navigator.share({ title: document.title, text: text, url: url }).catch(function (err) { if (!err || err.name !== 'AbortError') copy(); });
    } else { copy(); }
  }

  /* Each game's demo registers here, so a dealt card can be played further down the page. */
  var demos = {};

  /* ---------- 1. The bottle picks a game and deals a real card ---------- */
  var table = $('[data-table]');
  var current = null;
  if (table) {
    var GAMES = [
      { name: 'Headbands', id: 'play-headbands', c: 'var(--cyan)', deal: function () { return { kind: 'Your word', text: pick(D.headbands), word: true }; } },
      { name: 'Truth or Dare', id: 'play-tod', c: 'var(--orange)', deal: function () { var t = Math.random() < 0.5; return { kind: t ? 'Truth' : 'Dare', side: t ? 'truth' : 'dare', text: pick(t ? D.truths : D.dares) }; } },
      { name: 'Mr White', id: 'play-mrwhite', c: 'var(--violet)', fg: 'var(--paper)', deal: function () { return { kind: 'Secret word', text: pick(D.mrWhite), word: true }; } },
      { name: 'Charades', id: 'play-charades', c: 'var(--lime)', deal: function () { return { kind: 'Act it out', text: pick(D.charades) }; } },
      { name: 'Would You Rather', id: 'play-wyr', c: 'var(--pink)', deal: function () { var q = pick(D.wyr); return { kind: 'Pick one', q: q, text: q[0] + ', or ' + lowerFirst(q[1]) + '?' }; } }
    ];
    var spinner = $('.bottle__spin', table), deal = $('[data-deal]', table), cards = $$('.fan__card', table);
    var front = $('.deal__front', deal), live = $('[data-deal-live]', table), hint = $('[data-hint]');
    var last = 1, busy = false, rot = -28;
    current = { k: 1, card: { kind: 'Dare', side: 'dare', text: $('[data-deal-text]', deal).textContent } };

    /* The angle from the bottle's centre to card k's centre, from straight up. */
    var aim = function (k) {
      var b = spinner.getBoundingClientRect(), c = cards[k].getBoundingClientRect();
      var dx = (c.left + c.width / 2) - (b.left + b.width / 2), dy = (c.top + c.height / 2) - (b.top + b.height / 2);
      return Math.atan2(dx, -dy) * 180 / Math.PI;
    };
    var settle = function () {
      if (busy) return;
      rot = aim(last);
      spinner.style.transition = 'none';
      spinner.style.setProperty('--rot', rot + 'deg');
      void spinner.offsetWidth;
      spinner.style.transition = '';
    };
    settle();
    window.addEventListener('load', settle);

    var show = function (k) {
      var g = GAMES[k], card = g.deal();
      current = { k: k, card: card };
      front.style.setProperty('--c', g.c);
      front.style.setProperty('--fg', g.fg || 'var(--ink)');
      $('[data-deal-game]', deal).textContent = g.name;
      $('[data-deal-kind]', deal).textContent = card.kind;
      var text = $('[data-deal-text]', deal);
      text.textContent = card.text;
      text.classList.toggle('is-word', !!card.word);
      live.textContent = 'Dealt from ' + g.name + '. ' + card.kind + ': ' + card.text;
    };

    /* Spin to a random game, or swing straight to the one that was tapped. */
    var go = function (k, byHand) {
      if (busy) return;
      busy = true;
      if (!inView(table)) table.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
      cards.forEach(function (c) { c.classList.remove('is-picked'); });
      deal.classList.remove('is-up');
      last = k;
      var cur = ((rot % 360) + 360) % 360;
      var target = (aim(k) + 360) % 360;
      var turns = byHand ? 1 : 3 + Math.floor(Math.random() * 2);
      rot += turns * 360 + ((target - cur + 360) % 360);
      spinner.style.transitionDuration = byHand ? '1.3s' : '';
      spinner.style.setProperty('--rot', rot + 'deg');
      setTimeout(function () {
        cards[k].classList.add('is-picked');
        show(k);
        deal.classList.add('is-up');
        if (hint) hint.textContent = byHand ? 'Picked it yourself? In the app, the host can rig the bottle in secret. That’s Mischief Mode.' : 'Psst: tap a game card to pick it yourself.';
        busy = false;
      }, reduce ? 50 : (byHand ? 1400 : 2700));
    };
    var spin = function () {
      var k;
      do { k = Math.floor(Math.random() * 5); } while (k === last);
      go(k, false);
    };
    $$('[data-spin]').forEach(function (b) { b.addEventListener('click', spin); });
    cards.forEach(function (c, k) { c.addEventListener('click', function () { go(k, true); }); });

    /* Play it: jump to that game's demo with the same card loaded. */
    $('[data-play]', deal).addEventListener('click', function () {
      var g = GAMES[current.k], target = document.getElementById(g.id);
      if (demos[current.k]) demos[current.k](current.card);
      if (target) target.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    });
    /* Send this one: the card text plus the link. */
    $('[data-send]', deal).addEventListener('click', function () {
      share('The bottle says: “' + current.card.text + '” Saturday?', $('.hero__side [data-share-note]'));
    });
  }

  /* ---------- 2. Send to the group chat ---------- */
  $$('[data-share]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var box = btn.closest('.closing__actions, .show__after, .hero__side');
      share('Five party games on one phone. Saturday?', box ? $('[data-share-note]', box) : null);
    });
  });

  /* ---------- 3. Headbands: Got it / Pass with a real one-minute clock ---------- */
  var hb = $('[data-hb]');
  if (hb && D.headbands) {
    var words = D.headbands, wi = 0, right = 0, passed = 0, left = 60, clock = null;
    var wordEl = $('[data-hb-word]', hb), scoreEl = $('[data-hb-score]', hb), timeEl = $('[data-hb-timer]', hb);
    var phone = $('.hb__phone', hb), flash = $('.hb__flash', hb), hbCard = $('.hb__card', hb), over = $('[data-hb-over]', hb);
    var fmt = function (s) { return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); };
    var update = function () { scoreEl.textContent = right + ' right, ' + passed + ' passed'; };
    var next = function () { wi = (wi + 1) % words.length; wordEl.textContent = words[wi]; };
    var tilt = function (cls) { if (reduce) return; phone.classList.add(cls); setTimeout(function () { phone.classList.remove(cls); }, 260); };
    var end = function () {
      clearInterval(clock); clock = null;
      $('[data-hb-result]', hb).textContent = 'Time! ' + right + ' right, ' + passed + ' passed.';
      over.classList.add('is-on');
    };
    var startClock = function () {
      if (clock || over.classList.contains('is-on')) return;
      clock = setInterval(function () { left -= 1; timeEl.textContent = fmt(left); if (left <= 0) end(); }, 1000);
    };
    $('[data-hb-got]', hb).addEventListener('click', function () {
      startClock(); right += 1; update(); tilt('is-down');
      if (!reduce) restart(flash, 'is-on');
      next();
    });
    $('[data-hb-pass]', hb).addEventListener('click', function () {
      startClock(); passed += 1; update(); tilt('is-up');
      if (!reduce) restart(hbCard, 'is-torn');
      setTimeout(next, reduce ? 0 : 200);
    });
    $('[data-hb-again]', hb).addEventListener('click', function () {
      right = 0; passed = 0; left = 60; update(); timeEl.textContent = '1:00'; next();
      over.classList.remove('is-on');
    });
    demos[0] = function (card) { over.classList.remove('is-on'); wordEl.textContent = card.text; };
  }

  /* ---------- 4. Truth or Dare: pick your crowd and your side ---------- */
  var tod = $('[data-tod]');
  if (tod && D.crowd) {
    var todCard = $('[data-tod-card]', tod), todText = $('[data-tod-text]', tod), todLabel = $('[data-tod-label]', tod);
    var side = 'dare';
    var crowd = function () { var c = $('input[name="crowd"]:checked', tod); return c ? c.value : 'teens'; };
    var paintTod = function (text, animate) {
      if (crowd() === 'adults') {
        todCard.setAttribute('data-kind', 'sealed');
        todLabel.textContent = 'Adults only';
        todText.textContent = 'The adults-only decks are in the app. This page keeps it 13+.';
      } else {
        todCard.setAttribute('data-kind', side);
        todLabel.textContent = side === 'truth' ? 'Your truth' : 'Your dare';
        todText.textContent = text || pick(D.crowd[crowd()][side], todText.textContent);
      }
      if (animate && !reduce) restart(todCard, 'is-new');
    };
    $$('[data-tod]', tod).forEach(function (b) {
      b.addEventListener('click', function () { side = b.getAttribute('data-tod'); paintTod(null, true); });
    });
    $$('input[name="crowd"]', tod).forEach(function (r) { r.addEventListener('change', function () { paintTod(null, true); }); });
    demos[1] = function (card) {
      side = card.side || 'dare';
      var teens = $('input[name="crowd"][value="teens"]', tod);
      if (crowd() === 'adults' && teens) teens.checked = true;
      paintTod(card.text, true);
    };
  }

  /* ---------- 5. Mr White: six cards, one of them is Mr White ---------- */
  var mw6 = $('[data-mw6]');
  if (mw6 && D.mrWhite) {
    var peeks = $$('.peek', mw6), mwLive = $('[data-mw6-live]');
    var secret = 'Volcano', white = Math.floor(Math.random() * 6);
    var paint = function () {
      peeks.forEach(function (p, i) {
        var back = $('.peek__back', p), isWhite = i === white;
        back.classList.toggle('is-white', isWhite);
        $('small', back).textContent = isWhite ? 'Psst. You are' : 'Secret word';
        $('strong', back).textContent = isWhite ? 'Mr White' : secret;
      });
    };
    paint();
    peeks.forEach(function (p, i) {
      var name = $('.peek__name', p).textContent;
      var down = function () {
        p.classList.add('is-held');
        mwLive.textContent = i === white ? name + ' is Mr White.' : name + '’s secret word is ' + secret + '.';
      };
      var up = function () { p.classList.remove('is-held'); };
      p.addEventListener('pointerdown', function (e) { if (p.setPointerCapture) p.setPointerCapture(e.pointerId); down(); });
      ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach(function (ev) { p.addEventListener(ev, up); });
      p.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); down(); } });
      p.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); up(); } });
      p.addEventListener('click', function (e) { e.preventDefault(); });
      p.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      p.setAttribute('aria-label', 'Hold to peek at ' + name + '’s card');
    });
    var newRound = function (word) {
      secret = word || pick(D.mrWhite, secret);
      white = Math.floor(Math.random() * 6);
      paint();
      mwLive.textContent = 'New round dealt. New word, new Mr White.';
    };
    $('[data-mw6-new]').addEventListener('click', function () { newRound(); });
    demos[2] = function (card) { newRound(card.text); };
  }

  /* ---------- 6. Charades: the balloon timer ---------- */
  var ch = $('[data-ch]');
  if (ch && D.charades) {
    var balloon = $('[data-ch-balloon]', ch), chWord = $('[data-ch-word]', ch), chTime = $('[data-ch-time]', ch);
    var newCard = function (text) {
      chTime.classList.remove('is-on');
      chWord.textContent = text || pick(D.charades, chWord.textContent);
      if (!reduce) restart(chWord, 'is-new');
      balloon.classList.remove('is-popped');
      balloon.style.animation = 'none'; void balloon.offsetWidth; balloon.style.animation = '';
      balloon.style.animationPlayState = 'running';
    };
    balloon.style.animationPlayState = 'paused';
    if ('IntersectionObserver' in window && !reduce) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (!balloon.classList.contains('is-popped')) balloon.style.animationPlayState = en.isIntersecting ? 'running' : 'paused'; });
      }, { threshold: 0.5 }).observe(ch);
    }
    balloon.addEventListener('animationend', function (e) {
      if (e.animationName !== 'inflate') return;
      balloon.classList.add('is-popped');
      chTime.classList.add('is-on');
      setTimeout(function () { newCard(); }, 1600);
    });
    $('[data-ch-skip]', ch).addEventListener('click', function () { newCard(); });
    $('[data-ch-nailed]', ch).addEventListener('click', function () { newCard(); });
    demos[3] = function (card) { newCard(card.text); };
  }

  /* ---------- 7. Would You Rather: the house-guess split ---------- */
  var wyr = $('[data-wyr]');
  if (wyr && D.wyr) {
    var q = D.wyr[0];
    var opts = $$('[data-wyr-opt]', wyr), wyrLive = $('[data-wyr-live]', wyr);
    var paintQ = function () {
      wyr.classList.remove('is-revealed');
      opts.forEach(function (o, i) {
        o.classList.remove('is-mine');
        o.setAttribute('aria-pressed', 'false');
        o.removeAttribute('aria-disabled');
        $('[data-wyr-text]', o).textContent = q[i];
        $('[data-wyr-pct]', o).textContent = '';
        o.style.removeProperty('--share');
      });
    };
    opts.forEach(function (o, i) {
      o.addEventListener('click', function () {
        if (wyr.classList.contains('is-revealed')) return;
        var shares = [q[2], 100 - q[2]];
        opts.forEach(function (p, j) {
          p.style.setProperty('--share', shares[j]);
          $('[data-wyr-pct]', p).textContent = shares[j] + '%';
          p.setAttribute('aria-disabled', 'true');
        });
        o.classList.add('is-mine');
        o.setAttribute('aria-pressed', 'true');
        wyr.classList.add('is-revealed');
        wyrLive.textContent = 'You picked: ' + q[i] + '. House guess: ' + shares[0] + '% pick the first, ' + shares[1] + '% the second.';
      });
    });
    $('[data-wyr-next]', wyr).addEventListener('click', function () { q = pick(D.wyr, q); paintQ(); });
    demos[4] = function (card) { if (card.q) { q = card.q; paintQ(); } };
  }

  /* ---------- 8. Where's the party: the country changes the cards ---------- */
  var where = $('[data-where]');
  if (where && D.countries) {
    var THE = { 'United States': 1, 'United Kingdom': 1, 'Netherlands': 1, 'Philippines': 1, 'United Arab Emirates': 1, 'DR Congo': 1 };
    var sel = $('[data-country]', where), note = $('[data-country-note]', where), list = $('[data-country-words]', where), the = $('[data-the]', where);
    D.countries.forEach(function (c, i) {
      var o = document.createElement('option');
      o.value = String(i); o.textContent = c[0];
      sel.appendChild(o);
    });
    var paintCountry = function (e) {
      var c = sel.value === '' ? null : D.countries[+sel.value];
      var ws = c ? c[2] : D.universal;
      the.hidden = !(c && THE[c[0]]);
      note.textContent = c ? c[1] + ' favourites go into all five games. Three real ones:' : 'Universal cards stick to things known everywhere. Three real ones:';
      list.innerHTML = '';
      ws.forEach(function (w) {
        var li = document.createElement('li'), s = document.createElement('small'), b = document.createElement('strong');
        s.textContent = 'Guess this'; b.textContent = w;
        li.appendChild(s); li.appendChild(b); list.appendChild(li);
      });
      if (e && !reduce) restart(list, 'is-new');
    };
    /* A browser language with a region (en-GB, pt-BR) picks that country; anything else stays Universal. */
    var region = '';
    try {
      var tag = (navigator.languages && navigator.languages[0]) || navigator.language || '';
      var m = tag.match(/-([A-Za-z]{2})(?:-|$)/);
      region = m ? m[1].toUpperCase() : '';
    } catch (err) { region = ''; }
    sel.value = '';
    D.countries.forEach(function (c, i) { if (c[3] === region) sel.value = String(i); });
    paintCountry();
    sel.addEventListener('change', paintCountry);
  }

  /* ---------- 9. The countdown clips play while they're on screen ---------- */
  /* Each clip starts at a different point of its loop, so the four never show the same number at once. */
  var clips = $$('.clip');
  clips.forEach(function (btn) {
    var v = $('video', btn), label = btn.getAttribute('aria-label') || '';
    var off = parseFloat(v.getAttribute('data-offset') || '0');
    if (off) v.addEventListener('loadedmetadata', function () { try { v.currentTime = off; } catch (e) {} }, { once: true });
    var name = label.replace(/^Pause the |^Play the /, '');
    var setLabel = function () { btn.setAttribute('aria-label', (v.paused ? 'Play the ' : 'Pause the ') + name); };
    v.addEventListener('play', setLabel); v.addEventListener('pause', setLabel);
    btn.addEventListener('click', function () { btn.dataset.user = '1'; if (v.paused) { v.play().catch(function () {}); } else { v.pause(); } });
    setLabel();
  });
  if (clips.length && 'IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var btn = en.target, v = $('video', btn);
        if (btn.dataset.user) return;
        if (en.isIntersecting) { v.play().catch(function () {}); } else { v.pause(); }
      });
    }, { threshold: 0.4 });
    clips.forEach(function (b) { io.observe(b); });
  }

  /* ---------- 10. START plays a random countdown full screen ---------- */
  var startBtn = $('[data-start]'), showBox = $('[data-show]');
  if (startBtn && showBox) {
    var SCENES = ['popcorn', 'jetpack', 'waterslide', 'bungee', 'tada', 'achoo'];
    var video = $('[data-show-video]', showBox), after = $('[data-show-after]', showBox), closeBtn = $('[data-show-close]', showBox);
    var lastScene = '', timer = null;
    var finish = function () {
      clearTimeout(timer);
      showBox.classList.add('is-done');
      after.hidden = false;
      if (!reduce && video.getAttribute('src')) { video.loop = true; video.play().catch(function () {}); }
      var first = $('[data-share]', after);
      if (first) first.focus();
    };
    var onKey = function (e) { if (e.key === 'Escape') close(); };
    var close = function () {
      clearTimeout(timer);
      video.pause();
      showBox.hidden = true;
      document.removeEventListener('keydown', onKey);
      startBtn.focus();
    };
    video.addEventListener('ended', finish);
    closeBtn.addEventListener('click', close);
    showBox.addEventListener('click', function (e) { if (e.target === showBox) close(); });
    startBtn.addEventListener('click', function () {
      var s = pick(SCENES, lastScene); lastScene = s;
      after.hidden = true;
      showBox.classList.remove('is-done');
      $('[data-share-note]', after).textContent = '';
      video.poster = 'assets/img/poster-' + s + '.webp';
      showBox.hidden = false;
      document.addEventListener('keydown', onKey);
      closeBtn.focus();
      if (reduce) { video.removeAttribute('src'); video.load(); finish(); return; }
      video.loop = false;
      video.src = 'assets/video/cd-' + s + '.mp4';
      video.currentTime = 0;
      video.play().catch(finish);
      timer = setTimeout(finish, 4500);
    });
  }
})();
