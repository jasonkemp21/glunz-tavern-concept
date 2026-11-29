/* The Glunz Tavern website concept. No framework, no build step.
   What lives here: hash routing, the open-now line, tabs, the whiskey filter,
   the two demo forms, the demo staff inbox and the About panel.
   What does not: any network call. Nothing on this site sends data anywhere. */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ settings */
  var SITE = {
    timeZone: 'America/Chicago',
    storageKey: 'glunz-concept-inbox-v1',
    reserveDaysAhead: 60,
    /* Events: add { title, date: 'YYYY-MM-DD', text }. They show as upcoming through
       their date, then move to past nights. Past nights older than pastDays drop off. */
    pastDays: 200,
    events: [
      {
        title: 'The last keg of Schlitz',
        date: '2026-08-12',
        text: 'A send-off for the last keg of Schlitz, the beer the Glunz family has distributed since before Prohibition.'
      }
    ],
    instagram: 'https://www.instagram.com/glunztavern'
  };

  var ROUTES = ['home', 'menu', 'drinks', 'reserve', 'private-events', 'story', 'visit', 'admin'];
  var DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------ time helpers */
  function chicagoNow() {
    var out = { day: 0, minutes: 0, iso: '' };
    try {
      var parts = new Intl.DateTimeFormat('en-US', {
        timeZone: SITE.timeZone, weekday: 'long', year: 'numeric', month: '2-digit',
        day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
      }).formatToParts(new Date());
      var p = {};
      parts.forEach(function (x) { p[x.type] = x.value; });
      out.day = DAY_NAMES.indexOf(p.weekday);
      out.minutes = (parseInt(p.hour, 10) % 24) * 60 + parseInt(p.minute, 10);
      out.iso = p.year + '-' + p.month + '-' + p.day;
    } catch (e) {
      var d = new Date();
      out.day = d.getDay();
      out.minutes = d.getHours() * 60 + d.getMinutes();
      out.iso = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    }
    return out;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function toMinutes(hhmm) { var a = hhmm.split(':'); return parseInt(a[0], 10) * 60 + parseInt(a[1], 10); }
  function clock(mins) {
    var h = Math.floor(mins / 60), m = mins % 60;
    var suffix = h >= 12 ? 'pm' : 'am';
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + (m ? ':' + pad(m) : '') + suffix;
  }
  function isoToDate(iso) { var a = iso.split('-'); return new Date(Date.UTC(+a[0], +a[1] - 1, +a[2])); }
  function addDays(iso, n) {
    var d = isoToDate(iso); d.setUTCDate(d.getUTCDate() + n);
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }
  function dayOfIso(iso) { return isoToDate(iso).getUTCDay(); }
  function prettyDate(iso) {
    var d = isoToDate(iso);
    return DAY_NAMES[d.getUTCDay()] + ', ' + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate();
  }

  /* ------------------------------------------------------------------ hours (read from the table on the Visit page) */
  var HOURS = { days: {}, kitchenClose: 22 * 60, lastSeating: 21 * 60 + 30 };
  (function readHours() {
    var table = $('#hours-table');
    if (!table) return;
    if (table.dataset.kitchenClose) HOURS.kitchenClose = toMinutes(table.dataset.kitchenClose);
    if (table.dataset.lastSeating) HOURS.lastSeating = toMinutes(table.dataset.lastSeating);
    $$('tr[data-day]', table).forEach(function (tr) {
      var d = parseInt(tr.dataset.day, 10);
      HOURS.days[d] = tr.hasAttribute('data-closed') || !tr.dataset.open ? null : toMinutes(tr.dataset.open);
    });
  })();
  function opensAt(day) { return HOURS.days.hasOwnProperty(day) ? HOURS.days[day] : null; }
  function nextOpen(fromDay) {
    for (var i = 1; i <= 7; i++) {
      var d = (fromDay + i) % 7;
      if (opensAt(d) != null) return { day: d, at: opensAt(d), offset: i };
    }
    return null;
  }

  function renderStatus() {
    var now = chicagoNow();
    var open = opensAt(now.day);
    var text, isOpen = false, today;
    if (open == null) {
      var n = nextOpen(now.day);
      text = 'Closed today.' + (n ? ' Back ' + (n.offset === 1 ? 'tomorrow' : DAY_NAMES[n.day]) + ' at ' + clock(n.at) + '.' : '');
      today = 'Closed today';
    } else if (now.minutes < open) {
      text = 'Opens today at ' + clock(open) + '. Kitchen until ' + clock(HOURS.kitchenClose) + '.';
      today = 'Today from ' + clock(open);
    } else if (now.minutes < HOURS.kitchenClose) {
      isOpen = true;
      text = 'Kitchen until ' + clock(HOURS.kitchenClose) + '. Bar open late.';
      today = 'Open now, until late';
    } else {
      isOpen = true;
      text = 'The bar is open late. The kitchen has closed for the night.';
      today = 'Open now, until late';
    }
    $$('[data-status]').forEach(function (box) {
      box.classList.toggle('is-open', isOpen);
      var t = $('[data-status-text]', box);
      if (!t) return;
      t.textContent = '';
      if (isOpen) { t.appendChild(el('strong', null, 'Open now. ')); }
      t.appendChild(document.createTextNode(text));
    });
    $$('[data-today-hours]').forEach(function (n) { n.textContent = today; });
    $$('#hours-table tr[data-day]').forEach(function (tr) {
      tr.classList.toggle('is-today', parseInt(tr.dataset.day, 10) === now.day);
    });
  }

  /* ------------------------------------------------------------------ routing */
  function parseRoute() {
    var raw = (location.hash || '').replace(/^#\/?/, '').replace(/\/+$/, '');
    if (raw === '') return 'home';
    return ROUTES.indexOf(raw) > -1 ? raw : null;
  }
  var currentRoute = null;
  function show(route, opts) {
    if (!route) route = currentRoute || 'home';
    var changed = route !== currentRoute;
    currentRoute = route;
    $$('.view').forEach(function (v) { v.hidden = v.dataset.view !== route; });
    $$('[data-nav]').forEach(function (a) {
      if (a.dataset.nav === route) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var view = $('#view-' + route);
    if (view && view.dataset.title) document.title = view.dataset.title;
    if (route === 'admin') renderInbox();
    if (changed && !(opts && opts.initial)) {
      window.scrollTo(0, 0);
      var h1 = view && $('h1', view);
      if (h1) { try { h1.focus({ preventScroll: true }); } catch (e) { h1.focus(); } }
    }
    var active = $('.site-nav a[aria-current="page"]');
    if (active && active.scrollIntoView && !(opts && opts.initial)) {
      try { active.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {}
    }
  }
  function go(route) {
    var hash = route === 'home' ? '#/' : '#/' + route;
    try { if (location.hash !== hash) history.pushState(null, '', hash); } catch (e) { try { location.hash = hash; } catch (e2) {} }
    show(route);
  }
  window.addEventListener('hashchange', function () { var r = parseRoute(); if (r) show(r); });
  window.addEventListener('popstate', function () { var r = parseRoute(); if (r) show(r); });
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[data-route-link]') : null;
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
    var route = (a.getAttribute('href') || '').replace(/^#\/?/, '') || 'home';
    if (ROUTES.indexOf(route) === -1) return;
    e.preventDefault();
    if (a.hasAttribute('data-about-close')) closeAbout();
    go(route);
  });
  var skip = $('#skip-link');
  if (skip) skip.addEventListener('click', function (e) {
    e.preventDefault();
    var m = $('#main'); if (m) m.focus();
  });

  /* ------------------------------------------------------------------ header height for sticky bars */
  function measureHeader() {
    var h = $('#site-header');
    if (h) document.documentElement.style.setProperty('--header-h', h.offsetHeight + 'px');
  }
  window.addEventListener('resize', measureHeader);

  /* ------------------------------------------------------------------ tabs */
  function setupTabs(list) {
    var tabs = $$('[role="tab"]', list);
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
      /* If the tab bar is stuck to the top, bring the start of the new panel back into view. */
      var bar = list.closest('.sticky-chips');
      var shown = document.getElementById(tab.getAttribute('aria-controls'));
      if (bar && shown) {
        var edge = bar.getBoundingClientRect().bottom;
        var top = shown.getBoundingClientRect().top;
        if (top < edge) window.scrollBy(0, top - edge - 16);
      }
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(tab, false); });
      tab.addEventListener('keydown', function (e) {
        var j = null;
        if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = tabs.length - 1;
        if (j != null) { e.preventDefault(); select(tabs[j], true); }
      });
    });
  }
  $$('[role="tablist"]').forEach(setupTabs);

  /* ------------------------------------------------------------------ food menu jump links */
  $$('[data-jump]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = document.getElementById(btn.dataset.jump);
      if (!target) return;
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      var h = $('h2', target);
      if (h) { try { h.focus({ preventScroll: true }); } catch (e) {} }
    });
  });

  /* ------------------------------------------------------------------ whiskey filter */
  (function () {
    var input = $('#whiskey-filter'), count = $('#whiskey-count'), none = $('#whiskey-none');
    if (!input) return;
    var items = $$('[data-whiskey]'), groups = $$('[data-whiskey-group]');
    input.addEventListener('input', function () {
      var q = input.value.trim().toLowerCase(), shown = 0;
      items.forEach(function (li) {
        var hit = !q || li.textContent.toLowerCase().indexOf(q) > -1;
        li.hidden = !hit;
        if (hit) shown++;
      });
      groups.forEach(function (g) { g.hidden = !$$('[data-whiskey]:not([hidden])', g).length; });
      count.textContent = q ? 'Showing ' + shown + ' of ' + items.length : items.length + ' whiskeys';
      none.hidden = shown !== 0;
    });
  })();

  /* ------------------------------------------------------------------ demo storage */
  var memory = null, storageOk = true;
  function seed() {
    var today = chicagoNow().iso;
    var d = today;
    for (var i = 1; i <= 7; i++) { d = addDays(today, i); if (opensAt(dayOfIso(d)) != null && dayOfIso(d) === 5) break; }
    return [
      { id: 'example-1', kind: 'table', example: true, status: 'new', created: Date.now() - 3600000,
        name: 'Example guest', phone: '(312) 555-0142', date: d, time: '19:00', party: '6', notes: 'Example entry. Birthday dinner, one high chair.' },
      { id: 'example-2', kind: 'event', example: true, status: 'new', created: Date.now() - 86400000,
        name: 'Example planner', contact: 'planner@example.com', date: addDays(today, 30), guests: '10',
        space: 'Private tasting room (2 to 12)', occasion: 'Guided wine and spirits tasting', notes: 'Example entry. Team dinner after a conference.' }
    ];
  }
  function loadInbox() {
    if (memory) return memory;
    try {
      var raw = window.localStorage.getItem(SITE.storageKey);
      if (raw) { memory = JSON.parse(raw); if (!Array.isArray(memory)) memory = null; }
    } catch (e) { storageOk = false; }
    if (!memory) { memory = seed(); saveInbox(); }
    return memory;
  }
  function saveInbox() {
    try { window.localStorage.setItem(SITE.storageKey, JSON.stringify(memory)); }
    catch (e) { storageOk = false; }
  }
  function addEntry(entry) {
    loadInbox();
    entry.id = 'r' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
    entry.created = Date.now();
    entry.status = 'new';
    memory.unshift(entry);
    saveInbox();
    return entry;
  }

  /* ------------------------------------------------------------------ form helpers */
  function setError(input, msg) {
    var err = document.getElementById(input.id + '-err');
    if (msg) {
      input.setAttribute('aria-invalid', 'true');
      if (err) { err.textContent = msg; err.hidden = false; }
    } else {
      input.removeAttribute('aria-invalid');
      if (err) { err.textContent = ''; err.hidden = true; }
    }
    return !msg;
  }
  function summary(dl, rows) {
    dl.textContent = '';
    rows.forEach(function (r) {
      if (!r[1]) return;
      var div = el('div');
      div.appendChild(el('dt', null, r[0]));
      div.appendChild(el('dd', null, r[1]));
      dl.appendChild(div);
    });
  }
  function swap(form, done, showDone) {
    form.hidden = showDone;
    done.hidden = !showDone;
    if (showDone) {
      try { done.focus({ preventScroll: true }); } catch (e) { done.focus(); }
      done.scrollIntoView(true);
    }
  }

  /* ------------------------------------------------------------------ reserve form */
  (function () {
    var form = $('#reserve-form');
    if (!form) return;
    var date = $('#res-date'), time = $('#res-time'), party = $('#res-party'),
        name = $('#res-name'), phone = $('#res-phone'), notes = $('#res-notes'),
        msg = $('#reserve-msg'), done = $('#reserve-done'), again = $('#reserve-again');
    var today = chicagoNow().iso;
    date.min = today;
    date.max = addDays(today, SITE.reserveDaysAhead);

    function fillTimes() {
      var iso = date.value;
      time.textContent = '';
      function opt(v, t) { var o = el('option', null, t); o.value = v; time.appendChild(o); }
      if (!iso) { opt('', 'Pick a date first'); time.disabled = true; return; }
      var open = opensAt(dayOfIso(iso));
      if (open == null) {
        opt('', 'Closed that day'); time.disabled = true;
        setError(date, 'The tavern is closed on ' + DAY_NAMES[dayOfIso(iso)] + 's. Pick another day.');
        return;
      }
      if (iso < date.min || iso > date.max) {
        opt('', 'Pick another date'); time.disabled = true;
        setError(date, 'Pick a date from today through ' + prettyDate(date.max) + '.');
        return;
      }
      setError(date, '');
      var now = chicagoNow(), first = open;
      if (iso === now.iso) first = Math.max(open, Math.ceil((now.minutes + 30) / 30) * 30);
      if (first > HOURS.lastSeating) {
        opt('', 'No times left today'); time.disabled = true;
        setError(date, 'It is too late to request a table for today. Pick another day or call.');
        return;
      }
      time.disabled = false;
      opt('', 'Choose a time');
      for (var m = first; m <= HOURS.lastSeating; m += 30) opt(pad(Math.floor(m / 60)) + ':' + pad(m % 60), clock(m));
    }
    date.addEventListener('change', fillTimes);
    fillTimes();

    party.addEventListener('change', function () {
      if (party.value === '13+') setError(party, 'For 13 or more, use the private events form so the tavern can plan the room.');
      else setError(party, '');
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true, first = null;
      function check(input, good, text) {
        var pass = setError(input, good ? '' : text);
        if (!pass) { ok = false; if (!first) first = input; }
      }
      var dateOk = !!date.value && !time.disabled;
      if (!date.value) check(date, false, 'Choose a date.');
      else if (!dateOk) { ok = false; if (!first) first = date; }
      check(time, !!time.value, dateOk ? 'Choose a time.' : 'Choose a date with open times first.');
      if (party.value === '13+') check(party, false, 'For 13 or more, use the private events form so the tavern can plan the room.');
      else check(party, !!party.value, 'Choose how many people are coming.');
      check(name, name.value.trim().length > 1, 'Enter the name for the table.');
      check(phone, phone.value.replace(/\D/g, '').length >= 10, 'Enter a phone number with area code so the tavern can call you.');
      if (!ok) {
        msg.textContent = 'A few details need fixing before this can be sent.';
        msg.hidden = false;
        if (first) first.focus();
        return;
      }
      msg.hidden = true;
      var entry = addEntry({
        kind: 'table', date: date.value, time: time.value, party: party.value,
        name: name.value.trim(), phone: phone.value.trim(), notes: notes.value.trim()
      });
      summary($('#reserve-summary'), [
        ['When', prettyDate(entry.date) + ' at ' + clock(toMinutes(entry.time))],
        ['Party', entry.party + (entry.party === '1' ? ' guest' : ' guests')],
        ['Name', entry.name], ['Phone', entry.phone], ['Notes', entry.notes]
      ]);
      swap(form, done, true);
    });
    again.addEventListener('click', function () {
      form.reset(); fillTimes(); setError(party, '');
      swap(form, done, false);
      date.focus();
    });
  })();

  /* ------------------------------------------------------------------ private event form */
  (function () {
    var form = $('#event-form');
    if (!form) return;
    var date = $('#ev-date'), guests = $('#ev-guests'), space = $('#ev-space'), kind = $('#ev-kind'),
        name = $('#ev-name'), contact = $('#ev-contact'), notes = $('#ev-notes'),
        msg = $('#event-msg'), done = $('#event-done'), again = $('#event-again');
    date.min = chicagoNow().iso;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true, first = null;
      function check(input, good, text) {
        var pass = setError(input, good ? '' : text);
        if (!pass) { ok = false; if (!first) first = input; }
      }
      check(date, !!date.value && date.value >= date.min, date.value ? 'Pick a date that has not passed.' : 'Choose a date, even a rough one.');
      var g = parseInt(guests.value, 10);
      check(guests, g >= 2 && g <= 50, 'Enter a number from 2 to 50. The tavern seats up to 50.');
      check(name, name.value.trim().length > 1, 'Enter your name.');
      var c = contact.value.trim();
      check(contact, /@.+\./.test(c) || c.replace(/\D/g, '').length >= 10, 'Enter a phone number with area code or an email address.');
      if (!ok) {
        msg.textContent = 'A few details need fixing before this can be sent.';
        msg.hidden = false;
        if (first) first.focus();
        return;
      }
      msg.hidden = true;
      var entry = addEntry({
        kind: 'event', date: date.value, guests: String(g), space: space.value, occasion: kind.value,
        name: name.value.trim(), contact: c, notes: notes.value.trim()
      });
      summary($('#event-summary'), [
        ['Date', prettyDate(entry.date)], ['Guests', entry.guests], ['Room', entry.space],
        ['Occasion', entry.occasion], ['Name', entry.name], ['Contact', entry.contact], ['Notes', entry.notes]
      ]);
      swap(form, done, true);
    });
    again.addEventListener('click', function () {
      form.reset();
      swap(form, done, false);
      date.focus();
    });
  })();

  /* ------------------------------------------------------------------ demo staff inbox */
  function renderInbox() {
    var list = loadInbox();
    ['table', 'event'].forEach(function (kind) {
      var box = $('#inbox-' + kind), badge = $('#count-' + kind);
      if (!box) return;
      box.textContent = '';
      var rows = list.filter(function (x) { return x.kind === kind; });
      var fresh = rows.filter(function (x) { return x.status === 'new'; }).length;
      badge.textContent = fresh + ' new';
      if (!rows.length) {
        box.appendChild(el('p', 'empty', kind === 'table' ? 'No table requests yet. Send one from the Reserve page to see it here.' : 'No event inquiries yet. Send one from the Private events page to see it here.'));
        return;
      }
      rows.forEach(function (x) { box.appendChild(ticket(x)); });
    });
    var warn = $('#inbox-storage');
    if (warn) warn.hidden = storageOk;
  }
  function ticket(x) {
    var card = el('article', 'ticket');
    var head = el('header');
    var title = x.kind === 'table'
      ? x.name + ', party of ' + x.party
      : x.name + ', ' + x.guests + ' guests';
    head.appendChild(el('h3', null, title));
    var pills = el('span');
    if (x.example) { pills.appendChild(el('span', 'pill example', 'Example')); pills.appendChild(document.createTextNode(' ')); }
    pills.appendChild(el('span', 'pill ' + x.status, x.status === 'new' ? 'New' : x.status === 'confirmed' ? 'Confirmed' : 'Declined'));
    head.appendChild(pills);
    card.appendChild(head);
    if (x.kind === 'table') {
      card.appendChild(el('p', null, prettyDate(x.date) + ' at ' + clock(toMinutes(x.time))));
      card.appendChild(el('p', 'meta', 'Call back: ' + x.phone));
    } else {
      card.appendChild(el('p', null, prettyDate(x.date) + '. ' + x.occasion + '. ' + x.space + '.'));
      card.appendChild(el('p', 'meta', 'Reply to: ' + x.contact));
    }
    if (x.notes) card.appendChild(el('p', 'meta', 'Note: ' + x.notes));
    var acts = el('div', 'acts');
    function act(label, fn, ghost) {
      var b = el('button', 'btn small' + (ghost ? ' ghost' : ''), label);
      b.type = 'button';
      b.addEventListener('click', fn);
      acts.appendChild(b);
    }
    if (x.status !== 'confirmed') act('Mark confirmed', function () { x.status = 'confirmed'; saveInbox(); renderInbox(); });
    if (x.status !== 'declined') act('Mark declined', function () { x.status = 'declined'; saveInbox(); renderInbox(); }, true);
    if (x.status !== 'new') act('Back to new', function () { x.status = 'new'; saveInbox(); renderInbox(); }, true);
    act('Remove', function () {
      memory = memory.filter(function (y) { return y.id !== x.id; });
      saveInbox(); renderInbox();
    }, true);
    card.appendChild(acts);
    return card;
  }
  (function () {
    var reset = $('#inbox-reset'), box = $('#inbox-reset-confirm'), yes = $('#inbox-reset-yes'), no = $('#inbox-reset-no');
    if (!reset) return;
    reset.addEventListener('click', function () { box.hidden = false; reset.hidden = true; yes.focus(); });
    no.addEventListener('click', function () { box.hidden = true; reset.hidden = false; reset.focus(); });
    yes.addEventListener('click', function () {
      memory = seed(); saveInbox(); renderInbox();
      box.hidden = true; reset.hidden = false; reset.focus();
    });
  })();

  /* ------------------------------------------------------------------ events */
  function renderEvents() {
    var box = $('#events-list');
    if (!box) return;
    var today = chicagoNow().iso, cutoff = addDays(today, -SITE.pastDays);
    var upcoming = [], past = [];
    SITE.events.forEach(function (ev) {
      if (ev.date >= today) upcoming.push(ev); else if (ev.date >= cutoff) past.push(ev);
    });
    upcoming.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    past.sort(function (a, b) { return a.date > b.date ? -1 : 1; });
    box.textContent = '';
    if (!upcoming.length) {
      var p = el('p', 'empty', 'Nothing dated on the calendar right now. Specials and events go up first on ');
      var a = el('a', 'text-link ext', 'Instagram');
      a.href = SITE.instagram; a.target = '_blank'; a.rel = 'noopener';
      p.appendChild(a); p.appendChild(document.createTextNode('.'));
      box.appendChild(p);
    }
    function card(ev, isPast) {
      var art = el('article', 'event' + (isPast ? ' past' : ''));
      var d = isoToDate(ev.date);
      var when = (isPast ? 'Past night ◆ ' : DAY_NAMES[d.getUTCDay()] + ' ◆ ') + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate();
      art.appendChild(el('p', 'when', when));
      art.appendChild(el('h3', null, ev.title));
      art.appendChild(el('p', null, ev.text));
      return art;
    }
    upcoming.forEach(function (ev) { box.appendChild(card(ev, false)); });
    past.forEach(function (ev) { box.appendChild(card(ev, true)); });
  }

  /* ------------------------------------------------------------------ About this concept */
  var about = $('#about'), lastFocus = null;
  function openAbout(e) {
    if (!about) return;
    lastFocus = e && e.currentTarget ? e.currentTarget : document.activeElement;
    if (typeof about.showModal === 'function') { if (!about.open) about.showModal(); }
    else about.setAttribute('open', '');
  }
  function closeAbout() {
    if (!about) return;
    if (typeof about.close === 'function' && about.open) about.close();
    else about.removeAttribute('open');
  }
  if (about) {
    $$('[data-about-open]').forEach(function (b) { b.addEventListener('click', openAbout); });
    $('#about-close').addEventListener('click', closeAbout);
    about.addEventListener('click', function (e) { if (e.target === about) closeAbout(); });
    about.addEventListener('close', function () { if (lastFocus && lastFocus.focus) lastFocus.focus(); });
  }

  /* ------------------------------------------------------------------ start */
  renderStatus();
  renderEvents();
  measureHeader();
  show(parseRoute() || 'home', { initial: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureHeader);
  setInterval(renderStatus, 60000);
})();
