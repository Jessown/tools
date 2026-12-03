/* 쓱툴 API (Cloudflare Worker) · 퀴즈방: Durable Object 하나 = 퀴즈방 하나, WebSocket으로 바로 주고받음 */
const ORIGINS = ['https://sseuktool.com', 'https://www.sseuktool.com'];
function cors(req) {
  const o = req.headers.get('Origin') || '';
  return { 'Access-Control-Allow-Origin': ORIGINS.includes(o) || /^http:\/\/localhost(:\d+)?$/.test(o) ? o : ORIGINS[0], 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin' };
}
function json(req, o, st) { return new Response(JSON.stringify(o), { status: st || 200, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(req) } }); }
function rid(n, ab) { ab = ab || 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; const b = crypto.getRandomValues(new Uint8Array(n)); let s = ''; for (const x of b) s += ab[x % ab.length]; return s; }
function sid(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8); }

export default {
  async fetch(req, env) {
    const u = new URL(req.url), p = u.pathname.replace(/\/+$/, '');
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
    if (p === '' || p === '/' || p === '/ping') return json(req, { ok: true, t: Date.now() });
    /* 퀴즈방 만들기: POST /quiz/open {name, mode, paper, time} */
    if (p === '/quiz/open' && req.method === 'POST') {
      const body = await req.json().catch(() => null); if (!body) return json(req, { err: 'bad' }, 400);
      const id = rid(6), key = rid(24, 'abcdefghijkmnpqrstuvwxyz23456789');
      const stub = env.QUIZ.get(env.QUIZ.idFromName(id));
      const r = await stub.fetch('https://do/init', { method: 'POST', body: JSON.stringify({ id, key, name: String(body.name || '퀴즈').slice(0, 60), mode: body.mode === 'live' ? 'live' : 'paper', paper: body.paper || null, time: +body.time || 0, intro: String(body.intro || '').slice(0, 3000), agree: body.agree ? String(body.agree).slice(0, 80) : '', anti: !!body.anti }) });
      if (!r.ok) return json(req, { err: 'init' }, 500);
      return json(req, { id, key, url: 'https://sseuktool.com/v/quiz.html?id=' + id });
    }
    const m = p.match(/^\/quiz\/([A-Za-z0-9]{4,8})\/(ws|paper|info)$/);
    if (m) {
      const id = sid(m[1]), stub = env.QUIZ.get(env.QUIZ.idFromName(id));
      const r = await stub.fetch('https://do/' + m[2] + u.search, req);
      if (m[2] === 'ws') return r;
      const h = new Headers(r.headers); Object.entries(cors(req)).forEach(([k, v]) => h.set(k, v));
      return new Response(r.body, { status: r.status, headers: h });
    }
    return json(req, { err: 'not found' }, 404);
  }
};

export class QuizRoom {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; this.S = null; }
  async load() {
    if (this.S) return this.S;
    const g = (k) => this.ctx.storage.get(k);
    const [meta, players, state, subs] = await Promise.all([g('meta'), g('players'), g('state'), g('subs')]);
    this.S = { meta: meta || null, players: players || {}, state: state || { v: 0, ph: 'lobby', i: -1 }, subs: subs || {}, resp: {} };
    if (this.S.meta && this.S.meta.mode === 'live') { const n = (this.S.meta.n || 0); for (let i = 0; i < n; i++) { const r = await g('r' + i); if (r) this.S.resp[i] = r; } }
    return this.S;
  }
  save(k) { const S = this.S; if (k === 'meta') return this.ctx.storage.put('meta', S.meta); if (k === 'players') return this.ctx.storage.put('players', S.players); if (k === 'state') return this.ctx.storage.put('state', S.state); if (k === 'subs') return this.ctx.storage.put('subs', S.subs); if (/^r\d+$/.test(k)) return this.ctx.storage.put(k, S.resp[+k.slice(1)] || {}); }
  async fetch(req) {
    const u = new URL(req.url), what = u.pathname.slice(1);
    if (what === 'init') {
      const b = await req.json(); await this.ctx.storage.deleteAll();
      const paper = b.paper || null, n = paper && paper.qs ? paper.qs.length : 0;
      this.S = { meta: { id: b.id, key: b.key, name: b.name, mode: b.mode, n, time: b.time, intro: b.intro || '', agree: b.agree || '', anti: !!b.anti, at: Date.now(), closed: false }, players: {}, state: { v: 1, ph: 'lobby', i: -1 }, subs: {}, resp: {} };
      /* 문제지(정답 빼고)는 문제마다 따로 저장 (한 칸 크기 제한 때문) */
      if (paper) { for (let i = 0; i < n; i++) await this.ctx.storage.put('q' + i, paper.qs[i]); }
      await this.save('meta'); await this.save('players'); await this.save('state'); await this.save('subs');
      await this.ctx.storage.setAlarm(Date.now() + 12 * 3600e3);
      return new Response('ok');
    }
    const S = await this.load(); if (!S.meta || S.meta.closed) return new Response(JSON.stringify({ gone: true }), { status: 404, headers: { 'Content-Type': 'application/json' } });
    if (what === 'info') return new Response(JSON.stringify({ name: S.meta.name, mode: S.meta.mode, n: S.meta.n, time: S.meta.time, ph: S.state.ph }), { headers: { 'Content-Type': 'application/json' } });
    if (what === 'paper') {
      const qs = []; for (let i = 0; i < S.meta.n; i++) qs.push(await this.ctx.storage.get('q' + i));
      return new Response(JSON.stringify({ name: S.meta.name, time: S.meta.time, qs }), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, max-age=60' } });
    }
    if (what === 'ws') {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
      const pair = new WebSocketPair(), [c, s] = Object.values(pair);
      const role = u.searchParams.get('role') === 'host' ? 'host' : 'p';
      if (role === 'host' && u.searchParams.get('key') !== S.meta.key) return new Response('no', { status: 403 });
      this.ctx.acceptWebSocket(s, [role]);
      s.serializeAttachment({ role, pid: '' });
      return new Response(null, { status: 101, webSocket: c });
    }
    return new Response('?', { status: 404 });
  }
  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch (e) {} }
  hosts() { return this.ctx.getWebSockets('host'); }
  toHosts(o) { for (const w of this.hosts()) this.send(w, o); }
  names() { const o = {}; for (const k in this.S.players) o[k] = this.S.players[k].n; return o; }
  flags() { const o = {}; for (const k in this.S.players) { const p = this.S.players[k]; o[k] = { ag: !!p.ag, aw: p.aw || 0 }; } return o; }
  /* 참여자에게 보낼 상태: 내 점수만 골라서 */
  pState(pid) {
    const s = this.S.state, out = { v: s.v, ph: s.ph, i: s.i, n: s.n, name: this.S.meta.name, mode: this.S.meta.mode, q: s.q || null, el: Date.now() - (s.t0 || Date.now()), me: (s.sc && s.sc[pid]) || null, top: s.top || null, nplay: s.nplay, end: s.end || 0, now: Date.now(), intro: this.S.meta.intro || '', agree: this.S.meta.agree || '', anti: !!this.S.meta.anti, agreed: !!(this.S.players[pid] && this.S.players[pid].ag) };
    if (s.ph === 'rev' || s.ph === 'rank' || s.ph === 'end' || s.ph === 'result') { out.ans = s.ans; out.res = s.res && s.res[pid] ? s.res[pid] : null; out.key = s.key || null; out.ka = s.ka || null; }
    if (this.S.meta.mode === 'paper') out.submitted = !!this.S.subs[pid];
    return out;
  }
  broadcast() { for (const w of this.ctx.getWebSockets('p')) { const a = w.deserializeAttachment() || {}; if (a.pid) this.send(w, { t: 'state', s: this.pState(a.pid) }); } }
  async webSocketMessage(ws, raw) {
    const S = await this.load(); if (!S.meta || S.meta.closed) return this.send(ws, { t: 'gone' });
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    const at = ws.deserializeAttachment() || {};
    if (m.t === 'ping') return this.send(ws, { t: 'pong', at: Date.now() });
    if (at.role === 'host') {
      if (m.t === 'hello') return this.send(ws, { t: 'snap', players: this.names(), flags: this.flags(), resp: S.resp, subs: S.subs, state: S.state });
      if (m.t === 'state') {
        const s = m.s || {}, cur = S.state; s.v = (cur.v || 0) + 1;
        s.t0 = (s.ph === 'q' && (cur.ph !== 'q' || cur.i !== s.i)) || (s.ph === 'paper' && cur.ph !== 'paper') ? Date.now() : (cur.t0 || Date.now());
        if (s.ph === 'paper' && S.meta.time) s.end = s.t0 + S.meta.time * 1000;
        S.state = s; await this.save('state'); this.broadcast();
        return this.send(ws, { t: 'ok', v: s.v, t0: s.t0 });
      }
      if (m.t === 'close') { S.meta.closed = true; await this.save('meta'); for (const w of this.ctx.getWebSockets('p')) this.send(w, { t: 'gone' }); await this.ctx.storage.setAlarm(Date.now() + 60e3); return; }
      return;
    }
    /* 참여자 */
    if (m.t === 'join') {
      let pid = at.pid;
      if (m.pid && m.tok && S.players[m.pid] && S.players[m.pid].k === m.tok) pid = m.pid; /* 다시 연결 */
      else {
        const name = String(m.name || '').replace(/[<>"\u0000-\u001f]/g, '').trim().slice(0, 12);
        if (!name) return this.send(ws, { t: 'err', err: 'name' });
        if (Object.keys(S.players).length >= 300) return this.send(ws, { t: 'err', err: 'full' });
        const used = new Set(Object.values(S.players).map(x => x.n)); let nm = name, k = 2; while (used.has(nm)) nm = name + ' ' + (k++);
        do { pid = rid(8, 'abcdefghjkmnpqrstuvwxyz23456789'); } while (S.players[pid]);
        S.players[pid] = { n: nm, k: rid(16) }; await this.save('players');
        this.toHosts({ t: 'players', players: this.names(), flags: this.flags() });
      }
      ws.serializeAttachment({ role: 'p', pid });
      this.send(ws, { t: 'joined', pid, tok: S.players[pid].k, name: S.players[pid].n });
      return this.send(ws, { t: 'state', s: this.pState(pid) });
    }
    const pid = at.pid; if (!pid || !S.players[pid]) return this.send(ws, { t: 'err', err: 'who' });
    if (m.t === 'agree') { S.players[pid].ag = true; await this.save('players'); this.toHosts({ t: 'flag', pid, ag: true, aw: S.players[pid].aw || 0 }); return this.send(ws, { t: 'state', s: this.pState(pid) }); }
    if (m.t === 'away') { const n = Math.min(999, Math.max(S.players[pid].aw || 0, +m.n || 0)); if (n !== (S.players[pid].aw || 0)) { S.players[pid].aw = n; await this.save('players'); this.toHosts({ t: 'flag', pid, ag: !!S.players[pid].ag, aw: n }); } return; }
    if (m.t === 'ans' && S.meta.mode === 'live') {
      const s = S.state; if (s.ph !== 'q' || s.i !== +m.i) return this.send(ws, { t: 'ansr', ok: false, closed: true, i: m.i });
      const el = Date.now() - (s.t0 || 0), lim = s.q && s.q.time ? s.q.time * 1000 + 2500 : 0;
      if (lim && el > lim) return this.send(ws, { t: 'ansr', ok: false, late: true, i: m.i });
      const r = S.resp[s.i] || (S.resp[s.i] = {}); if (r[pid]) return this.send(ws, { t: 'ansr', ok: true, i: m.i });
      r[pid] = [clean(s.q && s.q.type, m.a), el]; await this.save('r' + s.i);
      this.toHosts({ t: 'resp', i: s.i, pid, a: r[pid] });
      return this.send(ws, { t: 'ansr', ok: true, i: m.i });
    }
    if (m.t === 'submit' && S.meta.mode === 'paper') {
      const s = S.state; if (s.ph !== 'paper') return this.send(ws, { t: 'subr', ok: false, closed: true });
      if (S.subs[pid]) return this.send(ws, { t: 'subr', ok: true, again: true });
      if (s.end && Date.now() > s.end + 5000) return this.send(ws, { t: 'subr', ok: false, late: true });
      const types = m.types || [], a = (m.a || []).slice(0, 200).map((x, i) => clean(types[i], x));
      const nums = (x) => (Array.isArray(x) ? x : []).slice(0, 200).map(v => Math.max(0, Math.min(36e5, Math.round(+v || 0))));
      S.subs[pid] = { a, ms: Date.now() - (s.t0 || Date.now()), tm: nums(m.tm), aw: nums(m.aw), awms: nums(m.awms) }; await this.save('subs'); /* tm: 문제별 머문 시간, aw·awms: 문제별 화면 이탈 횟수·시간(ms) */
      this.toHosts({ t: 'sub', pid, sub: S.subs[pid] });
      return this.send(ws, { t: 'subr', ok: true });
    }
  }
  async webSocketClose(ws) { try { ws.close(); } catch (e) {} }
  async alarm() { await this.ctx.storage.deleteAll(); this.S = null; }
}
function clean(t, a) {
  if (a == null) return null;
  if (t === 'mc') return [].concat(a).map(Number).filter(x => x >= 0 && x < 5 && Math.floor(x) === x).slice(0, 5);
  if (t === 'ox') return a === 'X' ? 'X' : a === 'O' ? 'O' : null;
  if (t === 'blank') return [].concat(a).slice(0, 10).map(x => String(x == null ? '' : x).slice(0, 30));
  return String(a).slice(0, 60);
}
