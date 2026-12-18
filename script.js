/* Travel, you are not a tree — interactions */
(function () {
  'use strict';

  var WA_NUMBER = '212679162457';
  var LANGS = { en: 'EN', fr: 'FR', es: 'ES', nl: 'DU' };
  var LOCALES = { en: 'en-GB', fr: 'fr-FR', es: 'es-ES', nl: 'nl-NL' };
  var root = document.documentElement;
  var dict = window.I18N || { en: {} };
  var lang = 'en';

  function waLink(text) {
    return 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(text);
  }
  function decode(html) {
    var t = document.createElement('textarea');
    t.innerHTML = html;
    return t.value;
  }

  /* ---------- i18n ---------- */
  // English is read from the page itself, so index.html stays the source of truth.
  var base = {};
  document.querySelectorAll('[data-i18n]').forEach(function (el) {
    var k = el.getAttribute('data-i18n');
    if (!(k in base)) base[k] = el.tagName === 'TITLE' ? el.textContent : el.innerHTML;
  });
  document.querySelectorAll('[data-i18n-ph]').forEach(function (el) { base[el.getAttribute('data-i18n-ph')] = el.getAttribute('placeholder'); });
  document.querySelectorAll('[data-i18n-content]').forEach(function (el) { base[el.getAttribute('data-i18n-content')] = el.getAttribute('content'); });

  function t(key) {
    var d = dict[lang] || {};
    if (key in d) return d[key];
    if (dict.en && key in dict.en) return dict.en[key];
    return key in base ? base[key] : key;
  }

  function applyLang(next) {
    lang = LANGS[next] ? next : 'en';
    root.setAttribute('lang', lang);
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var v = t(el.getAttribute('data-i18n'));
      if (el.tagName === 'TITLE') document.title = decode(v);
      else if (el.innerHTML !== v) el.innerHTML = v;
    });
    document.querySelectorAll('[data-i18n-ph]').forEach(function (el) { el.setAttribute('placeholder', decode(t(el.getAttribute('data-i18n-ph')))); });
    document.querySelectorAll('[data-i18n-content]').forEach(function (el) { el.setAttribute('content', decode(t(el.getAttribute('data-i18n-content')))); });
    document.querySelectorAll('[data-wa]').forEach(function (a) { a.href = waLink(t(a.getAttribute('data-wa'))); });

    document.getElementById('langCurrent').textContent = LANGS[lang];
    document.querySelectorAll('[data-lang]').forEach(function (b) {
      b.setAttribute('aria-selected', String(b.getAttribute('data-lang') === lang));
    });
    syncThemeMeta();
    setMenu(nav.classList.contains('is-open'));
    if (typeof updatePreview === 'function') updatePreview();
  }

  /* ---------- Language menu ---------- */
  var langWrap = document.getElementById('lang');
  var langBtn = document.getElementById('langBtn');
  function setLangMenu(open) {
    langWrap.classList.toggle('is-open', open);
    langBtn.setAttribute('aria-expanded', String(open));
  }
  langBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    setLangMenu(!langWrap.classList.contains('is-open'));
  });
  document.querySelectorAll('[data-lang]').forEach(function (b) {
    b.addEventListener('click', function () {
      var l = b.getAttribute('data-lang');
      try { localStorage.setItem('tynt-lang', l); } catch (e) {}
      applyLang(l);
      setLangMenu(false);
      langBtn.focus();
    });
  });
  document.addEventListener('click', function (e) { if (!langWrap.contains(e.target)) setLangMenu(false); });

  /* ---------- Theme ---------- */
  var themeBtn = document.getElementById('themeToggle');
  var mql = window.matchMedia('(prefers-color-scheme: dark)');

  function currentTheme() {
    var th = root.getAttribute('data-theme');
    if (th === 'light' || th === 'dark') return th;
    return mql.matches ? 'dark' : 'light';
  }
  function syncThemeMeta() {
    var dark = currentTheme() === 'dark';
    themeBtn.setAttribute('aria-label', t(dark ? 'aria.light' : 'aria.dark'));
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) {
      m.setAttribute('content', dark ? '#0D1220' : '#F6F1EA');
    });
  }
  themeBtn.addEventListener('click', function () {
    var next = currentTheme() === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('tynt-theme', next); } catch (e) {}
    syncThemeMeta();
  });
  if (mql.addEventListener) mql.addEventListener('change', syncThemeMeta);

  /* ---------- Header + mobile menu ---------- */
  var header = document.querySelector('.site-header');
  var nav = document.getElementById('nav');
  var menuBtn = document.getElementById('menuToggle');

  function onScroll() { header.classList.toggle('is-scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', t(open ? 'aria.close' : 'aria.open'));
  }
  menuBtn.addEventListener('click', function () { setLangMenu(false); setMenu(!nav.classList.contains('is-open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { setMenu(false); setLangMenu(false); } });

  /* ---------- Screenshot mode (?shot=1&at=section-id): no animations ---------- */
  var params = new URLSearchParams(location.search);
  var shotMode = params.has('shot');
  if (shotMode) root.classList.add('shot');

  /* ---------- Hero minaret: inline the symbol so it can be "drawn" ---------- */
  var hero = document.querySelector('.hero-minaret');
  var sym = document.getElementById('minaret');
  if (hero && sym) {
    hero.setAttribute('viewBox', sym.getAttribute('viewBox'));
    hero.innerHTML = sym.innerHTML;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    hero.querySelectorAll('.ln').forEach(function (el, i) {
      var len = 0;
      try { len = Math.ceil(el.getTotalLength()); } catch (e) {}
      if (len) el.style.setProperty('--len', len);
      el.style.setProperty('--i', i);
    });
    if (reduce || shotMode) hero.classList.remove('draw');
    else requestAnimationFrame(function () { hero.classList.add('is-drawn'); });
  }

  /* ---------- Reveal on scroll ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if (shotMode) {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  } else if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (el) {
      var sibs = Array.prototype.filter.call(el.parentElement.children, function (c) { return c.classList.contains('reveal'); });
      var idx = sibs.indexOf(el);
      if (idx > 0) el.style.setProperty('--d', Math.min(idx, 6) * 0.08 + 's');
      io.observe(el);
    });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Excursion filters ---------- */
  var chips = document.querySelectorAll('.chip');
  var trips = document.querySelectorAll('.trip');
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var f = chip.getAttribute('data-filter');
      chips.forEach(function (c) {
        var on = c === chip;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-selected', String(on));
      });
      trips.forEach(function (tr) {
        var show = f === 'all' || tr.getAttribute('data-kind') === f;
        tr.classList.toggle('is-hidden', !show);
        if (show) tr.classList.add('is-in');
      });
    });
  });

  /* ---------- Booking form → WhatsApp ---------- */
  var form = document.getElementById('bookForm');
  var preview = document.getElementById('waPreview');
  var errorEl = document.getElementById('formError');
  var f = {
    service: document.getElementById('f-service'),
    trip: document.getElementById('f-trip'),
    date: document.getElementById('f-date'),
    time: document.getElementById('f-time'),
    pax: document.getElementById('f-pax'),
    flight: document.getElementById('f-flight'),
    name: document.getElementById('f-name'),
    notes: document.getElementById('f-notes')
  };

  var now = new Date();
  f.date.min = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  function prettyDate(v) {
    if (!v) return '';
    var d = new Date(v + 'T12:00:00');
    return d.toLocaleDateString(LOCALES[lang], { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
  }

  function buildMessage() {
    var lines = [t('msg.hello'), t('msg.want'), ''];
    lines.push('• ' + t('msg.service') + ': ' + f.service.options[f.service.selectedIndex].text);
    if (f.trip.value.trim()) lines.push('• ' + t('msg.trip') + ': ' + f.trip.value.trim());
    if (f.date.value) lines.push('• ' + t('msg.date') + ': ' + prettyDate(f.date.value) + (f.time.value ? ' ' + t('msg.at') + ' ' + f.time.value : ''));
    lines.push('• ' + t('msg.pax') + ': ' + (f.pax.value || 1));
    if (f.flight.value.trim()) lines.push('• ' + t('msg.flight') + ': ' + f.flight.value.trim());
    if (f.notes.value.trim()) lines.push('• ' + t('msg.notes') + ': ' + f.notes.value.trim());
    if (f.name.value.trim()) { lines.push(''); lines.push(t('msg.name') + ': ' + f.name.value.trim()); }
    lines.push('');
    lines.push(t('msg.price'));
    return lines.join('\n');
  }
  function updatePreview() { preview.textContent = buildMessage(); }
  form.addEventListener('input', updatePreview);
  form.addEventListener('change', updatePreview);

  form.querySelectorAll('[data-step]').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = parseInt(f.pax.value, 10) || 1;
      v = Math.max(1, Math.min(50, v + parseInt(b.getAttribute('data-step'), 10)));
      f.pax.value = v;
      updatePreview();
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var required = [f.trip, f.date, f.name];
    var bad = required.filter(function (el) { return !el.value.trim(); });
    required.forEach(function (el) { el.classList.toggle('is-invalid', bad.indexOf(el) > -1); });
    if (bad.length) {
      errorEl.hidden = false;
      bad[0].focus();
      return;
    }
    errorEl.hidden = true;
    window.open(waLink(buildMessage()), '_blank', 'noopener');
  });

  function prefill(service, trip) {
    if (service) f.service.value = service;
    if (trip !== undefined) f.trip.value = trip;
    updatePreview();
  }
  function goToForm() {
    document.getElementById('book').scrollIntoView({ behavior: 'smooth' });
    setTimeout(function () { f.date.focus({ preventScroll: true }); }, 700);
  }

  // One delegated listener: survives translated innerHTML being swapped in
  document.addEventListener('click', function (e) {
    var trip = e.target.closest('[data-trip]');
    if (trip) {
      var card = trip.closest('.trip');
      var name = card.querySelector('h3').textContent.trim();
      prefill(card.getAttribute('data-kind') === 'multi' ? 'multi' : 'excursion', name);
      goToForm();
      return;
    }
    var route = e.target.closest('[data-route]');
    if (route) {
      if (route.getAttribute('data-route') === 'airport') {
        prefill('airport', decode(t('rt.airportFull')));
      } else {
        prefill('intercity', route.querySelector('.r-from').textContent + ' → ' + route.querySelector('.r-to').textContent);
      }
      goToForm();
      return;
    }
    var preset = e.target.closest('[data-preset-service]');
    if (preset) {
      prefill(preset.getAttribute('data-preset-service'));
      setTimeout(function () { f.trip.focus({ preventScroll: true }); }, 700);
    }
  });

  /* ---------- Start ---------- */
  var saved = new URLSearchParams(location.search).get('lang');
  if (!LANGS[saved]) { saved = null; try { saved = localStorage.getItem('tynt-lang'); } catch (e) {} }
  var browser = (navigator.language || 'en').slice(0, 2).toLowerCase();
  applyLang(saved || (LANGS[browser] ? browser : 'en'));
  updatePreview();

  if (shotMode && params.get('at')) {
    var target = document.getElementById(params.get('at'));
    if (target) window.scrollTo(0, target.getBoundingClientRect().top + window.scrollY - 76);
    onScroll();
  }

  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
