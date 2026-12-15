/* cave · the club: the Patriarch's panel. Loaded only when he opens it (index.html: club()).
   Every member's card and every card still on its way (tickets out); a member's profile: the card, the facts, the three
   sites, the whole history (the ticket, joining, levels, sign-ins, devices, ranks and bosses), the devices and the letters;
   the club's journal; a new golden ticket with the ticket drawn as it is typed.
   Data: the edge function «cave» (club, member, journal, invite, promote, withdraw, resend, admin-key-del), Patriarch only.
   It runs in index.html's scope: L, esc, call, sheet, say, why, LV, RANK, lvOf, passHTML, lightAt, dShort, dTime, CAVE, MAILERR. */
(() => {
  /* each site's ladder: name and its colour (the darker of the two) */
  const RK = RANKS;
  const SITES = [['math', 'math', 'oklch(.58 .155 255)'], ['applied', 'applied', 'oklch(.58 .155 150)'], ['biology', 'biology', 'oklch(.58 .155 25)']];
  const SCOL = Object.fromEntries(SITES.map(s => [s[0], s[2]]));
  // the sites a member can be given (the Patriarch has all); lang is closed unless given
  const SK = [['math', 'math', SCOL.math], ['applied', 'applied', SCOL.applied], ['biology', 'biology', SCOL.biology], ['lang', 'lang', '#0b0c0e']];
  const SITES_NEW = ['math', 'applied', 'biology'];
  const sitesOf = m => m.level === 'P' ? SK.map(x => x[0]) : (m.sites || SITES_NEW);
  const siteDots = m => { const on = sitesOf(m); return `<span class="ck-sd">${SK.map(([k, n, c]) => `<i class="${on.includes(k) ? 'on' : ''}" style="--sc:${c}" title="${n}: ${on.includes(k) ? L('открыт', 'open') : L('закрыт', 'closed')}">${n[0]}</i>`).join('')}</span>`; };
  const siteSwitch = (on, dis) => `<div class="ck-sw">${SK.map(([k, n, c]) => `<button type="button" data-s="${k}" class="${on.includes(k) ? 'on' : ''}" style="--sc:${c}" ${dis ? 'disabled' : ''}><i></i>${n}</button>`).join('')}</div>`;
  const rk = (s, r) => { const x = (RK[s] || [])[Math.max(0, Math.min(11, +r || 0))]; return x ? { n: L(x[0], x[1]), c: x[2] } : null; };
  const pip = c => `<i class="ck-pip" style="--c:${c}"></i>`;
  const t = x => x ? new Date(x).getTime() : 0;
  const DAYMS = 864e5;
  const ago = x => {
    if (!x) return L('ни разу', 'never');
    const s = (Date.now() - t(x)) / 1000;
    if (s < 0) return dTime(x);
    if (s < 90) return L('только что', 'just now');
    const m = s / 60, h = m / 60, d = h / 24;
    if (m < 60) return L(`${Math.round(m)} мин назад`, `${Math.round(m)} min ago`);
    if (h < 24) return L(`${Math.round(h)} ч назад`, `${Math.round(h)} h ago`);
    if (d < 7) return L(`${Math.round(d)} дн. назад`, `${Math.round(d)} d ago`);
    return dShort(x);
  };
  const fresh = x => x && Date.now() - t(x) < DAYMS;
  const hours = s => { const h = (s || 0) / 3600; return h >= 10 ? Math.round(h) : h >= 1 ? h.toFixed(1).replace('.0', '') : (Math.round((s || 0) / 60) + L(' мин', ' min')); };
  const hrs = s => (s || 0) >= 3600 ? hours(s) + L(' ч', ' h') : hours(s);
  const dayLong = x => new Date(x).toLocaleDateString(loc(), { day: 'numeric', month: 'long', year: new Date(x).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
  const hhmm = x => new Date(x).toLocaleTimeString(loc(), { hour: '2-digit', minute: '2-digit' });
  const lvName = l => LV[l] || l;
  const up = (a, b) => (RANK[b] || 0) > (RANK[a] || 0);

  /* a ticket's state: what became of its letter */
  const tState = i => {
    if (i.revoked_at) return [L('отозван', 'withdrawn'), 'off'];
    if (i.accepted_at) return [L('принят', 'accepted'), 'ok'];
    if (i.mail_error) return [MAILERR(i.mail_error), 'bad'];
    if (!i.sent_at) return [L('уйдёт ', 'goes out ') + dTime(i.send_at), 'wait'];
    if (i.expires_at && t(i.expires_at) < Date.now()) return [L('истёк', 'expired'), 'off'];
    if (i.opened_at) return [L('открыт ', 'opened ') + ago(i.opened_at), 'open'];
    return [L('в пути · ', 'on its way · ') + ago(i.sent_at), 'out'];
  };
  const lState = i => {
    if (i.revoked_at) return [L('отозвано', 'withdrawn'), 'off'];
    if (i.kind === 'promote') return i.mail_error ? [L('уровень выдан, ', 'level given, ') + MAILERR(i.mail_error), 'bad'] : i.accepted_at ? [L('выдано ', 'given ') + dTime(i.accepted_at), 'ok'] : [L('уйдёт ', 'goes out ') + dTime(i.send_at), 'wait'];
    return tState(i);
  };
  const live = i => i.kind === 'invite' && !i.accepted_at && !i.revoked_at;

  /* small pictures */
  const IC = {
    star: '<path d="M12 3.5l2.5 5.6 6 .6-4.6 4 1.4 6L12 16.6 6.7 19.7l1.4-6-4.6-4 6-.6z"/>',
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    door: '<path d="M14 4h5v16h-5M10 8l4 4-4 4M3 12h11"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l3 3"/>',
    off: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M4 4l16 16"/>',
    pair: '<rect x="3" y="5" width="11" height="8" rx="1.5"/><rect x="15" y="9" width="6" height="11" rx="1.5"/><path d="M6 17h6"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    open: '<path d="M3 10l9-6 9 6v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M3 10l9 6 9-6"/>',
    ticket: '<path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4z"/><path d="M15 5v14" stroke-dasharray="2 2"/>',
    join: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 14h5"/><circle cx="16" cy="11" r="1.6"/>',
    rank: '<path d="M12 3l7 6-7 12L5 9z"/><path d="M5 9h14"/>',
    boss: '<path d="M5 5l14 14M19 5L5 19"/>',
    tier: '<circle cx="12" cy="12" r="7"/><path d="M12 8v8M8 12h8"/>',
    back: '<path d="M15 6l-6 6 6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
  };
  const ic = (k, cls = '') => `<svg class="ck-ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;

  /* a card as a flat picture (the face only): many of them at once stay light */
  const flat = (m, lv = lvOf(m), name = m.name) => `<div class="pass ck-flat" data-lv="${lv}"><div class="f a">${CAVE.star('star')}<span class="hn">${esc(name || '—')}</span><span class="no">N°${esc(m.no || '····')}</span><span class="lv">${lvName(lv)}</span></div></div>`;
  const tkt = (i, from) => `<div class="tkt ck-tkt"><div class="tf"><div class="tmain"><span class="teye">${L('Золотой билет', 'Golden ticket')}</span><b class="tname">${esc(i.name || L('Имя Фамилия', 'First Last'))}</b>
     <span class="tfrom">${esc(from)} ${L('приглашает вас в', 'invites you to')} ${CAVE.mark()}</span>${i.line ? `<q>${esc(i.line)}</q>` : ''}
     <span class="tdue">${L('уровень', 'level')} ${lvName(i.level || 'C')}</span></div>
    <div class="tstub">${CAVE.star()}<span class="tno">N°${esc(i.no || '····')}</span></div></div></div>`;

  /* ---------- the panel ---------- */
  let v = null, D = null, view = 'cards', cur = null, keep = { q: '', lv: 'all', sort: 'act', top: 0, hf: 'all', jf: 'all' }, jcache = null;
  const meName = () => (me && me.name) || holder();
  const from = () => meName() + ', Patriarch';

  async function load() {
    D = await call({ action: 'club' }, true); D.members = D.members || []; D.invites = D.invites || [];
    // the cards' look only (name, number, pattern, level), never a key: the Patriarch's door is his deck (one insertion)
    try { localStorage.setItem('cave-deck', JSON.stringify({ me: selfId() || user.id, list: D.members.map(m => ({ user_id: m.user_id, no: m.no, seed: m.seed, level: m.level, name: m.name })) })); } catch (e) { /* full */ }
    return D;
  }

  function open() {
    v = sheet(L('Клуб', 'The club'), `c${'<span style="display:inline-block;width:.8em">' + CAVE.star() + '</span>'}ve`, `<div class="ck"><div class="ck-body" id="ckb"><div class="ck-wait">${L('Открываю клуб…', 'Opening the club…')}</div></div></div>`);
    v.classList.add('club');
    const top = v.querySelector('.top');
    const nav = document.createElement('div'); nav.className = 'ck-nav';
    nav.innerHTML = `<div class="seg ck-tabs"><button data-v="cards" aria-pressed="true">${L('Карты', 'Cards')}</button><button data-v="journal" aria-pressed="false">${L('Журнал', 'Journal')}</button></div>
      <button class="btn main sm" id="cknew">${ic('plus')}${L('Золотой билет', 'Golden ticket')}</button>`;
    top.insertBefore(nav, top.querySelector('.x'));
    nav.querySelectorAll('.ck-tabs button').forEach(b => b.onclick = () => go(b.dataset.v));
    nav.querySelector('#cknew').onclick = () => go('new');
    // Esc steps back to the cards first; the sheet's own Esc closes it from there
    const key = e => {
      if (!v || !v.isConnected) { document.removeEventListener('keydown', key, true); return; }
      if (e.key === 'Escape' && view !== 'cards') { e.stopPropagation(); e.preventDefault(); go('cards'); }
    };
    document.addEventListener('keydown', key, true);
    load().then(() => go('cards', null, true)).catch(e => { v.querySelector('#ckb').innerHTML = `<div class="ck-wait bad">${esc(why(e))}</div>`; });
  }

  // one view at a time: the old one goes up and out, the new one rises (the site's own rise)
  let busy = 0;
  async function go(to, id, first) {
    const n = ++busy;
    const b = v.querySelector('#ckb');
    if (view === 'cards' && to !== 'cards') keep.top = v.scrollTop;
    view = to; cur = id || null;
    v.querySelectorAll('.ck-tabs button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === (to === 'journal' ? 'journal' : 'cards')));
    if (!first && b.firstElementChild) {
      await b.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-8px)' }], { duration: 160, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }).finished.catch(() => {});
      if (n !== busy) return;
    }
    let html = '';
    try {
      if (to === 'cards') html = cardsView();
      else if (to === 'journal') html = await journalView();
      else if (to === 'member') html = await memberView(id);
      else if (to === 'ticket') html = ticketView(id);
      else if (to === 'new') html = newView();
    } catch (e) { html = `<div class="ck-wait bad">${esc(why(e))}</div>`; }
    if (n !== busy) return;
    b.getAnimations().forEach(a => a.cancel());
    b.innerHTML = html;
    wire(to);
    v.scrollTop = to === 'cards' ? keep.top : 0;
  }
  const refresh = async () => { await load(); jcache = null; return go(view, cur, true); };

  /* ---------- every card ---------- */
  const SORT = {
    act: (a, b) => t(b.last_in) - t(a.last_in),
    lv: (a, b) => (RANK[b.level] - RANK[a.level]) || (t(b.last_in) - t(a.last_in)),
    no: (a, b) => String(a.no).localeCompare(String(b.no)),
    new: (a, b) => t(b.created_at) - t(a.created_at),
  };
  const hit = (x, q) => !q || [x.name, x.email, x.no].some(s => String(s || '').toLowerCase().includes(q));
  function memberTile(m, k) {
    const sites = SITES.map(([s]) => m.prog && m.prog[s] ? [s, rk(s, m.prog[s].rank)] : null).filter(Boolean);
    return `<button class="ck-m card in" data-u="${m.user_id}" style="animation-delay:${Math.min(k, 14) * 30}ms">
      <div class="ck-pv">${flat(m)}</div>
      <div class="ck-mi"><div class="ck-mn"><b>${esc(m.name || '—')}</b><span class="chip ${m.level}">${lvName(m.level)}</span></div>
       <small>N°${esc(m.no)} · ${esc(m.email || '')}</small>
       <div class="ck-ml"><span class="ck-dot ${fresh(m.last_in) ? 'on' : ''}"></span>${m.last_in ? L('вход ', 'in ') + ago(m.last_in) : L('ещё не входил(а)', 'not in yet')}${siteDots(m)}</div>
       <div class="ck-ranks">${sites.length ? sites.map(([s, r]) => `<span title="${s}">${pip(r.c)}${esc(r.n)}</span>`).join('') : `<span class="mute">${L('сайты не начаты', 'no sites yet')}</span>`}</div>
       ${m.wait ? `<div class="ck-wt">${ic(up(m.level, m.wait.level) ? 'up' : 'down')}${lvName(m.wait.level)} · ${esc(dTime(m.wait.send_at))}</div>` : ''}
      </div></button>`;
  }
  function futureTile(i, k) {
    const [s, c] = tState(i);
    return `<button class="ck-f card in" data-st="${c}" data-i="${i.id}" style="animation-delay:${Math.min(k, 14) * 30}ms">
      <div class="ck-pv ck-tv">${tkt(i, from())}</div>
      <div class="ck-mi"><div class="ck-mn"><b>${esc(i.name || '—')}</b><span class="chip ${i.level}">${lvName(i.level)}</span></div>
       <small>${esc(i.email)}</small><div class="ck-fs ${c}">${esc(s)}</div></div></button>`;
  }
  function cardsView() {
    const q = keep.q.trim().toLowerCase();
    const ms = D.members.filter(m => (keep.lv === 'all' || m.level === keep.lv) && hit(m, q)).sort(SORT[keep.sort]);
    const fut = D.invites.filter(i => live(i) && (keep.lv === 'all' || i.level === keep.lv) && hit(i, q)).sort((a, b) => t(b.created_at) - t(a.created_at));
    const gone = D.invites.filter(i => i.kind === 'invite' && i.revoked_at && !i.accepted_at && hit(i, q));
    return `<div class="ck-tools in">
        <label class="ck-q">${ic('search')}<input id="ckq" placeholder="${L('Имя, почта или номер', 'Name, email or number')}" value="${esc(keep.q)}" autocomplete="off"></label>
        <div class="seg" id="cklv">${[['all', L('Все', 'All')], ['P', 'P'], ['S', 'S'], ['A', 'A'], ['B', 'B'], ['C', 'C']].map(([x, n]) => `<button data-v="${x}" aria-pressed="${keep.lv === x}">${n}</button>`).join('')}</div>
        <div class="ck-so"><span class="eye">${L('Порядок', 'Order')}</span><div class="seg" id="ckso">${[['act', L('вход', 'last in')], ['lv', L('уровень', 'level')], ['no', 'N°'], ['new', L('новые', 'newest')]].map(([x, n]) => `<button data-v="${x}" aria-pressed="${keep.sort === x}">${n}</button>`).join('')}</div></div>
      </div>
      ${keep.note ? `<div class="ck-note in ${keep.note[1]}">${esc(keep.note[0])}</div>` : ''}${(keep.note = null, '')}
      <div class="ck-h"><h2>${L('Члены клуба', 'Members')}</h2><span>${ms.length}${ms.length !== D.members.length ? ' ' + L('из', 'of') + ' ' + D.members.length : ''}</span></div>
      ${ms.length ? `<div class="ck-grid">${ms.map(memberTile).join('')}</div>` : `<div class="ck-none in">${q || keep.lv !== 'all' ? L('Никого не нашлось.', 'Nobody matches.') : L('В клубе пока только вы.', 'Only you so far.')}</div>`}
      <div class="ck-h"><h2>${L('Будущие члены', 'On their way')}</h2><span>${L('билеты, ещё не принятые', 'tickets not accepted yet')} · ${fut.length}</span></div>
      ${fut.length ? `<div class="ck-grid">${fut.map(futureTile).join('')}</div>` : `<div class="ck-none in">${L('Билетов в пути нет.', 'No tickets out.')} <a class="ck-a" data-new>${L('Выписать золотой билет', 'Write a golden ticket')} →</a></div>`}
      ${gone.length ? `<details class="ck-gone"><summary>${L('Отозванные билеты', 'Withdrawn tickets')} · ${gone.length}</summary><div class="ck-grid">${gone.map(futureTile).join('')}</div></details>` : ''}`;
  }

  /* ---------- a member ---------- */
  async function memberView(id) {
    const d = await call({ action: 'member', id }, true);
    cur = id; memberView.d = d;
    const m = d.m, isP = m.level === 'P';
    const act = (d.keys || []).filter(k => !k.revoked_at);
    const lastKey = act.reduce((a, k) => t(k.used_at) > t(a) ? k.used_at : a, null);
    const waitL = (d.letters || []).find(i => i.kind === 'promote' && !i.revoked_at && !i.sent_at);
    const facts = [
      [L('Уровень', 'Level'), `<span class="chip ${m.level}">${lvName(m.level)}</span>`],
      [L('Номер', 'Number'), 'N°' + esc(m.no)],
      [L('В клубе с', 'Member since'), esc(dayLong(m.created_at))],
      [L('Пригласил', 'Invited by'), esc(d.by || (isP ? L('основатель', 'founder') : '—'))],
      [L('Последний вход', 'Last in'), `<span class="ck-dot ${fresh(m.last_in) ? 'on' : ''}"></span>${esc(ago(m.last_in))}`],
      [L('Ключей', 'Keys'), act.length + (lastKey ? ` <small>· ${esc(ago(lastKey))}</small>` : '')],
    ];
    return `<div class="ck-pf">
      <aside class="ck-pl">
        <a class="ck-back" data-back>${ic('back')}${L('Все карты', 'All cards')}</a>
        <div class="ck-scene in" title="${L('Нажмите, чтобы перевернуть', 'Click to turn it over')}"><div class="ck-tilt">${passHTML({ no: m.no, seed: m.seed }, m.level, m.name || '—')}</div><i class="ck-floor"></i></div>
        <div class="ck-who in" style="animation-delay:.05s"><h2>${esc(m.name || '—')}</h2><a href="mailto:${esc(m.email)}">${esc(m.email || '')}</a></div>
        <dl class="ck-facts in" style="animation-delay:.1s">${facts.map(([k, x]) => `<div><dt>${k}</dt><dd>${x}</dd></div>`).join('')}</dl>
        ${isP ? `<div class="ck-lvbox in" style="animation-delay:.15s"><p class="mute">${L('Уровень Патриарха не меняется.', 'The Patriarch\'s level does not change.')}</p></div>` : `<div class="ck-lvbox card in" style="animation-delay:.15s" id="cklvbox">
          <div class="eye">${L('Уровень', 'Level')}</div>
          ${waitL ? `<div class="ck-waitl">${ic(up(m.level, waitL.level) ? 'up' : 'down')}<span><b>${lvName(m.level)} → ${lvName(waitL.level)}</b> ${L('придёт', 'comes')} ${esc(dTime(waitL.send_at))}${waitL.line ? `<q>${esc(waitL.line)}</q>` : ''}</span><a data-wd="${waitL.id}">${L('Отозвать', 'Withdraw')}</a></div>` : ''}
          <div class="ck-lvs" id="cknl">${['C', 'B', 'A', 'S'].map(l => `<button data-v="${l}" class="${l === m.level ? 'is' : ''}" ${l === m.level ? 'disabled' : ''}><span class="pass ck-dotc" data-lv="${l}"></span>${l}</button>`).join('')}</div>
          <div class="ck-lvf" id="cklvf" hidden>
            <input class="field" id="ckll" maxlength="200" placeholder="${L('Строка от вас (в письмо)', 'A line from you (in the letter)')}">
            <div class="two"><div class="seg" id="cklw"><button data-v="now" aria-pressed="true">${L('Сейчас', 'Now')}</button><button data-v="at" aria-pressed="false">${L('Позже', 'Later')}</button></div><input class="field" id="ckla" type="datetime-local" hidden></div>
            <button class="btn main" id="cklgo"></button>
          </div>
          <div class="ist" id="cklst"></div>
        </div>`}
        <div class="ck-lvbox card in" style="animation-delay:.2s" id="cksites"><div class="eye">${L('Сайты', 'Sites')}${isP ? '' : `<small>${L('нажмите, чтобы открыть или закрыть', 'click to open or close')}</small>`}</div>${siteSwitch(sitesOf(m), isP)}<div class="ist" id="ckss"></div></div>
        ${m.user_id === (user && user.id) || m.user_id === selfId() ? '' : `<button class="btn ck-as in" style="animation-delay:.25s" data-as="${esc(m.user_id)}">${ic('door')}${L('Войти этой картой', 'Enter with this card')}</button>`}
      </aside>
      <div class="ck-pr">
        <section class="pane card in" style="animation-delay:.06s"><h2>${L('Сайты', 'Sites')}<small>${L('прогресс, сохранённый в облаке', 'progress saved in the cloud')}</small></h2><div class="ck-sites">${SITES.map(([s, n, col]) => siteTile(s, n, col, d.sites && d.sites[s])).join('')}</div></section>
        <section class="pane card in" style="animation-delay:.12s"><h2>${L('История', 'History')}<small>${(d.history || []).length}</small></h2>
          <div class="seg ck-hf" id="ckhf">${HF.map(([x, n]) => `<button data-v="${x}" aria-pressed="${keep.hf === x}">${n()}</button>`).join('')}</div>
          <div class="ck-tl" id="cktl">${timeline(d.history || [], keep.hf)}</div></section>
        <section class="pane card in" style="animation-delay:.18s"><h2>${L('Устройства', 'Devices')}<small>${act.length} ${L('активных', 'active')}</small></h2><div class="lst">${keysList(d.keys || [])}</div></section>
        <section class="pane card in" style="animation-delay:.24s"><h2>${L('Письма', 'Letters')}<small>${(d.letters || []).length}</small></h2><div class="lst">${lettersList(d.letters || [])}</div><div class="ist" id="ckltst"></div></section>
      </div></div>`;
  }
  function siteTile(s, n, col, x) {
    if (!x) return `<div class="ck-site off" style="--sc:${col}"><div class="ck-sn">${n}</div><div class="mute">${L('не начат', 'not started')}</div></div>`;
    const r = rk(s, x.rank), N = 30, keys = Array.from({ length: N }, (_, i) => new Date(Date.now() - (N - 1 - i) * DAYMS).toLocaleDateString('en-CA'));
    const mins = keys.map(k => Math.round(((x.days || {})[k] || 0) / 60)), mx = Math.max(1, ...mins);
    return `<div class="ck-site" style="--sc:${col}"><div class="ck-sn">${n}<span>${esc(ago(x.last || x.at))}</span></div>
      <div class="ck-sr">${pip(r.c)}<b>${esc(r.n)}</b><small>${L('ранг', 'rank')} ${(+x.rank || 0) + 1}/12</small></div>
      <div class="ck-sk"><div><b>${hrs(x.time)}</b><span>${L('всего', 'in all')}</span></div><div><b>${Object.keys(x.days || {}).length}</b><span>${L('дней', 'days')}</span></div><div><b>${x.n || 0}</b><span>${L('ответов', 'answers')}</span></div></div>
      <div class="ck-sb">${mins.map((m, i) => `<i class="${m ? '' : 'z'}" style="height:${m ? Math.max(10, m / mx * 100) : 6}%" title="${dShort(keys[i])}: ${m} ${L('мин', 'min')}"></i>`).join('')}</div>
      <div class="ck-sl"><span>${L('30 дней', '30 days')}</span><span>${L('сегодня', 'today')}</span></div></div>`;
  }
  function keysList(ks) {
    if (!ks.length) return `<div class="empty">${L('Ключей нет: войти можно только по новому билету.', 'No keys: only a new ticket lets them in.')}</div>`;
    return ks.slice().sort((a, b) => !!a.revoked_at - !!b.revoked_at || t(b.used_at || b.created_at) - t(a.used_at || a.created_at)).map(k => `<div class="li ${k.revoked_at ? 'gone' : ''}"><span class="n">${esc(k.device || L('Устройство', 'A device'))}<small>${L('добавлен', 'added')} ${esc(dShort(k.created_at))}${k.backed_up ? ' · ' + L('синхронизируется', 'synced') : ''}</small></span>
      <span class="s">${k.revoked_at ? L('убран', 'removed') + ' ' + esc(dShort(k.revoked_at)) : k.used_at ? L('вход', 'last in') + ' ' + esc(ago(k.used_at)) : L('ещё не входили', 'not used yet')}</span>
      <span class="acts">${k.revoked_at ? '' : `<a data-kd="${k.id}">${L('Убрать', 'Remove')}</a>`}</span></div>`).join('');
  }
  function lettersList(ls) {
    if (!ls.length) return `<div class="empty">${L('Писем не было.', 'No letters.')}</div>`;
    return ls.map(i => {
      const [s, c] = lState(i);
      const canWithdraw = !i.revoked_at && !i.accepted_at && !(i.kind === 'promote' && i.sent_at);
      const canResend = !i.revoked_at && i.mail_error && !(i.kind === 'invite' && i.accepted_at);
      return `<div class="li"><span class="n">${i.kind === 'promote' ? L('Уровень', 'Level') + ' ' + lvName(i.level) : L('Золотой билет', 'Golden ticket') + ' · ' + lvName(i.level)}<small>${esc(dTime(i.created_at))}${i.line ? ' · «' + esc(i.line) + '»' : ''}</small></span>
        <span class="s ${c === 'bad' ? 'bad' : c === 'ok' ? 'ok' : ''}">${esc(s)}</span>
        <span class="acts">${canResend ? `<a data-re="${i.id}">${L('Ещё раз', 'Again')}</a>` : ''}${canWithdraw ? `<a data-wd="${i.id}">${L('Отозвать', 'Withdraw')}</a>` : ''}</span></div>`;
    }).join('');
  }

  /* ---------- history: one line per event, days as heads; sign-ins of one day are one line ---------- */
  const KIND = { sites: 'key', as: 'in', ticket: 'letter', 'ticket-wait': 'letter', sent: 'letter', opened: 'letter', join: 'letter', level: 'level', door: 'in', pair: 'in', key: 'key', 'key-off': 'key', rank: 'site', boss: 'site', gold: 'site', red: 'site' };
  const HF = [['all', () => L('Всё', 'All')], ['level', () => L('Уровни', 'Levels')], ['in', () => L('Входы', 'Sign-ins')], ['key', () => L('Ключи', 'Keys')], ['site', () => L('Сайты', 'Sites')], ['letter', () => L('Билет', 'Ticket')]];
  function line(h, who) {
    const W = !who ? '' : (h.uid ? `<a class="ck-who-l" data-u="${esc(h.uid)}">` : h.inv ? `<a class="ck-who-l" data-i="${esc(h.inv)}">` : '<b>') + esc(h.name || '—') + (h.uid || h.inv ? '</a>' : '</b>') + ' · ';
    const dev = h.device ? `<small>${esc(h.device)}</small>` : '';
    const q = h.line ? `<q>${esc(h.line)}</q>` : '';
    switch (h.k) {
      case 'ticket': return [ic('ticket'), 'gold', `${W}${L('Золотой билет выписан', 'Golden ticket written')} · ${lvName(h.level)}${h.by ? ` <small>${L('от', 'by')} ${esc(h.by)}</small>` : ''}${q}`];
      case 'ticket-wait': return [ic('mail'), 'wait', `${W}${L('Билет уйдёт на почту', 'The ticket goes out')}`];
      case 'sent': return [ic('mail'), 'gold', `${W}${L('Билет ушёл на почту', 'The ticket went out')}`];
      case 'opened': return [ic('open'), 'gold', `${W}${L('Билет открыт', 'The ticket was opened')}`];
      case 'join': return [ic('join'), 'gold', `${W}<b>${L('Вступление в клуб', 'Joined the club')}</b> · ${lvName(h.level)}${dev}`];
      case 'level': { const u = up(h.from, h.to); return [ic(u ? 'up' : 'down'), h.wait ? 'wait' : u ? 'gold' : 'ink', `${W}<b>${h.wait ? L('Запланировано', 'Scheduled') + ': ' : ''}${u ? L('Повышение', 'Promotion') : L('Понижение', 'Demotion')}</b> ${h.from ? lvName(h.from) + ' → ' : ''}${lvName(h.to)}${h.mail_error ? ` <small class="bad">${esc(MAILERR(h.mail_error))}</small>` : ''}${q}`]; }
      case 'door': return [ic('door'), 'ink', `${W}${h.n > 1 ? L('Входы по ключу', 'Sign-ins with a key') + ` <b>×${h.n}</b>` : L('Вход по ключу', 'Signed in with a key')}${h.devs ? `<small>${h.devs.map(esc).join(' · ')}</small>` : dev}`];
      case 'pair': return [ic('pair'), 'ink', `${W}${L('Впущен(а) другим своим устройством', 'Let in by another own device')}${dev}`];
      case 'key': return [ic('key'), 'ink', `${W}${L('Новый ключ', 'New key')}${dev}`];
      case 'key-off': return [ic('off'), 'ink', `${W}${L('Ключ убран', 'Key removed')}${h.admin ? ' ' + L('вами', 'by you') : ''}${dev}`];
      case 'sites': { const add = (h.to || []).filter(x => !(h.from || []).includes(x)), del = (h.from || []).filter(x => !(h.to || []).includes(x)); return [ic('key'), 'ink', `${W}${L('Сайты', 'Sites')}: ${add.length ? L('открыт ', 'opened ') + add.join(', ') : ''}${add.length && del.length ? '; ' : ''}${del.length ? L('закрыт ', 'closed ') + del.join(', ') : ''}${!add.length && !del.length ? L('без изменений', 'unchanged') : ''}`]; }
      case 'as': return [ic('door'), 'gold', `${W}${L('Патриарх вошёл этой картой', 'The Patriarch entered with this card')}${dev}`];
      case 'rank': { const r = rk(h.site, h.r); return [ic('rank'), 'site', `${W}${h.site} · ${L('ранг', 'rank')} ${pip(r ? r.c : '#999')}<b>${esc(r ? r.n : h.r)}</b>`, h.site]; }
      case 'boss': return [ic('boss'), 'site', `${W}${h.site} · ${L('босс главы', 'chapter boss')} ${esc(h.ch)} ${L('повержен', 'beaten')}`, h.site];
      case 'gold': return [ic('tier'), 'site', `${W}${h.site} · ${L('глава', 'chapter')} ${esc(h.ch)}: ${L('золото', 'gold')}`, h.site];
      case 'red': return [ic('tier'), 'site', `${W}${h.site} · ${L('глава', 'chapter')} ${esc(h.ch)}: ${L('багрянец', 'crimson')}`, h.site];
      default: return [ic('star'), 'ink', W + esc(h.k)];
    }
  }
  function timeline(all, f, who) {
    const hs = all.filter(h => f === 'all' || KIND[h.k] === f);
    if (!hs.length) return `<div class="empty">${L('Здесь пока ничего.', 'Nothing here yet.')}</div>`;
    // sign-ins of one day (one person) fold into one line
    const out = [];
    for (const h of hs) {
      const p = out[out.length - 1];
      if (h.k === 'door' && p && p.k === 'door' && p.uid === h.uid && dayLong(p.at) === dayLong(h.at)) { p.n = (p.n || 1) + 1; if (h.device && !p.devs.includes(h.device)) p.devs.push(h.device); p.first = h.at; continue; }
      out.push(h.k === 'door' ? { ...h, n: 1, devs: h.device ? [h.device] : [] } : h);
    }
    const soon = out.filter(h => t(h.at) > Date.now()), past = out.filter(h => t(h.at) <= Date.now());
    let s = '', day = '';
    const row = (h, k) => { const [i, c, x, site] = line(h, who); return `<div class="ck-ev ${c}" style="${site ? '--sc:' + SCOL[site] + ';' : ''}animation-delay:${Math.min(k, 20) * 18}ms"><span class="ck-evi">${i}</span><span class="ck-evt">${x}</span><time>${h.wait || t(h.at) > Date.now() ? esc(dTime(h.at)) : h.n > 1 ? esc(hhmm(h.first)) + '–' + esc(hhmm(h.at)) : esc(hhmm(h.at))}</time></div>`; };
    if (soon.length) s += `<div class="ck-day ahead">${L('Впереди', 'Ahead')}</div>` + soon.reverse().map(row).join('');
    past.forEach((h, k) => { const dd = dayLong(h.at); if (dd !== day) { day = dd; s += `<div class="ck-day">${esc(dd)}</div>`; } s += row(h, k); });
    return s;
  }

  /* ---------- the journal: everyone's history in one ---------- */
  async function journalView() {
    if (!jcache) jcache = (await call({ action: 'journal' }, true)).items || [];
    return `<div class="ck-jr"><div class="ck-tools in"><div class="seg ck-hf" id="ckjf">${HF.map(([x, n]) => `<button data-v="${x}" aria-pressed="${keep.jf === x}">${n()}</button>`).join('')}</div><span class="mute">${L('последние события клуба', 'the club\'s latest events')} · ${jcache.length}</span></div>
      <section class="pane card in"><div class="ck-tl" id="ckjl">${timeline(jcache, keep.jf, true)}</div></section></div>`;
  }

  /* ---------- a ticket on its way ---------- */
  function ticketView(id) {
    const i = D.invites.find(x => x.id === id);
    if (!i) return `<div class="ck-wait">${L('Билета больше нет.', 'The ticket is gone.')}</div>`;
    const [s, c] = tState(i);
    const steps = [
      [L('Выписан', 'Written'), i.created_at, true],
      [i.sent_at ? L('Ушёл на почту', 'Sent') : L('Уйдёт', 'Goes out'), i.sent_at || i.send_at, !!i.sent_at],
      [L('Открыт', 'Opened'), i.opened_at, !!i.opened_at],
      [L('Принят', 'Accepted'), i.accepted_at, !!i.accepted_at],
    ];
    const canWithdraw = !i.revoked_at && !i.accepted_at;
    const canResend = !i.revoked_at && !i.accepted_at && (i.mail_error || (i.expires_at && t(i.expires_at) < Date.now()));
    return `<div class="ck-tp">
      <a class="ck-back" data-back>${ic('back')}${L('Все карты', 'All cards')}</a>
      <div class="ck-tpw"><div class="ck-tbig in">${tkt(i, from())}</div>
      <div class="ck-tinfo in" style="animation-delay:.08s">
        <h2>${esc(i.name || '—')}</h2><a href="mailto:${esc(i.email)}">${esc(i.email)}</a>
        <div class="ck-fs big ${c}">${esc(s)}</div>
        <ol class="ck-steps">${steps.map(([n, at, ok]) => `<li class="${ok ? 'ok' : ''}"><b>${n}</b><span>${at ? esc(dTime(at)) : '—'}</span></li>`).join('')}</ol>
        <dl class="ck-facts">${[[L('Уровень', 'Level'), `<span class="chip ${i.level}">${lvName(i.level)}</span>`], [L('Номер карты', 'Card number'), 'N°' + esc(i.no || '—')], [L('Действует до', 'Valid until'), i.expires_at ? esc(dTime(i.expires_at)) : L('с отправки 7 дней', '7 days from sending')], [L('Ошибка письма', 'Mail error'), i.mail_error ? `<span class="bad">${esc(i.mail_error)}</span>` : '—']].map(([k, x]) => `<div><dt>${k}</dt><dd>${x}</dd></div>`).join('')}</dl>
        <div class="ck-tact">${canResend ? `<button class="btn sm" data-re="${i.id}">${L('Отправить заново', 'Send again')}</button>` : ''}${canWithdraw ? `<button class="btn sm" data-wd="${i.id}">${L('Отозвать билет', 'Withdraw the ticket')}</button>` : ''}</div>
        <div class="ist" id="ckltst" style="text-align:left"></div>
        ${canResend ? `<p class="mute">${L('Новое письмо — новый билет: старая ссылка перестанет работать.', 'A new letter is a new ticket: the old link stops working.')}</p>` : ''}
      </div></div></div>`;
  }

  /* ---------- a new golden ticket: the ticket is drawn as it is typed ---------- */
  function newView() {
    return `<div class="ck-tp"><a class="ck-back" data-back>${ic('back')}${L('Все карты', 'All cards')}</a>
     <div class="ck-tpw"><div class="ck-tbig in" id="cknt">${tkt({ level: 'C' }, from())}</div>
      <form class="form ck-nf in" id="inv" onsubmit="return false" style="animation-delay:.08s">
      <h2>${L('Золотой билет', 'Golden ticket')}</h2>
      <label><span class="eye">${L('Имя', 'Name')}</span><input class="field" id="iname" maxlength="40" placeholder="${L('Имя Фамилия', 'First Last')}"></label>
      <label><span class="eye">${L('Почта', 'Email')}</span><input class="field" id="iemail" type="email" placeholder="name@example.com"></label>
      <label><span class="eye">${L('Уровень', 'Level')}</span><div class="ck-lvs" id="ilv">${['C', 'B', 'A', 'S'].map(l => `<button type="button" data-v="${l}" class="${l === 'C' ? 'on' : ''}"><span class="pass ck-dotc" data-lv="${l}"></span>${l}</button>`).join('')}</div></label>
      <label><span class="eye">${L('Сайты', 'Sites')}</span><div id="isites">${siteSwitch(SITES_NEW, false)}</div></label>
      <label><span class="eye">${L('Строка от вас', 'A line from you')}</span><textarea class="field" id="iline" maxlength="200" placeholder="${L('необязательно', 'optional')}"></textarea></label>
      <label><span class="eye">${L('Когда', 'When')}</span><div class="two"><div class="seg" id="iwhen"><button type="button" data-v="now" aria-pressed="true">${L('Сейчас', 'Now')}</button><button type="button" data-v="at" aria-pressed="false">${L('Позже', 'Later')}</button></div><input class="field" id="iat" type="datetime-local" hidden></div></label>
      <button class="btn main" id="isend">${L('Отправить билет', 'Send the ticket')}</button><div class="ist" id="cst" style="text-align:left"></div>
     </form></div></div>`;
  }

  /* ---------- what each view does ---------- */
  const ERR = () => ({ 'already a member': L('Он уже в клубе.', 'Already a member.'), 'already invited': L('Ему уже отправлен билет.', 'A ticket is already out.'), email: L('Проверьте почту.', 'Check the email.'), name: L('Нужно имя.', 'A name is needed.'), time: L('Проверьте время.', 'Check the time.'), level: L('Проверьте уровень.', 'Check the level.'), member: L('Этого члена клуба нет.', 'No such member.') });
  const atMin = () => { const d = new Date(Date.now() + 5 * 6e4); d.setSeconds(0, 0); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };
  const when = (segSel, atSel, onChange) => {
    v.querySelectorAll(segSel + ' button').forEach(b => b.onclick = () => {
      v.querySelectorAll(segSel + ' button').forEach(x => x.setAttribute('aria-pressed', x === b));
      const at = v.querySelector(atSel); at.hidden = b.dataset.v !== 'at';
      if (!at.hidden && !at.value) { at.min = atMin(); at.value = atMin(); }
      onChange && onChange(b.dataset.v);
    });
    return () => { const w = v.querySelector(segSel + ' [aria-pressed="true"]').dataset.v, at = v.querySelector(atSel).value; return w === 'at' && at ? new Date(at).toISOString() : null; };
  };
  function wire(to) {
    const b = v.querySelector('#ckb');
    b.querySelectorAll('[data-back]').forEach(a => a.onclick = () => go('cards'));
    b.querySelectorAll('[data-new]').forEach(a => a.onclick = () => go('new'));
    b.querySelectorAll('.ck-m[data-u], .ck-who-l[data-u]').forEach(a => a.onclick = () => go('member', a.dataset.u));
    b.querySelectorAll('.ck-f[data-i], .ck-who-l[data-i]').forEach(a => a.onclick = () => go('ticket', a.dataset.i));
    const letterActs = st => {
      b.querySelectorAll('[data-wd]').forEach(a => a.onclick = async () => {
        if (!confirm(L('Отозвать? Письмо не уйдёт, а уже ушедший билет перестанет открываться.', 'Withdraw it? The letter will not go, and a ticket already out stops opening.'))) return;
        try { await call({ action: 'withdraw', id: a.dataset.wd }, true); await refresh(); } catch (e) { say(why(e), 'bad', st); }
      });
      b.querySelectorAll('[data-re]').forEach(a => a.onclick = async () => {
        a.disabled = true;
        try { await call({ action: 'resend', id: a.dataset.re }, true); await refresh(); say(L('Письмо отправлено заново.', 'Sent again.'), 'ok', st); } catch (e) { say(why(e), 'bad', st); a.disabled = false; }
      });
    };
    if (to === 'cards') {
      const q = b.querySelector('#ckq');
      let tm = 0;
      q.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { keep.q = q.value; redrawCards(); }, 120); };
      b.querySelectorAll('#cklv button').forEach(x => x.onclick = () => { keep.lv = x.dataset.v; redrawCards(); });
      b.querySelectorAll('#ckso button').forEach(x => x.onclick = () => { keep.sort = x.dataset.v; redrawCards(); });
    }
    if (to === 'journal') b.querySelectorAll('#ckjf button').forEach(x => x.onclick = () => { keep.jf = x.dataset.v; b.querySelectorAll('#ckjf button').forEach(y => y.setAttribute('aria-pressed', y === x)); b.querySelector('#ckjl').innerHTML = timeline(jcache, keep.jf, true); wire('journal-rows'); });
    if (to === 'journal-rows') return;
    if (to === 'member') {
      const d = memberView.d;
      b.querySelectorAll('#ckhf button').forEach(x => x.onclick = () => { keep.hf = x.dataset.v; b.querySelectorAll('#ckhf button').forEach(y => y.setAttribute('aria-pressed', y === x)); b.querySelector('#cktl').innerHTML = timeline(d.history || [], keep.hf); });
      turnable(b.querySelector('.ck-scene'));
      letterActs('#ckltst');
      const sw = b.querySelector('#cksites .ck-sw');
      if (sw) sw.querySelectorAll('button:not([disabled])').forEach(x => x.onclick = async () => {
        const on = [...sw.querySelectorAll('button.on')].map(y => y.dataset.s), k = x.dataset.s, to = on.includes(k) ? on.filter(y => y !== k) : [...on, k];
        x.classList.toggle('on'); sw.classList.add('busy');
        try { await call({ action: 'sites', member: d.m.user_id, sites: to }, true); d.m.sites = to; const dm = D.members.find(y => y.user_id === d.m.user_id); if (dm) dm.sites = to; say(L('Сохранено: ', 'Saved: ') + (to.length ? to.join(', ') : L('все сайты закрыты', 'every site closed')), 'ok', '#ckss'); }
        catch (e) { x.classList.toggle('on'); say(why(e), 'bad', '#ckss'); }
        sw.classList.remove('busy');
      });
      const as = b.querySelector('[data-as]');
      if (as) as.onclick = () => { as.disabled = true; enterAs(as.dataset.as).catch(e => { as.disabled = false; say(why(e), 'bad', '#ckss'); }); };
      b.querySelectorAll('[data-kd]').forEach(a => a.onclick = async () => {
        const live = (d.keys || []).filter(k => !k.revoked_at).length;
        if (!confirm(live === 1 ? L('Это последний ключ. Без него войти можно будет только по новому билету. Убрать?', 'This is the last key. Without it only a new ticket lets them in. Remove it?') : L('Убрать этот ключ? С этого устройства войти больше не выйдет.', 'Remove this key? That device can no longer sign in.'))) return;
        try { await call({ action: 'admin-key-del', id: a.dataset.kd }, true); await refresh(); } catch (e) { say(why(e), 'bad', '#ckltst'); }
      });
      const box = b.querySelector('#cklvbox');
      if (box) {
        let pick = null;
        const f = box.querySelector('#cklvf'), goB = box.querySelector('#cklgo');
        const label = () => { goB.textContent = (up(d.m.level, pick) ? L('Повысить до ', 'Promote to ') : L('Понизить до ', 'Demote to ')) + lvName(pick) + (whenAt() ? ' · ' + dTime(whenAt()) : ''); };
        const whenAt = when('#cklw', '#ckla', label);
        box.querySelector('#ckla').oninput = label;
        box.querySelectorAll('#cknl button:not([disabled])').forEach(x => x.onclick = () => {
          pick = pick === x.dataset.v ? null : x.dataset.v;
          box.querySelectorAll('#cknl button').forEach(y => y.classList.toggle('on', y.dataset.v === pick));
          f.hidden = !pick; if (pick) { label(); box.querySelector('#ckll').focus(); }
        });
        goB.onclick = async () => {
          goB.disabled = true; say('', '', '#cklst');
          const at = whenAt();
          try {
            const r = await call({ action: 'promote', member: d.m.user_id, level: pick, line: box.querySelector('#ckll').value, send_at: at }, true);
            await refresh();
            say(r.mail_error ? L('Уровень выдан, но ', 'The level is given, but ') + MAILERR(r.mail_error) + '.' : at ? L('Придёт ', 'Comes ') + dTime(at) + '.' : L('Готово, письмо ушло.', 'Done; the letter is out.'), r.mail_error ? 'bad' : 'ok', '#cklst');
          } catch (e) { say(ERR()[e.message] || why(e), 'bad', '#cklst'); goB.disabled = false; }
        };
      }
    }
    if (to === 'ticket') letterActs('#ckltst');
    if (to === 'new') {
      const pv = b.querySelector('#cknt');
      let lv = 'C';
      const draw = () => { pv.innerHTML = tkt({ name: b.querySelector('#iname').value.trim(), line: b.querySelector('#iline').value.trim(), level: lv }, from()); };
      ['#iname', '#iline'].forEach(s => b.querySelector(s).oninput = draw);
      b.querySelectorAll('#isites button').forEach(x => x.onclick = () => x.classList.toggle('on'));
      b.querySelectorAll('#ilv button').forEach(x => x.onclick = () => { lv = x.dataset.v; b.querySelectorAll('#ilv button').forEach(y => y.classList.toggle('on', y === x)); draw(); });
      const sendB = b.querySelector('#isend');
      const whenAt = when('#iwhen', '#iat', w => { sendB.textContent = w === 'at' ? L('Запланировать', 'Schedule') : L('Отправить билет', 'Send the ticket'); });
      b.querySelector('#iname').focus();
      sendB.onclick = async () => {
        sendB.disabled = true; say('', '', '#cst');
        const at = whenAt();
        try {
          const r = await call({ action: 'invite', name: b.querySelector('#iname').value, email: b.querySelector('#iemail').value, level: lv, sites: [...b.querySelectorAll('#isites button.on')].map(x => x.dataset.s), line: b.querySelector('#iline').value, send_at: at }, true);
          // the ticket leaves: it slides up and away, then the cards show it among those on their way
          await pv.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-40px) rotate(-3deg) scale(.92)', opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished;
          await load(); jcache = null;
          if (r.mail_error) { keep.note = [L('Билет создан, но ', 'The ticket is made, but ') + MAILERR(r.mail_error) + '.', 'bad']; keep.top = 0; await go('cards'); return; }
          keep.note = [at ? L('Билет уйдёт ', 'The ticket goes out ') + dTime(at) + '.' : L('Билет отправлен.', 'The ticket is out.'), 'ok'];
          keep.top = 0; await go('cards');
        } catch (e) { say(ERR()[e.message] || why(e), 'bad', '#cst'); sendB.disabled = false; }
      };
    }
  }
  function redrawCards() {
    const b = v.querySelector('#ckb'), q = b.querySelector('#ckq'), pos = q && q.selectionStart, focus = document.activeElement === q;
    b.innerHTML = cardsView(); wire('cards');
    if (focus) { const nq = b.querySelector('#ckq'); nq.focus(); nq.setSelectionRange(pos, pos); }
  }

  /* the big card turns towards the pointer, a click turns it over to its pattern */
  function turnable(sc) {
    if (!sc) return;
    const tl = sc.querySelector('.ck-tilt'), p = sc.querySelector('.pass');
    let back = false;
    const light = (rx, ry) => lightAt(p, rx, ry + (back ? 180 : 0));
    sc.onpointermove = e => { const r = sc.getBoundingClientRect(), rx = -((e.clientY - r.top) / r.height - .5) * 14, ry = ((e.clientX - r.left) / r.width - .5) * 20; tl.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`; light(rx, ry); };
    sc.onpointerleave = () => { tl.style.transform = ''; light(0, 0); };
    sc.onclick = () => { back = !back; p.classList.toggle('flip', back); light(0, 0); };
    light(0, 0);
  }

  /* ---------- the Patriarch's deck at the door (the owner's pick of three, 2026-12-14: «Каскад»).
     Every member's card hangs in one cascade over the slot, in a fixed order (his own first, then by level); each shows its band
     with the name. A click (↑ ↓, the wheel) takes a card out of its place and holds it over the slot; its place stays empty,
     nothing else moves. Only he puts the card in: pulled down into the slot (or Enter), as at the door. ---------- */
  /* At the door (o.sign: the passkey) the deck is drawn from this device's copy and the card goes in once: the passkey is
     asked as it goes in, then o.done enters with it. While he is someone else the server knows only that member, so the deck
     is drawn from the copy too; otherwise it is fetched (and the copy renewed). */
  async function choose(o = {}) {
    homeOn = false; closeAll();
    $('#home').hidden = true; $('#door').hidden = false;
    const kept = readJSON('cave-deck'), atDoor = !!o.sign;
    const self = atDoor ? kept && kept.me : selfId() || user.id;
    let list = null;
    if (atDoor || selfId()) list = kept && kept.list;
    if (!list) {
      $('#door').innerHTML = `<div class="door dk"><div class="ck-wait">${L('Достаю колоду…', 'Getting the deck…')}</div></div>`;
      try { list = (await load()).members; } catch (e) { return atDoor ? o.fallback() : swap(home); }
    } else if (!atDoor && !selfId()) load().catch(() => {});
    const ms = list.slice().sort((a, b) => (a.user_id === self ? -1 : b.user_id === self ? 1 : 0) || SORT.lv(a, b));
    const n = ms.length;
    const CW = Math.min(380, innerWidth * .84), CH = CW * 540 / 856;
    const B = Math.max(30, Math.min(50, Math.min(innerHeight - CH - 330, 460) / n));
    const H = 10 + n * B + 18 + CH + 34;
    $('#door').innerHTML = `<div class="door dk" style="--cw:${CW}px;--ch:${CH}px">
      <div class="dk-top"><span>${L('Колода Патриарха', 'The Patriarch\'s deck')}</span><b>${n}</b></div>
      <div class="dk-stage" style="height:${H}px">${ms.map((m, i) => `<div class="dk-c" data-lv="${m.level}">${passHTML(m, m.level, m.name || '—')}
        <div class="dk-band"><b>${esc(m.name || '—')}</b><span>N°${esc(m.no)}</span>${m.user_id === self ? `<u>${L('вы', 'you')}</u>` : ''}<em>${lvName(m.level)}</em></div></div>`).join('')}</div>
      <div class="dk-base"><div class="slot gold"></div>
       <div class="dk-cap"><div class="dk-name" id="dkn"></div><div class="dk-meta" id="dkm"></div></div>
       <div class="st" id="st">${CHK}<span id="stt"></span></div>
       ${o.links ? `<div class="links">${o.links}</div>` : ''}
      </div><div class="foot">${CAVE.mark()}</div></div>`;
    gear(o.again || (() => choose()), false);
    if (o.wire) o.wire();
    const st = $('.dk-stage'), cs = [...st.querySelectorAll('.dk-c')], slot = $('.dk .slot'), stt = $('#stt'), sw = $('#st');
    const status = (t, cls) => { sw.className = 'st' + (cls ? ' ' + cls : ''); stt.textContent = t; };
    const T = (y, rx = 0, s = 1) => `translateY(${y.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) scale(${s})`;
    // a card's own place in the cascade (its band's top at 10 + i·B), counted from the held place over the slot
    const placeY = i => 10 + i * B - (H - 34 - CH);
    const deep = CH * .62 + 26;
    let f = 0, hov = -1, busy = false;
    const lay = () => cs.forEach((c, i) => {
      const held = i === f;
      c.style.transform = held ? T(0) : T(placeY(i) - (hov === i ? 8 : 0));
      c.style.zIndex = held ? 200 : 10 + i;
      c.classList.toggle('on', held); c.classList.toggle('hv', hov === i && !held);
    });
    const hint = () => status(atDoor ? L('выберите карту и потяните её в прорезь', 'pick a card and pull it into the slot') : ms[f].user_id === self ? (selfId() ? L('ваша карта: потяните её в прорезь, чтобы вернуться к себе', 'your card: pull it into the slot to be yourself again') : L('ваша карта', 'your card'))
      : L('потяните карту вниз, в прорезь', 'pull the card down into the slot'));
    const caption = () => {
      const m = ms[f], cap = $('.dk-cap');
      cap.classList.remove('in'); void cap.offsetWidth; cap.classList.add('in');
      $('#dkn').innerHTML = `${esc(m.name || '—')}${m.user_id === self ? `<em>${L('это вы', 'you')}</em>` : ''}`;
      $('#dkm').innerHTML = `<span>N°${esc(m.no)}</span><span class="chip ${m.level}">${lvName(m.level)}</span>`;
      hint();
    };
    const to = i => { if (busy) return; i = (i + n) % n; if (i === f) return; f = i; hov = -1; lay(); caption(); };
    // put the held card in: it stays half in while the server answers, then goes all the way
    const put = async () => {
      if (busy) return; busy = true; st.classList.add('pick');
      const c = cs[f], m = ms[f], p = c.querySelector('.pass');
      p.style.transform = ''; lightAt(p, 0, 0);
      c.style.transition = 'transform .5s cubic-bezier(.4,0,.2,1)'; c.style.transform = T(deep, -10);
      status(L('проверка…', 'checking…'), 'run'); slot.classList.add('run');
      let r = null;
      try {
        if (atDoor) { let q; try { q = o.sign(); } catch (e) { q = Promise.reject(e); } [r] = await Promise.all([q, wait(620)]); }
        else await wait(620);
        slot.classList.remove('run'); slot.classList.add('ok'); status(m.user_id === self ? L('с возвращением', 'welcome back') : L('карта принята', 'card accepted'), 'ok');
        c.style.transition = 'transform .42s cubic-bezier(.5,0,.75,0)'; c.style.transform = T(CH + 90, -4);
        await wait(440);
        if (atDoor) return await o.done(r, m.user_id);
        if (m.user_id === self) { if (selfId()) await backToSelf(); else swap(home); return; }
        await enterAs(m.user_id);
      } catch (e) {
        slot.classList.remove('ok', 'run'); c.style.transition = ''; busy = false; st.classList.remove('pick'); lay();
        if (atDoor && o.fail && o.fail(e)) return;
        status(why(e), 'bad');
      }
    };
    // dealt: the cards come down into their places one after another
    cs.forEach((c, i) => { c.style.transition = 'none'; c.style.opacity = 0; c.style.transform = T((i === f ? 0 : placeY(i)) - 90); c.style.zIndex = i === f ? 200 : 10 + i; });
    void st.offsetWidth;
    cs.forEach((c, i) => { c.style.transition = ''; c.style.transitionDelay = (i * 55 + 80) + 'ms'; c.style.opacity = ''; });
    lay(); caption();
    setTimeout(() => cs.forEach(c => { c.style.transitionDelay = ''; }), n * 55 + 800);

    cs.forEach((c, i) => {
      c.onpointerenter = e => { if (e.pointerType !== 'mouse' || busy || i === f) return; hov = i; lay(); };
      c.onpointerleave = () => { if (hov === i) { hov = -1; if (!busy) lay(); } if (i === f && !drag) { const p = c.querySelector('.pass'); p.style.transform = ''; lightAt(p, 0, 0); } };
      c.onclick = () => { if (i !== f) to(i); };
    });
    // the held card: it leans toward the pointer; pulled down past a third of the way it goes in, a tap only nudges it
    let drag = false, y0 = 0, dy = 0, moved = false;
    const held = () => cs[f];
    st.addEventListener('pointerdown', e => {
      const c = e.target.closest('.dk-c'); if (!c || c !== held() || busy || e.button > 0) return;
      drag = true; y0 = e.clientY; dy = 0; moved = false; c.style.transition = 'none'; c.classList.add('drag');
      try { st.setPointerCapture(e.pointerId); } catch (_) {}
    });
    st.addEventListener('pointermove', e => {
      const c = held();
      if (drag) {
        dy = Math.min(Math.max(0, e.clientY - y0), deep); if (Math.abs(e.clientY - y0) > 5) moved = true;
        const t = Math.min(1, dy / 26), u = Math.max(0, (dy - 26) / (deep - 26));
        c.style.transform = T(dy, -(16 * t - 6 * u));
        return;
      }
      if (busy || e.pointerType !== 'mouse' || !e.target.closest('.dk-c.on')) return;
      const r = c.getBoundingClientRect(), ax = ((e.clientY - r.top) / r.height - .5) * -9, ay = ((e.clientX - r.left) / r.width - .5) * 12;
      const p = c.querySelector('.pass'); p.style.transform = `rotateX(${ax}deg) rotateY(${ay}deg)`; lightAt(p, ax, ay);
    });
    const release = () => {
      if (!drag) return; drag = false; const c = held(); c.classList.remove('drag'); c.style.transition = '';
      if (moved && dy > deep * .3) return put();
      lay();
      if (!moved) { c.classList.remove('nudge'); void c.offsetWidth; c.classList.add('nudge'); status(L('потяните её вниз, в прорезь', 'pull it down into the slot'), 'tip'); }
    };
    st.addEventListener('pointerup', release); st.addEventListener('pointercancel', release);
    let wt = 0;
    st.onwheel = e => { if (busy) return; e.preventDefault(); const now = Date.now(); if (now - wt < 140) return; wt = now; to(f + (e.deltaY + e.deltaX > 0 ? 1 : -1)); };
    const key = e => {
      if (!document.body.contains(st)) return document.removeEventListener('keydown', key);
      if (document.querySelector('.sheet, .menu')) return;
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); to(f - 1); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); to(f + 1); }
      else if (e.key === 'Enter') { e.preventDefault(); put(); }
    };
    document.addEventListener('keydown', key);
  }

  /* ---------- a member's own page: the card, the place in the ladder, their sites and their story ---------- */
  const LADDER = () => [
    ['P', L('Основатель клуба. Даёт билеты и уровни.', 'The founder. Gives tickets and levels.')],
    ['S', L('Высший уровень. Открыта бета: конспекты.', 'The highest level. The beta is open: study notes.')],
    ['A', L('Третья ступень.', 'The third step.')],
    ['B', L('Вторая ступень.', 'The second step.')],
    ['C', L('Первая ступень: с неё начинают.', 'The first step: where everyone starts.')],
  ];
  async function profile() {
    const pv = sheet(L('Профиль', 'Profile'), L('Ваше место в клубе', 'Your place in the club'), `<div class="ck"><div class="ck-body" id="mkb"><div class="ck-wait">${L('Открываю…', 'Opening…')}</div></div></div>`);
    pv.classList.add('club');
    let d;
    try { d = await call({ action: 'me' }, true); } catch (e) { pv.querySelector('#mkb').innerHTML = `<div class="ck-wait bad">${esc(why(e))}</div>`; return; }
    const m = d.m, on = sitesOf(m);
    const rank = RANK[m.level], higher = ['P', 'S', 'A', 'B', 'C'].filter(l => RANK[l] > rank);
    const facts = [
      [L('Уровень', 'Level'), `<span class="chip ${m.level}">${lvName(m.level)}</span>`],
      [L('Номер', 'Number'), 'N°' + esc(m.no)],
      [L('В клубе с', 'Member since'), esc(dayLong(m.created_at))],
      [L('Пригласил', 'Invited by'), esc(d.by || L('основатель', 'founder'))],
      [L('Место в клубе', 'Place in the club'), `${d.place} ${L('из', 'of')} ${d.total}`],
      [L('Выше вас', 'Above you'), higher.length ? higher.reduce((n, l) => n + (d.ladder[l] || 0), 0) + ' ' + L('чел.', '') : L('никого', 'nobody')],
    ];
    pv.querySelector('#mkb').innerHTML = `<div class="ck-pf">
      <aside class="ck-pl">
        <div class="ck-scene in" title="${L('Нажмите, чтобы перевернуть', 'Click to turn it over')}"><div class="ck-tilt">${passHTML(m, m.level, holder())}</div><i class="ck-floor"></i></div>
        <div class="ck-who in" style="animation-delay:.05s"><h2>${esc(holder())}</h2></div>
        <dl class="ck-facts in" style="animation-delay:.1s">${facts.map(([k, x]) => `<div><dt>${k}</dt><dd>${x}</dd></div>`).join('')}</dl>
        <div class="ck-lvbox card in" style="animation-delay:.15s"><div class="eye">${L('Ваши сайты', 'Your sites')}<small>${L('их открывает Патриарх', 'the Patriarch opens them')}</small></div>${siteSwitch(on, true)}</div>
      </aside>
      <div class="ck-pr">
        <section class="pane card in" style="animation-delay:.06s"><h2>${L('Иерархия', 'The ladder')}<small>${L('кто где в клубе', 'who is where')}</small></h2>
          <ol class="ck-lad">${LADDER().map(([l, t]) => `<li class="${l === m.level ? 'me' : RANK[l] > rank ? 'up' : 'down'}"><span class="pass ck-dotc" data-lv="${l}"></span>
            <div><b>${lvName(l)}</b><small>${t}</small></div><em>${l === m.level ? L('вы здесь', 'you are here') : (d.ladder[l] || 0) + ' ' + L('чел.', '')}</em></li>`).join('')}</ol></section>
        <section class="pane card in" style="animation-delay:.12s"><h2>${L('Сайты', 'Sites')}<small>${L('сохранено в облаке', 'saved in the cloud')}</small></h2><div class="ck-sites">${SITES.map(([s, n, col]) => siteTile(s, n, col, d.sites && d.sites[s])).join('')}</div></section>
        <section class="pane card in" style="animation-delay:.18s"><h2>${L('Ваша история', 'Your story')}<small>${(d.history || []).length}</small></h2>
          <div class="seg ck-hf" id="mkhf">${HF.map(([x, n]) => `<button data-v="${x}" aria-pressed="${x === 'all'}">${n()}</button>`).join('')}</div>
          <div class="ck-tl" id="mktl">${timeline(d.history || [], 'all')}</div></section>
      </div></div>`;
    turnable(pv.querySelector('.ck-scene'));
    pv.querySelectorAll('#mkhf button').forEach(x => x.onclick = () => { pv.querySelectorAll('#mkhf button').forEach(y => y.setAttribute('aria-pressed', y === x)); pv.querySelector('#mktl').innerHTML = timeline(d.history || [], x.dataset.v); });
  }

  // the deck's copy on this device, renewed now and then from his board
  let keptAt = 0, keptP = null;
  const renew = () => keptP && Date.now() - keptAt < 600e3 ? keptP : (keptAt = Date.now(), keptP = load().catch(e => { keptP = null; throw e; }));

  window.CLUB = { open, choose, profile, keep: renew };
})();
