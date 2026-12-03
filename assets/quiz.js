/* 쓱툴 퀴즈 만들기 · 1단계: 만들기(엑셀 양식 올리기 + 그림·소리 붙이기) · 화면 퀴즈 진행 · 보관함 */
(function () {
  var sec = document.getElementById('sec-quiz'); if (!sec) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function tst(m) { if (typeof toast === 'function') toast(m); else alert(m); }
  var TYPES = { mc: '객관식', ox: 'O/X', short: '주관식', blank: '빈칸 채우기' };
  var TYPE_IN = { '객관식': 'mc', '선택': 'mc', 'mc': 'mc', 'ox': 'ox', 'o/x': 'ox', 'ox퀴즈': 'ox', '주관식': 'short', '단답': 'short', 'short': 'short', '빈칸': 'blank', '빈칸채우기': 'blank', '빈칸 채우기': 'blank', 'blank': 'blank' };
  var MARK = ['①', '②', '③', '④', '⑤'], OXC = ['#2F6FD6', '#D64545'], OPC = ['#2F6FD6', '#E0762B', '#2E9E6A', '#8B5CC4', '#C2477F'];
  var BL = /_{3,}|\[\s*\]|\(\s*\)|（\s*）/g; /* 빈칸 표시: ___ · [ ] · ( ) */
  var AREAS = ['어휘', '문법', '발음', '듣기', '읽기', '말하기', '쓰기', '생활', '회화', '문화', '상식'];
  function fmt(s) { return esc(s).replace(/&lt;(\/?)(u|b)&gt;/g, '<$1$2>').replace(/\n/g, '<br>'); }
  function plain(s) { return String(s || '').replace(/<\/?(u|b)>/g, ''); }
  function nBlank(q) { return ((q.psg || '') + '\n' + (q.text || '')).match(BL) || []; }

  /* ---------- 저장소 (이 브라우저 IndexedDB) ---------- */
  var DB = null;
  function db() { if (DB) return DB; DB = new Promise(function (ok, no) { var r = indexedDB.open('sseuk_quiz', 1); r.onupgradeneeded = function () { r.result.createObjectStore('q', { keyPath: 'id' }); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; }); return DB; }
  function tx(mode, fn) { return db().then(function (d) { return new Promise(function (ok, no) { var t = d.transaction('q', mode), s = t.objectStore('q'), res = fn(s); t.oncomplete = function () { ok(res && res.result !== undefined ? res.result : res); }; t.onerror = function () { no(t.error); }; }); }); }
  function listQ() { return tx('readonly', function (s) { return s.getAll(); }).then(function (a) { return (a || []).sort(function (x, y) { return y.at - x.at; }); }); }
  function putQ(q) { q.at = Date.now(); return tx('readwrite', function (s) { s.put(JSON.parse(JSON.stringify(q))); }); }
  function delQ(id) { return tx('readwrite', function (s) { s.delete(id); }); }

  /* ---------- 상태 ---------- */
  var Q = blankQuiz(), dirty = false, saveT = 0, OPEN = {}, LASTF = null;
  document.addEventListener('focusin', function (e) { var t = e.target; if (t && t.dataset && /^(text|psg|opt|script|exp)$/.test(t.dataset.f || '')) LASTF = t; });
  function blankQuiz() { return { id: uid(), name: '', qs: [] }; }
  function newQ(type) { var q = { id: uid(), type: type || 'mc', text: '', media: null, opts: [], ans: [], blanks: [], time: 0, exp: '', psg: '', area: '', lv: 0, script: '', hint: false, pt: 1 }; if (q.type === 'mc') q.opts = [opt(), opt(), opt(), opt()]; if (q.type === 'ox') q.ans = ['O']; return q; }
  function opt(t) { return { text: t || '', media: null }; }
  function touch() { dirty = true; clearTimeout(saveT); saveT = setTimeout(autoSave, 800); status(); }
  function autoSave() { if (!Q.qs.length && !Q.name) return; if (!Q.name) Q.name = '이름 없는 퀴즈'; putQ(Q).then(function () { dirty = false; status(); }).catch(function () { status('저장 실패 (저장 공간 부족일 수 있음)'); }); }
  function status(m) { var s = $('#qzSt'); if (s) s.textContent = m || (dirty ? '저장 중…' : (Q.qs.length ? '이 브라우저에 자동 저장됨 ✓' : '')); }

  /* ---------- 화면 뼈대 ---------- */
  var css = document.createElement('style');
  css.textContent = [
    '.qz{--ink:#111;--soft:#666;--rule:#e4e4e4;--mark:#0047ff}',
    '.qzhead{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.qzhead input.qzname{flex:1;min-width:200px;font:inherit;font-size:18px;font-weight:800;padding:8px 10px;border:1.5px solid var(--rule);border-radius:8px}',
    '.qzst{font-size:12.5px;color:#2E9E6A;margin:6px 2px 0;min-height:18px}',
    '.qzbar{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px;padding:10px;border:1px solid var(--rule);border-radius:10px;background:#fafafa;align-items:center}',
    '.qzbar .lb{font-size:12.5px;color:var(--soft);font-weight:700;margin-right:2px}.qzbar .gap{flex:1}',
    '.qzempty{margin:18px 0;padding:28px 18px;border:2px dashed var(--rule);border-radius:12px;text-align:center;color:var(--soft);line-height:1.9}',
    '.qzempty b{color:var(--ink)}.qzsteps{display:inline-block;text-align:left;margin-top:6px}',
    '.qzq{border:1.5px solid var(--rule);border-radius:12px;margin-top:14px;background:#fff}',
    '.qzq.err{border-color:#e8a5a5}',
    '.qzqh{display:flex;gap:6px;align-items:center;padding:8px 10px;border-bottom:1px solid var(--rule);flex-wrap:wrap}',
    '.qzn{font-weight:900;font-size:15px;min-width:34px}.qzqh select{font:inherit;font-size:13.5px;padding:4px 6px;border-radius:6px;border:1px solid var(--rule)}',
    '.qzqh .sp{flex:1}.qzqh .ib{border:1px solid var(--rule);background:#fff;border-radius:6px;padding:3px 9px;font-size:13px;cursor:pointer}.qzqh .ib:hover{background:#f3f3f3}.qzqh .ib.del:hover{color:#d33;border-color:#d33}',
    '.qzqb{padding:10px 12px;display:grid;gap:10px}',
    '.qzqb textarea,.qzqb input[type=text]{width:100%;font:inherit;font-size:15px;padding:8px 10px;border:1px solid var(--rule);border-radius:8px;box-sizing:border-box}',
    '.qzqb textarea{resize:vertical;min-height:54px}',
    '.qzrow{display:flex;gap:8px;align-items:center}.qzrow .k{flex:none;width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;color:#fff;font-size:14px}',
    '.qzrow input[type=text]{flex:1}.qzrow label.ok{flex:none;font-size:12.5px;color:var(--soft);display:flex;gap:3px;align-items:center;cursor:pointer;white-space:nowrap}',
    '.qzrow label.ok input{width:16px;height:16px}.qzrow.on input[type=text]{border-color:#2E9E6A;background:#f2fbf5}',
    '.qzm{flex:none;display:flex;gap:4px;align-items:center}.qzm button{border:1px dashed #bbb;background:#fff;border-radius:6px;padding:3px 7px;font-size:12px;color:var(--soft);cursor:pointer;white-space:nowrap}.qzm button:hover{border-color:var(--ink);color:var(--ink)}',
    '.qzthumb{position:relative;display:inline-flex;align-items:center;gap:4px;border:1px solid var(--rule);border-radius:6px;padding:2px;background:#fff}',
    '.qzthumb img{height:36px;max-width:64px;object-fit:cover;border-radius:4px;display:block}.qzthumb .au{font-size:12px;padding:0 6px;max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.qzthumb .x{border:0;background:#111;color:#fff;border-radius:50%;width:16px;height:16px;font-size:10px;line-height:16px;padding:0;cursor:pointer;margin-left:2px}',
    '.qzox{display:flex;gap:8px}.qzox button{flex:1;font:inherit;font-size:22px;font-weight:900;padding:8px;border-radius:10px;border:2px solid var(--rule);background:#fff;cursor:pointer;color:#bbb}',
    '.qzox button.on{color:#fff}.qzlab{font-size:12.5px;color:var(--soft);font-weight:700}',
    '.qzhint{font-size:12.5px;color:var(--soft);line-height:1.6}.qzbad{font-size:12.5px;color:#d33}',
    '.qzmore{display:flex;gap:12px;flex-wrap:wrap;align-items:center;font-size:13px;color:var(--soft)}.qzmore input[type=number]{width:64px;font:inherit;padding:4px 6px;border:1px solid var(--rule);border-radius:6px}',
    '.qzmore input.exp{flex:1;min-width:180px;font-size:13.5px;padding:5px 8px}',
    '.qzmeta{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.qzmeta .sp{flex:1}.qzqb input.qzarea{width:150px;font-size:13.5px;padding:5px 8px}',
    '.qzstars button{border:0;background:none;font-size:18px;color:#ddd;cursor:pointer;padding:0 1px}.qzstars button.on{color:#f5a623}',
    '.qzfmt{display:flex;gap:4px}.qzfmt button,.qzplus{border:1px solid var(--rule);background:#fff;border-radius:6px;padding:3px 9px;font-size:12.5px;cursor:pointer;color:#444}.qzplus{border-style:dashed}.qzfmt button:hover,.qzplus:hover{border-color:#111}',
    '.qzpmeta{display:flex;gap:12px;align-items:center;font-size:clamp(14px,1.5vw,20px)}.qzpmeta span{background:#2E9E6A;color:#fff;border-radius:6px;padding:2px 12px;font-weight:800}.qzpmeta i{font-style:normal;color:#ffd43b;letter-spacing:2px}',
    '.qzpg{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);border-radius:14px;padding:2vh 2.4vw;font-size:clamp(17px,2.2vw,32px);line-height:1.7;max-width:1200px;word-break:keep-all;text-align:left}',
    '.qzpg .bl,.qzpq .bl{display:inline-block;min-width:3.2em;border-bottom:.08em solid #ffd43b;margin:0 .15em;color:#ffd43b;text-align:center}',
    '.qzpq u,.qzpg u,.qzpi u{text-decoration-thickness:.08em;text-underline-offset:.18em}',
    '.qzphint{font-size:clamp(28px,4vw,60px);letter-spacing:.2em;color:#ffd43b}',
    '.qzside{flex:1 1 0;min-height:0;display:flex;gap:2.4vw;align-items:stretch;justify-content:center;width:96vw}.qzside .qzpm.im{flex:1.35 1 0;min-height:0}.qzside .qzpo.col{align-content:center}.qzpo.col{grid-template-columns:1fr;flex:1}',
    '.qzscr b{color:#ffd43b;margin-right:8px}',
    '.qzzoom{position:fixed;inset:0;z-index:95;background:rgba(0,0,0,.92);display:flex;align-items:center;justify-content:center;cursor:zoom-out}.qzzoom img{max-width:96vw;max-height:94vh;border-radius:10px}',
    /* 새 편집 화면: 왼쪽 문제 목록 + 오른쪽 한 문제 */
    '.qzhead{flex-wrap:wrap}.qzhead .qzst{margin:0 4px;flex:none}',
    '.qzdd{position:relative}.qzdd>summary{list-style:none;cursor:pointer;user-select:none}.qzdd>summary::-webkit-details-marker{display:none}',
    '.qzddm{position:absolute;top:calc(100% + 6px);left:0;z-index:30;background:#fff;border:1px solid var(--rule);border-radius:12px;box-shadow:0 12px 30px rgba(0,0,0,.12);padding:6px;min-width:230px;display:flex;flex-direction:column}.qzddm.r{left:auto;right:0}',
    '.qzddm button{border:0;background:none;text-align:left;font:inherit;font-size:14px;padding:9px 12px;border-radius:8px;cursor:pointer;color:#111}.qzddm button:hover{background:#f3f3f3}.qzddm button small{display:block;color:#777;font-size:12px;font-weight:400}.qzddm hr{border:0;border-top:1px solid #eee;margin:4px 2px}',
    '.qzshuf{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:9px 12px;font-size:14px;font-weight:700;cursor:pointer}.qzshuf input{width:16px;height:16px}.qzshuf small{flex-basis:100%;margin-left:22px;color:#777;font-weight:400;font-size:12px}',
    '.qzsetdot{font-style:normal;display:inline-block;min-width:16px;margin-left:4px;font-size:11px;background:#0047ff;color:#fff;border-radius:99px;padding:0 5px}.qzsetdot:empty{display:none}',
    '.qzsg{display:flex;flex-direction:column;gap:6px;padding:12px 0;border-top:1px solid #eee}.qzsg textarea,.qzsg input[type=text]{font:inherit;font-size:14px;padding:8px 10px;border:1px solid #ddd;border-radius:8px;width:100%;box-sizing:border-box}.qzsg small{color:#777;font-size:12.5px;line-height:1.6}.qzck{display:flex;gap:8px;align-items:center;font-size:14px;cursor:pointer}.qzck input{width:16px;height:16px}',
    '.qzwrap{display:grid;grid-template-columns:260px 1fr;gap:16px;margin-top:14px;align-items:start}.qz.qzzero .qzwrap{grid-template-columns:1fr}.qz.qzzero .qznav{display:none}',
    '.qznav{position:sticky;top:8px;border:1px solid var(--rule);border-radius:12px;padding:6px;background:#fafafa;max-height:calc(100vh - 40px);display:flex;flex-direction:column}',
    '.qznav ol{list-style:none;margin:0;padding:0;overflow:auto;flex:1}.qznav li{display:flex;gap:8px;align-items:flex-start;padding:8px;border-radius:8px;cursor:pointer;font-size:13.5px;line-height:1.35}.qznav li:hover{background:#f0f0f0}',
    '.qznav li.on{background:#111;color:#fff}.qznav li .n{flex:none;width:22px;height:22px;border-radius:50%;background:#e9e9e9;color:#333;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800}.qznav li.on .n{background:#fff;color:#111}',
    '.qznav li .t{flex:1;min-width:0;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;word-break:keep-all}.qznav li .t small{display:block;font-size:11px;color:#888;font-weight:700}.qznav li.on .t small{color:#bbb}',
    '.qznav li em{font-style:normal;flex:none;width:18px;height:18px;border-radius:50%;background:#d33;color:#fff;font-size:12px;font-weight:900;display:flex;align-items:center;justify-content:center}',
    '.qzaddd{margin-top:6px}.qzaddd>summary{display:block;text-align:center;width:100%}.qzaddd .qzddm{top:auto;bottom:calc(100% + 6px);width:100%;min-width:0}',
    '.qzmain .qzq{margin-top:0}.qzqb{gap:14px;padding:14px 16px}',
    '.qztype{display:inline-flex;background:#f1f1f1;border-radius:10px;padding:3px;gap:2px;flex-wrap:wrap}.qztype button{border:0;background:none;font:inherit;font-size:13.5px;font-weight:700;padding:6px 14px;border-radius:8px;cursor:pointer;color:#666}.qztype button.on{background:#fff;color:#111;box-shadow:0 1px 3px rgba(0,0,0,.12)}',
    '.qzfield{display:flex;flex-direction:column;gap:6px}.qzfh{display:flex;align-items:center;gap:8px;justify-content:space-between}.qzlab small{font-weight:500;color:#999;margin-left:4px}',
    '.qzx{border:0;background:none;color:#999;font-size:12.5px;cursor:pointer;padding:2px 6px;border-radius:6px}.qzx:hover{color:#d33;background:#fff0f0}',
    '.qzchips{display:flex;gap:6px;flex-wrap:wrap}',
    '.qzans{display:flex;flex-direction:column;gap:8px;padding-top:12px;border-top:1px solid #f0f0f0}',
    '.qzopt{display:flex;gap:8px;align-items:center}.qzopt input[type=text]{flex:1}.qzopt.on input[type=text]{border-color:#2E9E6A;background:#f2fbf5}',
    '.qzok{flex:none;width:30px;height:30px;border-radius:50%;border:2px solid #ccc;background:#fff;font-weight:900;font-size:13px;cursor:pointer;display:flex;align-items:center;justify-content:center;color:#fff}',
    '.qzmoreb{border:1px solid var(--rule);border-radius:10px;padding:0 12px}.qzmoreb>summary{cursor:pointer;padding:10px 0;font-weight:700;font-size:13.5px}.qzmoreb>summary small{font-weight:500;color:#999;margin-left:6px}',
    '.qzgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;padding:4px 0 12px}.qzgrid label{display:flex;flex-direction:column;gap:4px;font-size:12.5px;font-weight:700;color:#666}.qzgrid label.wide{grid-column:1/-1}.qzgrid label.chk{flex-direction:row;align-items:center;gap:6px;font-weight:500}',
    '.qzgrid input[type=text],.qzgrid input[type=number]{font:inherit;font-size:14px;padding:7px 9px;border:1px solid var(--rule);border-radius:8px;width:100%;box-sizing:border-box}',
    '.qzstep{display:inline-flex;align-items:center;gap:4px;margin-left:10px;font-size:13px;color:#888}.qzstep button{border:1px solid var(--rule);background:#fff;border-radius:8px;padding:4px 10px;font:inherit;font-size:13px;cursor:pointer;color:#111}.qzstep button:disabled{opacity:.3;cursor:default}.qzstep button:hover:not(:disabled){border-color:#111}.qzstep span{min-width:44px;text-align:center}',
    '.qzgrip{flex:none;color:#bbb;font-size:12px;letter-spacing:-2px;cursor:grab;touch-action:none;padding:3px 2px 0;user-select:none}.qznav li.on .qzgrip{color:#777}',
    '.qznav li{position:relative;user-select:none}.qznav li.drag{z-index:5;background:#fff;box-shadow:0 8px 24px rgba(0,0,0,.18);opacity:.95;pointer-events:none;color:#111}.qznav li.drag .n{background:#111;color:#fff}',
    '.qznav li.ins::before{content:"";position:absolute;left:6px;right:6px;top:-2px;height:3px;border-radius:2px;background:#0047ff}.qznav ol.insend li:last-child::after{content:"";position:absolute;left:6px;right:6px;bottom:-2px;height:3px;border-radius:2px;background:#0047ff}',
    'body.qzdragging,body.qzdragging *{cursor:grabbing!important}',
    '.qzpager{display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-top:1px solid var(--rule);font-size:13px;color:#888}.qzpager .ib{border:1px solid var(--rule);background:#fff;border-radius:8px;padding:6px 12px;font:inherit;font-size:13px;cursor:pointer}.qzpager .ib:disabled{opacity:.35;cursor:default}.qzpager .ib:hover:not(:disabled){border-color:#111}',
    '.qzstart{padding:30px 10px}.qzsh{text-align:center;font-size:20px;font-weight:800;margin-bottom:16px}.qzcards{display:grid;grid-template-columns:1fr 1fr;gap:14px;max-width:680px;margin:0 auto}',
    '.qzcard{border:1.5px solid var(--rule);background:#fff;border-radius:14px;padding:22px 18px;text-align:left;cursor:pointer;font:inherit;display:flex;flex-direction:column;gap:8px}.qzcard:hover{border-color:#111;box-shadow:0 6px 20px rgba(0,0,0,.06)}',
    '.qzcard b{font-size:18px}.qzcard span{color:#666;font-size:14px;line-height:1.5;word-break:keep-all}.qzcard i{font-style:normal;color:#0047ff;font-weight:800;font-size:14px;margin-top:4px}',
    '@media (max-width:760px){.qzwrap{grid-template-columns:1fr}.qznav{position:static;max-height:240px}.qzcards{grid-template-columns:1fr}.qzgrid{grid-template-columns:1fr 1fr}}',
    '.qzadd{display:flex;gap:6px;flex-wrap:wrap;margin:14px 0 4px;justify-content:center}.qzadd .btn{font-size:13.5px}',
    /* 보관함 */
    '.qzlib{position:fixed;inset:0;background:rgba(0,0,0,.4);z-index:80;display:flex;align-items:center;justify-content:center;padding:16px}',
    '.qzlibb{background:#fff;border-radius:14px;max-width:560px;width:100%;max-height:80vh;display:flex;flex-direction:column;overflow:hidden}',
    '.qzlibh{display:flex;justify-content:space-between;align-items:center;padding:14px 16px;border-bottom:1px solid var(--rule);font-weight:800}',
    '.qzlibl{overflow:auto;padding:4px 8px}.qzli{display:flex;gap:8px;align-items:center;padding:10px 8px;border-bottom:1px solid #f0f0f0}',
    '.qzli b{flex:1;cursor:pointer}.qzli small{color:var(--soft)}.qzli button{border:1px solid var(--rule);background:#fff;border-radius:6px;padding:3px 8px;font-size:12.5px;cursor:pointer}',
    /* 진행 화면 */
    '.qzp{position:fixed;inset:0;z-index:90;background:#101014;color:#fff;display:flex;flex-direction:column;font-family:"Pretendard","Malgun Gothic",sans-serif}',
    '.qzpt{display:flex;align-items:center;gap:12px;padding:14px 22px;font-size:15px;color:#aaa}.qzpt .sp{flex:1}.qzpt button{background:rgba(255,255,255,.1);color:#fff;border:0;border-radius:8px;padding:7px 12px;font:inherit;font-size:14px;cursor:pointer}',
    '.qzpt button:hover{background:rgba(255,255,255,.22)}',
    '.qztm{height:6px;background:rgba(255,255,255,.12)}.qztm i{display:block;height:100%;background:#ffd43b;width:100%;transition:width .25s linear}.qztm.low i{background:#ff6b6b}',
    '.qzpb{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:2vh 2vw;gap:2vh;min-height:0}.qzpb.hasimg{justify-content:flex-start}.qzpb.hasimg .qzpq{font-size:clamp(20px,2.8vw,42px)}',
    '.qzpq{font-size:clamp(22px,3.6vw,54px);font-weight:800;text-align:center;line-height:1.35;word-break:keep-all;max-width:1300px}',
    '.qzpq .bl{display:inline-block;min-width:3.2em;border-bottom:.08em solid #ffd43b;margin:0 .15em;color:#ffd43b}',
    '.qzpm.im{flex:1 1 0;min-height:22vh;width:100%;display:flex;justify-content:center;align-items:center}.qzpm.im img{width:100%;height:100%;object-fit:contain;border-radius:12px;display:block;cursor:zoom-in}.qzpm audio{width:min(480px,70vw)}',
    '.qzpo{display:grid;grid-template-columns:repeat(2,1fr);gap:1.6vh 1.4vw;width:min(1300px,92vw)}',
    '.qzpo.n3{grid-template-columns:repeat(3,1fr)}.qzpo.n5{grid-template-columns:repeat(6,1fr)}.qzpo.n5 .qzpi{grid-column:span 2}.qzpo.n5 .qzpi:nth-child(4){grid-column:2/span 2}',
    '.qzpi{display:flex;align-items:center;gap:1vw;padding:1.8vh 1.4vw;border-radius:14px;font-size:clamp(17px,2.3vw,34px);font-weight:700;min-height:9vh;transition:opacity .3s,transform .3s;word-break:keep-all}',
    '.qzpi .k{flex:none;font-size:1.2em;font-weight:900}.qzpi img{height:24vh;max-width:100%;width:auto;object-fit:contain;border-radius:8px;cursor:zoom-in}.qzpi audio{max-width:100%}.qzpi .c{display:flex;flex-direction:column;gap:6px;align-items:flex-start;min-width:0}',
    '.qzp.rev .qzpi{opacity:.28}.qzp.rev .qzpi.ok{opacity:1;transform:scale(1.03);box-shadow:0 0 0 4px #fff}',
    '.qzpox{display:flex;gap:4vw}.qzpox div{width:min(30vw,300px);aspect-ratio:1;border-radius:24px;display:flex;align-items:center;justify-content:center;font-size:min(20vw,200px);font-weight:900;transition:opacity .3s,transform .3s}',
    '.qzp.rev .qzpox div{opacity:.25}.qzp.rev .qzpox div.ok{opacity:1;transform:scale(1.06)}',
    '.qzpa{font-size:clamp(20px,3vw,44px);font-weight:800;color:#8ce99a;text-align:center;opacity:0;transition:opacity .3s}.qzp.rev .qzpa{opacity:1}',
    '.qzpe{font-size:clamp(15px,1.7vw,24px);color:#ccc;text-align:center;max-width:1100px;opacity:0;transition:opacity .3s;word-break:keep-all}.qzp.rev .qzpe{opacity:1}',
    '.qzpf{display:flex;justify-content:center;gap:10px;padding:14px 0 22px}.qzpf button{font:inherit;font-size:17px;font-weight:800;padding:12px 26px;border-radius:12px;border:0;cursor:pointer;background:rgba(255,255,255,.12);color:#fff}',
    '.qzpf button.pri{background:#ffd43b;color:#111}.qzpf button:disabled{opacity:.3;cursor:default}',
    '.qzpend{font-size:clamp(30px,5vw,72px);font-weight:900}',
    '@media (max-width:640px){.qzpo,.qzpo.n3,.qzpo.n5{grid-template-columns:1fr}.qzpo.n5 .qzpi,.qzpo.n5 .qzpi:nth-child(4){grid-column:auto}.qzrow{flex-wrap:wrap}}'
  ].join('');
  document.head.appendChild(css);

  sec.classList.add('qz');
  sec.innerHTML =
    '<div class="qzhead"><input class="qzname" id="qzName" placeholder="퀴즈 이름 (예: 한국어 퀴즈대회 초급)" maxlength="60"><span class="qzst" id="qzSt"></span>' +
    '<button type="button" class="btn" id="qzSet">⚙ 퀴즈 설정<i class="qzsetdot" id="qzSetDot"></i></button><details class="qzdd"><summary class="btn">파일 ▾</summary><div class="qzddm">' +
    '<button type="button" id="qzNew">새 퀴즈</button><button type="button" id="qzLib">보관함 (저장된 퀴즈)</button><hr>' +
    '<button type="button" id="qzTpl">엑셀 양식 받기</button><button type="button" id="qzUp">엑셀로 문제 올리기</button><input type="file" id="qzUpF" accept=".xlsx,.xls,.csv" hidden><hr>' +
    '<button type="button" id="qzExp">파일로 내보내기 (다른 PC로)</button><button type="button" id="qzImp">파일 불러오기</button><input type="file" id="qzImpF" accept=".quiz,.json" hidden></div></details>' +
    '<details class="qzdd qzgo"><summary class="btn pri">▶ 시작하기 ▾</summary><div class="qzddm r"><button type="button" id="qzPlay"><b>화면 퀴즈</b><small>큰 화면에서 문제 → 정답 공개 (휴대폰 없이)</small></button></div></details></div>' +
    '<div class="qzwrap"><aside class="qznav"><ol id="qzNav"></ol><details class="qzdd qzaddd"><summary class="btn">+ 문제 추가</summary><div class="qzddm">' + Object.keys(TYPES).map(function (k) { return '<button type="button" data-add="' + k + '">' + TYPES[k] + '</button>'; }).join('') + '</div></details></aside>' +
    '<div class="qzmain" id="qzList"></div></div><datalist id="qzAreas">' + AREAS.map(function (a) { return '<option value="' + a + '">'; }).join('') + '</datalist>';
  document.addEventListener('click', function (e) { $$('details.qzdd[open]', sec).forEach(function (d) { if (!d.contains(e.target) || e.target.closest('.qzddm button')) d.removeAttribute('open'); }); });

  /* ---------- 미디어 붙이기 (그림·소리) ---------- */
  var MAXA = 8 * 1024 * 1024;
  function pickFile(accept) { return new Promise(function (ok) { var f = document.createElement('input'); f.type = 'file'; f.accept = accept; f.onchange = function () { ok(f.files[0] || null); }; f.click(); }); }
  function readURL(f) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = no; r.readAsDataURL(f); }); }
  function shrinkImg(f) {
    return readURL(f).then(function (u) {
      if (/gif|svg/.test(f.type) && f.size < 1500000) return u;
      return new Promise(function (ok) { var im = new Image(); im.onload = function () { var k = Math.min(1, 1600 / Math.max(im.width, im.height)); if (k === 1 && f.size < 600000) return ok(u); var c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); var x = c.getContext('2d'); var png = /png/.test(f.type); if (!png) { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); } x.drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL(png ? 'image/png' : 'image/jpeg', .86)); }; im.onerror = function () { ok(u); }; im.src = u; });
    });
  }
  function attach(kind) {
    return pickFile(kind === 'img' ? 'image/*' : 'audio/*').then(function (f) {
      if (!f) return null;
      if (kind === 'aud' && f.size > MAXA) { tst('소리 파일은 8MB까지 넣을 수 있습니다'); return null; }
      return (kind === 'img' ? shrinkImg(f) : readURL(f)).then(function (d) { return { k: kind, d: d, n: f.name }; });
    });
  }
  function mediaHTML(m, path) {
    var btns = '<button type="button" data-att="img" data-p="' + path + '" title="그림 붙이기">+ 그림</button><button type="button" data-att="aud" data-p="' + path + '" title="소리 붙이기 (mp3 등)">+ 소리</button>';
    if (!m) return '<span class="qzm">' + btns + '</span>';
    return '<span class="qzm"><span class="qzthumb">' + (m.k === 'img' ? '<img src="' + m.d + '" alt="">' : '<span class="au">🔊 ' + esc(m.n || '소리') + '</span>') + '<button type="button" class="x" data-rm="' + path + '" title="빼기">✕</button></span></span>';
  }

  /* ---------- 문제 검사 ---------- */
  function problems(q) {
    var p = [];
    if (!q.text.trim() && !q.media) p.push('문제를 써 주세요');
    if (q.type === 'mc') { var filled = q.opts.filter(function (o) { return o.text.trim() || o.media; }).length; if (filled < 2) p.push('보기를 2개 이상 넣어 주세요'); if (!q.ans.length) p.push('정답을 체크해 주세요'); }
    if (q.type === 'short' && !q.ans.length) p.push('정답을 써 주세요');
    if (q.type === 'blank') { var n = nBlank(q).length; if (!n) p.push('문제나 지문에 빈칸을 ( ) 또는 ___ 로 표시해 주세요'); else if (q.blanks.filter(function (b) { return b.length; }).length < n) p.push('빈칸 ' + n + '개의 정답을 모두 써 주세요'); }
    return p;
  }

  /* ---------- 목록 그리기 ---------- */
  var DRAWING = false;
  function draw() { if (DRAWING) return; DRAWING = true; try { draw0(); } finally { DRAWING = false; } } /* 다시 그리는 중 blur→change 로 또 그리지 않게 */
  var SELI = 0, DRAG = null, NOCLICK = 0;
  function dragTarget(y) { var lis = $$('#qzNav li'), to = lis.length; for (var k = 0; k < lis.length; k++) { if (lis[k] === DRAG.li) continue; var r = lis[k].getBoundingClientRect(); if (y < r.top + r.height / 2) { to = k; break; } } return to; }
  document.addEventListener('pointerdown', function (e) {
    var li = e.target.closest && e.target.closest('#qzNav li[data-sel]'); if (!li || e.button > 0) return;
    if (e.pointerType !== 'mouse' && !e.target.closest('.qzgrip')) return; /* 휴대폰·태블릿은 ⋮⋮ 손잡이로 */
    DRAG = { li: li, from: +li.dataset.sel, y0: e.clientY, on: false, to: +li.dataset.sel };
    if (e.pointerType !== 'mouse') e.preventDefault();
  });
  document.addEventListener('pointermove', function (e) {
    if (!DRAG) return;
    if (!DRAG.on) { if (Math.abs(e.clientY - DRAG.y0) < 6) return; DRAG.on = true; DRAG.li.classList.add('drag'); document.body.classList.add('qzdragging'); }
    e.preventDefault(); DRAG.li.style.transform = 'translateY(' + (e.clientY - DRAG.y0) + 'px)';
    var nav = $('#qzNav'), r = nav.getBoundingClientRect(); if (e.clientY < r.top + 30) nav.scrollTop -= 12; else if (e.clientY > r.bottom - 30) nav.scrollTop += 12;
    DRAG.to = dragTarget(e.clientY);
    $$('#qzNav li').forEach(function (l, k) { l.classList.toggle('ins', k === DRAG.to && l !== DRAG.li); }); nav.classList.toggle('insend', DRAG.to >= Q.qs.length);
  }, { passive: false });
  document.addEventListener('pointerup', function () {
    if (!DRAG) return; var d = DRAG; DRAG = null; document.body.classList.remove('qzdragging'); $('#qzNav').classList.remove('insend');
    if (!d.on) return; NOCLICK = Date.now();
    var to = d.to; if (to > d.from) to--; if (to === d.from) { draw(); return; }
    var it = Q.qs.splice(d.from, 1)[0]; Q.qs.splice(to, 0, it); SELI = to; touch(); draw(); tst((d.from + 1) + '번 → ' + (to + 1) + '번으로 옮겼습니다');
  });
  document.addEventListener('pointercancel', function () { if (DRAG) { DRAG = null; document.body.classList.remove('qzdragging'); draw(); } });
  function short(q) { var t = plain(q.text || q.psg || '').replace(/\s+/g, ' ').trim(); return t || '(문제 글 없음)'; }
  function draw0() {
    $('#qzName').value = Q.name || ''; var on = [Q.intro ? '안내' : '', Q.agreeOn ? '동의' : '', Q.shuffleQ ? '문제 섞기' : '', Q.shuffle ? '보기 섞기' : '', Q.anti ? '부정행위 방지' : ''].filter(Boolean); $('#qzSetDot').textContent = on.length ? on.length : ''; $('#qzSet').title = on.length ? '켜짐: ' + on.join(', ') : '안내 문구·동의·섞기·부정행위 방지';
    var box = $('#qzList'), nav = $('#qzNav');
    sec.classList.toggle('qzzero', !Q.qs.length);
    if (!Q.qs.length) {
      nav.innerHTML = '';
      box.innerHTML = '<div class="qzstart"><div class="qzsh">문제를 어떻게 만들까요?</div><div class="qzcards">' +
        '<button type="button" class="qzcard" data-startx="1"><b>엑셀로 한꺼번에</b><span>양식을 받아 한 줄에 한 문제씩 쓰고 올리면 끝. 문제가 많을 때 추천</span><i>양식 받기 → 올리기</i></button>' +
        '<button type="button" class="qzcard" data-add="mc"><b>여기서 하나씩</b><span>객관식부터 시작하고, 문제마다 형식을 바꿀 수 있어요</span><i>+ 첫 문제 만들기</i></button></div>' +
        '<div class="qzhint" style="text-align:center;margin-top:10px">그림·소리는 문제를 만든 뒤 문제마다 붙여요 · 만든 퀴즈는 이 브라우저에 자동 저장돼요</div></div>';
      status(); return;
    }
    if (SELI >= Q.qs.length) SELI = Q.qs.length - 1; if (SELI < 0) SELI = 0;
    nav.innerHTML = Q.qs.map(function (q, i) { var bad = problems(q).length; return '<li class="' + (i === SELI ? 'on' : '') + (bad ? ' bad' : '') + '" data-sel="' + i + '"><span class="qzgrip" title="끌어서 순서 바꾸기">⋮⋮</span><span class="n">' + (i + 1) + '</span><span class="t"><small>' + TYPES[q.type] + (q.media ? (q.media.k === 'img' ? ' · 그림' : ' · 소리') : '') + ((q.pt || 1) !== 1 ? ' · ' + q.pt + '점' : '') + '</small>' + esc(short(q)) + '</span>' + (bad ? '<em title="확인 필요">!</em>' : '') + '</li>'; }).join('');
    var i = SELI, q = Q.qs[i], p = problems(q), body = '';
    /* 형식 */
    body += '<div class="qztype">' + Object.keys(TYPES).map(function (k) { return '<button type="button" data-settype="' + k + '" class="' + (k === q.type ? 'on' : '') + '">' + TYPES[k] + '</button>'; }).join('') + '</div>';
    /* 문제 */
    body += '<div class="qzfield"><div class="qzfh"><span class="qzlab">문제</span><span class="qzfmt"><button type="button" data-fmt="b" title="고른 글자를 굵게"><b>굵게</b></button><button type="button" data-fmt="u" title="고른 글자에 밑줄"><u>밑줄</u></button><button type="button" data-ins="1" title="커서 자리에 빈칸 ( ) · 글자를 고르고 누르면 그 글자가 빈칸이 되고 정답으로 들어감">빈칸 ( )</button></span></div>' +
      '<textarea data-f="text" data-i="' + i + '" rows="2" placeholder="' + (q.type === 'blank' ? '예: 봄 다음은 (   ), 그다음은 (   )입니다.' : '예: 다음 그림을 보고 알맞은 것을 고르십시오.') + '">' + esc(q.text) + '</textarea></div>';
    var oP = q.psg || OPEN[q.id + 'p'], oS = q.script || OPEN[q.id + 's'];
    if (oP) body += '<div class="qzfield"><div class="qzfh"><span class="qzlab">지문 · 대화문</span><button type="button" class="qzx" data-close="' + i + '.p" title="지문 빼기">빼기</button></div><textarea data-f="psg" data-i="' + i + '" rows="3" placeholder="예: A: 한국(  ) 일본(  ) 얼마나 걸려요?&#10;B: 두 시간(  ) 걸려요.">' + esc(q.psg) + '</textarea></div>';
    if (q.media) body += '<div class="qzfield"><div class="qzfh"><span class="qzlab">' + (q.media.k === 'img' ? '그림' : '소리') + '</span></div>' + mediaHTML(q.media, i + '.q') + '</div>';
    if (oS) body += '<div class="qzfield"><div class="qzfh"><span class="qzlab">듣기 대본 <small>진행자가 읽어 줌 · 정답 공개 때 보임</small></span><button type="button" class="qzx" data-close="' + i + '.s">빼기</button></div><textarea data-f="script" data-i="' + i + '" rows="2" placeholder="예: 줄리앙 님, 진료실로 들어오십시오.">' + esc(q.script) + '</textarea></div>';
    var chips = (!oP ? '<button type="button" class="qzplus" data-open="' + i + '.p">+ 지문·대화문</button>' : '') + (!q.media ? '<button type="button" class="qzplus" data-att="img" data-p="' + i + '.q">+ 그림</button><button type="button" class="qzplus" data-att="aud" data-p="' + i + '.q">+ 소리</button>' : '') + (!oS ? '<button type="button" class="qzplus" data-open="' + i + '.s">+ 듣기 대본</button>' : '');
    if (chips) body += '<div class="qzchips">' + chips + '</div>';
    /* 정답 */
    body += '<div class="qzans">';
    if (q.type === 'mc') {
      body += '<div class="qzfh"><span class="qzlab">보기 <small>정답은 왼쪽 동그라미를 눌러 표시 (여러 개 가능)</small></span></div>';
      body += q.opts.map(function (o, j) { var on = q.ans.indexOf(j) >= 0; return '<div class="qzopt' + (on ? ' on' : '') + '"><button type="button" class="qzok" data-tog="' + i + '.' + j + '" title="정답으로 표시" style="' + (on ? 'background:' + OPC[j] + ';border-color:' + OPC[j] : 'border-color:' + OPC[j] + ';color:' + OPC[j]) + '">' + (on ? '✓' : (j + 1)) + '</button><input type="text" data-f="opt" data-i="' + i + '" data-j="' + j + '" value="' + esc(o.text) + '" placeholder="보기 ' + (j + 1) + '">' + (o.media ? mediaHTML(o.media, i + '.' + j) : '') + (q.opts.length > 2 ? '<button type="button" class="qzx" data-optdel="' + i + '.' + j + '" title="보기 빼기">✕</button>' : '') + '</div>'; }).join('');
      if (q.opts.length < 5) body += '<button type="button" class="qzplus" data-optadd="' + i + '">+ 보기 추가</button>';
    } else if (q.type === 'ox') {
      body += '<div class="qzfh"><span class="qzlab">정답</span></div><div class="qzox">' + ['O', 'X'].map(function (v, j) { var on = q.ans[0] === v; return '<button type="button" data-ox="' + i + '" data-v="' + v + '" class="' + (on ? 'on' : '') + '" style="' + (on ? 'background:' + OXC[j] + ';border-color:' + OXC[j] : '') + '">' + v + '</button>'; }).join('') + '</div>';
    } else if (q.type === 'short') {
      body += '<div class="qzfh"><span class="qzlab">정답 <small>인정할 답이 여러 개면 / 로 구분 · 띄어쓰기는 달라도 정답</small></span></div><input type="text" data-f="sans" data-i="' + i + '" value="' + esc(q.ans.join(' / ')) + '" placeholder="예: 금연 / 담배를 피우지 마세요">';
    } else if (q.type === 'blank') {
      var n = nBlank(q).length;
      body += '<div class="qzfh"><span class="qzlab">빈칸 정답 <small>' + (n ? '빈칸 ' + n + '개 · 인정할 답이 여러 개면 / 로' : '문제나 지문에 ( ) 를 넣으면 칸이 생겨요') + '</small></span></div>';
      for (var b = 0; b < n; b++) body += '<div class="qzopt"><span class="qzok on" style="background:#111;border-color:#111">' + (b + 1) + '</span><input type="text" data-f="blank" data-i="' + i + '" data-j="' + b + '" value="' + esc((q.blanks[b] || []).join(' / ')) + '" placeholder="' + (b + 1) + '번 빈칸 정답"></div>';
    }
    body += '</div>';
    if (p.length) body += '<div class="qzbad">⚠ ' + p.join(' · ') + '</div>';
    /* 추가 설정 (접힘) */
    var sum = [q.area, q.lv ? '★' + q.lv : '', (q.pt || 1) !== 1 ? q.pt + '점' : '', q.time ? q.time + '초' : '', q.exp ? '해설' : '', q.hint ? '글자 수 힌트' : ''].filter(Boolean).join(' · ');
    body += '<details class="qzmoreb"' + (OPEN.more ? ' open' : '') + '><summary>추가 설정 <small>' + (sum || '영역 · 난이도 · 배점 · 제한 시간 · 해설') + '</small></summary><div class="qzgrid">' +
      '<label>영역<input type="text" list="qzAreas" data-f="area" data-i="' + i + '" value="' + esc(q.area) + '" placeholder="예: 어휘"></label>' +
      '<label>난이도<span class="qzstars">' + [1, 2, 3, 4, 5].map(function (k) { return '<button type="button" data-lv="' + i + '" data-k="' + k + '" class="' + (q.lv >= k ? 'on' : '') + '">★</button>'; }).join('') + '</span></label>' +
      '<label>배점<input type="number" min="0" max="100" step="0.5" data-f="pt" data-i="' + i + '" value="' + ((q.pt || 1) !== 1 ? q.pt : '') + '" placeholder="1"></label>' +
      '<label>제한 시간(초)<input type="number" min="0" max="600" data-f="time" data-i="' + i + '" value="' + (q.time || '') + '" placeholder="없음"></label>' +
      '<label class="wide">해설<input type="text" data-f="exp" data-i="' + i + '" value="' + esc(q.exp) + '" placeholder="정답 공개 때 함께 보임 (선택)"></label>' +
      (q.type === 'short' ? '<label class="wide chk"><input type="checkbox" data-f="hint" data-i="' + i + '"' + (q.hint ? ' checked' : '') + '> 글자 수 힌트 보이기 (예: 세 글자 → ○○○)</label>' : '') +
      '</div></details>';
    box.innerHTML = '<div class="qzq' + (p.length ? ' err' : '') + '"><div class="qzqh"><span class="qzn">' + (i + 1) + '번 문제</span>' +
      '<span class="qzstep"><button type="button" data-sel="' + (i - 1) + '"' + (i ? '' : ' disabled') + ' title="이전 문제">‹ 이전</button><span>' + (i + 1) + ' / ' + Q.qs.length + '</span><button type="button" data-sel="' + (i + 1) + '"' + (i < Q.qs.length - 1 ? '' : ' disabled') + ' title="다음 문제">다음 ›</button></span>' +
      '<span class="sp"></span><button type="button" class="ib" data-dup="' + i + '">복제</button><button type="button" class="ib del" data-del="' + i + '">삭제</button></div><div class="qzqb">' + body + '</div></div>';
    status();
  }
  function redrawKeep(i) { var a = document.activeElement, k = a && a.dataset ? { f: a.dataset.f, i: a.dataset.i, j: a.dataset.j, s: a.selectionStart } : null; draw(); if (k && k.f) { var sel = '[data-f="' + k.f + '"][data-i="' + k.i + '"]' + (k.j != null ? '[data-j="' + k.j + '"]' : ''); var e = $(sel, sec); if (e) { e.focus(); try { e.setSelectionRange(k.s, k.s); } catch (x) {} } } }
  function setType(q, t) {
    if (q.type === t) return; var old = q.type; q.type = t;
    if (t === 'mc') { if (!q.opts.length) q.opts = [opt(), opt(), opt(), opt()]; q.ans = old === 'mc' ? q.ans : []; if (old === 'ox') q.opts = [opt('O'), opt('X')]; }
    if (t === 'ox') q.ans = ['O'];
    if (t === 'short') q.ans = old === 'short' ? q.ans : [];
    if (t !== 'mc' && old === 'mc') q.ans = t === 'ox' ? ['O'] : [];
  }
  function splitAns(s) { return String(s || '').split('/').map(function (x) { return x.trim(); }).filter(Boolean); }

  /* ---------- 입력 이벤트 ---------- */
  sec.addEventListener('input', function (e) {
    var t = e.target, d = t.dataset;
    if (t.id === 'qzName') { Q.name = t.value; touch(); return; }
    if (!d.f) return; var q = Q.qs[+d.i]; if (!q) return;
    if (d.f === 'text' || d.f === 'psg') { var before = nBlank(q).length; q[d.f] = t.value; touch(); if (q.type === 'blank' && nBlank(q).length !== before) redrawKeep(); return; }
    if (d.f === 'area') q.area = t.value.slice(0, 10);
    if (d.f === 'script') q.script = t.value;
    if (d.f === 'hint') q.hint = t.checked;
    if (d.f === 'opt') q.opts[+d.j].text = t.value;
    if (d.f === 'sans') q.ans = splitAns(t.value);
    if (d.f === 'blank') q.blanks[+d.j] = splitAns(t.value);
    if (d.f === 'pt') { var pv = parseFloat(t.value); q.pt = isFinite(pv) && pv >= 0 ? Math.min(100, pv) : 1; touch(); return; }
    if (d.f === 'time') q.time = Math.max(0, Math.min(600, parseInt(t.value, 10) || 0));
    if (d.f === 'exp') q.exp = t.value;
    touch();
  });
  sec.addEventListener('change', function (e) {
    var t = e.target, d = t.dataset;
    if (d.type != null) { setType(Q.qs[+d.type], t.value); touch(); draw(); return; }
    if (d.f === 'ans') { var q = Q.qs[+d.i], j = +d.j; q.ans = q.ans.filter(function (x) { return x !== j; }); if (t.checked) q.ans.push(j); q.ans.sort(); touch(); draw(); return; }
    if (d.f === 'text' || d.f === 'opt' || d.f === 'sans' || d.f === 'blank' || d.f === 'psg') draw();
  });
  sec.addEventListener('mousedown', function (e) { if (e.target.closest && e.target.closest('[data-ins],[data-fmt]')) e.preventDefault(); }); /* 버튼을 눌러도 글자 칸 커서·선택이 유지되게 */
  sec.addEventListener('toggle', function (e) { if (e.target.classList && e.target.classList.contains('qzmoreb')) OPEN.more = e.target.open; }, true);
  sec.addEventListener('click', function (e) {
    var li = e.target.closest && e.target.closest('[data-sel]'); if (li && sec.contains(li) && !li.disabled) { if (Date.now() - NOCLICK < 300) return; SELI = +li.dataset.sel; draw(); if (window.innerWidth < 760) $('#qzList').scrollIntoView({ behavior: 'smooth' }); return; }
    var b = e.target.closest('button'); if (!b || !sec.contains(b)) return; var d = b.dataset;
    if (d.add) { Q.qs.splice(Q.qs.length ? SELI + 1 : 0, 0, newQ(d.add)); SELI = Q.qs.length > 1 ? SELI + 1 : 0; touch(); draw(); var ta = $('#qzList textarea'); if (ta) ta.focus(); return; }
    if (d.startx) { $('#qzTpl').click(); setTimeout(function () { tst('양식에 문제를 쓴 뒤 「파일 ▾ → 엑셀로 문제 올리기」를 누르세요'); }, 600); return; }
    if (d.settype) { setType(Q.qs[SELI], d.settype); touch(); draw(); return; }
    if (d.tog) { var tg = d.tog.split('.'), qt = Q.qs[+tg[0]], jt = +tg[1], ix = qt.ans.indexOf(jt); if (ix >= 0) qt.ans.splice(ix, 1); else qt.ans.push(jt); qt.ans.sort(); touch(); draw(); return; }
    if (d.close) { var cl = d.close.split('.'), qc = Q.qs[+cl[0]]; if (cl[1] === 'p') { if (qc.psg && !confirm('지문을 지울까요?')) return; qc.psg = ''; } else { if (qc.script && !confirm('듣기 대본을 지울까요?')) return; qc.script = ''; } delete OPEN[qc.id + cl[1]]; touch(); draw(); return; }
    if (d.mv != null) { var i = +d.mv, k = i + (+d.d), a = Q.qs; var x = a[i]; a[i] = a[k]; a[k] = x; SELI = k; touch(); draw(); return; }
    if (d.dup != null) { var c = JSON.parse(JSON.stringify(Q.qs[+d.dup])); c.id = uid(); Q.qs.splice(+d.dup + 1, 0, c); SELI = +d.dup + 1; touch(); draw(); return; }
    if (d.del != null) { if (!confirm((+d.del + 1) + '번 문제를 지울까요?')) return; Q.qs.splice(+d.del, 1); SELI = Math.max(0, +d.del - 1); touch(); draw(); return; }
    if (d.lv != null) { var qv = Q.qs[+d.lv]; qv.lv = qv.lv === +d.k ? 0 : +d.k; touch(); draw(); return; }
    if (d.open) { var op = d.open.split('.'); OPEN[Q.qs[+op[0]].id + op[1]] = 1; draw(); var ta2 = $('[data-f="' + (op[1] === 'p' ? 'psg' : 'script') + '"][data-i="' + op[0] + '"]', sec); if (ta2) ta2.focus(); return; }
    if (d.ins) {
      var f2 = LASTF; if (!f2 || !document.body.contains(f2) || !/^(text|psg)$/.test(f2.dataset.f)) return tst('먼저 문제나 지문 칸에서 빈칸을 넣을 곳을 눌러 주세요');
      var qi = Q.qs[+f2.dataset.i], a2 = f2.selectionStart, z2 = f2.selectionEnd, word = f2.value.slice(a2, z2).trim();
      var before = nBlank({ psg: f2.dataset.f === 'text' ? qi.psg : '', text: f2.value.slice(0, a2) }).length;
      f2.value = f2.value.slice(0, a2) + '(   )' + f2.value.slice(z2);
      qi[f2.dataset.f] = f2.value; /* 객관식 안의 빈칸(예: 아버지는 (   )처럼)도 있으니 형식은 바꾸지 않음 */
      if (word) { if (qi.type === 'blank') { qi.blanks.splice(before, 0, [word]); } else if (qi.type === 'short' && !qi.ans.length) qi.ans = [word]; }
      else if (qi.type === 'blank') qi.blanks.splice(before, 0, []);
      touch(); draw(); var f3 = $('[data-f="' + f2.dataset.f + '"][data-i="' + f2.dataset.i + '"]', sec); if (f3) { f3.focus(); f3.setSelectionRange(a2 + 5, a2 + 5); }
      return;
    }
    if (d.fmt) { var f = LASTF; if (!f || !document.body.contains(f)) return tst('먼저 글자를 마우스로 골라 주세요'); var a = f.selectionStart, z = f.selectionEnd; if (a === z) return tst('먼저 굵게·밑줄 할 글자를 마우스로 골라 주세요'); f.value = f.value.slice(0, a) + '<' + d.fmt + '>' + f.value.slice(a, z) + '</' + d.fmt + '>' + f.value.slice(z); f.dispatchEvent(new Event('input', { bubbles: true })); f.focus(); return; }
    if (d.ox != null) { Q.qs[+d.ox].ans = [d.v]; touch(); draw(); return; }
    if (d.optadd != null) { var qq = Q.qs[+d.optadd]; if (qq.opts.length < 5) qq.opts.push(opt()); touch(); draw(); return; }
    if (d.optdel) { var p = d.optdel.split('.'), q2 = Q.qs[+p[0]], j2 = +p[1]; q2.opts.splice(j2, 1); q2.ans = q2.ans.filter(function (x) { return x !== j2; }).map(function (x) { return x > j2 ? x - 1 : x; }); touch(); draw(); return; }
    if (d.att) { var pp = d.p.split('.'); attach(d.att).then(function (m) { if (!m) return; var q3 = Q.qs[+pp[0]]; if (pp[1] === 'q') q3.media = m; else q3.opts[+pp[1]].media = m; touch(); draw(); }); return; }
    if (d.rm) { var r = d.rm.split('.'), q4 = Q.qs[+r[0]]; if (r[1] === 'q') q4.media = null; else q4.opts[+r[1]].media = null; touch(); draw(); return; }
  });

  /* ---------- 새 퀴즈 · 보관함 · 내보내기 ---------- */
  function flush() { clearTimeout(saveT); if (dirty) autoSave(); }
  $('#qzNew').onclick = function () { flush(); Q = blankQuiz(); SELI = 0; dirty = false; draw(); $('#qzName').focus(); };
  $('#qzLib').onclick = function () {
    flush();
    listQ().then(function (L) {
      var w = document.createElement('div'); w.className = 'qzlib';
      w.innerHTML = '<div class="qzlibb"><div class="qzlibh">보관함 <small style="font-weight:500;color:#888">이 브라우저에 저장된 퀴즈</small><button type="button" class="btn" data-x="1">닫기</button></div><div class="qzlibl">' +
        (L.length ? L.map(function (q) { return '<div class="qzli"><b data-open="' + q.id + '">' + esc(q.name || '이름 없는 퀴즈') + '</b><small>' + q.qs.length + '문제 · ' + new Date(q.at).toLocaleDateString('ko-KR') + '</small><button type="button" data-copy="' + q.id + '">복사</button><button type="button" data-rmq="' + q.id + '">삭제</button></div>'; }).join('') : '<p class="qzhint" style="padding:16px">아직 저장된 퀴즈가 없습니다. 문제를 만들면 자동으로 저장됩니다.</p>') + '</div></div>';
      w.onclick = function (e) {
        var t = e.target, d = t.dataset || {};
        if (t === w || d.x) return w.remove();
        var get = function (id) { return L.filter(function (q) { return q.id === id; })[0]; };
        if (d.open) { Q = get(d.open); dirty = false; draw(); w.remove(); tst('「' + (Q.name || '퀴즈') + '」 열었습니다'); }
        if (d.copy) { var c = JSON.parse(JSON.stringify(get(d.copy))); c.id = uid(); c.name = (c.name || '퀴즈') + ' (복사본)'; putQ(c).then(function () { w.remove(); $('#qzLib').click(); }); }
        if (d.rmq && confirm('「' + (get(d.rmq).name || '퀴즈') + '」를 지울까요? 되살릴 수 없습니다.')) delQ(d.rmq).then(function () { if (Q.id === d.rmq) { Q = blankQuiz(); draw(); } w.remove(); $('#qzLib').click(); });
      };
      document.body.appendChild(w);
    }).catch(function () { tst('보관함을 열지 못했습니다'); });
  };
  function fname(s) { return String(s || '퀴즈').replace(/[\\/:*?"<>|]/g, '_').slice(0, 50); }
  function download(blob, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
  $('#qzExp').onclick = function () { if (!Q.qs.length) return tst('내보낼 문제가 없습니다'); download(new Blob([JSON.stringify({ app: 'sseuk-quiz', v: 1, quiz: Q })], { type: 'application/json' }), fname(Q.name) + '.quiz'); };
  $('#qzImp').onclick = function () { $('#qzImpF').click(); };
  $('#qzImpF').onchange = function () {
    var f = this.files[0]; this.value = ''; if (!f) return;
    f.text().then(function (t) { var d = JSON.parse(t), q = d.quiz || d; if (!q.qs) throw 0; flush(); q.id = uid(); Q = q; touch(); draw(); tst('「' + (q.name || '퀴즈') + '」 불러왔습니다 · ' + q.qs.length + '문제'); }).catch(function () { tst('퀴즈 파일(.quiz)이 아닙니다'); });
  };

  /* ---------- 엑셀 양식 ---------- */
  var HEAD = ['번호', '영역', '난이도(1~5)', '형식', '문제', '지문', '보기1', '보기2', '보기3', '보기4', '보기5', '정답', '배점', '글자수힌트', '듣기대본', '제한시간(초)', '해설'];
  function xlsx() { return window.XLSX ? Promise.resolve(window.XLSX) : loadScript((window.CVL || {}).xlsx || 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js').then(function () { return window.XLSX; }); }
  function tplRows() {
      var rows = [HEAD,
        [1, '어휘', 3, '객관식', '다음 그림을 보고 알맞은 것을 고르십시오.', '', '따뜻한 봄', '더운 여름', '시원한 가을', '추운 겨울', '', 2, '', '', '', '', '그림은 올린 뒤 「+ 그림」으로'],
        [2, '어휘', 3, '주관식', '다음 표지판을 보고 무엇을 의미하는지 쓰십시오.', '', '', '', '', '', '', '금연 / 담배를 피우면 안 됩니다 / 담배를 피우지 마세요', '', '', '', '', ''],
        [3, '회화', 2, '빈칸', '다음 알맞은 말을 넣어 대화를 완성하십시오.', 'A: 한국(  ) 일본(  ) 얼마나 걸려요?\nB: 두 시간(  ) 걸려요.', '', '', '', '', '', '에서 ; 까지 ; 쯤', '', '', '', '', ''],
        [4, '문법', 2, '객관식', '다음 두 문장을 한 문장으로 만들었습니다. <u>틀린 것</u>을 고르십시오.', '[책을 읽습니다. 커피를 마십니다.]', '책을 <b>읽고</b> 커피를 마십니다.', '책을 <b>읽지만</b> 커피를 마십니다.', '책을 <b>읽고 나서</b> 커피를 마십니다.', '책을 <b>읽으면서</b> 커피를 마십니다.', '', 2, '', '', '', '', ''],
        [5, '발음', 1, '객관식', '다음을 듣고 <u>틀린 발음</u>이 있는 문장을 고르십시오.', '', '내일 늦<u>지</u> 마세요.', '한<u>국</u>말을 배우려고 한국에 왔어요.', '이가 아파서 치<u>과</u>에 갔다왔어요.', '수업이 몇 시에 <u>끝</u>나요?', '', 3, '', '', '이가 아파서 치카에 갔다 왔어요. (틀리게 읽어 줌)', '', ''],
        [6, '문화', 3, '주관식', '언제 이 선물을 합니까? 세 글자로 말하십시오.', '휴지를 사 갑니다. 세제를 사 갑니다.\n"부자 되세요."', '', '', '', '', '', '집들이', '', 'O', '', '', ''],
        [7, '읽기', 4, '객관식', '다음을 순서대로 맞게 배열한 것을 고르십시오.', '㈎ 단오는 예로부터 설, 추석과 함께 가장 큰 명절 중 하나였다\n㈏ 남자들은 씨름을 하였고 여자들은 그네 타기를 즐겼다\n㈐ 이날 사람들은 씨름과 그네 타기 등 다양한 놀이를 하며 하루를 보냈다\n㈑ 이 외에도 부채를 선물하는 풍습도 있었다', '㈎-㈐-㈏-㈑', '㈎-㈏-㈐-㈑', '㈐-㈑-㈏-㈎', '㈐-㈎-㈏-㈑', '', 1, 2, '', '', 60, ''],
        [8, '상식', 1, 'OX', '한국의 설날은 음력 1월 1일이다.', '', '', '', '', '', '', 'O', '', '', '', '', '']];
      rows = rows.map(function (r) { return r.map(function (v) { return typeof v === 'string' ? v.replace(/\\n/g, '\n') : v; }); });
    return rows;
  }
  function tplGuide() { return [
        ['쓱툴 퀴즈 양식 쓰는 법'], [''],
        ['1. 「문제」 시트의 예시 줄(2~9행)을 지우고, 한 줄에 문제 하나씩 씁니다. 1행 머리글은 지우거나 바꾸지 마세요.'],
        ['2. 형식: 객관식 / OX / 주관식 / 빈칸 중 하나'],
        ['3. 문제: 「다음 그림을 보고 알맞은 것을 고르십시오.」 같은 발문. 지문: 대화문·글·안내 멘트처럼 회색 상자에 따로 보일 내용 (없으면 비움). 칸 안 줄바꿈은 Alt+Enter'],
        ['4. 객관식: 보기1~보기5에 보기를 쓰고(2~5개), 정답에 보기 번호. 정답이 여러 개면 1,3 처럼 쉼표로. 순서 배열·밑줄 친 것 고르기도 객관식으로 씁니다.'],
        ['5. OX: 정답에 O 또는 X'],
        ['6. 주관식: 정답에 답을 씁니다. 인정할 답이 여러 개면 / 로 나눕니다. (예: 금연 / 담배를 피우지 마세요) 띄어쓰기는 달라도 정답으로 칩니다.'],
        ['7. 빈칸: 문제나 지문의 빈칸 자리에 ( ) 또는 ___ 를 씁니다. 정답은 빈칸 순서(지문 → 문제)대로 ; 로 나눕니다. (예: 에서 ; 까지 ; 쯤)'],
        ['8. 강조: 밑줄은 <u>글자</u>, 굵게는 <b>글자</b> 로 감쌉니다. (예: <u>틀린 것</u>을 고르십시오.) 쓱툴 화면에서는 글자를 고르고 「밑줄」「굵게」 버튼을 눌러도 됩니다.'],
        ['9. 영역: 어휘·문법·발음·듣기·읽기·회화·문화 등 자유롭게. 난이도: 1~5 (별 개수). 글자수힌트: O 를 쓰면 정답 글자 수만큼 ○○○ 를 보여 줍니다.'],
        ['10. 듣기대본: 진행자가 읽어 줄 내용. 화면에는 정답 공개 때 보입니다. 소리 파일이 있으면 올린 뒤 「+ 소리」로 붙이세요.'],
        ['10-1. 배점: 비우면 1점. 문제마다 점수를 다르게 줄 때만 씁니다 (예: 어려운 문제 2). 순위는 배점을 더한 점수로 정합니다.'],
        ['11. 제한시간(초): 필요한 문제만 씁니다 (예: 30). 비우면 시간 제한 없이 진행자가 「정답 공개」를 누를 때까지 기다립니다.'],
        ['12. 그림·소리는 엑셀에 넣지 않습니다. 양식을 올린 뒤 쓱툴 화면에서 문제마다 「+ 그림」「+ 소리」로 붙이세요.'],
        ['13. 다 썼으면 저장하고 쓱툴 퀴즈 화면에서 「② 채운 양식 올리기」를 누르세요.']]; }
  function tplPlain() {
    xlsx().then(function (X) {
      var rows = tplRows();
      var ws = X.utils.aoa_to_sheet(rows); ws['!cols'] = [{ wch: 5 }, { wch: 7 }, { wch: 9 }, { wch: 8 }, { wch: 40 }, { wch: 36 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 10 }, { wch: 16 }, { wch: 6 }, { wch: 9 }, { wch: 26 }, { wch: 10 }, { wch: 24 }];
      var guide = X.utils.aoa_to_sheet([
        ['쓱툴 퀴즈 양식 쓰는 법'], [''],
        ['1. 「문제」 시트의 예시 줄(2~9행)을 지우고, 한 줄에 문제 하나씩 씁니다. 1행 머리글은 지우거나 바꾸지 마세요.'],
        ['2. 형식: 객관식 / OX / 주관식 / 빈칸 중 하나'],
        ['3. 문제: 「다음 그림을 보고 알맞은 것을 고르십시오.」 같은 발문. 지문: 대화문·글·안내 멘트처럼 회색 상자에 따로 보일 내용 (없으면 비움). 칸 안 줄바꿈은 Alt+Enter'],
        ['4. 객관식: 보기1~보기5에 보기를 쓰고(2~5개), 정답에 보기 번호. 정답이 여러 개면 1,3 처럼 쉼표로. 순서 배열·밑줄 친 것 고르기도 객관식으로 씁니다.'],
        ['5. OX: 정답에 O 또는 X'],
        ['6. 주관식: 정답에 답을 씁니다. 인정할 답이 여러 개면 / 로 나눕니다. (예: 금연 / 담배를 피우지 마세요) 띄어쓰기는 달라도 정답으로 칩니다.'],
        ['7. 빈칸: 문제나 지문의 빈칸 자리에 ( ) 또는 ___ 를 씁니다. 정답은 빈칸 순서(지문 → 문제)대로 ; 로 나눕니다. (예: 에서 ; 까지 ; 쯤)'],
        ['8. 강조: 밑줄은 <u>글자</u>, 굵게는 <b>글자</b> 로 감쌉니다. (예: <u>틀린 것</u>을 고르십시오.) 쓱툴 화면에서는 글자를 고르고 「밑줄」「굵게」 버튼을 눌러도 됩니다.'],
        ['9. 영역: 어휘·문법·발음·듣기·읽기·회화·문화 등 자유롭게. 난이도: 1~5 (별 개수). 글자수힌트: O 를 쓰면 정답 글자 수만큼 ○○○ 를 보여 줍니다.'],
        ['10. 듣기대본: 진행자가 읽어 줄 내용. 화면에는 정답 공개 때 보입니다. 소리 파일이 있으면 올린 뒤 「+ 소리」로 붙이세요.'],
        ['10-1. 배점: 비우면 1점. 문제마다 점수를 다르게 줄 때만 씁니다 (예: 어려운 문제 2). 순위는 배점을 더한 점수로 정합니다.'],
        ['11. 제한시간(초): 필요한 문제만 씁니다 (예: 30). 비우면 시간 제한 없이 진행자가 「정답 공개」를 누를 때까지 기다립니다.'],
        ['12. 그림·소리는 엑셀에 넣지 않습니다. 양식을 올린 뒤 쓱툴 화면에서 문제마다 「+ 그림」「+ 소리」로 붙이세요.'],
        ['13. 다 썼으면 저장하고 쓱툴 퀴즈 화면에서 「② 채운 양식 올리기」를 누르세요.']]);
      guide['!cols'] = [{ wch: 110 }];
      var wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, '문제'); X.utils.book_append_sheet(wb, guide, '쓰는 법');
      X.writeFile(wb, '쓱툴_퀴즈_양식.xlsx');
    }).catch(function () { tst('양식을 만들지 못했습니다. 인터넷 연결을 확인해 주세요'); });
  };

  /* 엑셀 양식: 형식·영역·난이도 등은 드롭다운, 칸마다 입력 안내, 첫 줄 고정 */
  function exceljs() { return window.ExcelJS ? Promise.resolve(window.ExcelJS) : loadScript('https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js').then(function () { return window.ExcelJS; }); }
  $('#qzTpl').onclick = function () {
    exceljs().then(function (E) {
      var wb = new E.Workbook(), rows = tplRows(), N = 300;
      var ws = wb.addWorksheet('문제', { views: [{ state: 'frozen', ySplit: 1, xSplit: 5 }] });
      var W = [6, 9, 11, 10, 42, 36, 16, 16, 16, 16, 12, 18, 8, 11, 28, 12, 24];
      ws.columns = HEAD.map(function (h, i) { return { header: h, width: W[i] || 12 }; });
      var REQ = { '형식': 1, '문제': 1, '정답': 1 };
      var head = ws.getRow(1); head.height = 30;
      head.eachCell(function (c) { var req = REQ[c.value]; c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: req ? 'FF0047FF' : 'FF333333' } }; c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }; });
      rows.slice(1).forEach(function (r) { var row = ws.addRow(r); row.eachCell({ includeEmpty: true }, function (c) { c.alignment = { vertical: 'top', wrapText: true }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF8E1' } }; }); });
      var col = function (name) { return String.fromCharCode(65 + HEAD.indexOf(name)); };
      var dv = function (name, rule) { var L = col(name); for (var r = 2; r <= N + 1; r++) ws.getCell(L + r).dataValidation = rule; };
      var list = function (arr, strict, title, msg) { return { type: 'list', allowBlank: true, formulae: ['"' + arr.join(',') + '"'], showErrorMessage: !!strict, errorTitle: '목록에서 골라 주세요', error: '드롭다운에서 골라 주세요', showInputMessage: !!msg, promptTitle: title || '', prompt: msg || '' }; };
      dv('형식', list(['객관식', 'OX', '주관식', '빈칸'], true, '형식', '목록에서 고르세요'));
      dv('영역', list(AREAS, false, '영역', '목록에서 고르거나 직접 써도 됩니다'));
      dv('난이도(1~5)', list(['1', '2', '3', '4', '5'], true, '난이도', '별 개수 (비워도 됨)'));
      dv('글자수힌트', list(['O'], true, '글자 수 힌트', 'O 를 고르면 주관식 정답 글자 수만큼 ○○○ 표시'));
      dv('배점', { type: 'decimal', operator: 'between', formulae: [0, 100], allowBlank: true, showErrorMessage: true, error: '0~100 사이 숫자', showInputMessage: true, promptTitle: '배점', prompt: '비우면 1점' });
      dv('제한시간(초)', { type: 'whole', operator: 'between', formulae: [0, 600], allowBlank: true, showErrorMessage: true, error: '0~600 사이 숫자(초)', showInputMessage: true, promptTitle: '제한 시간', prompt: '필요한 문제만 (예: 30). 비우면 제한 없음' });
      dv('정답', { type: 'any', showInputMessage: true, promptTitle: '정답 쓰는 법', prompt: '객관식: 보기 번호 (여러 개면 1,3)\nOX: O 또는 X\n주관식: 정답 (여러 개 인정은 / 로)\n빈칸: 순서대로 ; 로 (예: 에서 ; 까지)' });
      dv('문제', { type: 'any', showInputMessage: true, promptTitle: '문제', prompt: '발문. 밑줄 <u>글자</u> · 굵게 <b>글자</b> · 빈칸 ( )\n줄바꿈: Alt+Enter' });
      dv('지문', { type: 'any', showInputMessage: true, promptTitle: '지문 (선택)', prompt: '대화문·읽기 글 등 회색 상자에 따로 보일 내용' });
      ['보기1', '보기2', '보기3', '보기4', '보기5'].forEach(function (k) { dv(k, { type: 'any', showInputMessage: true, promptTitle: k, prompt: '객관식만 · 2~5개' }); });
      dv('듣기대본', { type: 'any', showInputMessage: true, promptTitle: '듣기 대본 (선택)', prompt: '진행자가 읽어 줄 내용 · 정답 공개 때 화면에 보임' });
      ws.autoFilter = { from: 'A1', to: col('해설') + '1' };
      /* 쓰는 법 시트 */
      var g = wb.addWorksheet('쓰는 법'); g.getColumn(1).width = 120;
      tplGuide().forEach(function (r, i) { var row = g.addRow(r); row.getCell(1).alignment = { wrapText: true, vertical: 'top' }; if (i === 0) { row.getCell(1).font = { bold: true, size: 15 }; row.height = 26; } });
      g.addRow(['']); var tip = g.addRow(['· 노란색 줄은 예시입니다. 지우거나 고쳐 쓰세요. 파란 머리글(형식·문제·정답)은 꼭 써야 하는 칸입니다.']); tip.getCell(1).font = { bold: true, color: { argb: 'FF0047FF' } };
      g.addRow(['· 칸을 누르면 쓰는 법이 작은 상자로 뜨고, 형식·영역·난이도는 칸 오른쪽 ▼ 를 눌러 고릅니다.']);
      return wb.xlsx.writeBuffer();
    }).then(function (buf) { download(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), '쓱툴_퀴즈_양식.xlsx'); })
      .catch(function (e) { try { console.error('양식 만들기', e); } catch (x) {} tplPlain(); }); /* ExcelJS를 못 불러오면 예전(드롭다운 없는) 양식으로 */
  };
  $('#qzUp').onclick = function () { $('#qzUpF').click(); };
  $('#qzUpF').onchange = function () {
    var f = this.files[0]; this.value = ''; if (!f) return;
    Promise.all([xlsx(), f.arrayBuffer()]).then(function (r) {
      var X = r[0], wb = X.read(r[1], { type: 'array' }), sh = wb.Sheets['문제'] || wb.Sheets[wb.SheetNames[0]];
      var rows = X.utils.sheet_to_json(sh, { header: 1, defval: '', raw: false });
      var hi = rows.findIndex(function (row) { return row.some(function (c) { return String(c).trim() === '문제'; }); });
      if (hi < 0) throw new Error('「문제」 머리글을 찾지 못했습니다');
      var H = rows[hi].map(function (c) { return String(c).replace(/\s/g, ''); }), col = function (n) { return H.indexOf(n); };
      var C = { type: col('형식'), text: col('문제'), psg: col('지문'), area: col('영역'), lv: H.findIndex(function (h) { return /^난이도/.test(h); }), hint: col('글자수힌트'), pt: col('배점'), script: col('듣기대본'), ans: col('정답'), time: H.findIndex(function (h) { return /^제한시간/.test(h); }), exp: col('해설'), o: [1, 2, 3, 4, 5].map(function (k) { return col('보기' + k); }) };
      var out = [], warn = [];
      rows.slice(hi + 1).forEach(function (row, ri) {
        var g = function (c) { return c < 0 ? '' : String(row[c] == null ? '' : row[c]).trim(); };
        var text = g(C.text); if (!text) return;
        var tname = g(C.type).replace(/\s/g, '').toLowerCase(), type = TYPE_IN[tname] || TYPE_IN[g(C.type)] || 'mc';
        var q = newQ(type); q.text = text; q.exp = g(C.exp); q.psg = g(C.psg); q.area = g(C.area).slice(0, 10); q.script = g(C.script);
        var lv = g(C.lv); q.lv = Math.min(5, (lv.match(/★/g) || []).length || parseInt(lv, 10) || 0); q.hint = /^(o|y|예|있|1|true)/i.test(g(C.hint)); var ptv = parseFloat(g(C.pt)); q.pt = isFinite(ptv) && ptv >= 0 ? Math.min(100, ptv) : 1;
        var tm = g(C.time); q.time = tm === '' ? 0 : Math.max(0, Math.min(600, parseInt(tm, 10) || 0));
        var a = g(C.ans);
        if (type === 'mc') { q.opts = C.o.map(g).filter(function (v, k, arr) { return v || arr.slice(k + 1).some(Boolean); }).map(function (v) { return opt(v); }); while (q.opts.length < 2) q.opts.push(opt()); q.ans = a.split(/[,，\s]+/).map(function (x) { return parseInt(x, 10) - 1; }).filter(function (x) { return x >= 0 && x < q.opts.length; }); }
        if (type === 'ox') q.ans = [/^x|^×|^틀/i.test(a) ? 'X' : 'O'];
        if (type === 'short') q.ans = splitAns(a);
        if (type === 'blank') q.blanks = a.split(/[;；]/).map(splitAns);
        if (problems(q).length) warn.push(hi + ri + 2);
        out.push(q);
      });
      if (!out.length) throw new Error('문제가 한 줄도 없습니다');
      var go = function (mode) { flush(); if (mode === 'new') { Q = blankQuiz(); Q.name = f.name.replace(/\.(xlsx|xls|csv)$/i, '').replace(/^쓱툴_퀴즈_양식$/, ''); } Q.qs = Q.qs.concat(out); touch(); draw(); tst(out.length + '문제를 만들었습니다' + (warn.length ? ' · 확인이 필요한 줄: ' + warn.slice(0, 8).join(', ') + '행 (빨간 테두리)' : ' · 그림·소리는 문제마다 「+ 그림」「+ 소리」로 붙이세요')); };
      if (Q.qs.length) { var c = confirm('지금 퀴즈에 문제 ' + out.length + '개를 덧붙일까요?\n\n[확인] 지금 퀴즈 뒤에 덧붙이기\n[취소] 새 퀴즈로 만들기'); go(c ? 'add' : 'new'); } else go('new');
    }).catch(function (e) { tst('양식을 읽지 못했습니다' + (e && e.message ? ': ' + e.message : '') + ' · 「① 엑셀 양식 받기」로 받은 파일에 써 주세요'); });
  };

  /* ---------- 퀴즈 설정 (안내 문구·동의·섞기·부정행위 방지) ---------- */
  var AGREE0 = '위 안내를 확인했고 동의합니다';
  $('#qzSet').onclick = function () {
    var w = document.createElement('div'); w.className = 'qzlib';
    w.innerHTML = '<div class="qzsetb" style="max-width:560px"><h3>퀴즈 설정</h3>' +
      '<div class="qzsg"><b>시작 전 안내</b><textarea id="qsIntro" rows="5" placeholder="예: 퀴즈 규칙&#10;1. 휴대폰 검색·번역기·AI 사용 금지&#10;2. 다른 사람과 답을 나누지 않기&#10;3. 제출하면 고칠 수 없어요">' + esc(Q.intro || '') + '</textarea>' +
      '<label class="qzck"><input type="checkbox" id="qsAg"' + (Q.agreeOn ? ' checked' : '') + '> 동의해야 시작할 수 있게</label><input type="text" id="qsAgT" value="' + esc(Q.agreeText || AGREE0) + '" maxlength="80" placeholder="' + AGREE0 + '"' + (Q.agreeOn ? '' : ' disabled') + '><small>참여자 휴대폰에 안내가 먼저 뜨고, 체크해야 문제로 넘어가요. 진행 화면 대기실에도 안내가 보여요.</small></div>' +
      '<div class="qzsg"><b>순서 섞기</b><label class="qzck"><input type="checkbox" id="qsSQ"' + (Q.shuffleQ ? ' checked' : '') + '> 문제 순서 섞기</label><label class="qzck"><input type="checkbox" id="qsSO"' + (Q.shuffle ? ' checked' : '') + '> 객관식 보기 순서 섞기</label><small>문제지 방식은 사람마다 다르게 섞여 옆 사람과 번호로 답을 맞추기 어려워요. 화면·실시간 퀴즈는 시작할 때 한 번 섞어요.</small></div>' +
      '<div class="qzsg"><b>부정행위 방지 (QR 퀴즈)</b><label class="qzck"><input type="checkbox" id="qsAnti"' + (Q.anti ? ' checked' : '') + '> 켜기</label><small>· 푸는 중에 다른 앱·탭으로 나가면 횟수를 기록해 진행 화면 이름 옆에 ⚠로 보여요<br>· 문제지 방식: <b>문제별 풀이 시간·이탈</b>을 기록해 의심 문제를 찾아 줘요 (결과 화면 「이탈·의심 기록 보기」, 엑셀 「시간·이탈」 시트)<br>· 참여자에게 기록된다는 안내가 먼저 떠서 미리 막는 효과도 있어요<br>· 문제 글 복사·길게 눌러 선택하기, 답 칸에 붙여넣기를 막아요<br>· 문제 위에 참여자 이름을 옅게 겹쳐 캡처를 해도 누구 것인지 보여요</small></div>' +
      '<div class="row"><button class="btn" type="button" data-x="1">닫기</button><button class="btn pri" type="button" data-ok="1">저장</button></div></div>';
    w.addEventListener('change', function (e) { if (e.target.id === 'qsAg') $('#qsAgT', w).disabled = !e.target.checked; });
    w.onclick = function (e) { var d = e.target.dataset || {}; if (e.target === w || d.x) return w.remove(); if (d.ok) { Q.intro = $('#qsIntro', w).value.trim().slice(0, 3000); Q.agreeOn = $('#qsAg', w).checked; Q.agreeText = $('#qsAgT', w).value.trim() || AGREE0; Q.shuffleQ = $('#qsSQ', w).checked; Q.shuffle = $('#qsSO', w).checked; Q.anti = $('#qsAnti', w).checked; touch(); draw(); w.remove(); tst('설정을 저장했습니다'); } };
    document.body.appendChild(w); $('#qsIntro', w).focus();
  };

  /* ---------- 객관식 보기 섞기 ----------
     화면 퀴즈·실시간: 시작할 때 한 번 섞어 큰 화면과 휴대폰이 같은 순서
     문제지 방식: 휴대폰마다 따로 섞음 (답은 원래 번호로 보내므로 채점·통계는 그대로) */
  function shuffled(arr) { var a = arr.slice(); for (var k = a.length - 1; k > 0; k--) { var r = Math.floor(Math.random() * (k + 1)), t = a[k]; a[k] = a[r]; a[r] = t; } return a; }
  function sessionQuiz() {
    if (!Q.shuffle && !Q.shuffleQ) return Q;
    var c = JSON.parse(JSON.stringify(Q));
    if (Q.shuffleQ) c.qs = shuffled(c.qs);
    c.qs.forEach(function (q) { if (!Q.shuffle || q.type !== 'mc' || q.opts.length < 3) return; var perm = shuffled(q.opts.map(function (o, k) { return k; })); q.opts = perm.map(function (k) { return q.opts[k]; }); q.ans = q.ans.map(function (a) { return perm.indexOf(a); }).sort(); });
    return c;
  }
  var ORIG = null; /* 진행하는 동안 Q 를 섞은 복사본으로 바꿔 두고, 끝나면 되돌림 */
  function swapIn(useShuffle) { ORIG = Q; if (useShuffle) Q = sessionQuiz(); }
  function swapOut() { if (ORIG) { Q = ORIG; ORIG = null; } }

  /* ---------- 화면 퀴즈 진행 ---------- */
  var P = null;
  function mediaPlay(m, big) { if (!m) return ''; return m.k === 'img' ? '<img src="' + m.d + '" alt="">' : '<audio src="' + m.d + '" controls' + (big ? ' data-auto="1"' : '') + '></audio>'; }
  function blanks(s, c) { return fmt(s).replace(BL, function () { c.n++; return '<span class="bl">&nbsp;' + (c.num ? c.n : '&nbsp;&nbsp;') + '&nbsp;</span>'; }); } /* 번호는 빈칸이 2개 이상인 빈칸 문제에서만 */
  function qText(q) { return blanks(q.text, { n: nBlank({ psg: q.psg, text: '' }).length, num: q.type === 'blank' && nBlank(q).length > 1 }); }
  function stage(q, live) {
    var h = '', c = { n: 0, num: q.type === 'blank' && nBlank(q).length > 1 };
    if (q.area || q.lv) h += '<div class="qzpmeta">' + (q.area ? '<span>' + esc(q.area) + '</span>' : '') + (q.lv ? '<i>' + '★'.repeat(q.lv) + '</i>' : '') + '</div>';
    var psg = q.psg ? '<div class="qzpg">' + blanks(q.psg, c) + '</div>' : '';
    h += '<div class="qzpq">' + blanks(q.text, c) + '</div>' + psg;
    if (q.type === 'short' && q.hint && q.ans[0]) h += '<div class="qzphint">' + '○'.repeat(Math.min(12, plain(q.ans[0]).replace(/\s/g, '').length)) + '</div>';
    var side = q.media && q.media.k === 'img' && q.type === 'mc';
    var med = q.media ? '<div class="qzpm' + (q.media.k === 'img' ? ' im' : '') + '">' + mediaPlay(q.media, true) + '</div>' : '';
    var opts = '';
    if (q.type === 'mc') { var n = q.opts.length; opts = '<div class="qzpo ' + (side ? 'col' : n === 3 ? 'n3' : n === 5 ? 'n5' : '') + '">' + q.opts.map(function (o, j) { return '<div class="qzpi' + (q.ans.indexOf(j) >= 0 ? ' ok' : '') + '" style="background:' + OPC[j] + '"><span class="k">' + MARK[j] + '</span><span class="c">' + (o.text ? '<span>' + fmt(o.text) + '</span>' : '') + mediaPlay(o.media) + '</span>' + (live ? '<span class="cn" data-cn="' + j + '"></span>' : '') + '</div>'; }).join('') + '</div>'; }
    if (q.type === 'ox') opts = '<div class="qzpox">' + ['O', 'X'].map(function (v, j) { return '<div class="' + (q.ans[0] === v ? 'ok' : '') + '" style="background:' + OXC[j] + ';flex-direction:column"><span>' + v + '</span>' + (live ? '<span class="cn" data-cn="' + v + '" style="font-size:.18em;opacity:0"></span>' : '') + '</div>'; }).join('') + '</div>';
    h += side ? '<div class="qzside">' + med + opts + '</div>' : med + opts;
    if (q.type !== 'mc' && q.type !== 'ox') h += '<div class="qzpa">' + esc(ansText(q)) + '</div>';
    if (live) h += '<div class="qzpa" id="qzlRate" style="font-size:clamp(16px,2vw,28px);color:#fff"></div>';
    if (q.script) h += '<div class="qzpe qzscr"><b>듣기 대본</b> ' + fmt(q.script) + '</div>';
    if (q.exp) h += '<div class="qzpe">' + fmt(q.exp) + '</div>';
    return h;
  }
  function ansText(q) {
    if (q.type === 'mc') return '정답: ' + q.ans.map(function (j) { return (j + 1) + '번' + (q.opts[j] && q.opts[j].text ? ' ' + plain(q.opts[j].text) : ''); }).join(', ');
    if (q.type === 'ox') return '정답: ' + q.ans[0];
    if (q.type === 'short') return '정답: ' + q.ans.join(' / ');
    if (q.type === 'blank') { var nb = nBlank(q).length; return nb > 1 ? q.blanks.slice(0, nb).map(function (b, i) { return (i + 1) + ': ' + b.join(' / '); }).join('   ') : '정답: ' + (q.blanks[0] || []).join(' / '); }
    return '';
  }
  function show() {
    var w = P.el, i = P.i, q = Q.qs[i];
    clearInterval(P.tm); w.classList.remove('rev'); P.rev = false;
    $('.qzpn', w).textContent = (i + 1) + ' / ' + Q.qs.length + ' · ' + TYPES[q.type];
    var body = stage(q, false);
    $('.qzpb', w).innerHTML = body; $('.qzpb', w).classList.toggle('hasimg', !!(q.media && q.media.k === 'img'));
    $('#qzpPrev').disabled = i === 0; $('#qzpNext').textContent = '정답 공개'; $('#qzpNext').classList.add('pri');
    var au = $('audio[data-auto]', w); if (au) { try { au.play().catch(function () {}); } catch (e) {} }
    var bar = $('.qztm', w), fill = $('.qztm i', w);
    if (q.time > 0) { bar.style.visibility = ''; var end = Date.now() + q.time * 1000; var tick = function () { var left = Math.max(0, end - Date.now()); fill.style.width = (left / (q.time * 1000) * 100) + '%'; bar.classList.toggle('low', left < 5000); $('.qzps', w).textContent = Math.ceil(left / 1000) + '초'; if (!left) { clearInterval(P.tm); beep(); } }; tick(); P.tm = setInterval(tick, 250); }
    else { bar.style.visibility = 'hidden'; $('.qzps', w).textContent = ''; }
  }
  function beep() { try { var c = new (window.AudioContext || window.webkitAudioContext)(), o = c.createOscillator(), g = c.createGain(); o.connect(g); g.connect(c.destination); o.frequency.value = 880; g.gain.setValueAtTime(.2, c.currentTime); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + .6); o.start(); o.stop(c.currentTime + .6); } catch (e) {} }
  function reveal() { clearInterval(P.tm); P.rev = true; P.el.classList.add('rev'); $('.qzps', P.el).textContent = ''; $('#qzpNext').textContent = P.i < Q.qs.length - 1 ? '다음 문제 →' : '끝내기'; }
  function next() {
    if (!P.rev) return reveal();
    $$('audio', P.el).forEach(function (a) { a.pause(); });
    if (P.i < Q.qs.length - 1) { P.i++; show(); } else end();
  }
  function end() { clearInterval(P.tm); $('.qzpb', P.el).classList.remove('hasimg'); $('.qzpb', P.el).innerHTML = '<div class="qzpend">수고하셨습니다!</div><div class="qzpe" style="opacity:1">' + esc(Q.name || '퀴즈') + ' · ' + Q.qs.length + '문제</div>'; $('#qzpNext').textContent = '처음부터'; P.rev = 'end'; $('.qztm', P.el).style.visibility = 'hidden'; $('.qzps', P.el).textContent = ''; }
  document.addEventListener('click', function (e) { var im = e.target; if (!im || im.tagName !== 'IMG' || !im.closest('.qzpm,.qzpi') || !im.closest('.qzp')) return; var z = document.createElement('div'); z.className = 'qzzoom'; z.innerHTML = '<img src="' + im.src + '" alt="">'; z.onclick = function () { z.remove(); }; (document.fullscreenElement || document.body).appendChild(z); });
  function close() { if (!P) return; clearInterval(P.tm); $$('audio', P.el).forEach(function (a) { a.pause(); }); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} P.el.remove(); document.removeEventListener('keydown', P.key); P = null; swapOut(); }
  $('#qzPlay').onclick = function () {
    if (!Q.qs.length) return tst('먼저 문제를 만들어 주세요');
    var bad = Q.qs.map(function (q, i) { return problems(q).length ? i + 1 : 0; }).filter(Boolean);
    if (bad.length && !confirm('확인이 필요한 문제가 있습니다: ' + bad.join(', ') + '번\n그래도 시작할까요?')) return;
    flush();
    var w = document.createElement('div'); w.className = 'qzp';
    w.innerHTML = '<div class="qzpt"><b>' + esc(Q.name || '퀴즈') + '</b><span class="qzpn"></span><span class="sp"></span><span class="qzps" style="font-size:22px;font-weight:800;color:#ffd43b"></span><button type="button" id="qzpFs" title="전체화면">⛶</button><button type="button" id="qzpX" title="끝내기 (Esc)">✕ 닫기</button></div><div class="qztm"><i></i></div><div class="qzpb"></div>' +
      '<div class="qzpf"><button type="button" id="qzpPrev">← 이전</button><button type="button" id="qzpNext" class="pri">정답 공개</button></div>';
    document.body.appendChild(w);
    swapIn(true); P = { el: w, i: 0, rev: false, tm: 0 };
    P.key = function (e) { if (/INPUT|TEXTAREA/.test((e.target || {}).tagName)) return; if (e.key === 'Escape' && !document.fullscreenElement) close(); else if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); $('#qzpNext').click(); } else if (e.key === 'ArrowLeft') $('#qzpPrev').click(); };
    document.addEventListener('keydown', P.key);
    $('#qzpX').onclick = close;
    $('#qzpFs').onclick = function () { try { document.fullscreenElement ? document.exitFullscreen() : w.requestFullscreen(); } catch (e) {} };
    $('#qzpPrev').onclick = function () { if (P.i > 0) { $$('audio', w).forEach(function (a) { a.pause(); }); P.i--; show(); } };
    $('#qzpNext').onclick = function () { if (P.rev === 'end') { P.i = 0; show(); } else next(); };
    try { w.requestFullscreen && w.requestFullscreen().catch(function () {}); } catch (e) {}
    show();
  };

  /* ---------- QR 퀴즈 (쓱툴 서버 api.sseuktool.com · WebSocket) ----------
     문제지 방식(기본): 시작하면 휴대폰에 전체 문제 → 각자 풀고 검토 → 한 번에 제출 → 진행자가 마감·채점 → 문제별 풀이 → 순위
     실시간 방식: 진행자가 한 문제씩 → 고르고 「제출하기」 → 정답 공개 → 순위 */
  var API = 'https://api.sseuktool.com', WSA = 'wss://api.sseuktool.com', L = null;
  function norm(s) { return plain(s).replace(/\s+/g, '').toLowerCase(); }
  function grade(q, a) {
    if (a == null) return false;
    if (q.type === 'mc') { var x = [].concat(a).map(Number).sort().join(','), y = q.ans.slice().sort().join(','); return x === y; }
    if (q.type === 'ox') return a === q.ans[0];
    if (q.type === 'short') return q.ans.some(function (v) { return norm(v) === norm(a); });
    if (q.type === 'blank') { var n = nBlank(q).length; return n > 0 && [].concat(a).length >= n && q.blanks.slice(0, n).every(function (acc, i) { return (acc || []).some(function (v) { return norm(v) === norm([].concat(a)[i]); }); }); }
    return false;
  }
  function pts(q, ms) { var w = q.pt == null ? 1 : q.pt; if (L.score === 'count') return w; var lim = q.time > 0 ? q.time * 1000 : 20000; return Math.round(1000 * w * (1 - 0.5 * Math.min(1, ms / lim))); } /* 배점(기본 1)을 곱함 */
  /* 휴대폰에 보낼 문제 (정답 빼고) */
  function phoneQ(q, withImg) {
    var o = { type: q.type, text: q.text, psg: (q.psg || '').slice(0, 3000), area: q.area || '', lv: q.lv || 0, time: q.time || 0, media: !!q.media };
    if (q.type === 'mc') { o.opts = q.opts.map(function (x) { return x.text || ''; }); o.multi = q.ans.length > 1; }
    if (q.type === 'blank') o.nbl = nBlank(q).length;
    if (q.type === 'short' && q.hint && q.ans[0]) o.hint = Math.min(12, plain(q.ans[0]).replace(/\s/g, '').length);
    if (withImg && q.media && q.media.k === 'img') { o.img = q.media.d; o.media = false; }
    if (withImg && q.media && q.media.k === 'aud') { o.aud = true; o.media = false; }
    return o;
  }
  function keyText(q) { return ansText(q).replace(/^정답: /, ''); }
  function ranked() {
    return Object.keys(L.pl).map(function (pid) { var s = L.sc[pid] || { s: 0, ok: 0, ms: 9e15 }; return { pid: pid, n: L.pl[pid], s: s.s, ok: s.ok, ms: s.ms == null ? 9e15 : s.ms }; })
      .sort(function (a, b) { return b.s - a.s || b.ok - a.ok || a.ms - b.ms || (a.n < b.n ? -1 : 1); });
  }
  function scMap(lastI) {
    var R = ranked(), out = {}, rank = 0, prev = null;
    R.forEach(function (r, k) { if (prev === null || r.s !== prev) { rank = k + 1; prev = r.s; } var s = L.sc[r.pid] || {}; var hit = s.last && s.last.i === lastI; out[r.pid] = [r.s, rank, lastI == null ? -1 : hit ? (s.last.ok ? 1 : 0) : -1, hit ? s.last.g : 0]; });
    return out;
  }
  function wsSend(o) { if (L && L.ws && L.ws.readyState === 1) { L.ws.send(JSON.stringify(o)); return true; } return false; }
  function lset(s) { L.lastState = s; if (!wsSend({ t: 'state', s: s })) tst('연결이 잠시 끊겼습니다. 다시 연결되면 자동으로 보냅니다'); }
  function qrURL(url) { return (window.qrReady || (window.qrReady = loadScript(window.QRLIB || 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'))).then(function () { var q = qrcode(0, 'M'); q.addData(url); q.make(); return q.createDataURL(10, 2); }); }
  var lcss = document.createElement('style');
  lcss.textContent = '.qzlob{display:flex;gap:4vw;align-items:center;justify-content:center;flex-wrap:wrap}.qzlob img{width:min(34vw,46vh);background:#fff;border-radius:16px;padding:10px;image-rendering:pixelated}' +
    '.qzlobr{max-width:560px}.qzlobr .u{font-size:clamp(16px,1.8vw,26px);color:#ccc;word-break:break-all}.qzlobr .c{font-size:clamp(40px,6vw,90px);font-weight:900;letter-spacing:.08em;color:#ffd43b}' +
    '.qzaw{font-style:normal;background:#ff8c42;color:#111;border-radius:6px;padding:0 6px;font-size:.8em}.qzna{font-style:normal;opacity:.6;font-size:.75em}.qzintro{max-width:900px;margin-top:14px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.15);border-radius:14px;padding:14px 18px;font-size:clamp(14px,1.5vw,20px);line-height:1.6;color:#ddd;text-align:left;white-space:pre-wrap;word-break:keep-all}' +
    '.qznames{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;max-height:34vh;overflow:auto;justify-content:center}.qznames span{background:rgba(255,255,255,.12);border-radius:99px;padding:6px 14px;font-size:clamp(14px,1.5vw,20px);font-weight:700;animation:qzin .3s}.qznames span.done{background:#2E9E6A}' +
    '@keyframes qzin{from{transform:scale(.6);opacity:0}}.qzcnt{font-size:clamp(16px,1.8vw,26px);font-weight:800;color:#8ce99a}' +
    '.qzpi .cn{margin-left:auto;font-size:.9em;font-weight:900;background:rgba(0,0,0,.28);border-radius:99px;padding:2px 12px;opacity:0}.qzp.rev .qzpi .cn{opacity:1}' +
    '.qzrk{width:min(900px,90vw);display:grid;gap:1.2vh}.qzrk div{display:flex;align-items:center;gap:14px;background:rgba(255,255,255,.08);border-radius:12px;padding:1.4vh 18px;font-size:clamp(18px,2.4vw,34px);font-weight:800;animation:qzin .4s both}' +
    '.qzrk div b{margin-left:auto;color:#ffd43b}.qzrk div i{font-style:normal;width:1.6em;color:#aaa}.qzrk div.g1{background:#ffd43b;color:#111}.qzrk div.g1 b,.qzrk div.g1 i{color:#111}' +
    '.qzbigc{font-size:clamp(60px,12vw,180px);font-weight:900;color:#ffd43b;line-height:1}.qzbigc small{font-size:.35em;color:#aaa}' +
    '.qzsetb{background:#fff;color:#111;border-radius:14px;padding:22px;max-width:460px;width:100%}.qzsetb h3{margin:0 0 12px}.qzsetb label.opt{display:flex;gap:8px;align-items:flex-start;padding:10px;border:1.5px solid #e4e4e4;border-radius:10px;margin-bottom:8px;cursor:pointer}' +
    '.qzsetb label.opt small{display:block;color:#666;font-weight:400}.qzsetb .sub2{margin:4px 0 10px 28px;font-size:13.5px;color:#444;display:flex;gap:6px;align-items:center;flex-wrap:wrap}.qzsetb .sub2 input[type=number]{width:70px;padding:5px;border:1px solid #ccc;border-radius:6px;font:inherit}' +
    '.qzsetb .row{display:flex;gap:8px;justify-content:flex-end;margin-top:12px}';
  document.head.appendChild(lcss);
  var liveBtn = document.createElement('button'); liveBtn.type = 'button'; liveBtn.id = 'qzLive'; liveBtn.innerHTML = '<b>QR 퀴즈</b> (추천)<small>참여자가 휴대폰으로 QR 찍고 참여 · 문제지 방식 / 실시간 방식</small>'; $('#qzPlay').insertAdjacentElement('beforebegin', liveBtn);
  liveBtn.onclick = function () {
    if (!Q.qs.length) return tst('먼저 문제를 만들어 주세요');
    var bad = Q.qs.map(function (q, i) { return problems(q).length ? i + 1 : 0; }).filter(Boolean);
    if (bad.length) return tst('확인이 필요한 문제가 있습니다: ' + bad.join(', ') + '번 (QR 퀴즈는 정답이 모두 있어야 채점됩니다)');
    flush();
    var w = document.createElement('div'); w.className = 'qzlib';
    w.innerHTML = '<div class="qzsetb"><h3>QR 퀴즈</h3>' +
      '<label class="opt"><input type="radio" name="qzmode" value="paper" checked><span><b>문제지 방식</b> (추천)<small>휴대폰에 전체 문제가 한 번에 · 각자 풀고 검토한 뒤 한 번에 제출 · 맞힌 개수로 순위</small></span></label>' +
      '<div class="sub2" id="qzPT">전체 제한 시간 <input type="number" id="qzMin" min="0" max="180" placeholder="없음"> 분 (비우면 진행자가 마감할 때까지)</div>' +
      '<label class="opt"><input type="radio" name="qzmode" value="live"><span><b>실시간 방식</b><small>진행자가 한 문제씩 넘김 · 문제마다 제출 · 바로 정답 공개</small></span></label>' +
      '<div class="sub2" id="qzLS" style="display:none">점수 <label><input type="radio" name="qzsc" value="speed" checked> 빨리 맞힐수록 더</label> <label><input type="radio" name="qzsc" value="count"> 맞힌 개수</label></div>' +
      '<div class="row"><button class="btn" type="button" data-x="1">취소</button><button class="btn pri" type="button" data-go="1">퀴즈방 열기</button></div></div>';
    w.onchange = function () { var lv = $('input[name=qzmode]:checked', w).value === 'live'; $('#qzLS', w).style.display = lv ? '' : 'none'; $('#qzPT', w).style.display = lv ? 'none' : ''; };
    w.onclick = function (e) { var d = e.target.dataset || {}; if (e.target === w || d.x) return w.remove(); if (d.go) { var mode = $('input[name=qzmode]:checked', w).value, sc = $('input[name=qzsc]:checked', w).value, min = Math.max(0, Math.min(180, parseFloat($('#qzMin', w).value) || 0)); w.remove(); openLive(mode, mode === 'live' ? sc : 'count', min); } };
    document.body.appendChild(w);
  };
  function openLive(mode, score, min) {
    tst('퀴즈방을 여는 중…');
    swapIn(mode !== 'paper'); /* 실시간은 여기서 한 번 섞음 · 문제지는 휴대폰마다 섞음 */
    var paper = { qs: Q.qs.map(function (q) { var o = phoneQ(q, mode === 'paper'); if (mode === 'paper' && ORIG.shuffle && q.type === 'mc' && q.opts.length >= 3) o.shuf = 1; if (mode === 'paper' && ORIG.shuffleQ) o.sq = 1; return o; }) };
    fetch(API + '/quiz/open', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: Q.name || '퀴즈', mode: mode, paper: paper, time: mode === 'paper' ? Math.round(min * 60) : 0, intro: (ORIG || Q).intro || '', agree: (ORIG || Q).agreeOn ? ((ORIG || Q).agreeText || AGREE0) : '', anti: !!(ORIG || Q).anti }) })
      .then(function (r) { if (!r.ok) throw new Error('서버 응답 ' + r.status); return r.json(); }).then(function (r) {
        L = { anti: !!(ORIG || Q).anti, agreeOn: !!(ORIG || Q).agreeOn, fl: {}, unit: score === 'count' && Q.qs.every(function (q) { return (q.pt == null ? 1 : q.pt) === 1; }) ? '개' : '점', id: r.id, key: r.key, url: r.url, mode: mode, score: score, min: min, pl: {}, sc: {}, resp: {}, subs: {}, i: -1, ph: 'lobby', tm: 0, retry: 0 };
        var w = document.createElement('div'); w.className = 'qzp'; L.el = w;
        w.innerHTML = '<div class="qzpt"><b>' + esc(Q.name || '퀴즈') + '</b><span class="qzpn">참가 대기 · ' + (mode === 'paper' ? '문제지 방식' : '실시간 방식') + '</span><span class="sp"></span><span class="qzcnt" id="qzlC"></span><span class="qzps" style="font-size:22px;font-weight:800;color:#ffd43b"></span><button type="button" id="qzlFs" title="전체화면">⛶</button><button type="button" id="qzlX">✕ 끝내기</button></div><div class="qztm" style="visibility:hidden"><i></i></div><div class="qzpb"></div><div class="qzpf"><button type="button" id="qzlB" style="display:none">← 이전 문제</button><button type="button" id="qzlN" class="pri">시작하기</button></div>';
        document.body.appendChild(w);
        try { w.requestFullscreen && w.requestFullscreen().catch(function () {}); } catch (e) {}
        $('#qzlFs').onclick = function () { try { document.fullscreenElement ? document.exitFullscreen() : w.requestFullscreen(); } catch (e) {} };
        $('#qzlX').onclick = function () { if (L.ph !== 'end' && !confirm('퀴즈를 끝낼까요? 참여자 화면도 닫힙니다.')) return; liveClose(); };
        $('#qzlN').onclick = liveNext; $('#qzlB').onclick = function () { if (L.ph === 'review' && L.ri > 0) { L.ri--; reviewQ(); } };
        L.key2 = function (e) { if (/INPUT|TEXTAREA/.test((e.target || {}).tagName)) return; if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); liveNext(); } if (e.key === 'ArrowLeft') $('#qzlB').click(); };
        document.addEventListener('keydown', L.key2);
        qrURL(r.url).then(function (src) { lobby(src); }).catch(function () { lobby(''); });
        wsConnect();
      }).catch(function (e) { swapOut(); tst('퀴즈방을 열지 못했습니다' + (e && e.message ? ': ' + e.message : '') + ' · 인터넷 연결을 확인해 주세요'); });
  }
  function wsConnect() {
    if (!L) return; var ws = L.ws = new WebSocket(WSA + '/quiz/' + L.id + '/ws?role=host&key=' + L.key);
    ws.onopen = function () { L.retry = 0; ws.send(JSON.stringify({ t: 'hello' })); clearInterval(L.ping); L.ping = setInterval(function () { wsSend({ t: 'ping' }); }, 25000); if (L.lastState) wsSend({ t: 'state', s: L.lastState }); $('#qzlC').style.color = ''; };
    ws.onmessage = function (e) { var m; try { m = JSON.parse(e.data); } catch (x) { return; } onHost(m); };
    ws.onclose = function () { clearInterval(L && L.ping); if (!L || L.closing) return; L.retry++; $('#qzlC').textContent = '연결 다시 하는 중…'; $('#qzlC').style.color = '#ff8787'; setTimeout(wsConnect, Math.min(5000, 500 * L.retry)); };
  }
  function onHost(m) {
    if (m.t === 'flag') { L.fl[m.pid] = { ag: m.ag, aw: m.aw }; names(); return; }
    if (m.t === 'snap') { L.fl = m.flags || {}; L.pl = m.players || {}; L.resp = m.resp || {}; L.subs = m.subs || {}; names(); counts(); return; }
    if (m.t === 'players') { if (m.flags) L.fl = m.flags; L.pl = m.players || {}; names(); counts(); return; }
    if (m.t === 'resp') { (L.resp[m.i] || (L.resp[m.i] = {}))[m.pid] = m.a; counts(); return; }
    if (m.t === 'sub') { L.subs[m.pid] = m.sub; names(); counts(); return; }
  }
  function lobby(src) {
    L.qr = src; var big = L.ph === 'lobby';
    $('.qzpb', L.el).classList.remove('hasimg');
    $('.qzpb', L.el).innerHTML = '<div class="qzlob">' + (src ? '<img src="' + src + '" alt="QR">' : '') + '<div class="qzlobr"><div class="qzpq" style="text-align:left;font-size:clamp(22px,2.8vw,40px)">휴대폰으로 QR을 찍고<br>이름을 쓰면 참가!</div><div class="u">' + esc(L.url.replace(/^https:\/\//, '')) + '</div><div class="c">' + esc(L.id) + '</div><div class="qznames" id="qzlNm" style="justify-content:flex-start"></div></div></div>' + ((ORIG || Q).intro ? '<div class="qzintro">' + esc((ORIG || Q).intro) + '</div>' : '');
    names();
  }
  function names() {
    var b = $('#qzlNm'), ks = Object.keys(L.pl);
    if (b) b.innerHTML = ks.length ? ks.map(function (k) { var f = L.fl[k] || {}; return '<span class="' + (L.subs[k] ? 'done' : '') + '">' + (L.subs[k] && L.ph === 'paper' ? '✓ ' : '') + esc(L.pl[k]) + (f.aw ? ' <em class="qzaw" title="화면을 나간 횟수">⚠' + f.aw + '</em>' : '') + (L.agreeOn && !f.ag ? ' <em class="qzna">동의 전</em>' : '') + '</span>'; }).join('') : '<span style="opacity:.5">아직 아무도 없어요</span>';
    if (L.ph === 'lobby') { $('#qzlC').textContent = '참가 ' + ks.length + '명'; $('#qzlN').textContent = '시작하기 (' + ks.length + '명)'; }
  }
  function counts() {
    var m = Object.keys(L.pl).length;
    if (L.ph === 'q') { var n = Object.keys(L.resp[L.i] || {}).length; $('#qzlC').textContent = '제출 ' + n + ' / ' + m; if (m && n >= m && !L.allT) L.allT = setTimeout(liveReveal, 900); }
    if (L.ph === 'paper') { var s = Object.keys(L.subs).length, e = $('#qzlSub'); $('#qzlC').textContent = '제출 ' + s + ' / ' + m; if (e) e.innerHTML = s + '<small> / ' + m + '명 제출</small>'; if (m && s >= m) { $('#qzlN').textContent = '모두 제출! 채점하기 →'; } }
  }
  function liveNext() {
    if (!L || L.lock) return;
    if (L.mode === 'paper') {
      if (L.ph === 'lobby') { if (!Object.keys(L.pl).length && !confirm('아직 참가자가 없습니다. 그래도 시작할까요?')) return; return paperStart(); }
      if (L.ph === 'paper') { var m = Object.keys(L.pl).length, s = Object.keys(L.subs).length; if (s < m && !confirm('아직 ' + (m - s) + '명이 제출하지 않았습니다. 지금 마감하고 채점할까요?')) return; return paperGrade(); }
      if (L.ph === 'review') { if (L.ri < Q.qs.length - 1) { L.ri++; return reviewQ(); } return liveEnd(); }
      if (L.ph === 'end') return liveClose();
      return;
    }
    if (L.ph === 'lobby' || L.ph === 'rank') {
      if (L.ph === 'lobby' && !Object.keys(L.pl).length && !confirm('아직 참가자가 없습니다. 그래도 시작할까요?')) return;
      if (L.i >= Q.qs.length - 1) return liveEnd();
      L.i++; L.ph = 'q'; L.allT = 0; L.resp[L.i] = L.resp[L.i] || {};
      liveShowQ();
      lset({ ph: 'q', i: L.i, n: Q.qs.length, q: phoneQ(Q.qs[L.i], false), nplay: Object.keys(L.pl).length, sc: scMap(null) });
      return;
    }
    if (L.ph === 'q') return liveReveal();
    if (L.ph === 'rev') return liveRank();
    if (L.ph === 'end') return liveClose();
  }
  /* --- 문제지 방식 --- */
  function paperStart() {
    L.ph = 'paper'; $('.qzpn', L.el).textContent = '문제 푸는 중 · ' + Q.qs.length + '문제';
    $('.qzpb', L.el).innerHTML = '<div class="qzpq">휴대폰으로 문제를 풀고 있어요</div><div class="qzbigc" id="qzlSub">0<small> / ' + Object.keys(L.pl).length + '명 제출</small></div><div class="qznames" id="qzlNm"></div>' + (L.qr ? '<div class="qzpe" style="opacity:1">늦게 온 사람은 QR <b style="color:#ffd43b">' + esc(L.id) + '</b> 로 들어오면 됩니다</div>' : '');
    $('#qzlN').textContent = '마감하고 채점하기 →'; names(); counts();
    lset({ ph: 'paper', n: Q.qs.length, nplay: Object.keys(L.pl).length });
    clearInterval(L.tm);
    if (L.min > 0) { var end = Date.now() + L.min * 60000; var f = function () { var left = Math.max(0, end - Date.now()); $('.qzps', L.el).textContent = Math.floor(left / 60000) + ':' + ('0' + Math.floor(left / 1000) % 60).slice(-2); if (!left) { clearInterval(L.tm); beep(); setTimeout(function () { if (L && L.ph === 'paper') paperGrade(); }, 6000); } }; f(); L.tm = setInterval(f, 500); }
  }
  function paperGrade() {
    clearInterval(L.tm); $('.qzps', L.el).textContent = ''; L.ph = 'review'; L.ri = 0; L.sc = {}; var res = {};
    Object.keys(L.subs).forEach(function (pid) { var sub = L.subs[pid], s = { s: 0, ok: 0, ms: sub.ms }; res[pid] = Q.qs.map(function (q, i) { var ok = grade(q, (sub.a || [])[i]); if (ok) { s.s += (q.pt == null ? 1 : q.pt); s.ok++; } return ok ? 1 : 0; }); s.s = Math.round(s.s * 100) / 100; L.sc[pid] = s; });
    L.res = res; var R = ranked().filter(function (r) { return L.subs[r.pid]; }), sc = scMap(null);
    lset({ ph: 'result', n: Q.qs.length, key: Q.qs.map(keyText), ka: Q.qs.map(function (q) { return q.type === 'mc' ? q.ans : null; }), res: res, sc: sc, top: R.slice(0, 5).map(function (r) { return [r.n, r.s]; }), nplay: R.length });
    reviewQ();
  }
  function reviewQ() {
    var q = Q.qs[L.ri], w = L.el, cnt = {}, ok = 0, tot = 0;
    Object.keys(L.subs).forEach(function (pid) { var a = (L.subs[pid].a || [])[L.ri]; if (a == null) return; tot++; if (grade(q, a)) ok++; [].concat(a).forEach(function (v) { cnt[v] = (cnt[v] || 0) + 1; }); });
    $('.qzpn', w).textContent = '풀이 ' + (L.ri + 1) + ' / ' + Q.qs.length + ' · ' + TYPES[q.type];
    $('.qzpb', w).innerHTML = stage(q, true); $('.qzpb', w).classList.toggle('hasimg', !!(q.media && q.media.k === 'img'));
    w.classList.add('rev');
    $$('[data-cn]', w).forEach(function (e) { e.textContent = (cnt[e.dataset.cn] || 0) + '명'; e.style.opacity = 1; });
    $('#qzlRate').textContent = tot ? '정답 ' + ok + '명 / 푼 사람 ' + tot + '명 (' + Math.round(ok * 100 / tot) + '%)' : '푼 사람이 없습니다';
    $('#qzlB').style.display = ''; $('#qzlB').disabled = L.ri === 0;
    $('#qzlN').textContent = L.ri < Q.qs.length - 1 ? '다음 문제 →' : '최종 순위 →';
  }
  /* --- 실시간 방식 --- */
  function liveShowQ() {
    var q = Q.qs[L.i], w = L.el; w.classList.remove('rev');
    $('.qzpn', w).textContent = (L.i + 1) + ' / ' + Q.qs.length + ' · ' + TYPES[q.type];
    $('.qzpb', w).innerHTML = stage(q, true); $('.qzpb', w).classList.toggle('hasimg', !!(q.media && q.media.k === 'img'));
    var au = $('audio[data-auto]', w); if (au) { try { au.play().catch(function () {}); } catch (e) {} }
    clearInterval(L.tm); var bar = $('.qztm', w), fill = $('.qztm i', w);
    if (q.time > 0) { bar.style.visibility = ''; var end = Date.now() + q.time * 1000; var tick = function () { var left = Math.max(0, end - Date.now()); fill.style.width = (left / (q.time * 1000) * 100) + '%'; bar.classList.toggle('low', left < 5000); $('.qzps', w).textContent = Math.ceil(left / 1000) + '초'; if (!left) { clearInterval(L.tm); beep(); setTimeout(liveReveal, 1500); } }; tick(); L.tm = setInterval(tick, 250); }
    else { bar.style.visibility = 'hidden'; $('.qzps', w).textContent = ''; }
    $('#qzlN').textContent = '정답 공개'; counts();
  }
  function liveReveal() {
    if (!L || L.ph !== 'q') return; clearTimeout(L.allT); clearInterval(L.tm); L.ph = 'rev';
    var q = Q.qs[L.i], R = L.resp[L.i] || {}, cnt = {}, okN = 0, tot = 0;
    Object.keys(R).forEach(function (pid) {
      var a = R[pid][0], ms = R[pid][1], ok = grade(q, a), g = ok ? pts(q, ms) : 0; tot++; if (ok) okN++;
      var s = L.sc[pid] || (L.sc[pid] = { s: 0, ok: 0, ms: 0 }); if (!(s.last && s.last.i === L.i)) { s.s += g; if (ok) s.ok++; s.ms += ms; s.last = { i: L.i, ok: ok, g: g }; }
      [].concat(a).forEach(function (v) { cnt[v] = (cnt[v] || 0) + 1; });
    });
    var w = L.el; w.classList.add('rev'); $('.qzps', w).textContent = ''; $('.qztm', w).style.visibility = 'hidden';
    $$('[data-cn]', w).forEach(function (e) { e.textContent = (cnt[e.dataset.cn] || 0) + '명'; e.style.opacity = 1; });
    $('#qzlRate').textContent = tot ? '정답 ' + okN + '명 / 제출 ' + tot + '명 (' + Math.round(okN * 100 / tot) + '%)' : '제출한 사람이 없습니다';
    $$('audio', w).forEach(function (a) { a.pause(); });
    $('#qzlN').textContent = '순위 보기 →';
    lset({ ph: 'rev', i: L.i, n: Q.qs.length, q: phoneQ(q, false), ans: ansText(q), sc: scMap(L.i), nplay: Object.keys(L.pl).length });
  }
  function rankHTML(R, k) { return '<div class="qzrk">' + R.slice(0, k).map(function (r, i) { return '<div class="' + (i === 0 ? 'g1' : '') + '" style="animation-delay:' + (i * .08) + 's"><i>' + (i + 1) + '</i>' + esc(r.n) + '<b>' + r.s.toLocaleString() + L.unit + '</b></div>'; }).join('') + '</div>'; }
  function liveRank() {
    L.ph = 'rank'; var R = ranked(); $('#qzlC').textContent = '참가 ' + R.length + '명'; L.el.classList.remove('rev');
    $('.qzpn', L.el).textContent = (L.i + 1) + ' / ' + Q.qs.length + ' · 순위'; $('.qztm', L.el).style.visibility = 'hidden';
    $('.qzpb', L.el).classList.remove('hasimg'); $('.qzpb', L.el).innerHTML = '<div class="qzpq">지금 순위</div>' + (R.length ? rankHTML(R, 5) : '<div class="qzpe" style="opacity:1">참가자가 없습니다</div>');
    $('#qzlN').textContent = L.i >= Q.qs.length - 1 ? '최종 결과 →' : '다음 문제 →';
    lset({ ph: 'rank', i: L.i, n: Q.qs.length, sc: scMap(L.i), top: R.slice(0, 5).map(function (r) { return [r.n, r.s]; }), nplay: R.length });
  }
  function liveEnd() {
    L.ph = 'end'; L.el.classList.remove('rev'); $('#qzlB').style.display = 'none';
    var R = L.mode === 'paper' ? ranked().filter(function (r) { return L.subs[r.pid]; }) : ranked();
    $('.qzpn', L.el).textContent = '최종 결과'; $('#qzlC').textContent = '참가 ' + R.length + '명'; $('.qztm', L.el).style.visibility = 'hidden';
    $('.qzpb', L.el).classList.remove('hasimg'); $('.qzpb', L.el).innerHTML = '<div class="qzpend">🏆 최종 순위</div>' + (R.length ? rankHTML(R, 10) : '') + '<div class="qzpf" style="padding:0"><button type="button" id="qzlXl">결과 엑셀로 저장</button>' + (L.anti ? '<button type="button" id="qzlLog">이탈·의심 기록 보기</button>' : '') + '</div>';
    $('#qzlN').textContent = '끝내기'; $('#qzlXl').onclick = liveXlsx; if ($('#qzlLog')) $('#qzlLog').onclick = logPanel;
    var res = L.res; if (L.mode === 'live') { res = {}; Object.keys(L.pl).forEach(function (pid) { res[pid] = Q.qs.map(function (q, i) { var a = (L.resp[i] || {})[pid]; return a && grade(q, a[0]) ? 1 : 0; }); }); }
    lset({ ph: 'end', i: L.i, n: Q.qs.length, sc: scMap(null), top: R.slice(0, 10).map(function (r) { return [r.n, r.s]; }), nplay: R.length, key: Q.qs.map(keyText), ka: Q.qs.map(function (q) { return q.type === 'mc' ? q.ans : null; }), res: res });
  }
  /* 의심 판단 (문제지 방식 · 부정행위 방지 켬): 한 문제에서
     ① 화면을 5초 넘게 나갔거나 ② 2번 넘게 나갔거나 ③ 나간 적이 있고 30초 넘게 머문 경우 */
  function suspQ(pid) {
    var sub = L.subs[pid]; if (!sub || !sub.aw) return [];
    return Q.qs.map(function (q, i) { var aw = sub.aw[i] || 0, ms = (sub.awms || [])[i] || 0, tm = (sub.tm || [])[i] || 0; return (ms >= 5000 || aw >= 2 || (aw >= 1 && tm >= 30000)) ? { i: i, aw: aw, ms: ms, tm: tm } : null; }).filter(Boolean);
  }
  function sec2(ms) { var t = Math.round((ms || 0) / 1000); return t >= 60 ? Math.floor(t / 60) + '분 ' + (t % 60) + '초' : t + '초'; }
  function logPanel() {
    var R = ranked().filter(function (r) { return L.subs[r.pid]; }), rows = R.map(function (r) { return { r: r, s: suspQ(r.pid), f: L.fl[r.pid] || {} }; }).filter(function (x) { return x.s.length || x.f.aw; });
    var w = document.createElement('div'); w.className = 'qzlib'; w.style.zIndex = 96;
    w.innerHTML = '<div class="qzsetb" style="max-width:640px;max-height:80vh;overflow:auto"><h3>화면 이탈·의심 기록 <small style="font-weight:400;color:#888;font-size:13px">진행자만 보세요</small></h3>' +
      (rows.length ? rows.map(function (x) { return '<div class="qzsg"><b>' + esc(x.r.n) + ' <span style="color:#d9480f">· 이탈 ' + (x.f.aw || 0) + '회' + (x.s.length ? ' · 의심 ' + x.s.length + '문제' : '') + '</span></b>' + (x.s.length ? '<small>' + x.s.map(function (z) { return (z.i + 1) + '번: ' + z.aw + '회 나감 (' + sec2(z.ms) + ') · 머문 시간 ' + sec2(z.tm); }).join('<br>') + '</small>' : '<small>문제를 풀기 전후에 나갔어요</small>') + '</div>'; }).join('') : '<p style="color:#2E9E6A;font-weight:700">기록된 이탈이 없어요.</p>') +
      '<small style="color:#888;display:block;margin-top:8px">의심 기준: 한 문제에서 5초 넘게 나갔거나, 2번 넘게 나갔거나, 나간 적이 있고 30초 넘게 머문 경우. 기록은 참고용이며 휴대폰 알림·전화 때문일 수도 있어요.</small>' +
      '<div class="row"><button class="btn pri" type="button" data-x="1">닫기</button></div></div>';
    w.onclick = function (e) { if (e.target === w || (e.target.dataset || {}).x) w.remove(); };
    (document.fullscreenElement || document.body).appendChild(w);
  }
  function answerOf(pid, i) { if (L.mode === 'paper') { var s = L.subs[pid]; return s ? [(s.a || [])[i], s.ms] : null; } return (L.resp[i] || {})[pid] || null; }
  function liveXlsx() {
    xlsx().then(function (X) {
      var s4 = null, R = L.mode === 'paper' ? ranked().filter(function (r) { return L.subs[r.pid]; }) : ranked(), wb = X.utils.book_new();
      var s1 = [['순위', '이름', L.unit === '개' ? '맞힌 개수' : '점수', '맞힌 문제 수', '문제 수'].concat(L.mode === 'paper' ? ['제출까지 걸린 시간'] : [], ['동의', '화면 이탈(회)', '의심 문제 수'])].concat(R.map(function (r, i) { var row = [i + 1, r.n, r.s, r.ok, Q.qs.length]; if (L.mode === 'paper') { var t = Math.round((L.subs[r.pid] || {}).ms / 1000) || 0; row.push(Math.floor(t / 60) + '분 ' + (t % 60) + '초'); } var f = L.fl[r.pid] || {}; row.push(L.agreeOn ? (f.ag ? 'O' : 'X') : '-', f.aw || 0, L.mode === 'paper' && L.anti ? suspQ(r.pid).length : '-'); return row; }));
      var s2 = [['번호', '영역', '형식', '문제', '정답', '배점', '푼 사람', '정답 수', '정답률(%)']].concat(Q.qs.map(function (q, i) { var ks = Object.keys(L.pl).filter(function (pid) { var a = answerOf(pid, i); return a && a[0] != null; }), ok = ks.filter(function (k) { return grade(q, answerOf(k, i)[0]); }).length; return [i + 1, q.area || '', TYPES[q.type], plain(q.text), keyText(q), q.pt == null ? 1 : q.pt, ks.length, ok, ks.length ? Math.round(ok * 100 / ks.length) : '']; }));
      var s3 = [['이름'].concat(Q.qs.map(function (q, i) { return (i + 1) + '번'; }))].concat(R.map(function (r) { return [r.n].concat(Q.qs.map(function (q, i) { var a = answerOf(r.pid, i); if (!a || a[0] == null) return ''; var v = [].concat(a[0]).map(function (x) { return q.type === 'mc' ? (+x + 1) : x; }).join(q.type === 'mc' ? ',' : ' / '); return (grade(q, a[0]) ? 'O ' : 'X ') + v; })); }));
      if (L.mode === 'paper' && L.anti) {
        var s4 = [['이름', '의심 문제 수'].concat(Q.qs.map(function (q, i) { return (i + 1) + '번'; }))].concat(R.map(function (r) { var sub = L.subs[r.pid] || {}, sq = suspQ(r.pid).map(function (z) { return z.i; }); return [r.n, sq.length].concat(Q.qs.map(function (q, i) { var tm = (sub.tm || [])[i] || 0, aw = (sub.aw || [])[i] || 0, ms = (sub.awms || [])[i] || 0; return sec2(tm) + (aw ? ' / 이탈 ' + aw + '회 ' + sec2(ms) : '') + (sq.indexOf(i) >= 0 ? ' ⚠' : ''); })); }));
        s4.push([]); s4.push(['※ 칸: 그 문제를 본 시간 / 그 문제에서 화면을 나간 횟수·시간. ⚠ = 의심 (5초 넘게 나감, 2번 넘게 나감, 나간 적 있고 30초 넘게 머묾). 참고용입니다.']);
      }
      X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(s1), '순위'); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(s2), '문제별'); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(s3), '응답 상세'); if (s4) X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(s4), '시간·이탈');
      var d = new Date(); X.writeFile(wb, fname(Q.name) + '_결과_' + (d.getMonth() + 1) + '월' + d.getDate() + '일.xlsx');
    }).catch(function () { tst('엑셀을 만들지 못했습니다'); });
  }
  function liveClose() {
    if (!L) return; L.closing = true; clearInterval(L.tm); clearTimeout(L.allT); clearInterval(L.ping);
    wsSend({ t: 'close' }); setTimeout(function (ws) { try { ws.close(); } catch (e) {} }, 400, L.ws);
    $$('audio', L.el).forEach(function (a) { a.pause(); });
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
    document.removeEventListener('keydown', L.key2); L.el.remove(); L = null; swapOut();
  }

  /* ---------- 시작: 마지막으로 쓰던 퀴즈 이어서 ---------- */
  listQ().then(function (L) { if (L[0] && !Q.qs.length) { Q = L[0]; draw(); } else draw(); }).catch(function () { draw(); });
  window.addEventListener('beforeunload', flush);
  draw();
})();
