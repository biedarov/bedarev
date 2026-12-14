// The club account on the hosted sites (bedarev.com/math, …): the session made at the door of cave (bedarev.com/cave/)
// is shared by every page of the origin. There are no plans: a member of the club has everything (Supabase checks
// membership on every read); beta (the study notes) is for levels S and Patriarch. No passwords, no payments here.
(function () {
  'use strict';
  const C = window.BM_CONFIG;
  // the site root is the folder above this script: <root>/assets/account.js
  const ROOT = ((document.currentScript && document.currentScript.src) || location.href).replace(/assets\/account\.js.*$/, '');
  const sb = window.supabase.createClient(C.url, C.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } },
    del: k => { try { localStorage.removeItem(k); } catch (e) { /* storage blocked */ } },
  };
  const RANK = { none: 0, free: 1, pro: 2, max: 3 };
  // plan: 'max' for a member, 'none' for anyone else (kept as a word so the engine's hasPlan() still reads it)
  let session = null, plan = 'none', level = null, beta = false;
  const subs = [];
  const emit = ev => subs.forEach(f => { try { f(ev); } catch (e) { console.error(e); } });
  // the last known membership, so the page does not flash locked while the real one loads
  const cached = uid => { try { const c = JSON.parse(store.get('bm_plan')); if (c && c.uid === uid) { plan = c.plan; level = c.level || null; beta = !!c.beta; return; } } catch (e) { /* none */ } plan = 'max'; level = null; beta = false; };
  // the account this browser knew before this page (the engine drops another account's progress by it)
  let prevUid = null; try { prevUid = (JSON.parse(store.get('bm_plan')) || {}).uid || null; } catch (e) { /* none */ }
  let uidHint = null, planKnown = false;
  try { const t = JSON.parse(store.get('sb-' + new URL(C.url).hostname.split('.')[0] + '-auth-token')); if (t && t.user) { uidHint = t.user.id; cached(t.user.id); } } catch (e) { /* no saved session */ }

  async function refreshPlan() {
    if (!session) { plan = 'none'; return plan; }
    let r = await sb.from('cave_members').select('level, sites').eq('user_id', session.user.id).maybeSingle();
    if (r.error) r = await sb.from('cave_members').select('level').eq('user_id', session.user.id).maybeSingle(); // before the sites column
    const { data, error } = r;
    if (error) return plan; // no answer: keep what is known
    // the Patriarch opens each site to each member: a site not opened to this one sends them back to the club
    const here = ({ app: 'math', applied: 'applied', biology: 'biology' })[(location.pathname.match(/\/math\/([a-z]+)\//) || [])[1]];
    if (data && here && data.level !== 'P' && Array.isArray(data.sites) && !data.sites.includes(here)) { location.replace('/cave/'); return plan; }
    const p = data ? 'max' : 'none', lv = data ? data.level : null, b = lv === 'S' || lv === 'P';
    store.set('bm_plan', JSON.stringify({ uid: session.user.id, plan: p, level: lv, beta: b }));
    if (p !== plan || lv !== level || b !== beta || !planKnown) { plan = p; level = lv; beta = b; planKnown = true; emit('plan'); }
    return plan;
  }

  const ready = new Promise(resolve => {
    sb.auth.onAuthStateChange((event, s) => {
      const was = session ? session.user.id : null;
      session = s || null;
      if (!session) { plan = 'none'; level = null; beta = false; if (event === 'SIGNED_OUT') { store.del('bm_plan'); store.del('bm_study_cache'); } }
      else if (was !== session.user.id) cached(session.user.id);
      if (event === 'INITIAL_SESSION') resolve(session);
      // Supabase asks not to await other calls inside this callback
      if (session && (event === 'INITIAL_SESSION' || event === 'SIGNED_IN')) setTimeout(refreshPlan, 0);
      emit(event);
    });
  });

  window.BM = {
    sb, ready, root: ROOT, test: !!C.test, cloud: !!C.cloud,
    get session() { return session; },
    get uidHint() { return session ? session.user.id : uidHint; },
    get planKnown() { return planKnown; },
    prevUid,
    get user() { return session ? session.user : null; },
    get plan() { return plan; },
    get level() { return level; },
    get beta() { return beta; },
    allow: null, // every member sees every chapter
    has: need => RANK[plan] >= RANK[need],
    on: f => subs.push(f),
    refreshPlan,
    // this device only: other devices of the member stay signed in
    signOut: () => sb.auth.signOut({ scope: 'local' }),
    accountData: async () => {
      const u = session ? session.user : null; if (!u) return null;
      const m = await sb.from('cave_members').select('no, level, name, created_at').eq('user_id', u.id).maybeSingle();
      return { account: { id: u.id, email: u.email, created_at: u.created_at, last_sign_in_at: u.last_sign_in_at }, member: m.data };
    },
  };
})();
