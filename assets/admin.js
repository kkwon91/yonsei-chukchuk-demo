// 연세척척재활의학과의원 관리자 시연 화면 — 기준: homepage-core/references/admin-standard.md(서울베스트외과).
// 사이트와 같은 저장 키(yonsei.admin.v1)를 이 브라우저에만 쓴다. 운영판은 서버 저장·서버 로그인으로 바꾼다.
(function () {
  var KEY = 'yonsei.admin.v1';
  var SEED = JSON.parse(document.getElementById('seed').textContent);
  var RULES = window.YC_RULES || [];
  var BASE = location.pathname.replace(/\/admin\/.*$/, ''); // 하위 주소에 놓인 미리보기에서도 안쪽 주소가 맞게
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(s) { localStorage.setItem(KEY, JSON.stringify(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function dayOf(d) { d = new Date(d); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function fmt(iso) { var d = new Date(iso); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function flat(t) { return String(t || '').replace(/<br[^>]*>/g, '').replace(/\s+/g, ''); }
  function plain(h) { return String(h).replace(/<br[^>]*>/g, '\n').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'); }
  function html(t) { return esc(t.trim()).replace(/\n+/g, '<br>'); }
  function data(f) { return Object.fromEntries(new FormData(f)); }
  var ROLE = sessionStorage.getItem('yonsei.role') || '';
  function log(s, what) { s.log = s.log || []; s.log.unshift({ at: new Date().toISOString(), who: ROLE === 'editor' ? '편집자(시연)' : '관리자(시연)', what: what }); }
  var $ = function (q, r) { return (r || document).querySelector(q); };
  var all = function (q, r) { return [].slice.call((r || document).querySelectorAll(q)); };
  var view = $('#view');
  var UI = { inbox: '전체', page: 1, range: '7일', mon: '한눈에', fee: SEED.fees[0].group, pop: '', tx: SEED.tx[0].slug }; // 화면에서 고른 것(저장 안 함)

  // 처음 열 때 예시 심기, 예전 저장값 옮기기
  (function () {
    var s = load();
    if (!s.seeded) { s.seeded = SEED.built; s.inquiries = (s.inquiries || []).concat(SEED.inquiries); s.log = (s.log || []).concat(SEED.log); s.drafts = SEED.drafts; }
    (s.inquiries || []).forEach(function (x) { if (x.status === '새 문의') x.status = '신규'; if (x.status === '취소') x.status = '완료'; });
    if (s.fees && s.fees.date) { s.fees.dates = { main: s.fees.date }; delete s.fees.date; }
    save(s);
  })();

  function ask(msg, ok) { $('#dlg-msg').textContent = msg; $('#dlg').hidden = false; $('#dlg-no').hidden = !ok; $('#dlg-ok').onclick = function () { $('#dlg').hidden = true; if (ok) ok(); }; $('#dlg-no').onclick = function () { $('#dlg').hidden = true; }; }
  function check(t) {
    var out = [];
    RULES.forEach(function (r) { r.patterns.forEach(function (p) { try { var m = new RegExp(p).exec(t || ''); if (m) out.push({ m: m[0], hint: r.hint }); } catch (e) {} }); });
    return out;
  }
  // 이미 사이트에 있던 문구의 말은 다시 막지 않고, 새로 적은 말만 막는다
  function newHits(t, was) { return check(t).filter(function (h) { return String(was || '').indexOf(h.m) < 0; }); }
  function hitText(hits) { return hits.map(function (h) { return h.m + ' — ' + h.hint; }).join(' / '); }

  // ---------- 메뉴 ----------
  var MENU = [
    ['', [['home', '대시보드']]],
    ['고객', [['inbox', '상담 신청'], ['alerts', '알림 설정']]],
    ['콘텐츠', [['drafts', '건강가이드'], ['doctors', '의료진']]],
    ['분석', [['monitor', '검색·유입'], ['links', '홍보 링크']]],
    ['홈페이지 설정', [['pages', '진료 페이지'], ['hero', '첫 화면'], ['banner', '팝업'], ['fees', '비급여'], ['hours', '진료시간'], ['footer', '푸터'], ['connect', '외부 연동(그로스AX)'], ['edit', '문구 수정'], ['log', '변경 기록']]]
  ];
  var OLD = { stats: 'monitor', ai: 'monitor' }; // 예전 메뉴 주소
  function counts(s) {
    var ds = (s.drafts || []).filter(function (d) { return !d.done && d.grade === '승인'; });
    var bad = ds.filter(function (d) { return check(d.a).length; }).length;
    return { inbox: (s.inquiries || []).filter(function (x) { return x.status === '신규'; }).length, ok: ds.length - bad, bad: bad, drafts: ds.length };
  }
  function nav(k, s) {
    var c = counts(s);
    $('#side-nav').innerHTML = MENU.map(function (g) {
      var it = g[1].filter(function (m) { return ROLE !== 'editor' || m[0] === 'drafts'; });
      return it.length ? (g[0] ? '<p class="side-g">' + g[0] + '</p>' : '') + it.map(function (m) { return '<a href="#' + m[0] + '"' + (m[0] === k ? ' class="on" aria-current="page"' : '') + '>' + m[1] + (c[m[0]] ? '<b class="bdg">' + c[m[0]] + '</b>' : '') + '</a>'; }).join('') : '';
    }).join('');
    $('#who').textContent = ROLE === 'editor' ? '편집자(시연)' : '관리자(시연)';
  }

  // ---------- 조각 ----------
  var EX = '<span class="ex">예시</span>', LOCAL = '<span class="ex real">이 브라우저 기록</span>';
  function head(t, sub) { return '<h1>' + t + '</h1>' + (sub ? '<p class="sub">' + sub + '</p>' : ''); }
  function tabs(name, list, on) { return '<div class="tabs" role="tablist">' + list.map(function (x) { var v = x[0]; return '<button type="button" role="tab" aria-selected="' + (v === on) + '" data-tab="' + name + '" data-v="' + esc(v) + '">' + esc(v) + (x[1] != null ? ' <span>' + x[1] + '</span>' : '') + '</button>'; }).join('') + '</div>'; }
  function table(cls, th, rows, none) { return '<div class="tw"><table class="t ' + cls + '"><thead><tr>' + th.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' + (rows.length ? rows.join('') : '<tr><td colspan="' + th.length + '" class="none">' + none + '</td></tr>') + '</tbody></table></div>'; }
  function tr(a) { return '<tr>' + a.map(function (x) { return '<td>' + x + '</td>'; }).join('') + '</tr>'; }
  function inp(n, v, max, more) { return '<input name="' + n + '" value="' + esc(v) + '" maxlength="' + max + '"' + (more || '') + '>'; }
  function live(b) { var t = dayOf(new Date()); return b.on && b.title && (!b.from || b.from <= t) && (!b.to || b.to >= t); }
  function state(b) { var t = dayOf(new Date()); return !b.on ? '꺼짐' : b.to && b.to < t ? '기간 끝남' : b.from && b.from > t ? '예정' : '보이는 중'; }
  function term(b) { return b.from || b.to ? esc(b.from || '') + ' ~ ' + esc(b.to || '') : '기간 없음'; }
  function see(u) { return '<a href="' + BASE + u + '" target="_blank">사이트에서 보기</a>'; }
  function since(days) { var d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime() - (days - 1) * 864e5; }

  var BN = { study: ['임상연구 참가자 모집', '홈 팝업 · 큰 배너 · 한 줄 띠'], event: ['개원 12주년', '홈 배너'], immune: ['면역주사 상담 안내', '홈 배너'] };
  function bnDef(k) { return k === 'study' ? { on: true, title: SEED.study.title, text: SEED.study.text, link: SEED.study.link, to: SEED.study.to } : k === 'event' ? { on: true, title: SEED.event.title, text: SEED.event.text, link: '', to: SEED.event.to } : { on: true, title: SEED.immune.title, text: SEED.immune.text, link: '/contact/' }; }
  function bn(s, k) { return (s.banners || {})[k] || bnDef(k); }
  function order(s) { return s.bannerOrder || ['study', 'event', 'immune']; }

  var HERO_PH = [['doctors-group.jpg', ''], ['reception-2f.jpg', '2층 접수처'], ['lobby-2f.jpg', '2층 접수·대기실'], ['waiting-2f.jpg', '2층 대기실'], ['ex-room-6f.jpg', '6층 운동치료실']];
  var RANGE = { '오늘': 1, '어제': 0, '7일': 7, '30일': 30, '90일': 90, '전체': 99999 };
  function inRange(e, r) { var t = +new Date(e.at); return r === '어제' ? t >= since(2) && t < since(1) : r === '전체' || t >= since(RANGE[r]); }
  function uniq(ev) { var o = {}; ev.forEach(function (e) { if (e.t === 'view') o[e.v || e.at] = 1; }); return Object.keys(o).length; }

  var R = {
    home: function (s) {
      var c = counts(s), ev = (s.events || []).filter(function (e) { return inRange(e, UI.range); }), n = function (t) { return ev.filter(function (e) { return e.t === t; }).length; };
      var where = {}; (s.events || []).forEach(function (e) { if (e.t === 'ask' && inRange(e, '7일')) where[e.w] = (where[e.w] || 0) + 1; });
      return head('대시보드', '오늘 처리할 일부터 봅니다.') +
        '<div class="todo3">' + [['상담 연락 대기', c.inbox, 'inbox'], ['글 승인 대기', c.ok, 'drafts'], ['검수 대기', c.bad, 'drafts']].map(function (x) { return '<div><span>' + x[0] + '</span><b>' + x[1] + '</b><a href="#' + x[2] + '">전체 보기</a></div>'; }).join('') + '</div>' +
        '<p class="hint">검수 대기는 의료광고에 걸릴 수 있는 말이 남아 있어 고쳐야 하는 글입니다.</p>' +
        '<h2>이용 현황 ' + LOCAL + '</h2>' + tabs('range', Object.keys(RANGE).map(function (k) { return [k]; }), UI.range) +
        '<div class="kpis k6">' + [['방문', uniq(ev)], ['쪽 보기', n('view')], ['전화 누름', n('tel')], ['네이버 예약 누름', n('book')], ['지도 누름', n('map')], ['상담 신청', n('submit')]].map(function (x) { return '<div><span>' + x[0] + '</span><b>' + x[1] + '</b></div>'; }).join('') + '</div>' +
        '<p class="hint">지금은 이 브라우저로 홈페이지를 본 기록만 셉니다. 운영 서버를 붙이면 모든 방문을 셉니다.</p>' +
        '<h2>상담 신청이 눌린 위치 <small>최근 7일</small></h2>' + table('num', ['위치', '누른 횟수'], Object.keys(where).sort(function (a, b) { return where[b] - where[a]; }).map(function (k) { return tr([esc(k), where[k]]); }), '아직 누른 기록이 없습니다.') +
        (SEED.pending.length ? '<h2>병원 확인이 필요한 칸</h2><ol class="plist">' + SEED.pending.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ol>' : '') +
        '<h2>홈페이지 고치기</h2><p class="pg">' + ['pages', 'hero', 'banner', 'fees', 'hours', 'footer'].map(function (k) { return '<a class="btn btn-o btn-sm" href="#' + k + '">' + MENU[4][1].filter(function (m) { return m[0] === k; })[0][1] + '</a>'; }).join('') + '</p>';
    },
    inbox: function (s) {
      var q = (s.inquiries || []).map(function (x, i) { return [x, i]; }), ST = ['신규', '연락함', '완료', '스팸'];
      var f = q.filter(function (z) { return UI.inbox === '전체' || z[0].status === UI.inbox; }), last = Math.max(1, Math.ceil(f.length / 20)); UI.page = Math.min(UI.page, last);
      return head('상담 신청', '홈페이지에서 남긴 상담 신청입니다.') +
        tabs('inbox', [['전체', q.length]].concat(ST.map(function (t) { return [t, q.filter(function (z) { return z[0].status === t; }).length]; })), UI.inbox) +
        '<p class="pg"><button type="button" class="btn btn-o btn-sm" id="del-sel">선택 삭제</button><button type="button" class="btn btn-o btn-sm" id="csv">엑셀용 파일(CSV) 받기</button></p>' +
        table('inq', ['<span class="vh">선택</span>', '접수', '신청자', '진료·신청 위치', '유입', '문의 내용', '상태', '삭제'], f.slice((UI.page - 1) * 20, UI.page * 20).map(function (z) {
          var x = z[0], i = z[1];
          return '<tr><td><input type="checkbox" data-sel="' + i + '" aria-label="' + esc(x.no) + ' 선택"></td><td>' + esc(x.no) + '<br><small>' + fmt(x.at) + '</small>' + (x.example ? '<br>' + EX : '') + '</td><td>' + esc(x.name) + '<br>' + esc(x.tel) + '</td><td><b>' + esc(x.topic) + '</b><br><small>' + esc(x.from || '') + '</small></td><td>' + esc(x.src || '미측정') + (x.ref ? '<br><small>홍보 링크 ' + esc(x.ref) + '</small>' : '') + '</td><td>' + esc(x.msg) +
            '<details class="memo"' + (x.memo ? ' open' : '') + '><summary>메모' + (x.memo ? ' 1' : '') + '</summary><textarea data-memo="' + i + '" rows="2" maxlength="200" aria-label="메모">' + esc(x.memo) + '</textarea></details></td><td><select data-st="' + i + '" aria-label="상태">' + ST.map(function (o) { return '<option' + (o === x.status ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select></td><td><button type="button" class="linkish" data-del="' + i + '">삭제</button></td></tr>';
        }), '이 상태의 신청이 없습니다.') +
        (last > 1 ? '<p class="pg">' + Array.from({ length: last }, function (_, i) { return '<button type="button" class="btn btn-o btn-sm' + (i + 1 === UI.page ? ' on' : '') + '" data-page="' + (i + 1) + '">' + (i + 1) + '</button>'; }).join('') + '</p>' : '');
    },
    alerts: function (s) {
      var a = s.alerts || {}, ck = function (n, t) { return '<label class="ck"><input type="checkbox" name="' + n + '"' + (a[n] ? ' checked' : '') + '> ' + t + '</label>'; };
      return head('알림 설정', '상담 신청이 들어오면 담당자와 신청자에게 알립니다. 시연 화면에서는 문자나 메일이 실제로 나가지 않습니다.') +
        '<form id="fa" class="fm"><h2>담당자에게 알림</h2>' + ck('smsOn', '문자') + ck('mailOn', '이메일') +
        '<label>받는 번호' + inp('sms', a.sms, 20, ' inputmode="tel" autocomplete="off"') + '</label><label>받는 이메일' + inp('mail', a.mail, 60, ' type="email" autocomplete="off"') + '</label>' +
        '<h2>신청자에게 접수 안내</h2>' + ck('guestOn', '문자로 접수 안내 보내기') + '<label class="wide">안내 문구<textarea name="guest" rows="2" maxlength="90">' + esc(a.guest || SEED.name + '입니다. 상담 신청이 접수되었습니다. 확인 후 전화드리겠습니다.') + '</textarea></label><p class="bad wide" data-err></p>' +
        '<button class="btn btn-p btn-sm">알림 저장</button></form><p class="pg"><button type="button" class="btn btn-o btn-sm" data-test="담당자 알림">담당자 알림 테스트</button><button type="button" class="btn btn-o btn-sm" data-test="신청자 안내">신청자 안내 테스트</button></p>' +
        '<h2>최근 발송 기록</h2>' + table('', ['시각', '종류', '받는 곳', '결과'], (s.sent || []).slice(0, 20).map(function (x) { return tr([fmt(x.at), esc(x.kind), esc(x.to), esc(x.res)]); }), '아직 보낸 기록이 없습니다.');
    },
    drafts: function (s) {
      var ds = s.drafts || [], c = counts(s), ed = ROLE === 'editor';
      return head('건강가이드', '질문과 답을 쓰고 원장님이 승인하면 자주 묻는 질문에 올라갑니다. 자동으로 쓴 글은 늘 승인 대기로 들어옵니다. 진료비, 부작용, 원장 소견은 자동으로 쓰지 않습니다.') +
        '<p class="cnt">모두 <b>' + ds.length + '</b> · 승인 대기 <b>' + c.drafts + '</b></p>' +
        '<details class="card add"><summary>글감 붙여넣기</summary><form id="fg" class="fm in"><label class="wide">질문' + inp('q', '', 60) + '</label><label class="wide">답<textarea name="a" rows="4" maxlength="600"></textarea></label><p class="bad wide" data-err></p><button class="btn btn-p btn-sm">승인 대기에 넣기</button></form></details>' +
        ds.map(function (d) {
          var hits = d.done ? [] : check(d.a);
          var st = d.done ? '<span class="stt ok">올라감</span>' : d.grade === '사람만' ? '<span class="stt">원장님이 직접</span>' : hits.length ? '<span class="stt bad">고칠 말 ' + hits.length + '</span>' : '<span class="stt ok">승인 대기</span>';
          return '<article class="card" data-id="' + esc(d.id) + '"><p class="q">' + esc(d.q) + ' ' + st + '</p><p class="meta">올라갈 곳: 자주 묻는 질문 ' + (/^d[123]$/.test(d.id) ? EX : '') + '</p>' +
            (d.grade === '사람만' ? '<p>' + esc(d.note) + '</p>' : d.done ? '<p>' + esc(d.a) + '</p>' + (ed ? '' : '<button type="button" class="btn btn-o btn-sm" data-off>내리기</button>') :
              '<textarea rows="3" data-a aria-label="답" maxlength="600">' + esc(d.a) + '</textarea>' + (hits.length ? '<p class="bad">' + hits.map(function (h) { return esc(h.m) + ' — ' + esc(h.hint); }).join('<br>') + '</p>' : '') +
              (ed ? '<p class="hint">승인은 관리자만 할 수 있습니다.</p>' : '<button type="button" class="btn btn-p btn-sm" data-ok' + (hits.length ? ' disabled' : '') + '>원장 승인하고 올리기</button>')) + '</article>';
        }).join('');
    },
    doctors: function (s) {
      var d = Object.assign({}, SEED.doctor), o = s.overrides || {};
      ['name', 'role', 'spec', 'main'].forEach(function (k) { if (o['doctor|' + k] != null) d[k] = plain(o['doctor|' + k]); });
      var car = o['doctor|career'] != null ? plain(o['doctor|career'].replace(/<\/li>/g, '\n')).trim() : d.career.join('\n');
      return head('의료진', '저장하면 홈, 의료진, 진료 페이지의 대표원장 소개가 함께 바뀝니다. 다른 원장님 소개와 사진 바꾸기는 운영 서버를 붙일 때 넣습니다.') +
        '<form id="fd" class="fm"><label>이름' + inp('name', d.name, 10) + '</label><label>직함' + inp('role', d.role, 12) + '</label><label class="wide">전문의 과목' + inp('spec', d.spec, 30) + '</label><label class="wide">진료' + inp('main', d.main, 80) + '</label>' +
        '<label class="wide">약력(한 줄에 하나)<textarea name="career" rows="8">' + esc(car) + '</textarea></label><p class="bad wide" data-err></p><button class="btn btn-p btn-sm">의료진 저장</button></form>';
    },
    monitor: function (s) {
      var m = monitorEx(), T = UI.mon, v7 = m.w.visit, search = m.src[0][1] + m.src[1][1], searchP = m.src[0][2] + m.src[1][2];
      function pc(a, b) { return Math.round((a - b) / b * 100); }
      function d(a, b) { var p = pc(a, b); return '<span class="dl ' + (p >= 0 ? 'up' : 'dn') + '">' + (p >= 0 ? '▲ ' : '▼ ') + Math.abs(p) + '%</span>'; }
      function kpi(t, a, b) { return '<div><span>' + t + '</span><b>' + a.toLocaleString() + '</b><em>지난주 ' + b.toLocaleString() + ' ' + d(a, b) + '</em></div>'; }
      function nm(t, why) { return '<div class="nm"><span>' + t + '</span><b>미측정</b><em>' + why + '</em></div>'; }
      function bars(days) { var mx = Math.max.apply(null, days.map(function (x) { return x.v; })), n = days.length; return '<svg class="spark" viewBox="0 0 ' + n * 20 + ' 120" role="img" aria-label="하루 방문 ' + n + '일(예시)">' + days.map(function (x, i) { var h = x.v / mx * 100; return '<rect x="' + (i * 20 + 3) + '" y="' + (110 - h) + '" width="14" height="' + h + '" fill="#234376" fill-opacity="' + (i >= n - 7 ? 1 : .45) + '"><title>' + x.v + '</title></rect>'; }).join('') + '</svg><p class="hint">진한 막대가 최근 7일입니다.</p>'; }
      var NMC = '<span class="nmc">미측정</span>', body = '';
      if (T === '한눈에') body =
        '<p class="say1">최근 7일 방문은 ' + v7 + '회로 지난주보다 ' + Math.abs(pc(v7, m.p.visit)) + '% ' + (v7 >= m.p.visit ? '늘었습니다' : '줄었습니다') + '. ' + EX + '</p>' +
        '<div class="kpis k4">' + kpi('사이트 방문', v7, m.p.visit) + kpi('검색으로 온 방문', search, searchP) + nm('챗GPT 추천율', '공개 뒤 첫 주에 잽니다') + kpi('상담 신청', m.w.leads, m.p.leads) + '</div>' +
        '<h2>지금 볼 것</h2><p class="card">홈페이지를 공개하고 검색에 등록해야 실제 방문이 쌓입니다.</p>' +
        '<h2>AI 답변에 나온 비율</h2>' + table('num', ['AI', '채택', '인용', '추천'], ['ChatGPT', 'Gemini', 'Claude'].map(function (x) { return tr([x, NMC, NMC, NMC]); })) +
        '<h2>하루 방문 14일 ' + EX + '</h2>' + bars(m.days.slice(16)) +
        '<h2>들어온 경로 ' + EX + '</h2>' + table('num', ['경로', '최근 7일', '지난주', '변화'], m.src.map(function (r) { return tr([r[0], r[1], r[2], d(r[1], r[2])]); }));
      if (T === '방문') {
        var ev = (s.events || []).filter(function (e) { return e.t === 'view'; }), by = {};
        ev.forEach(function (e) { if (/[가-힣]/.test(e.src)) { by[e.src] = by[e.src] || {}; by[e.src][e.v] = 1; } });
        body = '<h2>날짜별 방문 30일 ' + EX + '</h2>' + bars(m.days) + '<h2>이 브라우저에서 들어온 경로 ' + LOCAL + '</h2>' + table('num', ['경로', '방문'], Object.keys(by).map(function (k) { return tr([esc(k), Object.keys(by[k]).length]); }), '아직 기록이 없습니다.') +
          '<h2>검색어별 유입</h2>' + table('num', ['검색어', '노출', '방문'], [], '미측정. 구글·네이버 검색 등록을 마친 뒤부터 보입니다.');
      }
      if (T === 'AI 답변') body = '<h2>네 단계</h2><p class="hint">AI가 답을 만들 때 검색하고, 우리 글을 골라 읽고, 출처로 적고, 병원을 추천하는 순서입니다.</p><div class="kpis k4">' + ['검색', '채택', '인용', '추천'].map(function (x) { return nm(x, '공개 뒤 첫 주에 잽니다'); }).join('') + '</div>' +
        '<h2>질문별로 막히는 곳</h2>' + table('num', ['질문 묶음', '질문 수', 'ChatGPT', 'Gemini', 'Claude'], [['지역(길동·강동과 증상)', 18], ['정보(치료·질환·비용)', 20], ['병원 이름', 12]].map(function (r) { return tr([r[0], r[1], NMC, NMC, NMC]); })) +
        '<h2>우리 대신 출처가 된 곳</h2>' + table('', ['주소', '횟수'], [], '미측정. 첫 측정 뒤에 보입니다.');
      if (T === '글') body = '<h2>많이 본 쪽 ' + EX + '</h2>' + table('num', ['쪽', '조회(7일)'], m.top.map(function (r) { return tr([esc(r[0]), r[1]]); })) + '<h2>글 자동 작성 기록</h2>' + table('', ['시각', '글', '결과'], [], '아직 자동으로 쓴 글이 없습니다.') + '<h2>검색에 나오는 쪽</h2>' + table('num', ['검색', '공개 쪽', '검색에 나오는 쪽'], ['구글', '네이버', '빙'].map(function (x) { return tr([x, SEED.pages.length, NMC]); }));
      if (T === '점검·연동') body = '<h2>AI와 검색이 읽을 준비</h2>' + table('', ['점검', '상태'], (SEED.aeo || []).map(function (r) { return tr([esc(r[0]), esc(r[1])]); })) + '<h2>그로스AX가 보낸 고칠 것</h2>' + table('', ['받은 때', '고칠 것', '상태'], [], '아직 받은 것이 없습니다.') +
        '<h2>그로스AX에서 받는 자료</h2>' + table('', ['자료', '받은 때'], ['AI 답변 측정', '검색에 나오는 쪽', '검색어별 유입', '고칠 것'].map(function (x) { return tr([x, '아직 없음']); })) + '<p class="hint">운영 서버를 붙인 뒤 <a href="#connect">외부 연동(그로스AX)</a>에서 연결합니다.</p>';
      return head('검색·유입', '방문이 어디서 왔는지, AI 답변에 병원이 나오는지 봅니다. ‘예시’가 붙은 숫자는 화면 모양을 보이는 값이고, 아직 재지 않은 칸은 ‘미측정’으로 둡니다.') + tabs('mon', ['한눈에', '방문', 'AI 답변', '글', '점검·연동'].map(function (x) { return [x]; }), T) + body;
    },
    links: function (s) {
      var L = s.links || [], ev = s.events || [];
      return head('홍보 링크', '블로그, 인스타그램, 문자에 걸 링크를 만듭니다. 링크마다 방문과 상담 신청을 따로 셉니다. 링크로 들어온 뒤 30일 안에 남긴 신청까지 셉니다.') +
        '<form id="fl" class="fm"><label>이름' + inp('name', '', 30, ' placeholder="예: 1월 블로그 글"') + '</label><label>들어갈 쪽<select name="url">' + SEED.pages.map(function (p) { return '<option value="' + p.url + '">' + esc(pg(p)) + '</option>'; }).join('') + '</select></label><p class="bad wide" data-err></p><button class="btn btn-p btn-sm">링크 만들기</button></form><h2>만든 링크 ' + LOCAL + '</h2>' +
        table('', ['이름', '주소', '방문', '상담 신청', '관리'], L.map(function (l, i) { var u = location.origin + BASE + l.url + '?ref=' + l.code; return tr([esc(l.name), '<a class="brk" href="' + esc(u) + '" target="_blank">' + esc(u) + '</a>', uniq(ev.filter(function (e) { return e.ref === l.code; })), (s.inquiries || []).filter(function (q) { return q.ref === l.code; }).length, '<button type="button" class="linkish" data-copy="' + esc(u) + '">복사</button> <button type="button" class="linkish" data-ldel="' + i + '">삭제</button>']); }), '아직 만든 링크가 없습니다.');
    },
    pages: function (s) {
      var t = SEED.tx.filter(function (x) { return x.slug === UI.tx; })[0], o = (s.overrides || {})['tx|' + t.slug + '|answer'], q = (s.txfaq || {})[t.slug] || t.faq;
      return head('진료 페이지', '진료 페이지의 첫 설명과 자주 묻는 질문을 고칩니다. 저장하면 홈페이지에 바로 반영됩니다.') + tabs('tx', SEED.tx.map(function (x) { return [x.name]; }), t.name) +
        '<form id="fp" class="fm"><label class="wide">첫 설명<textarea name="answer" rows="5" maxlength="500">' + esc(o != null ? plain(o) : t.answer) + '</textarea></label><h2>자주 묻는 질문</h2><div class="wide" id="qs">' + q.map(qrow).join('') + '</div><p class="bad wide" data-err></p><p class="wide pg"><button type="button" class="btn btn-o btn-sm" id="q-add">질문 더하기</button><button class="btn btn-p btn-sm">저장</button></p></form><p class="pg"><button type="button" class="linkish" id="tx-reset">처음 문구로 되돌리기</button> ' + see('/treatments/' + t.slug + '/') + '</p>';
    },
    hero: function (s) {
      var o = s.overrides || {}, v = function (k) { return o['home|' + k] != null ? plain(o['home|' + k]) : SEED.hero[k]; }, src = (s.heroPhoto || {}).src || HERO_PH[0][0];
      return head('첫 화면', '홈 맨 위의 사진과 문구를 고칩니다.') + '<form id="fh1" class="fm"><label class="wide">큰 문구' + inp('copy', v('copy'), 30) + '</label><label class="wide">작은 문구' + inp('say', v('say'), 40) + '</label><label class="wide">설명<textarea name="sub" rows="3" maxlength="200">' + esc(v('sub')) + '</textarea></label>' +
        '<fieldset class="wide phs"><legend>사진</legend>' + HERO_PH.map(function (p) { return '<label><input type="radio" name="src" value="' + p[0] + '"' + (p[0] === src ? ' checked' : '') + '><img src="' + BASE + '/img/' + p[0] + '" alt="" width="150" height="100"><span>' + (p[1] || '원장 세 분') + '</span></label>'; }).join('') + '</fieldset><p class="bad wide" data-err></p><button class="btn btn-p btn-sm">첫 화면 저장</button></form><p class="hint">새 사진 올리기는 운영 서버를 붙일 때 넣습니다. ' + see('/') + '</p>';
    },
    banner: function (s) {
      var N = s.notices || [], od = order(s), k = UI.pop, isN = k && !BN[k], b = !k ? null : k === 'new' ? { kind: 'band', on: true } : isN ? N.filter(function (n) { return n.id === k; })[0] : bn(s, k);
      var rows = od.map(function (x, i) { var y = bn(s, x); return row(i + 1, x, y, BN[x][1], '<button type="button" class="mv" data-mv="' + i + '" data-d="-1" aria-label="위로"' + (i ? '' : ' disabled') + '>▲</button><button type="button" class="mv" data-mv="' + i + '" data-d="1" aria-label="아래로"' + (i < od.length - 1 ? '' : ' disabled') + '>▼</button>'); })
        .concat(N.map(function (n, i) { return row(od.length + i + 1, n.id, n, n.kind === 'strip' ? '한 줄 띠' : '홈 배너(글)', '맨 위'); }));
      function row(i, id, y, kind, mv) { return tr([i, esc(y.title), kind, term(y), '<span class="stt' + (live(y) ? ' ok' : '') + '">' + state(y) + '</span>', mv, '<button type="button" class="linkish" data-ed="' + id + '">고치기</button> <button type="button" class="linkish" data-tg="' + id + '">' + (y.on ? '끄기' : '켜기') + '</button>' + (BN[id] ? '' : ' <button type="button" class="linkish" data-nd="' + id + '">삭제</button>')]); }
      return head('팝업', '팝업, 배너, 한 줄 띠를 켜고 끕니다. 끝일이 지나면 저절로 내려갑니다. 팝업에는 ‘오늘 하루 보지 않기’가 붙어 있습니다.') +
        table('popt', ['번호', '제목', '종류', '기간', '상태', '순서', '관리'], rows) + '<p class="pg"><button type="button" class="btn btn-o btn-sm" data-ed="new"' + (N.length >= 3 ? ' disabled' : '') + '>새 안내 만들기</button> ' + see('/') + '</p><p class="hint">새 안내는 3개까지 만들 수 있습니다. 사진을 넣는 배너는 운영 서버를 붙일 때 넣습니다.</p>' +
        (b ? '<h2>' + (k === 'new' ? '새 안내' : esc(b.title) + ' 고치기') + '</h2><form class="fm" data-bnf="' + k + '">' + (BN[k] ? '' : '<label class="wide">종류<select name="kind"><option value="band"' + (b.kind === 'band' ? ' selected' : '') + '>홈 배너(글)</option><option value="strip"' + (b.kind === 'strip' ? ' selected' : '') + '>모든 쪽 맨 위 한 줄 띠</option></select></label>') +
          '<label class="wide">제목' + inp('title', b.title, 40) + '</label><label class="wide">설명<textarea name="text" rows="3" maxlength="160">' + esc(b.text) + '</textarea></label><label class="wide">누르면 갈 주소' + inp('link', b.link, 200, ' placeholder="/fees/ 또는 https:// 로 시작하는 주소"') + '</label>' +
          '<label>시작일<input type="date" name="from" value="' + esc(b.from) + '"></label><label>끝일<input type="date" name="to" value="' + esc(b.to) + '"></label><label class="wide ck"><input type="checkbox" name="on"' + (b.on ? ' checked' : '') + '> 사이트에 보이기</label>' +
          (k === 'study' ? '<label class="wide ck"><input type="checkbox" name="pop"' + (b.pop !== false ? ' checked' : '') + '> 홈에 들어올 때 팝업으로 띄우기</label><label class="wide ck"><input type="checkbox" name="strip"' + (b.strip !== false ? ' checked' : '') + '> 다른 쪽 맨 위에 한 줄 띠로 보이기</label>' : '') + '<p class="bad wide" data-bn-err></p><button class="btn btn-p btn-sm">저장</button></form>' + (k === 'study' ? '<p class="hint">참여 대상과 모집 인원은 연구 자료와 같아야 해서 여기서 바꾸지 않습니다.</p>' : '') : '');
    },
    fees: function (s) {
      var F = s.fees || {}, g = UI.fee, dk = SEED.feeDates[g] ? g : 'main', hid = F.hidden || {}, add = (F.added || []).filter(function (x) { return x.group === g; }), dt = (F.dates || {})[dk] || SEED.feeDates[dk];
      var items = SEED.fees.filter(function (x) { return x.group === g; })[0].items.map(function (i) { return [i, (F.items || {})[i] || SEED.feeValues[i] || '', false]; }).concat(add.map(function (x) { return [x.name, x.val, true]; }));
      return head('비급여', '병원이 정한 금액을 원본 그대로 적습니다. 금액을 바꾸면 기준일도 함께 바꿔 주세요.') + tabs('fee', SEED.fees.map(function (x) { return [x.group, x.items.length + (F.added || []).filter(function (y) { return y.group === x.group; }).length]; }), g) +
        '<form id="ff"><p class="pg"><label class="ck">기준일 <input type="date" name="__date" value="' + esc(dt) + '"></label>' + (dk === 'main' ? '<span class="hint">치료, 주사, 보호대가 같은 기준일을 씁니다.</span>' : '') + '</p>' +
        table('feet', ['번호', '항목', '구분', '금액(원)', '기준일', '공개', '관리'], items.map(function (x, i) { return tr([i + 1, esc(x[0]), esc(g), '<input data-val="' + esc(x[0]) + '" value="' + esc(x[1]) + '" maxlength="40" aria-label="' + esc(x[0]) + ' 금액">', esc(dt), '<input type="checkbox" data-pub="' + esc(x[0]) + '"' + (hid[x[0]] ? '' : ' checked') + ' aria-label="' + esc(x[0]) + ' 공개">', x[2] ? '<button type="button" class="linkish" data-fd="' + esc(x[0]) + '">삭제</button>' : '']); })) +
        '<p class="bad" data-err></p><button class="btn btn-p btn-sm">비급여 저장</button></form><h2>항목 더하기</h2><form id="fn" class="fm"><label>항목 이름' + inp('name', '', 40) + '</label><label>금액(원)' + inp('val', '', 40) + '</label><p class="bad wide" data-err></p><button class="btn btn-o btn-sm">' + esc(g) + '에 더하기</button></form><p class="pg">' + see('/fees/') + '</p>';
    },
    hours: function (s) {
      var h = s.hours || {}, c = s.closure || {};
      var rows = [['weekday', '평일(월~금)'], ['sat', '토요일'], ['lunch', '점심시간(평일)'], ['sun', '일요일·법정공휴일']];
      return head('진료시간', '여기 적은 시간이 홈과 진료시간 쪽에 나옵니다.') +
        '<form id="fh" class="fm">' + rows.map(function (r) { return '<label>' + r[1] + inp(r[0], h[r[0]] || SEED.hours[r[0]], 40) + '</label>'; }).join('') + '<p class="bad wide" data-err></p><button class="btn btn-p btn-sm">진료시간 저장</button></form>' +
        '<h2>휴진 안내 <span class="stt' + (c.text ? ' ok">올라가 있음' : '">없음') + '</span></h2><form id="fc" class="fm"><label>시작일<input type="date" name="from" value="' + esc(c.from) + '"></label><label>끝일<input type="date" name="to" value="' + esc(c.to) + '"></label><label class="wide">안내 문구' + inp('text', c.text, 80, ' placeholder="예: 학회 참석으로 오후 진료를 쉽니다"') + '</label><p class="bad wide" data-err></p>' +
        '<p class="wide pg"><button class="btn btn-p btn-sm">휴진 안내 올리기</button><button type="button" class="btn btn-o btn-sm" id="fc-del">내리기</button></p></form><p class="hint">끝일이 지나면 저절로 내려갑니다. 검색과 AI가 읽는 진료시간은 운영 서버를 붙이면 함께 바뀝니다. ' + see('/visit/') + '</p>';
    },
    footer: function (s) {
      var f = Object.assign({}, SEED.footer, s.footer || {});
      return head('푸터', '모든 쪽 맨 아래에 나오는 병원 정보입니다. 본문에 적힌 주소와 전화는 바뀌지 않습니다.') + '<form id="fo" class="fm"><label>대표자' + inp('ceo', f.ceo, 20) + '</label><label>전화' + inp('tel', f.tel, 20) + '</label><label class="wide">진료과목' + inp('dept', f.dept, 80) + '</label><label class="wide">주소' + inp('addr', f.addr, 100) + '</label><label>사업자등록번호' + inp('bizno', f.bizno, 20, ' placeholder="사업자등록증 확인 전"') + '</label><p class="bad wide" data-err></p><button class="btn btn-p btn-sm">푸터 저장</button></form>';
    },
    connect: function () {
      return head('외부 연동(그로스AX)', '그로스AX가 이 홈페이지의 방문과 상담 신청 수를 읽을 때 쓰는 열쇠를 관리합니다. 이름과 연락처 같은 개인정보는 보내지 않습니다.') +
        table('', ['번호', '이름', '권한', '상태', '마지막 사용', '만든 날', '관리'], [], '만든 열쇠가 없습니다.') + '<p class="pg"><button type="button" class="btn btn-p btn-sm" disabled>새 열쇠 만들기</button><span class="hint">운영 서버를 붙인 뒤부터 만들 수 있습니다.</span></p>' +
        '<h2>연결 상태</h2>' + table('', ['연결', '상태', '하는 일'], [['통계 창구', '운영 서버를 붙인 뒤', '방문, 쪽 조회, 상담 신청 수를 그로스AX에 보여 줍니다'], ['구글 검색 등록', '공개한 뒤', '구글 검색에 나오는 쪽과 검색어를 봅니다'], ['네이버 검색 등록', '공개한 뒤', '네이버 검색에 나오는 쪽을 봅니다'], ['빙 검색 등록', '공개한 뒤', '빙 검색에 나오는 쪽을 봅니다']].map(tr)) +
        '<h2>최근 그로스AX 변경 기록</h2>' + table('', ['시각', '바꾼 것', '결과'], [], '아직 기록이 없습니다.');
    },
    edit: function () {
      return head('문구 수정', '홈페이지 화면에서 점선 칸을 눌러 바로 고칩니다.') +
        '<p class="pg">' + SEED.pages.filter(function (p) { return p.url === '/' || p.url === '/doctors/' || /^\/treatments\/./.test(p.url); }).map(function (p) { return '<button type="button" class="btn btn-o btn-sm" data-pg="' + p.url + '">' + esc(pg(p)) + '</button>'; }).join('') + '</p><p class="pg"><a href="' + BASE + '/?edit=1" target="_blank" id="ed-new">새 창에서 크게</a> <button type="button" class="linkish" id="reset-ov">모두 처음 문구로</button></p>' +
        '<iframe id="ifr" src="' + BASE + '/?edit=1" title="문구 수정 화면"></iframe>';
    },
    log: function (s) {
      return head('변경 기록', '누가 언제 무엇을 바꿨는지 남습니다.') + table('', ['시각', '누가', '무엇을'], (s.log || []).slice(0, 200).map(function (l) { return tr([fmt(l.at), esc(l.who), esc(l.what)]); }), '아직 기록이 없습니다.');
    }
  };
  function pg(p) { return p.url === '/' ? '홈' : p.title.split(' | ')[0].split(' — ')[0]; }
  function qrow(x) { return '<div class="qrow"><input data-q maxlength="80" aria-label="질문" value="' + esc(x[0]) + '"><textarea data-an rows="3" maxlength="600" aria-label="답">' + esc(x[1]) + '</textarea><button type="button" class="linkish" data-qd>이 질문 빼기</button></div>'; }

  // 예시 값(씨앗 고정 — 열 때마다 같은 값)
  function monitorEx() {
    var x = 20261222; function r() { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }
    var days = [];
    for (var i = 0; i < 30; i++) days.push({ v: Math.round((i % 7 === 5 ? 7 : 24) + r() * 14) });
    var sum = function (a, b) { return days.slice(a, b).reduce(function (t, d) { return t + d.v; }, 0); };
    var wv = sum(23, 30), pv = sum(16, 23), views = Math.round(wv * 2.4);
    var sh = [['네이버 검색', .46, .49], ['구글 검색', .17, .15], ['AI 답변', .05, .03], ['기타(빙·다음·SNS·광고)', .12, .13], ['직접·앱·내부', .20, .20]];
    return { days: days, w: { visit: wv, leads: 4 }, p: { visit: pv, leads: 3 },
      src: sh.map(function (z) { return [z[0], Math.round(wv * z[1]), Math.round(pv * z[2])]; }),
      top: [['홈', .28], ['목·허리 디스크·척추관협착증', .14], ['진료시간·오시는 길', .12], ['도수치료·운동치료', .09], ['의료진', .08]].map(function (z) { return [z[0], Math.round(views * z[1])]; }) };
  }

  // ---------- 화면 바꾸기 ----------
  function cur() { var k = (location.hash || '#home').slice(1); k = OLD[k] || k; return ROLE === 'editor' ? 'drafts' : R[k] ? k : 'home'; }
  function route() {
    if (!ROLE) return;
    var k = cur(), s = load(); nav(k, s); view.innerHTML = R[k](s); bind(k, s);
  }
  function done(s, msg) { save(s); route(); toast(msg || '저장했습니다.'); }
  function toast(t) { var b = document.createElement('p'); b.className = 'saved'; b.setAttribute('role', 'status'); b.textContent = t; view.insertBefore(b, view.firstChild); }
  function form(id, fn) { var f = $(id); if (!f) return; f.noValidate = true; f.onsubmit = function (e) { e.preventDefault(); var er = $('[data-err]', f); fn(data(f), function (t) { if (er) er.textContent = t; }, f); }; }
  // 진료 정보는 저장 전에 한 번 더 확인
  function twice(what, fn) { ask(what + ' 홈페이지에 바로 반영됩니다. 한 번 더 확인하셨나요?', fn); }

  function bind(k, s) {
    all('[data-tab]').forEach(function (b) { b.onclick = function () {
      var n = b.dataset.tab, v = b.dataset.v; if (n === 'tx') v = SEED.tx.filter(function (t) { return t.name === v; })[0].slug;
      UI[n] = v; if (n === 'inbox') UI.page = 1; route(); };
    });
    if (k === 'inbox') {
      all('[data-st]').forEach(function (el) { el.onchange = function () { var x = s.inquiries[el.dataset.st]; x.status = el.value; log(s, '상담 신청 ' + x.no + ' 상태를 ' + el.value + '(으)로'); done(s, '상태를 바꿨습니다.'); }; });
      all('[data-memo]').forEach(function (el) { el.onchange = function () { var x = s.inquiries[el.dataset.memo]; x.memo = el.value; log(s, '상담 신청 ' + x.no + ' 메모 저장'); done(s, '메모를 저장했습니다.'); }; });
      var rm = function (ids) { ask('상담 신청 ' + ids.length + '건을 지울까요? 되돌릴 수 없습니다.', function () { var no = ids.map(function (i) { return s.inquiries[i].no; }); s.inquiries = s.inquiries.filter(function (_, i) { return ids.indexOf(i) < 0; }); log(s, '상담 신청 삭제 ' + no.join(', ')); done(s, '지웠습니다.'); }); };
      all('[data-del]').forEach(function (el) { el.onclick = function () { rm([+el.dataset.del]); }; });
      $('#del-sel').onclick = function () { var ids = all('[data-sel]:checked').map(function (x) { return +x.dataset.sel; }); if (ids.length) rm(ids); else ask('지울 신청을 먼저 골라 주세요.'); };
      all('[data-page]').forEach(function (el) { el.onclick = function () { UI.page = +el.dataset.page; route(); }; });
      $('#csv').onclick = function () {
        var rows = [['번호', '시각', '이름', '연락처', '종류', '신청 위치', '유입', '내용', '상태', '메모']].concat((s.inquiries || []).map(function (x) { return [x.no, x.at, x.name, x.tel, x.topic, x.from, x.src, x.msg, x.status, x.memo]; }));
        // =,+,-,@ 로 시작하는 값은 엑셀이 수식으로 읽지 않게
        var csv = '\ufeff' + rows.map(function (r) { return r.map(function (v) { v = String(v || ''); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = '상담신청.csv'; a.click();
      };
    }
    if (k === 'alerts') {
      form('#fa', function (d, err) {
        if (d.smsOn && !/^[0-9-]{9,14}$/.test(d.sms)) return err('문자를 받을 번호를 적어 주세요.');
        if (d.mailOn && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.mail)) return err('이메일 주소를 확인해 주세요.');
        s.alerts = d; log(s, '알림 설정 저장'); done(s);
      });
      all('[data-test]').forEach(function (b) { b.onclick = function () {
        var a = s.alerts || {}, to = b.dataset.test === '담당자 알림' ? [a.smsOn && a.sms.replace(/\d{4}(?=-?\d{4}$)/, '****'), a.mailOn && a.mail.replace(/^(.).*@/, '$1***@')].filter(Boolean).join(', ') : a.guestOn ? '신청자 번호' : '';
        if (!to) return ask('받는 곳을 먼저 켜고 저장해 주세요.');
        s.sent = s.sent || []; s.sent.unshift({ at: new Date().toISOString(), kind: b.dataset.test + ' 테스트', to: to, res: '보내지 않음(시연)' }); done(s, '시연 화면이라 실제로 보내지 않고 기록만 남겼습니다.');
      }; });
    }
    if (k === 'drafts') {
      form('#fg', function (d, err) { if (!d.q.trim() || !d.a.trim()) return err('질문과 답을 모두 적어 주세요.'); s.drafts.unshift({ id: 'n' + Date.now().toString(36), q: d.q.trim(), a: d.a.trim(), grade: '승인' }); log(s, '글감 넣음: ' + d.q.trim()); done(s, '승인 대기에 넣었습니다.'); });
      all('.card[data-id]').forEach(function (c) {
        var d = s.drafts.filter(function (x) { return x.id === c.dataset.id; })[0], ta = $('[data-a]', c), ok = $('[data-ok]', c), off = $('[data-off]', c);
        if (ta) { ta.oninput = function () { d.a = ta.value; save(s); if (ok) ok.disabled = !d.a.trim() || !!check(d.a).length; }; ta.onchange = function () { log(s, '건강가이드 초안 고침: ' + d.q); save(s); if (check(d.a).length || !ok || ok.disabled) route(); }; }
        if (ok) ok.onclick = function () {
          if (!d.a.trim() || check(d.a).length) return;
          ask('‘' + d.q + '’ 답을 원장 승인으로 올릴까요?', function () { d.done = true; s.approved = (s.approved || []).filter(function (x) { return x.q !== d.q; }).concat({ q: d.q, a: d.a }); log(s, '건강가이드 올림(원장 승인): ' + d.q); done(s, '자주 묻는 질문에 올렸습니다.'); });
        };
        if (off) off.onclick = function () { d.done = false; s.approved = (s.approved || []).filter(function (x) { return x.q !== d.q; }); log(s, '건강가이드 내림: ' + d.q); done(s, '내렸습니다.'); };
      });
    }
    if (k === 'doctors') form('#fd', function (d, err) {
      var was = SEED.doctor.career.join(' ') + SEED.doctor.spec + SEED.doctor.main, h = newHits(d.spec + ' ' + d.main + ' ' + d.career, was);
      if (!d.name.trim()) return err('이름을 적어 주세요.'); if (h.length) return err(hitText(h));
      s.overrides = s.overrides || {}; ['name', 'role', 'spec', 'main'].forEach(function (f) { s.overrides['doctor|' + f] = esc(d[f].trim()); });
      s.overrides['doctor|career'] = d.career.split('\n').filter(function (l) { return l.trim(); }).map(function (l) { return '<li>' + esc(l.trim()) + '</li>'; }).join('');
      log(s, '의료진 수정: ' + d.name); done(s);
    });
    if (k === 'links') {
      form('#fl', function (d, err) { if (!d.name.trim()) return err('이름을 적어 주세요.'); s.links = s.links || []; s.links.unshift({ name: d.name.trim(), url: d.url, code: 'l' + Date.now().toString(36), at: new Date().toISOString() }); log(s, '홍보 링크 만듦: ' + d.name.trim()); done(s, '링크를 만들었습니다.'); });
      all('[data-copy]').forEach(function (b) { b.onclick = function () { var ok = function () { b.textContent = '복사했습니다'; }; if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copy).then(ok, function () { ask(b.dataset.copy); }); else ask(b.dataset.copy); }; });
      all('[data-ldel]').forEach(function (b) { b.onclick = function () { ask('이 링크를 지울까요? 이미 걸어 둔 곳에서는 계속 열리지만 따로 세지 않습니다.', function () { var x = s.links.splice(+b.dataset.ldel, 1)[0]; log(s, '홍보 링크 삭제: ' + x.name); done(s, '지웠습니다.'); }); }; });
    }
    if (k === 'pages') {
      var t = SEED.tx.filter(function (x) { return x.slug === UI.tx; })[0], qd = function () { all('[data-qd]').forEach(function (b) { b.onclick = function () { b.parentNode.remove(); }; }); }; qd();
      $('#q-add').onclick = function () { $('#qs').insertAdjacentHTML('beforeend', qrow(['', ''])); qd(); };
      $('#tx-reset').onclick = function () { ask(t.name + ' 문구를 처음으로 되돌릴까요?', function () { if (s.overrides) delete s.overrides['tx|' + t.slug + '|answer']; if (s.txfaq) delete s.txfaq[t.slug]; log(s, '진료 페이지 처음 문구로: ' + t.name); done(s, '되돌렸습니다.'); }); };
      form('#fp', function (d, err) {
        var q = all('.qrow').map(function (r) { return [$('[data-q]', r).value.trim(), $('[data-an]', r).value.trim()]; }), was = t.answer + t.faq.join(' ');
        if (!d.answer.trim() || q.some(function (x) { return !x[0] || !x[1]; })) return err('빈 칸이 있습니다. 쓰지 않는 질문은 빼 주세요.');
        var h = newHits(d.answer + ' ' + q.join(' '), was); if (h.length) return err(hitText(h));
        s.overrides = s.overrides || {}; s.txfaq = s.txfaq || {};
        if (flat(d.answer) !== flat(t.answer)) s.overrides['tx|' + t.slug + '|answer'] = html(d.answer); else delete s.overrides['tx|' + t.slug + '|answer'];
        if (flat(q.join()) !== flat(t.faq.join())) s.txfaq[t.slug] = q; else delete s.txfaq[t.slug];
        log(s, '진료 페이지 저장: ' + t.name); done(s);
      });
    }
    if (k === 'hero') form('#fh1', function (d, err) {
      var h = newHits(d.copy + ' ' + d.say + ' ' + d.sub, SEED.hero.copy + SEED.hero.say + SEED.hero.sub); if (!d.copy.trim()) return err('큰 문구를 적어 주세요.'); if (h.length) return err(hitText(h));
      s.overrides = s.overrides || {}; ['copy', 'say', 'sub'].forEach(function (f) { if (flat(d[f]) !== flat(SEED.hero[f])) s.overrides['home|' + f] = html(d[f]); else delete s.overrides['home|' + f]; });
      var p = HERO_PH.filter(function (x) { return x[0] === d.src; })[0]; if (p[1]) s.heroPhoto = { src: p[0], cap: p[1] }; else delete s.heroPhoto;
      log(s, '첫 화면 저장'); done(s);
    });
    if (k === 'banner') {
      var put = function (id, d) { if (BN[id]) { s.banners = s.banners || {}; s.banners[id] = d; } else { s.notices = s.notices || []; if (id === 'new') { d.id = 'n' + Date.now().toString(36); s.notices.push(d); } else { d.id = id; s.notices = s.notices.map(function (n) { return n.id === id ? d : n; }); } } };
      var get = function (id) { return BN[id] ? Object.assign({}, bn(s, id)) : Object.assign({}, s.notices.filter(function (n) { return n.id === id; })[0]); };
      all('[data-ed]').forEach(function (b) { b.onclick = function () { UI.pop = b.dataset.ed; route(); var f = $('[data-bnf]'); f.scrollIntoView({ block: 'center' }); f.elements.title.focus({ preventScroll: true }); }; });
      all('[data-tg]').forEach(function (b) { b.onclick = function () { var d = get(b.dataset.tg); d.on = !d.on; put(b.dataset.tg, d); log(s, '팝업 ' + (d.on ? '켬' : '끔') + ': ' + d.title); done(s, d.on ? '켰습니다.' : '껐습니다.'); }; });
      all('[data-nd]').forEach(function (b) { b.onclick = function () { var d = get(b.dataset.nd); ask('‘' + d.title + '’ 안내를 지울까요?', function () { s.notices = s.notices.filter(function (n) { return n.id !== b.dataset.nd; }); if (UI.pop === b.dataset.nd) UI.pop = ''; log(s, '팝업 삭제: ' + d.title); done(s, '지웠습니다.'); }); }; });
      all('[data-mv]').forEach(function (b) { b.onclick = function () { var o = order(s).slice(), i = +b.dataset.mv, x = o.splice(i, 1)[0]; o.splice(i + +b.dataset.d, 0, x); s.bannerOrder = o; log(s, '팝업 순서 바꿈'); done(s, '순서를 바꿨습니다.'); }; });
      var f = $('[data-bnf]'); if (f) f.onsubmit = function (e) {
        e.preventDefault(); var id = f.dataset.bnf, d = data(f), err = $('[data-bn-err]', f), was = id === 'new' ? '' : BN[id] ? bnDef(id).title + bnDef(id).text : '';
        d.on = f.elements.on.checked; if (f.elements.pop) { d.pop = f.elements.pop.checked; d.strip = f.elements.strip.checked; }
        var h = d.on ? newHits(d.title + ' ' + d.text, was) : []; // 끄는 것은 막지 않는다
        if (!d.title.trim()) { err.textContent = '제목을 적어 주세요.'; return; }
        if (d.link && !/^(https?:\/\/|\/(?!\/))/.test(d.link)) { err.textContent = '주소는 / 또는 https:// 로 시작해야 합니다.'; return; }
        if (d.from && d.to && d.from > d.to) { err.textContent = '끝일이 시작일보다 빠릅니다.'; return; }
        if (h.length) { err.textContent = hitText(h); return; }
        put(id, d); if (id === 'new') UI.pop = ''; log(s, '팝업 저장(' + (d.on ? '보이기' : '끄기') + '): ' + d.title); done(s);
      };
    }
    if (k === 'fees') {
      var g = UI.fee, dk = SEED.feeDates[g] ? g : 'main';
      form('#ff', function (d, err, f) {
        if (!d.__date) return err('기준일을 적어 주세요.');
        var F = s.fees = Object.assign({ dates: {}, items: {}, hidden: {}, added: [] }, s.fees), bad = '';
        all('[data-val]', f).forEach(function (i) { var n = i.dataset.val, v = i.value.trim(); if (!v) bad = n; var a = F.added.filter(function (x) { return x.group === g && x.name === n; })[0]; if (a) a.val = v; else if (v !== SEED.feeValues[n]) F.items[n] = v; else delete F.items[n]; });
        if (bad) { s = load(); return err(bad + ' 금액이 비어 있습니다.'); }
        all('[data-pub]', f).forEach(function (i) { if (i.checked) delete F.hidden[i.dataset.pub]; else F.hidden[i.dataset.pub] = true; });
        F.dates[dk] = d.__date; log(s, '비급여 저장: ' + g + '(기준일 ' + d.__date + ')'); done(s);
      });
      form('#fn', function (d, err) {
        var n = d.name.trim(), v = d.val.trim(), F = s.fees = Object.assign({ dates: {}, items: {}, hidden: {}, added: [] }, s.fees);
        if (!n || !v) return err('항목 이름과 금액을 모두 적어 주세요.');
        if (SEED.feeValues[n] || F.added.some(function (x) { return x.name === n; })) return err('같은 이름의 항목이 있습니다.');
        var h = check(n); if (h.length) return err(hitText(h));
        F.added.push({ group: g, name: n, val: v }); log(s, '비급여 항목 더함: ' + n); done(s, '항목을 더했습니다.');
      });
      all('[data-fd]').forEach(function (b) { b.onclick = function () { ask('‘' + b.dataset.fd + '’ 항목을 지울까요?', function () { s.fees.added = s.fees.added.filter(function (x) { return x.name !== b.dataset.fd; }); delete (s.fees.hidden || {})[b.dataset.fd]; log(s, '비급여 항목 삭제: ' + b.dataset.fd); done(s, '지웠습니다.'); }); }; });
    }
    if (k === 'hours') {
      form('#fh', function (d, err) { if (Object.keys(d).some(function (x) { return !d[x].trim(); })) return err('빈 칸이 있습니다. 쉬는 날은 ‘휴진’이라고 적어 주세요.'); twice('바꾼 진료시간이', function () { Object.keys(d).forEach(function (x) { if (d[x] === SEED.hours[x]) delete d[x]; }); s.hours = d; log(s, '진료시간 저장'); done(s); }); });
      form('#fc', function (d, err) { if (!d.text.trim()) return err('안내 문구를 적어 주세요.'); if (d.from && d.to && d.from > d.to) return err('끝일이 시작일보다 빠릅니다.'); s.closure = d; log(s, '휴진 안내 올림: ' + d.text); done(s, '휴진 안내를 올렸습니다.'); });
      $('#fc-del').onclick = function () { if (!s.closure) return; delete s.closure; log(s, '휴진 안내 내림'); done(s, '휴진 안내를 내렸습니다.'); };
    }
    if (k === 'footer') form('#fo', function (d, err) { if (!d.ceo.trim() || !d.tel.trim() || !d.addr.trim()) return err('대표자, 전화, 주소는 비울 수 없습니다.'); twice('바꾼 병원 정보가', function () { Object.keys(d).forEach(function (x) { if (!d[x] || d[x] === SEED.footer[x]) delete d[x]; }); s.footer = d; log(s, '푸터 저장'); done(s); }); });
    if (k === 'edit') {
      all('[data-pg]').forEach(function (b) { b.onclick = function () { var u = BASE + b.dataset.pg + '?edit=1'; $('#ifr').src = u; $('#ed-new').href = u; }; });
      $('#reset-ov').onclick = function () { ask('고친 문구를 모두 처음 문구로 되돌릴까요? 의료진과 진료 페이지, 첫 화면에서 고친 문구도 함께 돌아갑니다.', function () { s = load(); s.overrides = {}; log(s, '문구 모두 처음으로'); done(s, '처음 문구로 되돌렸습니다.'); }); };
    }
  }

  // ---------- 들어가기 ----------
  function menu(open) { $('#side').classList.toggle('open', open); $('#side-menu').setAttribute('aria-expanded', open); $('#side-menu').textContent = open ? '닫기' : '메뉴'; }
  function enter(r) { ROLE = r; sessionStorage.setItem('yonsei.role', r); $('#login').hidden = true; $('#app').hidden = false; route(); }
  all('[data-enter]').forEach(function (b) { b.onclick = function () { enter(b.dataset.enter); }; });
  $('#logout').onclick = function () { sessionStorage.removeItem('yonsei.role'); location.reload(); };
  $('#side-menu').onclick = function () { menu(!$('#side').classList.contains('open')); };
  $('#side-nav').onclick = function (e) { if (e.target.closest('a')) menu(false); };
  window.addEventListener('hashchange', function () { route(); window.scrollTo(0, 0); });
  if (ROLE) enter(ROLE);
})();
