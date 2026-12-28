// 연세척척재활의학과의원 관리자 데모 — 실장님 기준 10메뉴. 사이트와 같은 저장 키(yonsei.admin.v1), 로그인 상태만 sessionStorage.
(function () {
  var KEY = 'yonsei.admin.v1';
  var SEED = JSON.parse(document.getElementById('seed').textContent);
  var RULES = window.YC_RULES || [];
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(s) { localStorage.setItem(KEY, JSON.stringify(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(iso) { var d = new Date(iso); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function log(s, what) { s.log = s.log || []; s.log.unshift({ at: new Date().toISOString(), who: '실장(데모)', what: what }); }
  var $ = function (q, r) { return (r || document).querySelector(q); };
  var view = $('#view');

  // 처음 열 때 예시 데이터 심기(한 번만)
  var S0 = load();
  if (!S0.seeded) {
    S0.seeded = SEED.built; S0.inquiries = (S0.inquiries || []).concat(SEED.inquiries); S0.log = (S0.log || []).concat(SEED.log);
    S0.drafts = SEED.drafts; save(S0);
  }

  // 화면 안 확인 상자(alert/confirm 대신)
  function ask(msg, ok) { $('#dlg-msg').textContent = msg; $('#dlg').hidden = false; $('#dlg-ok').onclick = function () { $('#dlg').hidden = true; ok && ok(); }; $('#dlg-no').onclick = function () { $('#dlg').hidden = true; }; }

  // 로그인(데모 — 실제 운영은 서버 확인)
  function enter() { $('#login').hidden = true; $('#app').hidden = false; route(); }
  $('#lf').addEventListener('submit', function (e) {
    e.preventDefault();
    if ($('#lid').value === 'yonsei' && $('#lpw').value === 'demo1234') { sessionStorage.setItem('yonsei.login', '1'); enter(); }
    else $('#lerr').textContent = '아이디나 비밀번호가 맞지 않습니다. 시연용 계정은 아래에 적혀 있습니다.';
  });
  $('#logout').onclick = function () { sessionStorage.removeItem('yonsei.login'); location.reload(); };
  window.addEventListener('hashchange', route);

  function chip() { return '<span class="ex">예시 데이터</span>'; }
  function head(t, sub) { return '<h1>' + t + '</h1>' + (sub ? '<p class="sub">' + sub + '</p>' : ''); }

  var R = {
    home: function (s) {
      var newQ = (s.inquiries || []).filter(function (x) { return x.status === '새 문의'; }).length;
      var waitD = (s.drafts || []).filter(function (d) { return !d.done && d.grade === '승인'; }).length;
      var todo = newQ ? '새 문의 ' + newQ + '건에 전화해 주세요.' : waitD ? '원장님 승인을 기다리는 진료 글이 ' + waitD + '개 있습니다.' : '할 일 없음';
      return head('지금 하실 일') + '<p class="todo">' + esc(todo) + '</p>' +
        '<div class="kpis"><div><b>' + newQ + '</b><span>새 문의</span></div><div><b>' + waitD + '</b><span>승인 대기 글</span></div><div><b>' + SEED.pending.length + '</b><span>확인 필요 칸</span></div></div>' +
        '<h2>병원 확인 뒤 채울 칸</h2><p class="hint">사이트에 \'확인 필요\'로 보이는 칸입니다. 병원 답을 받으면 해당 메뉴에서 채웁니다.</p><ol class="plist">' +
        SEED.pending.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ol>';
    },
    hours: function (s) {
      var h = s.hours || {}, c = s.closure || {};
      var rows = [['weekday', '평일(월~금)', '형식 예: 10:00 ~ 20:00'], ['sat', '토요일', '형식 예: 10:00 ~ 15:00'], ['lunch', '점심시간', '형식 예: 12:00 ~ 13:00'], ['sun', '일요일·공휴일', '예: 휴진']];
      return head('진료시간·휴진 공지', '여기 적은 값이 홈 첫 화면과 진료시간 쪽에 글자로 바로 나옵니다. 병원 확인 전에는 비워 두면 사이트에 \'확인 필요\'로 보입니다.') +
        '<form id="fh" class="fm">' + rows.map(function (r) { return '<label>' + r[1] + '<input name="' + r[0] + '" value="' + esc(h[r[0]] || '') + '" placeholder="' + r[2] + '" maxlength="40"></label>'; }).join('') +
        '<button class="btn btn-p btn-sm">진료시간 저장</button></form>' +
        '<h2>임시 휴진 공지</h2><form id="fc" class="fm"><label>시작일<input type="date" name="from" value="' + esc(c.from || '') + '"></label><label>끝일<input type="date" name="to" value="' + esc(c.to || '') + '"></label><label class="wide">공지 문구<input name="text" maxlength="80" value="' + esc(c.text || '') + '" placeholder="예: 학회 참석으로 오후 진료를 쉽니다"></label>' +
        '<button class="btn btn-p btn-sm">공지 올리기</button> <button type="button" class="btn btn-o btn-sm" id="fc-del">공지 내리기</button></form>' +
        '<p class="hint">올린 공지는 끝일이 지나면 사이트에서 저절로 내려갑니다. <a href="/yonsei-chukchuk-demo/" target="_blank">사이트에서 보기</a></p>';
    },
    banner: function (s) {
      var bs = s.banners || {}, today = new Date().toISOString().slice(0, 10);
      function form(k, name, where, def, ph) {
        var b = bs[k] || def, live = b.on && b.title && (!b.from || b.from <= today) && (!b.to || b.to >= today);
        return '<h2>' + name + ' <span class="st' + (live ? ' ok">보이는 중' : '">꺼짐') + '</span></h2><p class="hint">나오는 곳: ' + where + '</p><form class="fm" data-bnf="' + k + '">' +
          '<label class="wide">제목<input name="title" maxlength="40" value="' + esc(b.title) + '" placeholder="' + ph + '"></label><label class="wide">설명<textarea name="text" rows="3" maxlength="160">' + esc(b.text) + '</textarea></label>' +
          '<label class="wide">누르면 갈 주소<input name="link" value="' + esc(b.link) + '" placeholder="https:// 로 시작하는 주소(없으면 비워 두세요)"></label>' +
          '<label>시작일<input type="date" name="from" value="' + esc(b.from || '') + '"></label><label>끝일<input type="date" name="to" value="' + esc(b.to || '') + '"></label>' +
          '<label class="wide ck"><input type="checkbox" name="on"' + (b.on ? ' checked' : '') + '> 사이트에 보이기</label>' + (k === 'study' ? '<label class="wide ck"><input type="checkbox" name="pop"' + (b.pop !== false ? ' checked' : '') + '> 홈에 들어올 때 팝업으로도 띄우기</label>' : '') + '<p class="bad wide" data-bn-err></p><button class="btn btn-p btn-sm">배너 저장</button></form>';
      }
      return head('배너', '홈페이지에 띄울 안내를 켜고 끕니다. 끝일이 지나면 저절로 내려갑니다. 저장할 때 의료광고 금칙어를 함께 봅니다.') +
        form('study', '임상연구 배너', '홈 팝업 · 홈·무릎 진료·재생치료센터 큰 배너 · 나머지 쪽 맨 위 띠', { on: true, title: SEED.study.title, text: SEED.study.text, link: SEED.study.link }, '') +
        form('event', '원내 소식 배너', '홈', { on: true, title: SEED.event.title, text: SEED.event.text, link: '', to: SEED.event.to }, '예: 설 연휴 진료 안내') +
        form('immune', '면역주사 안내 배너', '홈', { on: true, title: SEED.immune.title, text: SEED.immune.text, link: '' }, '') +
        '<p class="hint">대상·인원·부작용은 연구 자료와 같아야 해서 여기서 바꾸지 않습니다. <a href="/yonsei-chukchuk-demo/" target="_blank">사이트에서 보기</a></p>';
    },
    doctors: function (s) {
      var d = Object.assign({}, SEED.doctor), o = s.overrides || {};
      ['name', 'role', 'spec', 'main'].forEach(function (k) { if (o['doctor|' + k] != null) d[k] = o['doctor|' + k].replace(/<[^>]+>/g, ''); });
      var car = o['doctor|career'] != null ? o['doctor|career'].replace(/<\/li>/g, '\n').replace(/<[^>]+>/g, '').trim() : d.career.join('\n');
      return head('의료진', '저장하면 홈·의료진·진료 쪽의 의료진 칸이 함께 바뀝니다. 함께 진료하는 원장님 ' + SEED.hiddenDoctors + '분은 명단 확인 전이라 사이트에 이름을 싣지 않았습니다.') +
        '<form id="fd" class="fm"><label>이름<input name="name" value="' + esc(d.name) + '" maxlength="10"></label><label>직함<input name="role" value="' + esc(d.role) + '" maxlength="12"></label>' +
        '<label class="wide">전문의 과목(정식 명칭)<input name="spec" value="' + esc(d.spec) + '" maxlength="30"></label><label class="wide">주요 진료<input name="main" value="' + esc(d.main) + '" maxlength="60"></label>' +
        '<label class="wide">약력(한 줄에 하나)<textarea name="career" rows="8">' + esc(car) + '</textarea></label><button class="btn btn-p btn-sm">의료진 저장</button></form>' +
        '<p class="hint">사진 바꾸기·근무 요일·순서는 운영판에서 붙입니다(데모에서는 글자만).</p>';
    },
    drafts: function (s) {
      var ds = s.drafts || [];
      return head('진료 글 승인', 'AI 가 질문에 맞춰 쓴 초안을 원장님이 읽고 승인하면 자주 묻는 질문에 올라갑니다. 의료광고 금칙어가 남아 있으면 게시 단추가 꺼집니다. 진료비·부작용·원장 소견은 AI 가 초안을 쓰지 않습니다(사람만).') +
        ds.map(function (d) {
          var hits = check(d.a);
          var st = d.done ? '<span class="st ok">게시됨</span>' : d.grade === '사람만' ? '<span class="st">원장님이 직접</span>' : hits.length ? '<span class="st bad">금칙어 ' + hits.length + '</span>' : '<span class="st ok">점검 통과</span>';
          return '<article class="card" data-id="' + d.id + '"><p class="q">' + esc(d.q) + ' ' + st + '</p><p class="meta">올라갈 곳 ' + esc(d.page) + ' · 등급 ' + esc(d.grade) + ' ' + chip() + '</p>' +
            (d.grade === '사람만' ? '<p>' + esc(d.note || 'AI 초안 없음. 원장님이 직접 씁니다.') + '</p>' :
              '<textarea rows="3" data-a>' + esc(d.a) + '</textarea>' + (hits.length ? '<p class="bad">' + hits.map(function (h) { return esc(h.m) + ' — ' + esc(h.hint); }).join('<br>') + '</p><button type="button" class="btn btn-o btn-sm" data-fix>추천 문장으로 바꾸기</button> ' : '') +
              (d.done ? '' : '<button type="button" class="btn btn-p btn-sm" data-ok' + (hits.length ? ' disabled' : '') + '>원장 승인·게시</button>')) + '</article>';
        }).join('');
    },
    inbox: function (s) {
      var q = s.inquiries || [];
      return head('문의 접수함', '사이트 상담 문의 쪽에서 남긴 글이 여기 쌓입니다. 상태: 새 문의 → 연락함 → 완료 / 취소.') +
        '<p><button class="btn btn-o btn-sm" id="csv">CSV 내려받기</button></p><table class="t"><thead><tr><th>번호·시각</th><th>이름·연락처</th><th>종류·내용</th><th>상태</th><th>메모</th></tr></thead><tbody>' +
        q.map(function (x, i) { return '<tr><td>' + esc(x.no) + '<br><small>' + fmt(x.at) + '</small>' + (x.example ? '<br>' + chip() : '') + '</td><td>' + esc(x.name) + '<br>' + esc(x.tel) + '</td><td><b>' + esc(x.topic) + '</b><br>' + esc(x.msg) + '</td><td><select data-st="' + i + '">' + ['새 문의', '연락함', '완료', '취소'].map(function (o) { return '<option' + (o === x.status ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select></td><td><input data-memo="' + i + '" value="' + esc(x.memo) + '" maxlength="100"></td></tr>'; }).join('') + '</tbody></table>';
    },
    fees: function (s) {
      var f = s.fees || { items: {} };
      return head('비급여 표', '기준 날짜를 적어야 게시됩니다. 금액은 병원 비급여 진료비용 표 원본 그대로 적어 주세요(범위면 "40,000 ~ 120,000").') +
        '<form id="ff" class="fm"><label>기준 날짜<input type="date" name="date" value="' + esc(f.date || '') + '"></label>' +
        SEED.fees.map(function (g) { return '<h2>' + esc(g.group) + '</h2>' + g.items.map(function (i) { return '<label>' + esc(i) + '<input name="' + esc(i) + '" value="' + esc((f.items || {})[i] || (SEED.feeValues || {})[i] || '') + '" placeholder="금액(원)" maxlength="40"></label>'; }).join(''); }).join('') +
        '<button class="btn btn-p btn-sm">비급여 표 저장</button></form>';
    },
    edit: function () {
      return head('문구 수정', '사이트 화면에서 점선 칸을 눌러 바로 고칩니다. 고친 문구는 이 브라우저에 저장되고 변경 기록에 남습니다.') +
        '<p class="pg">' + SEED.pages.slice(0, 4).map(function (p) { return '<button type="button" class="btn btn-o btn-sm" data-pg="' + p.url + '">' + esc(p.url === '/' ? '홈' : p.title.split(' | ')[0].split(' — ')[0]) + '</button>'; }).join(' ') + ' <a href="/yonsei-chukchuk-demo/?edit=1" target="_blank">새 창에서 크게</a> <button type="button" class="btn btn-o btn-sm" id="reset-ov">모두 처음 문구로</button></p>' +
        '<iframe id="ifr" src="/yonsei-chukchuk-demo/?edit=1" title="문구 수정 화면"></iframe>';
    },
    log: function (s) {
      return head('변경 기록', '누가 언제 무엇을 바꿨는지 남습니다.') + '<table class="t"><thead><tr><th>시각</th><th>누가</th><th>무엇을</th></tr></thead><tbody>' +
        (s.log || []).map(function (l) { return '<tr><td>' + fmt(l.at) + '</td><td>' + esc(l.who) + '</td><td>' + esc(l.what) + '</td></tr>'; }).join('') + '</tbody></table>';
    },
    monitor: function (s) {
      var m = monitorEx(), real = (s.events || []);
      function d(a, b) { if (b === 0) return '<span class="dl">—</span>'; var p = Math.round((a - b) / b * 100); return '<span class="dl ' + (p >= 0 ? 'up' : 'dn') + '">' + (p >= 0 ? '▲ ' : '▼ ') + Math.abs(p) + '%</span>'; }
      function kpi(t, a, b, unit) { return '<div><span>' + t + '</span><b>' + a.toLocaleString() + (unit || '') + '</b><em>그 전 7일 ' + b.toLocaleString() + ' ' + d(a, b) + '</em></div>'; }
      function nm(t, why) { return '<div class="nm"><span>' + t + '</span><b>미측정</b><em>' + why + '</em></div>'; }
      var max = Math.max.apply(null, m.days.map(function (x) { return x.v; }));
      return head('모니터', '최근 7일과 그 전 7일을 견줍니다. 방문은 들어온 경로별로 나눠 봅니다. 아직 재지 않은 칸은 0이 아니라 <b>미측정</b>으로 두고, 다음 집계 시각을 적습니다.') +
        '<p class="hint demo-note">' + chip() + ' 방문·조회·접수·누름 숫자는 화면 모양을 보이는 예시 값입니다. 게시 뒤 운영 서버를 붙이면 실제 집계로 바뀝니다. 이 브라우저에서 실제로 남은 기록: 쪽 보기 ' + real.filter(function (e) { return e.t === 'view'; }).length + '번, 전화 누름 ' + real.filter(function (e) { return e.t === 'tel'; }).length + '번.</p>' +
        '<h2>최근 7일 <small class="ex">예시</small></h2><div class="kpis mon-k">' +
          kpi('방문', m.w.visit, m.p.visit) + kpi('조회수', m.w.views, m.p.views) + kpi('상담 접수', m.w.leads, m.p.leads, '건') + kpi('전화·상담 단추 누름', m.w.clicks, m.p.clicks, '번') +
          nm('AI 답에 우리 링크·이름', '게시 뒤 첫 주 월요일 09:00 첫 측정') + nm('검색에 색인된 쪽', '검색 등록 뒤 매주 월요일 확인') + '</div>' +
        '<h2>들어온 경로별 방문 <small class="ex">예시</small></h2><table class="t mon-t"><thead><tr><th>경로</th><th>최근 7일</th><th>그 전 7일</th><th>변화</th></tr></thead><tbody>' +
          m.src.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td><td>' + d(r[1], r[2]) + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<p class="hint">경로 나눔: 네이버 검색 · 구글 검색 · AI 답변(ChatGPT·Gemini 등에서 넘어옴) · 기타(빙·다음·SNS·광고) · 직접·앱·내부.</p>' +
        '<h2>날짜별 방문 30일 <small class="ex">예시</small></h2><svg class="spark" viewBox="0 0 600 120" role="img" aria-label="날짜별 방문 추이 30일(예시)">' + m.days.map(function (x, i) { var h = x.v / max * 100; return '<rect x="' + (i * 20 + 2) + '" y="' + (110 - h) + '" width="14" height="' + h + '" fill="#234376" fill-opacity="' + (x.w ? .35 : (i >= 23 ? .95 : .6)) + '"></rect>'; }).join('') + '</svg><p class="hint">진한 막대 = 최근 7일 · 옅은 막대 = 일요일·공휴일</p>' +
        '<h2>많이 본 쪽 <small class="ex">예시</small></h2><table class="t mon-t"><thead><tr><th>쪽</th><th>조회(7일)</th></tr></thead><tbody>' + m.top.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td>' + r[1] + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<h2>AI 답</h2><table class="t mon-t"><thead><tr><th>질문 묶음</th><th>질문 수</th><th>ChatGPT</th><th>Gemini</th><th>Claude</th></tr></thead><tbody>' +
          [['지역(길동·강동 + 증상)', 18], ['정보(치료·질환·비용)', 20], ['이름(연세척척재활의학과 …)', 12]].map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td class="nmc">미측정</td><td class="nmc">미측정</td><td class="nmc">미측정</td></tr>'; }).join('') + '</tbody></table>' +
        '<p class="hint">인용 = 답에 우리 홈페이지 링크가 붙음, 언급 = 답에 병원 이름이 나옴. 매주 물어 7일 값과 지난주 대비를 적습니다.</p>' +
        '<h2>AEO 준비도</h2><table class="t mon-t"><thead><tr><th>점검</th><th>상태</th></tr></thead><tbody>' + (SEED.aeo || []).map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<h2>영업 관리 연결</h2><p class="hint">운영 서버를 붙이면 그로스AX 영업 관리가 이 숫자를 6시간마다 읽어 최근 7일과 그 전 7일의 변화를 봅니다. 읽기 열쇠는 관리자 \u2018연동\u2019에서 직접 만들어 넣습니다. 지금은 정적 미리보기라 통계 창구가 열려 있지 않습니다.</p>';
    },
    stats: function (s) {
      var real = (s.events || []);
      var ex = example();
      var days = ex.days;
      var max = Math.max.apply(null, days.map(function (d) { return d.v; }));
      var funnel = [['방문', ex.visit], ['진료 쪽 보기', ex.tx], ['전화 누름', ex.tel], ['길찾기 누름', ex.map], ['상담 문의 제출', ex.sub]];
      return head('방문·전화 누름', '예시 데이터(열 때마다 같은 값)입니다. 게시 뒤에는 실제 기록만 보입니다. 이 브라우저에서 실제로 남은 기록: 쪽 보기 ' + real.filter(function (e) { return e.t === 'view'; }).length + '번, 전화 누름 ' + real.filter(function (e) { return e.t === 'tel'; }).length + '번.') +
        '<p class="hint demo-note">' + chip() + ' 아래 막대와 표는 화면 모양을 보여 주는 데모 값입니다. 게시 뒤 첫 주부터 실제 숫자가 쌓입니다.</p>' +
        '<h2>단계별 <small class="ex">데모 값</small></h2><div class="funnel demo">' + funnel.map(function (f) { return '<div><span>' + f[0] + '</span><i style="width:' + Math.max(2, f[1] / ex.visit * 100) + '%"></i><b>' + f[1] + '</b></div>'; }).join('') + '</div>' +
        '<h2>날짜별 방문 <small class="ex">데모 값</small></h2><svg class="spark" viewBox="0 0 560 120" role="img" aria-label="날짜별 방문 추이(예시)">' + days.map(function (d, i) { var h = d.v / max * 100; return '<rect x="' + (i * 20 + 2) + '" y="' + (110 - h) + '" width="14" height="' + h + '" fill="#8A939E" fill-opacity="' + (d.w ? .45 : .85) + '"></rect>'; }).join('') + '</svg><p class="hint">옅은 막대 = 일요일·공휴일</p>' +
        '<h2>들어온 곳 <small class="ex">데모 값</small></h2><table class="t"><thead><tr><th>들어온 곳</th><th>방문</th><th>전화 누름</th></tr></thead><tbody>' + ex.src.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td></tr>'; }).join('') + '</tbody></table>';
    },
    ai: function () {
      return head('AI 답 노출', '게시 뒤 운영비로 관리 질문 50개를 ChatGPT·Gemini·Claude 에 매주 물어, 답에 병원 이름·홈페이지가 나오는지 이 표에 적습니다. 지금은 측정 계획 자리입니다.') +
        '<table class="t"><thead><tr><th>질문 묶음</th><th>질문 수</th><th>ChatGPT</th><th>Gemini</th><th>Claude</th></tr></thead><tbody><tr><td>지역(길동·강동 + 증상)</td><td>18</td><td>게시 뒤</td><td>게시 뒤</td><td>게시 뒤</td></tr><tr><td>정보(치료·질환·비용)</td><td>20</td><td>게시 뒤</td><td>게시 뒤</td><td>게시 뒤</td></tr><tr><td>이름(연세척척재활의학과 …)</td><td>12</td><td>게시 뒤</td><td>게시 뒤</td><td>게시 뒤</td></tr></tbody></table>';
    },
  };

  // 모니터 예시 값(씨앗 고정 — 열 때마다 같은 값)
  function monitorEx() {
    var x = 20261222; function r() { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }
    var days = [];
    for (var i = 0; i < 30; i++) { var w = i % 7 === 5; days.push({ v: Math.round((w ? 7 : 24) + r() * 14), w: w }); }
    var sum = function (a, b) { return days.slice(a, b).reduce(function (t, d) { return t + d.v; }, 0); };
    var wv = sum(23, 30), pv = sum(16, 23);
    var w = { visit: wv, views: Math.round(wv * 2.4), leads: 4, clicks: Math.round(wv * .12) };
    var p = { visit: pv, views: Math.round(pv * 2.2), leads: 3, clicks: Math.round(pv * .11) };
    var sh = [['네이버 검색', .46, .49], ['구글 검색', .17, .15], ['AI 답변', .05, .03], ['기타(빙·다음·SNS·광고)', .12, .13], ['직접·앱·내부', .20, .20]];
    return { days: days, w: w, p: p,
      src: sh.map(function (z) { return [z[0], Math.round(wv * z[1]), Math.round(pv * z[2])]; }),
      top: [['홈', Math.round(w.views * .28)], ['목·허리 디스크·척추관협착증', Math.round(w.views * .14)], ['진료시간·오시는 길', Math.round(w.views * .12)], ['도수치료·운동치료', Math.round(w.views * .09)], ['의료진', Math.round(w.views * .08)]] };
  }

  // 씨앗 고정 난수 예시
  function example() {
    var x = 20261215; function r() { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }
    var days = [], visit = 0;
    for (var i = 0; i < 28; i++) { var w = i % 7 === 6; var v = Math.round((w ? 6 : 22) + r() * 14); days.push({ v: v, w: w }); visit += v; }
    var tel = Math.round(visit * .11), map = Math.round(visit * .07), tx = Math.round(visit * .46), sub = Math.round(visit * .015);
    return { days: days, visit: visit, tel: tel, map: map, tx: tx, sub: sub, mobile: 78,
      src: [['검색(네이버·구글)', Math.round(visit * .52), Math.round(tel * .55)], ['블로그', Math.round(visit * .14), Math.round(tel * .12)], ['지도(네이버·카카오)', Math.round(visit * .18), Math.round(tel * .2)], ['직접', Math.round(visit * .1), Math.round(tel * .05)]] };
  }

  function check(t) {
    var out = [];
    RULES.forEach(function (r) { r.patterns.forEach(function (p) { try { var m = new RegExp(p).exec(t || ''); if (m) out.push({ m: m[0], hint: r.hint }); } catch (e) {} }); });
    return out;
  }

  function route() {
    var k = (location.hash || '#home').slice(1); if (!R[k]) k = 'home';
    document.querySelectorAll('#side-nav a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + k); });
    var s = load(); view.innerHTML = R[k](s); bind(k);
  }

  function bind(k) {
    var s = load();
    if (k === 'hours') {
      $('#fh').onsubmit = function (e) { e.preventDefault(); s.hours = Object.fromEntries(new FormData(e.target)); log(s, '진료시간 저장'); save(s); route(); };
      $('#fc').onsubmit = function (e) { e.preventDefault(); var c = Object.fromEntries(new FormData(e.target)); if (!c.text) return; s.closure = c; log(s, '임시 휴진 공지 올림 — ' + c.text); save(s); route(); };
      $('#fc-del').onclick = function () { delete s.closure; log(s, '임시 휴진 공지 내림'); save(s); route(); };
    }
    if (k === 'banner') view.querySelectorAll('[data-bnf]').forEach(function (f) {
      f.onsubmit = function (e) {
        e.preventDefault(); var d = Object.fromEntries(new FormData(f)), err = f.querySelector('[data-bn-err]'), hits = check(d.title + ' ' + d.text);
        d.on = !!f.elements.on.checked; if (f.elements.pop) d.pop = !!f.elements.pop.checked;
        if (d.on && !d.title) { err.textContent = '제목을 적어 주세요.'; return; }
        if (d.link && !/^(https?:\/\/|\/(?!\/))/.test(d.link)) { err.textContent = '주소는 https:// 로 시작해야 합니다.'; return; }
        if (d.from && d.to && d.from > d.to) { err.textContent = '끝일이 시작일보다 빠릅니다.'; return; }
        if (hits.length) { err.textContent = hits.map(function (h) { return h.m + ' — ' + h.hint; }).join(' / '); return; }
        s.banners = s.banners || {}; s.banners[f.dataset.bnf] = d; log(s, '배너 저장(' + (d.on ? '보이기' : '끄기') + ') — ' + (d.title || '원내 소식')); save(s); route();
      };
    });
    if (k === 'doctors') $('#fd').onsubmit = function (e) {
      e.preventDefault(); var d = Object.fromEntries(new FormData(e.target)); s.overrides = s.overrides || {};
      ['name', 'role', 'spec', 'main'].forEach(function (f) { s.overrides['doctor|' + f] = esc(d[f]); });
      s.overrides['doctor|career'] = d.career.split('\n').filter(Boolean).map(function (l) { return '<li>' + esc(l.trim()) + '</li>'; }).join('');
      log(s, '의료진 수정 — ' + d.name); save(s); route();
    };
    if (k === 'drafts') view.querySelectorAll('.card').forEach(function (c) {
      var d = s.drafts.find(function (x) { return x.id === c.dataset.id; }), ta = c.querySelector('[data-a]');
      if (ta) ta.addEventListener('input', function () { d.a = ta.value; save(s); });
      if (ta) ta.addEventListener('change', route);
      var fx = c.querySelector('[data-fix]'); if (fx) fx.onclick = function () { d.a = '한 번에 통증이 얼마나 줄어드는지는 사람마다 다릅니다. 몇 차례 치료한 뒤 원장 진료에서 통증과 움직임을 다시 보고 계획을 고칩니다.'; save(s); route(); };
      var ok = c.querySelector('[data-ok]'); if (ok) ok.onclick = function () {
        if (check(d.a).length) return;
        ask('"' + d.q + '" 답을 원장 승인으로 게시할까요?', function () { d.done = true; s.approved = s.approved || []; s.approved.push({ q: d.q, a: d.a }); log(s, '진료 글 게시(원장 승인) — ' + d.q); save(s); route(); });
      };
    });
    if (k === 'inbox') {
      view.querySelectorAll('[data-st]').forEach(function (el) { el.onchange = function () { var x = s.inquiries[el.dataset.st]; x.status = el.value; log(s, '문의 ' + x.no + ' 상태 → ' + el.value); save(s); }; });
      view.querySelectorAll('[data-memo]').forEach(function (el) { el.onchange = function () { s.inquiries[el.dataset.memo].memo = el.value; save(s); }; });
      $('#csv').onclick = function () {
        var rows = [['번호', '시각', '이름', '연락처', '종류', '내용', '상태', '메모']].concat((s.inquiries || []).map(function (x) { return [x.no, x.at, x.name, x.tel, x.topic, x.msg, x.status, x.memo]; }));
        var csv = '﻿' + rows.map(function (r) { return r.map(function (v) { return '"' + String(v || '').replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'inquiries.csv'; a.click();
      };
    }
    if (k === 'fees') $('#ff').onsubmit = function (e) {
      e.preventDefault(); var d = Object.fromEntries(new FormData(e.target)); var date = d.date; delete d.date;
      if (!date) { ask('기준 날짜를 먼저 적어 주세요. 기준 날짜 없는 금액은 게시하지 않습니다.'); return; }
      s.fees = { date: date, items: d }; log(s, '비급여 표 저장(기준 ' + date + ')'); save(s); route();
    };
    if (k === 'edit') {
      view.querySelectorAll('[data-pg]').forEach(function (b) { b.onclick = function () { $('#ifr').src = b.dataset.pg + '?edit=1'; }; });
      $('#reset-ov').onclick = function () { ask('고친 문구를 모두 처음 문구로 되돌릴까요?', function () { s.overrides = {}; log(s, '문구 모두 처음으로'); save(s); $('#ifr').src = $('#ifr').src; }); };
    }
  }
  if (sessionStorage.getItem('yonsei.login') === '1') enter();
})();
