// 연세척척재활의학과의원 — 사이트 동작. 관리자 데모와 같은 저장 키를 쓴다(이 브라우저에만, 서버 없음).
(function () {
  var KEY = 'yonsei.admin.v1';
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  var S = load();
  var qs = new URLSearchParams(location.search);
  var EDIT = qs.get('edit') === '1' || location.hash === '#edit';
  // 사이트가 하위 주소에 놓여도(미리보기) 안쪽 주소가 맞게
  var PAGE = document.body.dataset.page || '/', HERE = location.pathname.replace(/index\.html$/, '');
  var BASE = HERE.slice(-PAGE.length) === PAGE ? HERE.slice(0, -PAGE.length) : '';
  function to(u) { return /^\/(?!\/)/.test(u) ? BASE + u : u; }
  function lines(t) { return esc(t).replace(/\n/g, '<br>'); }
  var SHOT = navigator.webdriver; // 촬영·시험 중에는 방문 기록을 남기지 않음

  // 메뉴 단추(좁은 화면)
  var btn = document.querySelector('.menu-btn'), gnb = document.getElementById('gnb');
  if (btn && gnb) btn.addEventListener('click', function () {
    var open = gnb.classList.toggle('is-open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.textContent = open ? '닫기' : '메뉴';
  });

  // 첫 화면 사진판 넘김(멈춤·이전·다음, 움직임 끄기면 자동 넘김 없음)
  var box = document.querySelector('[data-slides]');
  if (box) {
    var sl = box.querySelectorAll('.slide'), i = 0, paused = matchMedia('(prefers-reduced-motion: reduce)').matches || SHOT, t;
    var cnt = box.querySelector('[data-count]'), pz = box.querySelector('[data-pause]');
    function show(n) { sl[i].classList.remove('is-on'); i = (n + sl.length) % sl.length; sl[i].classList.add('is-on'); cnt.textContent = (i + 1) + ' / ' + sl.length; }
    function run() { clearInterval(t); if (!paused) t = setInterval(function () { if (!document.hidden) show(i + 1); }, 6500); }
    box.querySelector('[data-next]').onclick = function () { show(i + 1); run(); };
    box.querySelector('[data-prev]').onclick = function () { show(i - 1); run(); };
    pz.onclick = function () { paused = !paused; pz.textContent = paused ? '넘기기' : '멈춤'; pz.setAttribute('aria-pressed', paused); run(); };
    if (paused) { pz.textContent = '넘기기'; pz.setAttribute('aria-pressed', 'true'); }
    run();
  }

  // 주소 복사
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var done = function () { b.textContent = '복사했습니다'; setTimeout(function () { b.textContent = '주소 복사'; }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copy).then(done, done); else done();
    });
  });

  // 관리자에서 고친 문구·진료시간·휴진·비급여(데모 — 이 브라우저 저장값)
  var ov = S.overrides || {};
  document.querySelectorAll('[data-edit]').forEach(function (el) { var k = el.dataset.edit; if (ov[k] != null) el.innerHTML = ov[k]; });
  if (S.hours) document.querySelectorAll('[data-hours]').forEach(function (el) {
    var v = S.hours[el.dataset.hours];
    if (v) el.innerHTML = esc(v) + '<span class="demo-val">관리자 데모 값</span>';
  });
  var today = new Date().toISOString().slice(0, 10);
  if (S.closure && S.closure.text && (!S.closure.to || S.closure.to >= today)) {
    document.querySelectorAll('[data-closure]').forEach(function (el) {
      el.innerHTML = '<b>임시 휴진</b> ' + esc(S.closure.from || '') + (S.closure.to && S.closure.to !== S.closure.from ? ' ~ ' + esc(S.closure.to) : '') + ' · ' + esc(S.closure.text);
      el.hidden = false;
    });
    document.querySelectorAll('[data-closure-empty]').forEach(function (el) { el.hidden = true; });
  }
  // 배너(관리자 '배너'에서 켜고 끄기·기간·문구)
  var bns = S.banners || {};
  document.querySelectorAll('[data-banner]').forEach(function (el) {
    var b = bns[el.dataset.banner]; if (!b) { if (el.dataset.to && el.dataset.to < today) el.hidden = true; return; }
    var q = function (k) { return el.querySelector('[data-bn="' + k + '"]'); };
    var flat = function (t) { return String(t).replace(/\s+/g, ''); };
    if (b.title && q('title') && flat(b.title) !== flat(q('title').textContent)) q('title').textContent = b.title;
    if (b.text != null && q('text') && flat(b.text) !== flat(q('text').textContent)) q('text').innerHTML = lines(b.text);
    var ok = /^(https?:\/\/|\/(?!\/))/.test(b.link || '');
    var a = q('link') || (el.dataset.bn === 'link' ? el : null);
    if (ok && a) a.setAttribute('href', to(b.link));
    var row = el.querySelector('[data-bn-link]'); if (row) row.hidden = !ok;
    el.hidden = !(b.on && b.title && (!b.from || b.from <= today) && (!b.to || b.to >= today)) || (el.classList.contains('st-strip') && b.strip === false);
  });
  // 관리자 '팝업': 순서와 새로 만든 안내
  var firstBn = document.querySelector('section[data-banner]');
  if (PAGE === '/' && firstBn && S.bannerOrder) {
    var mark = document.createComment('banners'); firstBn.parentNode.insertBefore(mark, firstBn);
    S.bannerOrder.forEach(function (k) { var el = document.querySelector('section[data-banner="' + k + '"]'); if (el) mark.parentNode.insertBefore(el, mark); });
  }
  (S.notices || []).slice(0, 3).forEach(function (n) {
    if (!n.on || !n.title || (n.from && n.from > today) || (n.to && n.to < today)) return;
    var ok = /^(https?:\/\/|\/(?!\/))/.test(n.link || ''), el;
    if (n.kind === 'strip') { el = document.createElement(ok ? 'a' : 'div'); el.className = 'st-strip'; if (ok) el.href = to(n.link); el.innerHTML = '<span class="wrap"><b>' + esc(n.title) + '</b><span class="st-strip-s">' + esc(n.text) + '</span></span>'; var hd = document.querySelector('.hd'); hd.parentNode.insertBefore(el, hd); }
    else if (PAGE === '/') { el = document.createElement('section'); el.className = 'im'; el.innerHTML = '<div class="wrap"><div class="im-txt"><h2>' + esc(n.title) + '</h2><p class="im-sub">' + lines(n.text) + '</p>' + (ok ? '<p class="st-btns"><a class="btn btn-w" href="' + esc(to(n.link)) + '">자세히 보기</a></p>' : '') + '</div></div>'; var facts = document.querySelector('.hfacts'); facts.parentNode.insertBefore(el, facts.nextSibling); }
    if (el) el.dataset.notice = n.id;
  });
  // 홈 팝업: '오늘 하루 보지 않기'는 날짜로, '닫기'는 이 창을 쓰는 동안만 기억. 촬영·시험에서는 ?popup=1 일 때만
  var pop = document.getElementById('study-pop'), HK = 'yonsei.pop.hide';
  if (pop && pop.showModal) {
    var pb = bns.study || {}, seen = false, now = new Date(), day = now.getFullYear() + '-' + (now.getMonth() + 1) + '-' + now.getDate();
    try { seen = localStorage.getItem(HK) === day || sessionStorage.getItem(HK) === '1'; } catch (e) {}
    var shut = function () { try { sessionStorage.setItem(HK, '1'); } catch (e) {} pop.close(); };
    pop.querySelector('[data-pop-close]').onclick = shut;
    pop.querySelector('[data-pop-today]').onclick = function () { try { localStorage.setItem(HK, day); } catch (e) {} shut(); };
    pop.addEventListener('cancel', function () { try { sessionStorage.setItem(HK, '1'); } catch (e) {} });
    pop.addEventListener('click', function (e) { if (e.target === pop) shut(); });
    if (!pop.hidden && pb.pop !== false && !seen && !EDIT && (!SHOT || qs.get('popup') === '1')) { pop.showModal(); pop.focus({ preventScroll: true }); }
  }
  if (S.fees) {
    var fd = S.fees.dates || {}, hid = S.fees.hidden || {};
    document.querySelectorAll('[data-fee-date]').forEach(function (el) { var v = fd[el.dataset.feeDate]; if (v) el.textContent = v; });
    document.querySelectorAll('[data-fee]').forEach(function (el) { if (hid[el.dataset.fee]) el.parentNode.hidden = true; });
    (S.fees.added || []).forEach(function (x) { var tb = [].find.call(document.querySelectorAll('[data-fee-group]'), function (t) { return t.dataset.feeGroup === x.group; }); if (tb && !hid[x.name]) { var tr = document.createElement('tr'); tr.innerHTML = '<td>' + esc(x.name) + '</td><td data-fee="' + esc(x.name) + '">' + esc(x.val) + '</td>'; tb.tBodies[0].appendChild(tr); } });
    document.querySelectorAll('[data-fee]').forEach(function (el) { var v = (S.fees.items || {})[el.dataset.fee]; if (v) el.textContent = v; });
  }
  // 관리자 '진료 페이지'의 질문, '첫 화면' 사진, '푸터'
  var tf = document.querySelector('[data-txfaq]'), tq = tf && (S.txfaq || {})[tf.dataset.txfaq];
  if (tq) tf.innerHTML = '<div class="faq">' + tq.map(function (x) { return '<details open><summary>' + esc(x[0]) + '</summary><p>' + lines(x[1]) + '</p></details>'; }).join('') + '</div>';
  var hp = document.querySelector('[data-hero]');
  if (hp && S.heroPhoto && /^[\w-]+\.jpg$/.test(S.heroPhoto.src)) { var hi = hp.querySelector('img'); hi.src = to('/img/' + S.heroPhoto.src); hi.alt = S.heroPhoto.cap; hp.querySelector('figcaption').textContent = S.heroPhoto.cap; }
  if (S.footer) document.querySelectorAll('[data-ft]').forEach(function (el) { var v = S.footer[el.dataset.ft]; if (!v) return; el.textContent = v; if (el.dataset.ft === 'tel') el.href = 'tel:' + v.replace(/[^0-9+]/g, ''); });
  var af = document.querySelector('[data-approved-faq]');
  if (af && S.approved && S.approved.length) {
    af.innerHTML = '<h3 class="faq-h">원장 승인으로 더한 질문</h3><div class="faq">' + S.approved.map(function (x) { return '<details open><summary>' + esc(x.q) + '</summary><p>' + esc(x.a) + '</p></details>'; }).join('') + '</div>';
  }

  // 방문·누름 기록(개인정보 없음, 관리자·수정 모드·촬영 중 제외)
  // 들어온 경로는 처음 들어온 쪽에서 한 번 정해 그 방문 동안 쓴다. ?ref= 는 관리자 '홍보 링크'
  function came() {
    var h = ''; try { h = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
    if (/chatgpt|openai|perplexity|gemini\.google|claude\.ai|copilot/.test(h)) return 'AI 답변';
    if (/naver\./.test(h)) return '네이버 검색';
    if (/google\./.test(h)) return '구글 검색';
    return !h || h === location.hostname ? '직접·앱·내부' : '기타(빙·다음·SNS·광고)';
  }
  var V = {}; // 이번 방문(창을 닫으면 끝)
  try { V = JSON.parse(sessionStorage.getItem('yonsei.visit')) || {}; } catch (e) {}
  if (!V.id && !EDIT && !SHOT) V = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), src: came() };
  var ref = (qs.get('ref') || '').toLowerCase();
  if (/^[a-z0-9-]{2,30}$/.test(ref) && !EDIT) { V.ref = ref; try { localStorage.setItem('yonsei.ref', JSON.stringify({ c: ref, at: Date.now() })); } catch (e) {} }
  function keepV() { if (V.id) try { sessionStorage.setItem('yonsei.visit', JSON.stringify(V)); } catch (e) {} }
  keepV();
  function refNow() { try { var r = JSON.parse(localStorage.getItem('yonsei.ref')); return r && Date.now() - r.at < 30 * 864e5 ? r.c : ''; } catch (e) { return ''; } }
  function place(a) { var x = a.closest('[data-fb-section]'); return x ? x.dataset.fbSection : a.closest('.hd') ? '맨 위 메뉴' : a.closest('.mbar') ? '휴대폰 아래 단추' : a.closest('.ft') ? '푸터' : '본문'; }
  function pageName() { var h = document.querySelector('h1'); return PAGE === '/' ? '홈' : h ? h.textContent.trim().slice(0, 30) : PAGE; }
  function track(type, extra) {
    if (EDIT || SHOT) return;
    var s = load(); s.events = s.events || [];
    s.events.push(Object.assign({ t: type, at: new Date().toISOString(), p: PAGE, n: pageName(), v: V.id, src: V.src, ref: V.ref || '' }, extra || {}));
    if (s.events.length > 2000) s.events = s.events.slice(-2000);
    save(s);
  }
  track('view');
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a'); if (!a) return;
    if (a.dataset.track) track(a.dataset.track, { w: place(a) });
    if (/\/contact\/$/.test(a.pathname) && a.hostname === location.hostname && PAGE !== '/contact/') { V.from = pageName() + ' · ' + place(a); keepV(); track('ask', { w: V.from }); }
  });

  // 상담 문의(데모: 관리자 문의함으로)
  var f = document.getElementById('contact-form');
  if (f) f.addEventListener('submit', function (e) {
    e.preventDefault();
    var msg = document.getElementById('form-msg');
    var d = Object.fromEntries(new FormData(f));
    if (!d.name || !d.tel) { msg.textContent = '이름과 연락처를 적어 주세요.'; return; }
    if (!f.agree.checked) { msg.textContent = '개인정보 수집·이용에 동의해 주세요.'; return; }
    var s = load(); s.inquiries = s.inquiries || [];
    s.inquiries.unshift({ no: 'Q-' + Date.now().toString().slice(-6), at: new Date().toISOString(), status: '신규', from: V.from || '상담 문의 쪽에서 바로', src: V.src || '', ref: refNow(), name: d.name.slice(0, 20), tel: d.tel.slice(0, 20), topic: d.topic, msg: (d.msg || '').slice(0, 500), memo: '' });
    save(s); track('submit');
    f.reset(); msg.textContent = '데모 문의함에 들어갔습니다. 실제 병원에는 전달되지 않습니다.';
  });

  // 문구 수정 모드(?edit=1) — 관리자 '문구 수정'이 이 화면을 연다
  if (EDIT) {
    document.body.classList.add('edit-mode');
    document.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function (e) { if (!a.closest('.gnb')) e.preventDefault(); }); });
    document.querySelectorAll('a[href^="/"]').forEach(function (a) { if (a.closest('.gnb') || a.closest('.crumb')) a.href = a.getAttribute('href') + '?edit=1'; });
    document.querySelectorAll('[data-edit]').forEach(function (el) {
      el.contentEditable = 'true';
      el.dataset.orig = el.dataset.orig || el.innerHTML;
      el.addEventListener('blur', function () {
        var s = load(); s.overrides = s.overrides || {}; s.log = s.log || [];
        if (el.innerHTML === s.overrides[el.dataset.edit]) return;
        s.overrides[el.dataset.edit] = el.innerHTML.replace(/<(?!\/?(strong|b|br)\b)[^>]*>/g, '');
        s.log.unshift({ at: new Date().toISOString(), who: '실장(데모)', what: '문구 수정 — ' + el.dataset.edit + ' (' + location.pathname + ')' });
        save(s);
      });
    });
    var bar = document.createElement('div'); bar.className = 'edit-bar'; bar.textContent = '문구 수정 모드 — 점선 칸을 눌러 고치면 바로 저장됩니다';
    document.body.appendChild(bar);
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
})();
