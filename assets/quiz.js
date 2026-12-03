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
  var BL = /_{3,}|\[\s*\]/g; /* 빈칸 표시: ___ 또는 [ ] */

  /* ---------- 저장소 (이 브라우저 IndexedDB) ---------- */
  var DB = null;
  function db() { if (DB) return DB; DB = new Promise(function (ok, no) { var r = indexedDB.open('sseuk_quiz', 1); r.onupgradeneeded = function () { r.result.createObjectStore('q', { keyPath: 'id' }); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; }); return DB; }
  function tx(mode, fn) { return db().then(function (d) { return new Promise(function (ok, no) { var t = d.transaction('q', mode), s = t.objectStore('q'), res = fn(s); t.oncomplete = function () { ok(res && res.result !== undefined ? res.result : res); }; t.onerror = function () { no(t.error); }; }); }); }
  function listQ() { return tx('readonly', function (s) { return s.getAll(); }).then(function (a) { return (a || []).sort(function (x, y) { return y.at - x.at; }); }); }
  function putQ(q) { q.at = Date.now(); return tx('readwrite', function (s) { s.put(JSON.parse(JSON.stringify(q))); }); }
  function delQ(id) { return tx('readwrite', function (s) { s.delete(id); }); }

  /* ---------- 상태 ---------- */
  var Q = blankQuiz(), dirty = false, saveT = 0;
  function blankQuiz() { return { id: uid(), name: '', qs: [] }; }
  function newQ(type) { var q = { id: uid(), type: type || 'mc', text: '', media: null, opts: [], ans: [], blanks: [], time: 20, exp: '' }; if (q.type === 'mc') q.opts = [opt(), opt(), opt(), opt()]; if (q.type === 'ox') q.ans = ['O']; return q; }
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
    '.qzpb{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:2vh 4vw;gap:2.4vh;min-height:0}',
    '.qzpq{font-size:clamp(22px,3.6vw,54px);font-weight:800;text-align:center;line-height:1.35;word-break:keep-all;max-width:1300px}',
    '.qzpq .bl{display:inline-block;min-width:3.2em;border-bottom:.08em solid #ffd43b;margin:0 .15em;color:#ffd43b}',
    '.qzpm img{max-height:34vh;max-width:70vw;border-radius:12px;display:block}.qzpm audio{width:min(480px,70vw)}',
    '.qzpo{display:grid;grid-template-columns:repeat(2,1fr);gap:1.6vh 1.4vw;width:min(1300px,92vw)}',
    '.qzpo.n3{grid-template-columns:repeat(3,1fr)}.qzpo.n5{grid-template-columns:repeat(6,1fr)}.qzpo.n5 .qzpi{grid-column:span 2}.qzpo.n5 .qzpi:nth-child(4){grid-column:2/span 2}',
    '.qzpi{display:flex;align-items:center;gap:1vw;padding:1.8vh 1.4vw;border-radius:14px;font-size:clamp(17px,2.3vw,34px);font-weight:700;min-height:9vh;transition:opacity .3s,transform .3s;word-break:keep-all}',
    '.qzpi .k{flex:none;font-size:1.2em;font-weight:900}.qzpi img{max-height:18vh;max-width:100%;border-radius:8px}.qzpi audio{max-width:100%}.qzpi .c{display:flex;flex-direction:column;gap:6px;align-items:flex-start;min-width:0}',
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
    '<div class="qzhead"><input class="qzname" id="qzName" placeholder="퀴즈 이름 (예: 진로 탐색 퀴즈)" maxlength="60">' +
    '<button class="btn" type="button" id="qzLib">보관함</button><button class="btn" type="button" id="qzNew">새 퀴즈</button><button class="btn pri" type="button" id="qzPlay">▶ 화면 퀴즈 시작</button></div>' +
    '<div class="qzst" id="qzSt"></div>' +
    '<div class="qzbar"><span class="lb">한꺼번에 만들기</span><button class="btn" type="button" id="qzTpl">① 엑셀 양식 받기</button><button class="btn" type="button" id="qzUp">② 채운 양식 올리기</button><input type="file" id="qzUpF" accept=".xlsx,.xls,.csv" hidden>' +
    '<span class="gap"></span><button class="btn" type="button" id="qzExp" title="다른 PC로 옮길 때 (그림·소리 포함)">파일로 내보내기</button><button class="btn" type="button" id="qzImp">파일 불러오기</button><input type="file" id="qzImpF" accept=".quiz,.json" hidden></div>' +
    '<div id="qzList"></div>' +
    '<div class="qzadd" id="qzAdd"><span class="qzhint" style="align-self:center">문제 추가:</span>' + Object.keys(TYPES).map(function (k) { return '<button class="btn" type="button" data-add="' + k + '">+ ' + TYPES[k] + '</button>'; }).join('') + '</div>';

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
    if (q.type === 'blank') { var n = (q.text.match(BL) || []).length; if (!n) p.push('문제에 빈칸을 ___ (밑줄 3개)로 표시해 주세요'); else if (q.blanks.filter(function (b) { return b.length; }).length < n) p.push('빈칸 ' + n + '개의 정답을 모두 써 주세요'); }
    return p;
  }

  /* ---------- 목록 그리기 ---------- */
  function draw() {
    $('#qzName').value = Q.name || '';
    var box = $('#qzList');
    if (!Q.qs.length) {
      box.innerHTML = '<div class="qzempty"><b>문제를 만드는 방법은 두 가지입니다.</b><br><span class="qzsteps">· 여러 문제를 한 번에: 위 「① 엑셀 양식 받기」 → 엑셀에 문제 입력 → 「② 채운 양식 올리기」<br>· 하나씩: 아래 「+ 객관식」 같은 버튼<br>· 그림·소리는 문제를 만든 뒤 각 문제·보기 옆 「+ 그림」「+ 소리」로 붙입니다</span></div>';
      status(); return;
    }
    box.innerHTML = Q.qs.map(function (q, i) {
      var p = problems(q), body = '';
      body += '<textarea data-f="text" data-i="' + i + '" placeholder="' + (q.type === 'blank' ? '빈칸은 ___ (밑줄 3개)로 표시 · 예: 대한민국의 수도는 ___ 이고, 가장 큰 섬은 ___ 입니다' : '문제') + '">' + esc(q.text) + '</textarea>';
      body += '<div class="qzrow"><span class="qzlab">문제에</span>' + mediaHTML(q.media, i + '.q') + '</div>';
      if (q.type === 'mc') {
        body += '<div class="qzlab">보기 · 정답에 체크 (여러 개 가능)</div>';
        body += q.opts.map(function (o, j) { var on = q.ans.indexOf(j) >= 0; return '<div class="qzrow' + (on ? ' on' : '') + '"><span class="k" style="background:' + OPC[j] + '">' + (j + 1) + '</span><input type="text" data-f="opt" data-i="' + i + '" data-j="' + j + '" value="' + esc(o.text) + '" placeholder="보기 ' + (j + 1) + (o.media ? ' (글 없이 그림·소리만 써도 됨)' : '') + '">' + mediaHTML(o.media, i + '.' + j) + '<label class="ok"><input type="checkbox" data-f="ans" data-i="' + i + '" data-j="' + j + '"' + (on ? ' checked' : '') + '>정답</label>' + (q.opts.length > 2 ? '<button type="button" class="ib" style="border:0;background:none;color:#aaa;cursor:pointer" data-optdel="' + i + '.' + j + '" title="보기 빼기">✕</button>' : '') + '</div>'; }).join('');
        if (q.opts.length < 5) body += '<div><button type="button" class="btn" style="font-size:12.5px;padding:4px 10px" data-optadd="' + i + '">+ 보기 추가 (최대 5개)</button></div>';
      } else if (q.type === 'ox') {
        body += '<div class="qzlab">정답</div><div class="qzox">' + ['O', 'X'].map(function (v, j) { var on = q.ans[0] === v; return '<button type="button" data-ox="' + i + '" data-v="' + v + '" class="' + (on ? 'on' : '') + '" style="' + (on ? 'background:' + OXC[j] + ';border-color:' + OXC[j] : '') + '">' + v + '</button>'; }).join('') + '</div>';
      } else if (q.type === 'short') {
        body += '<div class="qzlab">정답 · 인정할 답이 여러 개면 / 로 구분 (예: 서울 / 서울특별시)</div><input type="text" data-f="sans" data-i="' + i + '" value="' + esc(q.ans.join(' / ')) + '" placeholder="정답">';
      } else if (q.type === 'blank') {
        var n = (q.text.match(BL) || []).length;
        body += '<div class="qzlab">빈칸 정답 (빈칸 ' + n + '개) · 인정할 답이 여러 개면 / 로 구분</div>';
        for (var b = 0; b < n; b++) body += '<div class="qzrow"><span class="k" style="background:#111">' + (b + 1) + '</span><input type="text" data-f="blank" data-i="' + i + '" data-j="' + b + '" value="' + esc((q.blanks[b] || []).join(' / ')) + '" placeholder="' + (b + 1) + '번 빈칸 정답"></div>';
        if (!n) body += '<div class="qzhint">문제 글에 ___ 를 넣으면 빈칸 정답 칸이 생깁니다.</div>';
      }
      body += '<div class="qzmore"><label>제한 시간 <input type="number" min="0" max="600" data-f="time" data-i="' + i + '" value="' + (q.time || 0) + '"> 초 (0 = 시간 제한 없음)</label><input type="text" class="exp" data-f="exp" data-i="' + i + '" value="' + esc(q.exp) + '" placeholder="해설 (선택) · 정답 공개 때 함께 보입니다"></div>';
      if (p.length) body += '<div class="qzbad">⚠ ' + p.join(' · ') + '</div>';
      return '<div class="qzq' + (p.length ? ' err' : '') + '" data-q="' + i + '"><div class="qzqh"><span class="qzn">' + (i + 1) + '번</span><select data-type="' + i + '">' + Object.keys(TYPES).map(function (k) { return '<option value="' + k + '"' + (k === q.type ? ' selected' : '') + '>' + TYPES[k] + '</option>'; }).join('') + '</select><span class="sp"></span>' +
        '<button type="button" class="ib" data-mv="' + i + '" data-d="-1"' + (i ? '' : ' disabled') + ' title="위로">↑</button><button type="button" class="ib" data-mv="' + i + '" data-d="1"' + (i < Q.qs.length - 1 ? '' : ' disabled') + ' title="아래로">↓</button><button type="button" class="ib" data-dup="' + i + '" title="복제">복제</button><button type="button" class="ib del" data-del="' + i + '" title="삭제">삭제</button></div><div class="qzqb">' + body + '</div></div>';
    }).join('');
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
    if (d.f === 'text') { var before = (q.text.match(BL) || []).length; q.text = t.value; touch(); if (q.type === 'blank' && (q.text.match(BL) || []).length !== before) redrawKeep(); return; }
    if (d.f === 'opt') q.opts[+d.j].text = t.value;
    if (d.f === 'sans') q.ans = splitAns(t.value);
    if (d.f === 'blank') q.blanks[+d.j] = splitAns(t.value);
    if (d.f === 'time') q.time = Math.max(0, Math.min(600, parseInt(t.value, 10) || 0));
    if (d.f === 'exp') q.exp = t.value;
    touch();
  });
  sec.addEventListener('change', function (e) {
    var t = e.target, d = t.dataset;
    if (d.type != null) { setType(Q.qs[+d.type], t.value); touch(); draw(); return; }
    if (d.f === 'ans') { var q = Q.qs[+d.i], j = +d.j; q.ans = q.ans.filter(function (x) { return x !== j; }); if (t.checked) q.ans.push(j); q.ans.sort(); touch(); draw(); return; }
    if (d.f === 'text' || d.f === 'opt' || d.f === 'sans' || d.f === 'blank') draw();
  });
  sec.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !sec.contains(b)) return; var d = b.dataset;
    if (d.add) { Q.qs.push(newQ(d.add)); touch(); draw(); var last = $$('.qzq', sec).pop(); if (last) { last.scrollIntoView({ behavior: 'smooth', block: 'center' }); var ta = $('textarea', last); if (ta) ta.focus(); } return; }
    if (d.mv != null) { var i = +d.mv, k = i + (+d.d), a = Q.qs; var x = a[i]; a[i] = a[k]; a[k] = x; touch(); draw(); return; }
    if (d.dup != null) { var c = JSON.parse(JSON.stringify(Q.qs[+d.dup])); c.id = uid(); Q.qs.splice(+d.dup + 1, 0, c); touch(); draw(); return; }
    if (d.del != null) { if (!confirm((+d.del + 1) + '번 문제를 지울까요?')) return; Q.qs.splice(+d.del, 1); touch(); draw(); return; }
    if (d.ox != null) { Q.qs[+d.ox].ans = [d.v]; touch(); draw(); return; }
    if (d.optadd != null) { var qq = Q.qs[+d.optadd]; if (qq.opts.length < 5) qq.opts.push(opt()); touch(); draw(); return; }
    if (d.optdel) { var p = d.optdel.split('.'), q2 = Q.qs[+p[0]], j2 = +p[1]; q2.opts.splice(j2, 1); q2.ans = q2.ans.filter(function (x) { return x !== j2; }).map(function (x) { return x > j2 ? x - 1 : x; }); touch(); draw(); return; }
    if (d.att) { var pp = d.p.split('.'); attach(d.att).then(function (m) { if (!m) return; var q3 = Q.qs[+pp[0]]; if (pp[1] === 'q') q3.media = m; else q3.opts[+pp[1]].media = m; touch(); draw(); }); return; }
    if (d.rm) { var r = d.rm.split('.'), q4 = Q.qs[+r[0]]; if (r[1] === 'q') q4.media = null; else q4.opts[+r[1]].media = null; touch(); draw(); return; }
  });

  /* ---------- 새 퀴즈 · 보관함 · 내보내기 ---------- */
  function flush() { clearTimeout(saveT); if (dirty) autoSave(); }
  $('#qzNew').onclick = function () { flush(); Q = blankQuiz(); dirty = false; draw(); $('#qzName').focus(); };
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
  var HEAD = ['번호', '형식', '문제', '보기1', '보기2', '보기3', '보기4', '보기5', '정답', '제한시간(초)', '해설'];
  function xlsx() { return window.XLSX ? Promise.resolve(window.XLSX) : loadScript((window.CVL || {}).xlsx || 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js').then(function () { return window.XLSX; }); }
  $('#qzTpl').onclick = function () {
    xlsx().then(function (X) {
      var rows = [HEAD,
        [1, '객관식', '우리나라의 수도는 어디일까요?', '부산', '서울', '대구', '광주', '', 2, 20, '서울은 600년 넘게 수도였습니다.'],
        [2, '객관식', '과일을 모두 고르세요.', '사과', '당근', '바나나', '', '', '1,3', 20, '정답이 여러 개면 쉼표로'],
        [3, 'OX', '지구는 태양 주위를 돈다.', '', '', '', '', '', 'O', 10, ''],
        [4, '주관식', '1년은 몇 개월일까요? (숫자만)', '', '', '', '', '', '12 / 열두', 15, '인정할 답이 여러 개면 / 로'],
        [5, '빈칸', '봄 다음은 ___, 그다음은 ___ 입니다.', '', '', '', '', '', '여름 ; 가을', 30, '빈칸이 여러 개면 정답을 ; 로 나눔']];
      var ws = X.utils.aoa_to_sheet(rows); ws['!cols'] = [{ wch: 5 }, { wch: 8 }, { wch: 40 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 14 }, { wch: 11 }, { wch: 30 }];
      var guide = X.utils.aoa_to_sheet([
        ['쓱툴 퀴즈 양식 쓰는 법'], [''],
        ['1. 「문제」 시트의 예시 줄(2~6행)을 지우고, 한 줄에 문제 하나씩 씁니다. 1행 머리글은 지우거나 바꾸지 마세요.'],
        ['2. 형식: 객관식 / OX / 주관식 / 빈칸 중 하나'],
        ['3. 객관식: 보기1~보기5에 보기를 쓰고(2~5개), 정답에 보기 번호를 씁니다. 정답이 여러 개면 1,3 처럼 쉼표로.'],
        ['4. OX: 정답에 O 또는 X'],
        ['5. 주관식: 정답에 답을 씁니다. 인정할 답이 여러 개면 / 로 나눕니다. (예: 서울 / 서울특별시)'],
        ['6. 빈칸: 문제 글에서 빈칸 자리에 ___ (밑줄 3개)를 씁니다. 정답은 빈칸 순서대로 ; 로 나눕니다. (예: 여름 ; 가을)'],
        ['7. 제한시간(초): 비우면 20초, 0이면 시간 제한 없음'],
        ['8. 그림·소리는 엑셀에 넣지 않습니다. 양식을 올린 뒤 쓱툴 화면에서 문제·보기마다 「+ 그림」「+ 소리」로 붙이세요.'],
        ['9. 다 썼으면 저장하고 쓱툴 퀴즈 화면에서 「② 채운 양식 올리기」를 누르세요.']]);
      guide['!cols'] = [{ wch: 110 }];
      var wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, '문제'); X.utils.book_append_sheet(wb, guide, '쓰는 법');
      X.writeFile(wb, '쓱툴_퀴즈_양식.xlsx');
    }).catch(function () { tst('양식을 만들지 못했습니다. 인터넷 연결을 확인해 주세요'); });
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
      var C = { type: col('형식'), text: col('문제'), ans: col('정답'), time: H.findIndex(function (h) { return /^제한시간/.test(h); }), exp: col('해설'), o: [1, 2, 3, 4, 5].map(function (k) { return col('보기' + k); }) };
      var out = [], warn = [];
      rows.slice(hi + 1).forEach(function (row, ri) {
        var g = function (c) { return c < 0 ? '' : String(row[c] == null ? '' : row[c]).trim(); };
        var text = g(C.text); if (!text) return;
        var tname = g(C.type).replace(/\s/g, '').toLowerCase(), type = TYPE_IN[tname] || TYPE_IN[g(C.type)] || 'mc';
        var q = newQ(type); q.text = text; q.exp = g(C.exp);
        var tm = g(C.time); q.time = tm === '' ? 20 : Math.max(0, Math.min(600, parseInt(tm, 10) || 0));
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

  /* ---------- 화면 퀴즈 진행 ---------- */
  var P = null;
  function mediaPlay(m, big) { if (!m) return ''; return m.k === 'img' ? '<img src="' + m.d + '" alt="">' : '<audio src="' + m.d + '" controls' + (big ? ' data-auto="1"' : '') + '></audio>'; }
  function qText(q) { var n = 0; return esc(q.text).replace(/\n/g, '<br>').replace(BL, function () { n++; return '<span class="bl">&nbsp;' + n + '&nbsp;</span>'; }); }
  function ansText(q) {
    if (q.type === 'mc') return '정답: ' + q.ans.map(function (j) { return (j + 1) + '번' + (q.opts[j] && q.opts[j].text ? ' ' + q.opts[j].text : ''); }).join(', ');
    if (q.type === 'ox') return '정답: ' + q.ans[0];
    if (q.type === 'short') return '정답: ' + q.ans.join(' / ');
    if (q.type === 'blank') return q.blanks.map(function (b, i) { return (i + 1) + ': ' + b.join(' / '); }).join('   ');
    return '';
  }
  function show() {
    var w = P.el, i = P.i, q = Q.qs[i];
    clearInterval(P.tm); w.classList.remove('rev'); P.rev = false;
    $('.qzpn', w).textContent = (i + 1) + ' / ' + Q.qs.length + ' · ' + TYPES[q.type];
    var body = '<div class="qzpq">' + qText(q) + '</div>' + (q.media ? '<div class="qzpm">' + mediaPlay(q.media, true) + '</div>' : '');
    if (q.type === 'mc') { var n = q.opts.length; body += '<div class="qzpo ' + (n === 3 ? 'n3' : n === 5 ? 'n5' : '') + '">' + q.opts.map(function (o, j) { return '<div class="qzpi' + (q.ans.indexOf(j) >= 0 ? ' ok' : '') + '" style="background:' + OPC[j] + '"><span class="k">' + MARK[j] + '</span><span class="c">' + (o.text ? '<span>' + esc(o.text) + '</span>' : '') + mediaPlay(o.media) + '</span></div>'; }).join('') + '</div>'; }
    if (q.type === 'ox') body += '<div class="qzpox">' + ['O', 'X'].map(function (v, j) { return '<div class="' + (q.ans[0] === v ? 'ok' : '') + '" style="background:' + OXC[j] + '">' + v + '</div>'; }).join('') + '</div>';
    if (q.type !== 'mc' && q.type !== 'ox') body += '<div class="qzpa">' + esc(ansText(q)) + '</div>';
    if (q.type === 'mc' || q.type === 'ox') body += '';
    if (q.exp) body += '<div class="qzpe">' + esc(q.exp) + '</div>';
    $('.qzpb', w).innerHTML = body;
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
  function end() { clearInterval(P.tm); $('.qzpb', P.el).innerHTML = '<div class="qzpend">수고하셨습니다!</div><div class="qzpe" style="opacity:1">' + esc(Q.name || '퀴즈') + ' · ' + Q.qs.length + '문제</div>'; $('#qzpNext').textContent = '처음부터'; P.rev = 'end'; $('.qztm', P.el).style.visibility = 'hidden'; $('.qzps', P.el).textContent = ''; }
  function close() { if (!P) return; clearInterval(P.tm); $$('audio', P.el).forEach(function (a) { a.pause(); }); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} P.el.remove(); document.removeEventListener('keydown', P.key); P = null; }
  $('#qzPlay').onclick = function () {
    if (!Q.qs.length) return tst('먼저 문제를 만들어 주세요');
    var bad = Q.qs.map(function (q, i) { return problems(q).length ? i + 1 : 0; }).filter(Boolean);
    if (bad.length && !confirm('확인이 필요한 문제가 있습니다: ' + bad.join(', ') + '번\n그래도 시작할까요?')) return;
    flush();
    var w = document.createElement('div'); w.className = 'qzp';
    w.innerHTML = '<div class="qzpt"><b>' + esc(Q.name || '퀴즈') + '</b><span class="qzpn"></span><span class="sp"></span><span class="qzps" style="font-size:22px;font-weight:800;color:#ffd43b"></span><button type="button" id="qzpFs" title="전체화면">⛶</button><button type="button" id="qzpX" title="끝내기 (Esc)">✕ 닫기</button></div><div class="qztm"><i></i></div><div class="qzpb"></div>' +
      '<div class="qzpf"><button type="button" id="qzpPrev">← 이전</button><button type="button" id="qzpNext" class="pri">정답 공개</button></div>';
    document.body.appendChild(w);
    P = { el: w, i: 0, rev: false, tm: 0 };
    P.key = function (e) { if (/INPUT|TEXTAREA/.test((e.target || {}).tagName)) return; if (e.key === 'Escape' && !document.fullscreenElement) close(); else if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); $('#qzpNext').click(); } else if (e.key === 'ArrowLeft') $('#qzpPrev').click(); };
    document.addEventListener('keydown', P.key);
    $('#qzpX').onclick = close;
    $('#qzpFs').onclick = function () { try { document.fullscreenElement ? document.exitFullscreen() : w.requestFullscreen(); } catch (e) {} };
    $('#qzpPrev').onclick = function () { if (P.i > 0) { $$('audio', w).forEach(function (a) { a.pause(); }); P.i--; show(); } };
    $('#qzpNext').onclick = function () { if (P.rev === 'end') { P.i = 0; show(); } else next(); };
    try { w.requestFullscreen && w.requestFullscreen().catch(function () {}); } catch (e) {}
    show();
  };

  /* ---------- QR 실시간 퀴즈 (2단계) ---------- */
  var L = null;
  function api(fn, args) { return window.toolApi(fn, args); }
  function norm(s) { return String(s || '').replace(/\s+/g, '').toLowerCase(); }
  function grade(q, a) {
    if (a == null) return false;
    if (q.type === 'mc') { var x = [].concat(a).map(Number).sort().join(','), y = q.ans.slice().sort().join(','); return x === y; }
    if (q.type === 'ox') return a === q.ans[0];
    if (q.type === 'short') return q.ans.some(function (v) { return norm(v) === norm(a); });
    if (q.type === 'blank') { var n = (q.text.match(BL) || []).length; return n > 0 && [].concat(a).length >= n && q.blanks.slice(0, n).every(function (acc, i) { return (acc || []).some(function (v) { return norm(v) === norm([].concat(a)[i]); }); }); }
    return false;
  }
  function pts(q, ms) {
    if (L.mode === 'count') return 1;
    var lim = q.time > 0 ? q.time * 1000 : 20000;
    return Math.round(1000 * (1 - 0.5 * Math.min(1, ms / lim)));
  }
  function ranked() { return Object.keys(L.pl).map(function (pid) { var s = L.sc[pid] || { s: 0, ok: 0 }; return { pid: pid, n: L.pl[pid], s: s.s, ok: s.ok }; }).sort(function (a, b) { return b.s - a.s || b.ok - a.ok || (a.n < b.n ? -1 : 1); }); }
  function scMap(lastI) {
    var R = ranked(), out = {}, rank = 0, prev = null;
    R.forEach(function (r, k) { if (prev === null || r.s !== prev) { rank = k + 1; prev = r.s; } var s = L.sc[r.pid] || {}; var last = lastI == null ? -1 : (s.last && s.last.i === lastI ? (s.last.ok ? 1 : 0) : -1); out[r.pid] = [r.s, rank, last, s.last && s.last.i === lastI ? s.last.g : 0]; });
    return out;
  }
  function phoneQ(q) {
    var o = { type: q.type, text: q.text, time: q.time || 0, media: !!q.media };
    if (q.type === 'mc') { o.opts = q.opts.map(function (x) { return x.text || ''; }); o.multi = q.ans.length > 1; o.media = o.media || q.opts.some(function (x) { return x.media; }); }
    if (q.type === 'blank') o.nbl = (q.text.match(BL) || []).length;
    return o;
  }
  function lset(s) { return api('qzSet', [L.id, L.key, s]).then(function (r) { if (r && r.gone) throw new Error('퀴즈방이 닫혔습니다'); return r; }); }
  function qrURL(url) { return (window.qrReady || (window.qrReady = loadScript(window.QRLIB || 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'))).then(function () { var q = qrcode(0, 'M'); q.addData(url); q.make(); return q.createDataURL(10, 2); }); }
  var lcss = document.createElement('style');
  lcss.textContent = '.qzlob{display:flex;gap:4vw;align-items:center;justify-content:center;flex-wrap:wrap}.qzlob img{width:min(34vw,46vh);background:#fff;border-radius:16px;padding:10px;image-rendering:pixelated}' +
    '.qzlobr{max-width:560px}.qzlobr .u{font-size:clamp(16px,1.8vw,26px);color:#ccc;word-break:break-all}.qzlobr .c{font-size:clamp(40px,6vw,90px);font-weight:900;letter-spacing:.08em;color:#ffd43b}' +
    '.qznames{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;max-height:30vh;overflow:auto}.qznames span{background:rgba(255,255,255,.12);border-radius:99px;padding:6px 14px;font-size:clamp(14px,1.5vw,20px);font-weight:700;animation:qzin .3s}' +
    '@keyframes qzin{from{transform:scale(.6);opacity:0}}.qzcnt{font-size:clamp(16px,1.8vw,26px);font-weight:800;color:#8ce99a}' +
    '.qzpi .cn{margin-left:auto;font-size:.9em;font-weight:900;background:rgba(0,0,0,.28);border-radius:99px;padding:2px 12px;opacity:0}.qzp.rev .qzpi .cn{opacity:1}' +
    '.qzrk{width:min(900px,90vw);display:grid;gap:1.2vh}.qzrk div{display:flex;align-items:center;gap:14px;background:rgba(255,255,255,.08);border-radius:12px;padding:1.4vh 18px;font-size:clamp(18px,2.4vw,34px);font-weight:800;animation:qzin .4s both}' +
    '.qzrk div b{margin-left:auto;color:#ffd43b}.qzrk div i{font-style:normal;width:1.6em;color:#aaa}.qzrk div.g1{background:#ffd43b;color:#111}.qzrk div.g1 b,.qzrk div.g1 i{color:#111}' +
    '.qzsetb{background:#fff;color:#111;border-radius:14px;padding:22px;max-width:420px;width:100%}.qzsetb h3{margin:0 0 12px}.qzsetb label{display:flex;gap:8px;align-items:flex-start;padding:10px;border:1.5px solid #e4e4e4;border-radius:10px;margin-bottom:8px;cursor:pointer}' +
    '.qzsetb label small{display:block;color:#666;font-weight:400}.qzsetb .row{display:flex;gap:8px;justify-content:flex-end;margin-top:10px}';
  document.head.appendChild(lcss);
  var liveBtn = document.createElement('button'); liveBtn.className = 'btn pri'; liveBtn.type = 'button'; liveBtn.id = 'qzLive'; liveBtn.textContent = '▶ QR 실시간 퀴즈'; $('#qzPlay').insertAdjacentElement('afterend', liveBtn); $('#qzPlay').classList.remove('pri');
  liveBtn.onclick = function () {
    if (!Q.qs.length) return tst('먼저 문제를 만들어 주세요');
    var bad = Q.qs.map(function (q, i) { return problems(q).length ? i + 1 : 0; }).filter(Boolean);
    if (bad.length) return tst('확인이 필요한 문제가 있습니다: ' + bad.join(', ') + '번 (실시간 퀴즈는 정답이 모두 있어야 채점됩니다)');
    flush();
    var w = document.createElement('div'); w.className = 'qzlib';
    w.innerHTML = '<div class="qzsetb"><h3>QR 실시간 퀴즈</h3><label><input type="radio" name="qzm" value="speed" checked><span><b>빨리 맞힐수록 점수 더</b><small>정답이면 500~1000점 · 빨리 낼수록 높음 (카훗 방식)</small></span></label><label><input type="radio" name="qzm" value="count"><span><b>맞힌 개수</b><small>정답 하나에 1점 · 속도는 상관없음</small></span></label><div class="row"><button class="btn" type="button" data-x="1">취소</button><button class="btn pri" type="button" data-go="1">퀴즈방 열기</button></div></div>';
    w.onclick = function (e) { var d = e.target.dataset || {}; if (e.target === w || d.x) return w.remove(); if (d.go) { var m = $('input[name=qzm]:checked', w).value; w.remove(); openLive(m); } };
    document.body.appendChild(w);
  };
  function openLive(mode) {
    tst('퀴즈방을 여는 중…');
    api('qzOpen', [Q.name || '퀴즈']).then(function (r) {
      L = { id: r.id, key: r.key, url: r.url, mode: mode, pl: {}, sc: {}, resp: [], i: -1, ph: 'lobby', poll: 0, tm: 0, busy: false };
      var w = document.createElement('div'); w.className = 'qzp'; L.el = w;
      w.innerHTML = '<div class="qzpt"><b>' + esc(Q.name || '퀴즈') + '</b><span class="qzpn">참가 대기</span><span class="sp"></span><span class="qzcnt" id="qzlC"></span><span class="qzps" style="font-size:22px;font-weight:800;color:#ffd43b"></span><button type="button" id="qzlFs" title="전체화면">⛶</button><button type="button" id="qzlX">✕ 끝내기</button></div><div class="qztm" style="visibility:hidden"><i></i></div><div class="qzpb"></div><div class="qzpf"><button type="button" id="qzlN" class="pri">시작하기</button></div>';
      document.body.appendChild(w);
      try { w.requestFullscreen && w.requestFullscreen().catch(function () {}); } catch (e) {}
      $('#qzlFs').onclick = function () { try { document.fullscreenElement ? document.exitFullscreen() : w.requestFullscreen(); } catch (e) {} };
      $('#qzlX').onclick = function () { if (L.ph !== 'end' && !confirm('퀴즈를 끝낼까요? 참여자 화면도 닫힙니다.')) return; liveClose(); };
      $('#qzlN').onclick = liveNext;
      L.key2 = function (e) { if (/INPUT|TEXTAREA/.test((e.target || {}).tagName)) return; if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); liveNext(); } };
      document.addEventListener('keydown', L.key2);
      qrURL(r.url).then(function (src) { lobby(src); }).catch(function () { lobby(''); });
      L.poll = setInterval(livePoll, 1600);
    }).catch(function (e) { tst('퀴즈방을 열지 못했습니다' + (e && e.message ? ': ' + e.message : '')); });
  }
  function lobby(src) {
    L.qr = src;
    $('.qzpb', L.el).innerHTML = '<div class="qzlob">' + (src ? '<img src="' + src + '" alt="QR">' : '') + '<div class="qzlobr"><div class="qzpq" style="text-align:left;font-size:clamp(22px,2.8vw,40px)">휴대폰으로 QR을 찍고<br>이름을 쓰면 참가!</div><div class="u">' + esc(L.url.replace(/^https:\/\//, '')) + '</div><div class="c">' + esc(L.id) + '</div><div class="qznames" id="qzlNm"></div></div></div>';
    names();
  }
  function names() { var b = $('#qzlNm'); var ks = Object.keys(L.pl); if (b) b.innerHTML = ks.length ? ks.map(function (k) { return '<span>' + esc(L.pl[k]) + '</span>'; }).join('') : '<span style="opacity:.5">아직 아무도 없어요</span>'; $('#qzlC').textContent = L.ph === 'q' ? '' : '참가 ' + ks.length + '명'; $('#qzlN').textContent = L.ph === 'lobby' ? '시작하기 (' + ks.length + '명)' : $('#qzlN').textContent; }
  function livePoll() {
    if (!L || L.busy) return; L.busy = true;
    api('qzPull', [L.id, L.key, L.ph === 'q' ? L.i : -1]).then(function (r) {
      L.busy = false; if (!r || r.gone) return;
      var before = Object.keys(L.pl).length; L.pl = r.players || {}; if (Object.keys(L.pl).length !== before) names();
      if (L.ph === 'q') { L.resp[L.i] = r.r || {}; var n = Object.keys(L.resp[L.i]).length, m = Object.keys(L.pl).length; $('#qzlC').textContent = '응답 ' + n + ' / ' + m; if (m && n >= m && !L.allT) L.allT = setTimeout(liveReveal, 900); }
    }, function () { L.busy = false; });
  }
  function liveShowQ() {
    var q = Q.qs[L.i], w = L.el; w.classList.remove('rev');
    $('.qzpn', w).textContent = (L.i + 1) + ' / ' + Q.qs.length + ' · ' + TYPES[q.type];
    var body = '<div class="qzpq">' + qText(q) + '</div>' + (q.media ? '<div class="qzpm">' + mediaPlay(q.media, true) + '</div>' : '');
    if (q.type === 'mc') { var n = q.opts.length; body += '<div class="qzpo ' + (n === 3 ? 'n3' : n === 5 ? 'n5' : '') + '">' + q.opts.map(function (o, j) { return '<div class="qzpi' + (q.ans.indexOf(j) >= 0 ? ' ok' : '') + '" style="background:' + OPC[j] + '"><span class="k">' + MARK[j] + '</span><span class="c">' + (o.text ? '<span>' + esc(o.text) + '</span>' : '') + mediaPlay(o.media) + '</span><span class="cn" data-cn="' + j + '"></span></div>'; }).join('') + '</div>'; }
    if (q.type === 'ox') body += '<div class="qzpox">' + ['O', 'X'].map(function (v, j) { return '<div class="' + (q.ans[0] === v ? 'ok' : '') + '" style="background:' + OXC[j] + ';flex-direction:column"><span>' + v + '</span><span class="cn" data-cn="' + v + '" style="font-size:.18em;opacity:0"></span></div>'; }).join('') + '</div>';
    if (q.type !== 'mc' && q.type !== 'ox') body += '<div class="qzpa">' + esc(ansText(q)) + '</div>';
    body += '<div class="qzpa" id="qzlRate" style="font-size:clamp(16px,2vw,28px);color:#fff"></div>' + (q.exp ? '<div class="qzpe">' + esc(q.exp) + '</div>' : '');
    $('.qzpb', w).innerHTML = body;
    var au = $('audio[data-auto]', w); if (au) { try { au.play().catch(function () {}); } catch (e) {} }
    clearInterval(L.tm); var bar = $('.qztm', w), fill = $('.qztm i', w);
    if (q.time > 0) { bar.style.visibility = ''; var end = Date.now() + q.time * 1000; var tick = function () { var left = Math.max(0, end - Date.now()); fill.style.width = (left / (q.time * 1000) * 100) + '%'; bar.classList.toggle('low', left < 5000); $('.qzps', w).textContent = Math.ceil(left / 1000) + '초'; if (!left) { clearInterval(L.tm); beep(); setTimeout(liveReveal, 1500); } }; tick(); L.tm = setInterval(tick, 250); }
    else { bar.style.visibility = 'hidden'; $('.qzps', w).textContent = ''; }
    $('#qzlN').textContent = '정답 공개'; $('#qzlC').textContent = '응답 0 / ' + Object.keys(L.pl).length;
  }
  function liveNext() {
    if (!L || L.lock) return;
    if (L.ph === 'lobby' || L.ph === 'rank') {
      if (L.ph === 'lobby' && !Object.keys(L.pl).length && !confirm('아직 참가자가 없습니다. 그래도 시작할까요?')) return;
      if (L.i >= Q.qs.length - 1) return liveEnd();
      L.lock = true; L.i++; L.ph = 'q'; L.allT = 0; L.resp[L.i] = {};
      liveShowQ();
      lset({ ph: 'q', i: L.i, n: Q.qs.length, q: phoneQ(Q.qs[L.i]), nplay: Object.keys(L.pl).length, sc: scMap(null) }).then(function () { L.lock = false; }, function (e) { L.lock = false; tst(e.message); });
      return;
    }
    if (L.ph === 'q') return liveReveal();
    if (L.ph === 'rev') return liveRank();
    if (L.ph === 'end') return liveClose();
  }
  function liveReveal() {
    if (!L || L.ph !== 'q') return; clearTimeout(L.allT); clearInterval(L.tm); L.ph = 'rev'; L.lock = true;
    api('qzPull', [L.id, L.key, L.i]).then(function (r) { if (r && r.r) { L.resp[L.i] = r.r; L.pl = r.players || L.pl; } }, function () {}).then(function () {
      var q = Q.qs[L.i], R = L.resp[L.i] || {}, cnt = {}, okN = 0, tot = 0;
      Object.keys(R).forEach(function (pid) {
        var a = R[pid][0], ms = R[pid][1], ok = grade(q, a), g = ok ? pts(q, ms) : 0; tot++;
        if (ok) okN++;
        var s = L.sc[pid] || (L.sc[pid] = { s: 0, ok: 0 }); s.s += g; if (ok) s.ok++; s.last = { i: L.i, ok: ok, g: g };
        [].concat(a).forEach(function (v) { cnt[v] = (cnt[v] || 0) + 1; });
      });
      var w = L.el; w.classList.add('rev'); $('.qzps', w).textContent = '';
      $$('[data-cn]', w).forEach(function (e) { var k = e.dataset.cn; e.textContent = (cnt[k] || 0) + '명'; e.style.opacity = 1; });
      $('#qzlRate').textContent = tot ? '정답 ' + okN + '명 / 응답 ' + tot + '명 (' + Math.round(okN * 100 / tot) + '%)' : '응답이 없습니다';
      $$('audio', w).forEach(function (a) { a.pause(); });
      $('#qzlN').textContent = '순위 보기 →';
      return lset({ ph: 'rev', i: L.i, n: Q.qs.length, q: phoneQ(q), ans: ansText(q), sc: scMap(L.i), nplay: Object.keys(L.pl).length });
    }).then(function () { L.lock = false; }, function (e) { L.lock = false; tst(e.message); });
  }
  function rankHTML(R, k) { return '<div class="qzrk">' + R.slice(0, k).map(function (r, i) { return '<div class="' + (i === 0 ? 'g1' : '') + '" style="animation-delay:' + (i * .08) + 's"><i>' + (i + 1) + '</i>' + esc(r.n) + '<b>' + r.s.toLocaleString() + (L.mode === 'count' ? '개' : '점') + '</b></div>'; }).join('') + '</div>'; }
  function liveRank() {
    L.ph = 'rank'; L.lock = true; var R = ranked(); $('#qzlC').textContent = '참가 ' + R.length + '명'; $('#qzlC').textContent = '참가 ' + R.length + '명';
    $('.qzpn', L.el).textContent = (L.i + 1) + ' / ' + Q.qs.length + ' · 순위'; $('.qztm', L.el).style.visibility = 'hidden';
    $('.qzpb', L.el).innerHTML = '<div class="qzpq">지금 순위</div>' + (R.length ? rankHTML(R, 5) : '<div class="qzpe" style="opacity:1">참가자가 없습니다</div>');
    $('#qzlN').textContent = L.i >= Q.qs.length - 1 ? '최종 결과 →' : '다음 문제 →';
    lset({ ph: 'rank', i: L.i, n: Q.qs.length, sc: scMap(L.i), top: R.slice(0, 5).map(function (r) { return [r.n, r.s]; }), nplay: R.length }).then(function () { L.lock = false; }, function (e) { L.lock = false; tst(e.message); });
  }
  function liveEnd() {
    L.ph = 'end'; var R = ranked();
    $('.qzpn', L.el).textContent = '최종 결과'; $('#qzlC').textContent = '참가 ' + R.length + '명';
    $('.qzpb', L.el).innerHTML = '<div class="qzpend">🏆 최종 순위</div>' + (R.length ? rankHTML(R, 10) : '') + '<div class="qzpf" style="padding:0"><button type="button" id="qzlXl">결과 엑셀로 저장</button></div>';
    $('#qzlN').textContent = '끝내기';
    $('#qzlXl').onclick = liveXlsx;
    lset({ ph: 'end', i: L.i, n: Q.qs.length, sc: scMap(null), top: R.slice(0, 10).map(function (r) { return [r.n, r.s]; }), nplay: R.length }).catch(function () {});
  }
  function liveXlsx() {
    xlsx().then(function (X) {
      var R = ranked(), wb = X.utils.book_new();
      var s1 = [['순위', '이름', L.mode === 'count' ? '맞힌 개수' : '점수', '맞힌 문제 수', '문제 수']].concat(R.map(function (r, i) { return [i + 1, r.n, r.s, r.ok, Q.qs.length]; }));
      var s2 = [['번호', '형식', '문제', '정답', '응답 수', '정답 수', '정답률(%)']].concat(Q.qs.map(function (q, i) { var Rr = L.resp[i] || {}, ks = Object.keys(Rr), ok = ks.filter(function (k) { return grade(q, Rr[k][0]); }).length; return [i + 1, TYPES[q.type], q.text, ansText(q).replace(/^정답: /, ''), ks.length, ok, ks.length ? Math.round(ok * 100 / ks.length) : '']; }));
      var s3h = ['이름'].concat(Q.qs.map(function (q, i) { return (i + 1) + '번'; }));
      var s3 = [s3h].concat(R.map(function (r) { return [r.n].concat(Q.qs.map(function (q, i) { var a = (L.resp[i] || {})[r.pid]; if (!a) return ''; var v = [].concat(a[0]).map(function (x) { return q.type === 'mc' ? (+x + 1) : x; }).join(q.type === 'mc' ? ',' : ' / '); return (grade(q, a[0]) ? 'O ' : 'X ') + v; })); }));
      X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(s1), '순위'); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(s2), '문제별'); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(s3), '응답 상세');
      var d = new Date(); X.writeFile(wb, fname(Q.name) + '_결과_' + (d.getMonth() + 1) + '월' + d.getDate() + '일.xlsx');
    }).catch(function () { tst('엑셀을 만들지 못했습니다'); });
  }
  function liveClose() {
    if (!L) return; clearInterval(L.poll); clearInterval(L.tm); clearTimeout(L.allT);
    api('qzClose', [L.id, L.key]).catch(function () {});
    $$('audio', L.el).forEach(function (a) { a.pause(); });
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
    document.removeEventListener('keydown', L.key2); L.el.remove(); L = null;
  }

  /* ---------- 시작: 마지막으로 쓰던 퀴즈 이어서 ---------- */
  listQ().then(function (L) { if (L[0] && !Q.qs.length) { Q = L[0]; draw(); } else draw(); }).catch(function () { draw(); });
  window.addEventListener('beforeunload', flush);
  draw();
})();
