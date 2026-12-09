/* 화면 로직 */
(function () {
  'use strict';
  var KB = window.KB, E = window.Engine, PROV = window.PROVIDERS;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function store(k, v) {
    try {
      if (v === undefined) { var r = localStorage.getItem('adv.' + k); return r ? JSON.parse(r) : null; }
      localStorage.setItem('adv.' + k, JSON.stringify(v)); return true;
    } catch (e) { return v === undefined ? null : false; }
  }
  function drop(k) { try { localStorage.removeItem('adv.' + k); } catch (e) {} }
  function provById(id) {
    for (var i = 0; i < PROV.length; i++) if (PROV[i].id === id) return PROV[i];
    return PROV[0];
  }

  /* ── 탭 ──────────────────────────────────────────── */
  var tabs = document.querySelectorAll('.tabs button');
  function go(name) {
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].setAttribute('aria-selected', tabs[i].getAttribute('data-tab') === name ? 'true' : 'false');
    }
    var ps = document.querySelectorAll('.panel');
    for (var j = 0; j < ps.length; j++) ps[j].classList.toggle('on', ps[j].id === 'p-' + name);
    if (location.hash.slice(1) !== name) history.replaceState(null, '', '#' + name);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  for (var t = 0; t < tabs.length; t++) {
    tabs[t].addEventListener('click', function () { go(this.getAttribute('data-tab')); });
  }

  /* ── 상담 ────────────────────────────────────────── */
  var SAMPLES = ['우리 단체도 코인 기부를 받을 수 있나요',
                 '받은 코인을 보유했다가 나중에 팔아도 되나요',
                 '기부금영수증은 얼마로 발급하나요',
                 '전용계좌는 몇 개가 필요한가요',
                 '판 돈은 언제까지 써야 하나요',
                 '회계에서 어떻게 분류하나요'];

  function renderChips() {
    $('chips').innerHTML = SAMPLES.map(function (s) {
      return '<button class="chip" type="button" data-s="' + esc(s) + '">' + esc(s) + '</button>';
    }).join('');
  }

  function srcHtml(basis) {
    return basis.map(function (b) {
      var s = E.sourceOf(b);
      var nm = s.url ? '<a href="' + esc(s.url) + '" rel="noopener" target="_blank">' + esc(s.name) + '</a>'
                     : esc(s.name);
      return '<div class="src"><span class="g ' + esc(s.grade) + '">' + esc(s.grade) + '</span>' +
             '<span>' + nm + ' <span class="loc">— ' + esc(s.loc) + '</span></span></div>';
    }).join('');
  }

  function chipsOf(list) {
    return list.map(function (x) {
      return '<button class="chip" type="button" data-s="' + esc(x.topic.title) + '">' +
             esc(x.topic.title) + '</button>';
    }).join('');
  }

  var lastTopic = null;
  function renderAnswer(q) {
    var r = E.answer(q), out = $('ansArea');
    if (!r.ok) {
      out.innerHTML =
        '<div class="note hold"><strong>근거자료 부족</strong><br>' +
        '이 지식베이스에서 답할 근거를 찾지 못했습니다. 추측으로 답하지 않습니다. ' +
        '질문을 조금 다르게 적어 보시거나, 아래 심화 질문 기능을 쓰시거나, 소관 부서와 전문가에게 확인하십시오.</div>' +
        (r.results.length ? '<div class="blk"><h4>비슷한 주제</h4><div class="related">' +
          chipsOf(r.results) + '</div></div>' : '');
      out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    var tp = r.best.topic;
    lastTopic = tp;
    out.innerHTML =
      '<span class="cat">' + esc(tp.cat) + '</span>' +
      '<h3>' + esc(tp.title) + '</h3>' +
      '<div class="body">' + esc(tp.answer) + '</div>' +
      '<div class="blk"><h4>근거</h4>' + srcHtml(tp.basis) + '</div>' +
      '<div class="blk"><h4>다음 단계</h4><ul class="clean">' +
        tp.next.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') +
      '</ul></div>' +
      (r.related.length ? '<div class="blk"><h4>이어서 볼 만한 주제</h4><div class="related">' +
        chipsOf(r.related) + '</div></div>' : '') +
      '<div class="btnrow"><button class="btn sm" type="button" data-act="saveAns">이 답변 저장</button>' +
      '<span class="keystate">워드에 붙여 쓸 수 있는 파일로 받습니다</span></div>';
    out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  $('askForm').addEventListener('submit', function (e) {
    e.preventDefault();
    hideSugg();
    var v = $('q').value.trim();
    /* 비어 있으면 입력칸에 흐리게 적힌 예시 질문을 그대로 쓴다 */
    if (!v) {
      v = ($('q').getAttribute('placeholder') || '').replace(/^예\)\s*/, '').trim();
      if (!v) return;
      $('q').value = v;
    }
    renderAnswer(v);
  });

  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-s]') : null;
    if (!b) return;
    $('q').value = b.getAttribute('data-s');
    go('ask');
    renderAnswer(b.getAttribute('data-s'));
  });

  /* ── 미리 적어 둔 질문 목록 ──────────────────────── */
  var qEl = $('q'), suggEl = $('sugg'), selIdx = -1, composing = false, pool = [];

  function buildPool() {
    pool = KB.topics.map(function (t) { return { text: t.title, cat: t.cat, id: t.id }; });
  }

  function matches(v) {
    v = (v || '').trim();
    if (!v) return pool.slice(0, 8);
    var hits = E.search(v).map(function (r) {
      return { text: r.topic.title, cat: r.topic.cat, id: r.topic.id };
    });
    if (hits.length) return hits.slice(0, 8);
    /* 엔진이 못 찾으면 제목 부분일치로 한 번 더 */
    var lower = v.toLowerCase();
    return pool.filter(function (p) { return p.text.toLowerCase().indexOf(lower) !== -1; }).slice(0, 8);
  }

  function showSugg() {
    var list = matches(qEl.value), typed = qEl.value.trim();
    selIdx = -1;
    if (!list.length) {
      suggEl.innerHTML = '<div class="none">맞는 질문을 찾지 못했습니다. 그대로 물어보셔도 됩니다.</div>';
    } else {
      suggEl.innerHTML =
        '<div class="sugg-h">' + (typed ? '이런 질문을 찾으시나요' : '미리 적어 둔 질문') + '</div>' +
        list.map(function (p, i) {
          return '<button type="button" role="option" data-pick="' + esc(p.text) + '" data-i="' + i + '">' +
                 '<span class="c">' + esc(p.cat) + '</span>' + esc(p.text) + '</button>';
        }).join('');
    }
    suggEl.hidden = false;
    qEl.setAttribute('aria-expanded', 'true');
  }

  function hideSugg() {
    suggEl.hidden = true;
    qEl.setAttribute('aria-expanded', 'false');
    selIdx = -1;
  }

  function move(step) {
    var btns = suggEl.querySelectorAll('button[data-pick]');
    if (!btns.length) return;
    if (selIdx >= 0 && btns[selIdx]) btns[selIdx].classList.remove('sel');
    selIdx += step;
    if (selIdx < 0) selIdx = btns.length - 1;
    if (selIdx >= btns.length) selIdx = 0;
    btns[selIdx].classList.add('sel');
    btns[selIdx].scrollIntoView({ block: 'nearest' });
  }

  function pick(text) {
    qEl.value = text;
    hideSugg();
    renderAnswer(text);
  }

  qEl.addEventListener('focus', showSugg);
  qEl.addEventListener('click', showSugg);
  qEl.addEventListener('compositionstart', function () { composing = true; });
  qEl.addEventListener('compositionend', function () { composing = false; showSugg(); });
  qEl.addEventListener('input', function () { if (!composing) showSugg(); });

  qEl.addEventListener('keydown', function (e) {
    if (suggEl.hidden) {
      if (e.key === 'ArrowDown') { e.preventDefault(); showSugg(); }
      return;
    }
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Escape') { hideSugg(); }
    else if (e.key === 'Enter' && selIdx >= 0 && !composing) {
      var b = suggEl.querySelectorAll('button[data-pick]')[selIdx];
      if (b) { e.preventDefault(); pick(b.getAttribute('data-pick')); }
    }
  });

  suggEl.addEventListener('mousedown', function (e) {
    var b = e.target.closest ? e.target.closest('[data-pick]') : null;
    if (!b) return;
    e.preventDefault();            /* blur 보다 먼저 처리 */
    pick(b.getAttribute('data-pick'));
  });

  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('.ask-wrap')) hideSugg();
  });

  /* ── 자가진단 ────────────────────────────────────── */
  function renderChecks() {
    $('checks').innerHTML = KB.checks.map(function (c) {
      return '<div class="q"><div class="qt">' + esc(c.q) +
        (c.critical ? '<span class="req">필수</span>' : '') + '</div>' +
        '<div class="qb">' + esc(c.basis) + '</div>' +
        '<div class="opts">' +
          [['y','예'],['n','아니오'],['u','모름']].map(function (o) {
            return '<label><input type="radio" name="' + c.id + '" value="' + o[0] + '"' +
                   (o[0] === 'u' ? ' checked' : '') + '><span>' + o[1] + '</span></label>';
          }).join('') +
        '</div></div>';
    }).join('');
  }

  var lastDiag = null;
  $('diagGo').addEventListener('click', function () {
    var ans = {}, i;
    for (i = 0; i < KB.checks.length; i++) {
      var sel = document.querySelector('input[name="' + KB.checks[i].id + '"]:checked');
      ans[KB.checks[i].id] = sel ? sel.value : 'u';
    }
    var d = E.diagnose(ans);
    lastDiag = d;
    $('diagSave').hidden = false;

    function list(title, arr) {
      if (!arr.length) return '';
      return '<div class="blk"><h4>' + esc(title) + '</h4><ul class="clean">' +
        arr.map(function (c) {
          return '<li><strong>' + esc(c.q) + '</strong><br>' + esc(c.fail) +
                 '<br><span class="mono" style="color:var(--ink3)">' + esc(c.basis) + '</span></li>';
        }).join('') + '</ul></div>';
    }

    $('diagOut').innerHTML =
      '<div class="verdict v-' + d.tone + '">' +
        '<div class="mk">' + esc(d.verdict) + '</div>' +
        '<div><div class="vt">' + esc(d.label) + '</div><div class="vl">' + esc(d.lead) + '</div></div>' +
      '</div>' +
      '<div class="card" style="margin-top:16px">' +
        '<span class="keystate">응답 ' + d.answered + ' / ' + d.total + '</span>' +
        list('먼저 해결해야 할 필수 항목', d.failedCritical) +
        list('보완이 필요한 항목', d.failedOther) +
        list('확인되지 않은 항목', d.unknown) +
        '<div class="note" style="margin-top:22px">이 진단은 공개된 가이드라인 요건을 기준으로 한 자가점검입니다. ' +
        '실제 수령 가능 여부는 은행의 실명계정 연결 심사에서 결정됩니다.</div>' +
      '</div>';
    $('diagOut').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  $('diagReset').addEventListener('click', function () {
    renderChecks(); $('diagOut').innerHTML = ''; lastDiag = null; $('diagSave').hidden = true;
  });
  $('diagSave').addEventListener('click', function () {
    if (lastDiag) w_Exporter().diagDoc(lastDiag);
  });

  /* ── 타임라인 ────────────────────────────────────── */
  function orgLink(e) {
    var a = e.org && KB.agencies[e.org];
    if (!a) return '';
    return '<a class="tl-org" href="' + esc(a.url) + '" rel="noopener" target="_blank" title="' +
      esc(a.role) + '">' + esc(a.name) + ' ' + esc(a.site) + '</a>';
  }

  function renderAgencies() {
    var el = $('agList'); if (!el) return;
    el.innerHTML = Object.keys(KB.agencies).map(function (k) {
      var a = KB.agencies[k];
      return '<div class="ag"><div class="nm"><b>' + esc(a.name) + '</b><span>' + esc(a.dept) + '</span></div>' +
        '<div class="ro">' + esc(a.role) + '<br>' +
        '<a href="' + esc(a.url) + '" rel="noopener" target="_blank">' + esc(a.site) + ' 바로가기</a></div></div>';
    }).join('');
  }

  function renderTimeline() {
    $('tl').innerHTML = KB.timeline.map(function (e) {
      return '<div class="tl-item' + (e.key ? ' key' : '') + '">' +
        '<span class="tl-date">' + esc(e.date) + '</span>' +
        '<span class="tl-tag">' + esc(e.tag) + '</span>' +
        '<div class="tl-title">' + esc(e.title) + '</div>' +
        '<div class="tl-body">' + esc(e.body) + '</div>' + orgLink(e) + '</div>';
    }).join('');
  }

  /* ── 체크리스트 ──────────────────────────────────── */
  function updateProg() {
    var boxes = document.querySelectorAll('#stages input[type=checkbox]'), done = 0;
    for (var i = 0; i < boxes.length; i++) if (boxes[i].checked) done++;
    var pct = boxes.length ? Math.round(done / boxes.length * 100) : 0;
    $('prog').style.width = pct + '%';
    $('progTxt').textContent = done + ' / ' + boxes.length + ' 완료 · ' + pct + '%';
  }

  function renderStages() {
    var saved = store('checklist') || {};
    $('stages').innerHTML = KB.stages.map(function (s, si) {
      return '<div class="stage"><div class="stage-h"><span class="n">' + esc(s.id) +
        '</span><h3>' + esc(s.name) + '</h3></div>' +
        s.items.map(function (it, ii) {
          var k = 'ck.' + si + '.' + ii, on = !!saved[k];
          return '<label class="ck' + (on ? ' done' : '') + '" data-k="' + k + '">' +
            '<input type="checkbox"' + (on ? ' checked' : '') + '>' +
            '<span><span class="t">' + esc(it.t) + '</span>' +
            '<span class="b">' + esc(it.b) + '</span></span></label>';
        }).join('') + '</div>';
    }).join('');

    var labels = document.querySelectorAll('#stages .ck');
    for (var i = 0; i < labels.length; i++) {
      labels[i].addEventListener('change', function () {
        var box = this.querySelector('input');
        this.classList.toggle('done', box.checked);
        var m = store('checklist') || {};
        if (box.checked) m[this.getAttribute('data-k')] = 1;
        else delete m[this.getAttribute('data-k')];
        store('checklist', m);
        updateProg();
      });
    }
    updateProg();
  }

  $('ckReset').addEventListener('click', function () {
    if (!confirm('체크를 모두 해제합니다. 계속할까요?')) return;
    drop('checklist'); renderStages();
  });
  $('ckPrint').addEventListener('click', function () { window.print(); });

  /* ── 근거자료 ────────────────────────────────────── */
  function renderSources() {
    $('srcList').innerHTML = Object.keys(KB.sources).map(function (k) {
      var s = KB.sources[k];
      var nm = s.url ? '<a href="' + esc(s.url) + '" rel="noopener" target="_blank">' + esc(s.name) + '</a>'
                     : esc(s.name);
      return '<div class="src" style="padding:14px 0"><span class="g ' + esc(s.grade) + '">' + esc(s.grade) + '</span>' +
        '<span><strong>' + nm + '</strong>' +
        '<div class="loc" style="font-size:13px">' + esc(s.org) + ' · ' + esc(s.type) +
          (s.eff ? ' · 시행 ' + esc(s.eff) : '') + '</div>' +
          (s.note ? '<div style="font-size:13.4px;color:var(--ink2);margin-top:5px">' + esc(s.note) + '</div>' : '') +
        '</span></div>';
    }).join('');
  }

  /* ── 심화 질문 (BYOK) ────────────────────────────── */
  function renderProviders() {
    $('prov').innerHTML = PROV.map(function (p) {
      return '<option value="' + p.id + '">' + esc(p.name) + (p.free ? ' — 무료 가능' : ' — 유료') + '</option>';
    }).join('');
    $('freeTable').innerHTML = PROV.filter(function (p) { return p.free; }).map(function (p) {
      return '<tr><td><strong>' + esc(p.name) + '</strong>' +
        (p.recommend ? ' <span class="free">추천</span>' : '') +
        '<div class="mono" style="color:var(--ink3);font-size:11.5px;margin-top:3px">' + esc(p.model) + '</div></td>' +
        '<td><a href="' + esc(p.keyUrl) + '" rel="noopener" target="_blank">키 발급</a></td>' +
        '<td style="color:var(--ink2)">' + esc(p.note) + '</td></tr>';
    }).join('');
    syncHint();
  }

  function syncHint() {
    var p = provById($('prov').value);
    $('provHint').innerHTML = esc(p.keyHint) + ' <a href="' + esc(p.keyUrl) +
      '" rel="noopener" target="_blank">키 발급 페이지 열기</a> · 모델 <span class="mono">' + esc(p.model) + '</span>';
    var saved = store('keys') || {};
    $('key').value = saved[p.id] || '';
    keyState();
  }
  $('prov').addEventListener('change', syncHint);

  function keyState() {
    var saved = store('keys') || {}, p = provById($('prov').value);
    $('keyState').textContent = saved[p.id] ? '이 브라우저에 저장된 키를 쓰는 중입니다' : '저장된 키 없음';
  }

  $('keySave').addEventListener('click', function () {
    var v = $('key').value.trim();
    if (!v) { alert('키를 먼저 입력하십시오.'); return; }
    var m = store('keys') || {}; m[$('prov').value] = v; store('keys', m); keyState();
    alert('이 브라우저에만 저장했습니다. 공용 PC라면 사용 후 지워 주십시오.');
  });
  $('keyClear').addEventListener('click', function () {
    var m = store('keys') || {}; delete m[$('prov').value]; store('keys', m);
    $('key').value = ''; keyState();
  });

  function kbContext(q) {
    return E.search(q).slice(0, 4).map(function (r) {
      var t = r.topic;
      return '[' + t.cat + '] ' + t.title + '\n' + t.answer + '\n근거: ' +
        t.basis.map(function (b) {
          return (KB.sources[b.s] ? KB.sources[b.s].name : b.s) + ' ' + b.loc;
        }).join(' / ');
    }).join('\n\n---\n\n');
  }

  $('llmGo').addEventListener('click', function () {
    var q = $('q').value.trim(), key = $('key').value.trim(), p = provById($('prov').value);
    if (!q) { alert('위 상담 입력란에 질문을 먼저 적어 주십시오.'); go('ask'); $('q').focus(); return; }
    if (!key) { alert('API 키를 입력하십시오. 아래 표에서 무료로 발급받을 수 있습니다.'); return; }

    var sys = '당신은 한국 비영리법인의 가상자산·디지털자산 기부 실무를 돕는 상담자입니다. ' +
      '아래 참고자료는 공개된 법령과 가이드라인에서 정리한 것입니다. ' +
      '참고자료에 근거가 없는 내용은 추측해서 답하지 말고 「근거자료 부족」이라고 밝히십시오. ' +
      '답변에는 반드시 근거 조문을 함께 적고, 해석이 확정되지 않은 쟁점은 그렇다고 명시하십시오. ' +
      '한국어로, 존댓말로, 실무자가 바로 쓸 수 있게 답하십시오.\n\n' +
      '[참고자료]\n' + (kbContext(q) || '(관련 항목 없음)');

    var out = $('llmOut');
    out.innerHTML = '<div class="llm-out">' + esc(p.name) + '에 묻고 있습니다…</div>';
    var req = p.build(key, sys, q);

    fetch(req.url, { method:'POST', headers:req.headers, body:JSON.stringify(req.body) })
      .then(function (r) { return r.text().then(function (txt) {
        var j = null; try { j = JSON.parse(txt); } catch (e) {}
        return { ok:r.ok, status:r.status, j:j, raw:txt };
      }); })
      .then(function (res) {
        if (!res.ok) {
          var m = (res.j && (res.j.error && (res.j.error.message || res.j.error)) || res.j && res.j.detail)
                  || res.raw.slice(0, 220);
          out.innerHTML = '<div class="note warn"><strong>요청이 거부되었습니다 (HTTP ' + res.status + ')</strong><br>' +
            esc(typeof m === 'string' ? m : JSON.stringify(m)) +
            '<br><br>키가 맞는지, 무료 한도가 남았는지 확인해 보십시오.</div>';
          return;
        }
        var text = p.read(res.j || {});
        out.innerHTML = '<div class="llm-out">' + esc(text || '(빈 응답)') + '</div>' +
          '<div class="note" style="margin-top:12px">이 답변은 <strong>' + esc(p.name) +
          '</strong>이(가) 생성한 것입니다. 위 지식베이스 답변과 달리 매번 같은 결과가 나오지 않을 수 있으니, ' +
          '조문은 반드시 원문으로 확인하십시오.</div>';
      })
      .catch(function (err) {
        out.innerHTML = '<div class="note warn"><strong>연결하지 못했습니다</strong><br>' + esc(err.message) +
          '<br><br>브라우저에서 직접 호출하므로 사업자가 차단했거나 네트워크가 막혔을 수 있습니다. ' +
          '다른 제공사를 선택해 보십시오.</div>';
      });
  });

  /* ── 문서 저장 ───────────────────────────────────── */
  function w_Exporter() { return window.Exporter; }

  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-act="saveAns"]') : null;
    if (b && lastTopic) w_Exporter().answerDoc(lastTopic);
  });
  $('tlSave').addEventListener('click', function () { w_Exporter().timelineDoc(); });
  $('ckSave').addEventListener('click', function () { w_Exporter().listDoc(store('checklist') || {}); });
  $('allSave').addEventListener('click', function () { w_Exporter().allDoc(store('checklist') || {}); });

  /* ── 시작 ────────────────────────────────────────── */
  $('asof').textContent = KB.meta.asOf;
  $('ver').textContent = KB.meta.version;
  $('nTopics').textContent = KB.topics.length;
  $('nSources').textContent = Object.keys(KB.sources).length;
  buildPool(); renderChips(); renderChecks(); renderTimeline(); renderStages(); renderSources(); renderAgencies(); renderProviders();
  var h = location.hash.slice(1);
  if (['ask','check','time','list','src'].indexOf(h) !== -1) go(h);
})();
