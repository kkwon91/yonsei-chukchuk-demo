// 연세척척재활의학과의원 — 사이트 동작. 관리자 데모와 같은 저장 키를 쓴다(이 브라우저에만, 서버 없음).
(function () {
  var KEY = 'yonsei.admin.v1';
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  var S = load();
  var qs = new URLSearchParams(location.search);
  var EDIT = qs.get('edit') === '1' || location.hash === '#edit';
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
    if (b.title && q('title') && b.title !== q('title').textContent.replace(/(염)(임상)/, '$1 $2')) q('title').textContent = b.title;
    if (b.text != null && q('text')) q('text').textContent = b.text;
    var ok = /^(https?:\/\/|\/(?!\/))/.test(b.link || '');
    var a = q('link') || (el.dataset.bn === 'link' ? el : null);
    if (ok && a && b.link !== '/research/knee/') a.setAttribute('href', b.link);
    var row = el.querySelector('[data-bn-link]'); if (row) row.hidden = !ok;
    el.hidden = !(b.on && b.title && (!b.from || b.from <= today) && (!b.to || b.to >= today));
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
    if (S.fees.date) document.querySelectorAll('[data-fee-date]').forEach(function (el) { el.textContent = S.fees.date + ' (관리자 데모 값)'; });
    document.querySelectorAll('[data-fee]').forEach(function (el) { var v = (S.fees.items || {})[el.dataset.fee]; if (v) el.textContent = v; });
  }
  var af = document.querySelector('[data-approved-faq]');
  if (af && S.approved && S.approved.length) {
    af.innerHTML = '<h3 class="faq-h">원장 승인으로 더한 질문(데모)</h3><div class="faq">' + S.approved.map(function (x) { return '<details open><summary>' + esc(x.q) + '</summary><p>' + esc(x.a) + '</p></details>'; }).join('') + '</div>';
  }

  // 방문·누름 기록(개인정보 없음, 관리자·수정 모드·촬영 중 제외)
  function track(type, extra) {
    if (EDIT || SHOT) return;
    var s = load(); s.events = s.events || [];
    s.events.push(Object.assign({ t: type, at: new Date().toISOString(), p: location.pathname, src: document.referrer ? new URL(document.referrer).hostname : '' }, extra || {}));
    if (s.events.length > 2000) s.events = s.events.slice(-2000);
    save(s);
  }
  track('view');
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-track]'); if (a) track(a.dataset.track); });

  // 상담 문의(데모: 관리자 문의함으로)
  var f = document.getElementById('contact-form');
  if (f) f.addEventListener('submit', function (e) {
    e.preventDefault();
    var msg = document.getElementById('form-msg');
    var d = Object.fromEntries(new FormData(f));
    if (!d.name || !d.tel) { msg.textContent = '이름과 연락처를 적어 주세요.'; return; }
    if (!f.agree.checked) { msg.textContent = '개인정보 수집·이용에 동의해 주세요.'; return; }
    var s = load(); s.inquiries = s.inquiries || [];
    s.inquiries.unshift({ no: 'Q-' + Date.now().toString().slice(-6), at: new Date().toISOString(), status: '새 문의', name: d.name.slice(0, 20), tel: d.tel.slice(0, 20), topic: d.topic, msg: (d.msg || '').slice(0, 500), memo: '' });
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
