/* 화면 로직 */
(function () {
  'use strict';
  var KB = window.KB, E = window.Engine;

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

  /* ── 탭 ──────────────────────────────────────────── */
  var tabs = document.querySelectorAll('.tabs button');
  function go(name) {
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-tab') === name;
      tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
    var ps = document.querySelectorAll('.panel');
    for (var j = 0; j < ps.length; j++) ps[j].classList.toggle('on', ps[j].id === 'p-' + name);
    if (location.hash.slice(1) !== name) history.replaceState(null, '', '#' + name);
    window.scrollTo(0, 0);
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

  function renderAnswer(q) {
    var r = E.answer(q), out = $('ansArea');
    if (!r.ok) {
      var near = r.results.length
        ? '<div class="blk"><h4>비슷한 주제</h4><div class="related">' +
          r.results.map(function (x) {
            return '<button class="chip" type="button" data-s="' + esc(x.topic.title) + '">' +
                   esc(x.topic.title) + '</button>';
          }).join('') + '</div></div>'
        : '';
      out.innerHTML =
        '<div class="note hold"><strong>근거자료 부족</strong><br>' +
        '이 지식베이스에서 답할 근거를 찾지 못했습니다. 추측으로 답하지 않습니다. ' +
        '질문을 조금 다르게 적어 보시거나, 아래 심화 질문 기능을 쓰시거나, 소관 부서·전문가에게 확인하십시오.</div>' + near;
      return;
    }
    var tp = r.best.topic;
    var rel = r.related.length
      ? '<div class="blk"><h4>이어서 볼 만한 주제</h4><div class="related">' +
        r.related.map(function (x) {
          return '<button class="chip" type="button" data-s="' + esc(x.topic.title) + '">' +
                 esc(x.topic.title) + '</button>';
        }).join('') + '</div></div>'
      : '';
    out.innerHTML =
      '<div class="card" style="margin-top:0">' +
        '<span class="cat">' + esc(tp.cat) + '</span>' +
        '<h3>' + esc(tp.title) + '</h3>' +
        '<div class="body">' + esc(tp.answer) + '</div>' +
        '<div class="blk"><h4>근거</h4>' + srcHtml(tp.basis) + '</div>' +
        '<div class="blk"><h4>다음 단계</h4><ul class="clean">' +
          tp.next.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') +
        '</ul></div>' + rel +
      '</div>';
  }

  $('askForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('q').value.trim();
    if (!v) return;
    renderAnswer(v);
  });

  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-s]') : null;
    if (!b) return;
    $('q').value = b.getAttribute('data-s');
    renderAnswer(b.getAttribute('data-s'));
    go('ask');
  });

  /* ── 자가진단 ────────────────────────────────────── */
  function renderChecks() {
    $('checks').innerHTML = KB.checks.map(function (c) {
      return '<div class="q"><div class="qt">' + esc(c.q) +
        (c.critical ? '<span class="req">필수</span>' : '') + '</div>' +
        '<div class="qb">' + esc(c.basis) + '</div>' +
        '<div class="opts">' +
          ['y:예','n:아니오','u:모름'].map(function (o) {
            var p = o.split(':');
            return '<label><input type="radio" name="' + c.id + '" value="' + p[0] + '"' +
                   (p[0] === 'u' ? ' checked' : '') + '><span>' + p[1] + '</span></label>';
          }).join('') +
        '</div></div>';
    }).join('');
  }

  $('diagGo').addEventListener('click', function () {
    var ans = {}, i;
    for (i = 0; i < KB.checks.length; i++) {
      var sel = document.querySelector('input[name="' + KB.checks[i].id + '"]:checked');
      ans[KB.checks[i].id] = sel ? sel.value : 'u';
    }
    var d = E.diagnose(ans);

    function list(title, arr, cls) {
      if (!arr.length) return '';
      return '<div class="blk"><h4>' + esc(title) + '</h4><ul class="clean">' +
        arr.map(function (c) {
          return '<li><strong>' + esc(c.q) + '</strong><br>' + esc(c.fail) +
                 '<br><span class="mono" style="font-size:11.5px;color:var(--ink3)">' + esc(c.basis) + '</span></li>';
        }).join('') + '</ul></div>';
    }

    $('diagOut').innerHTML =
      '<div class="verdict v-' + d.tone + '">' +
        '<div class="mk">' + esc(d.verdict) + '</div>' +
        '<div><div class="vt">' + esc(d.label) + '</div><div class="vl">' + esc(d.lead) + '</div></div>' +
      '</div>' +
      '<div class="card" style="margin-top:14px">' +
        '<div class="mono" style="font-size:12.5px;color:var(--ink3)">응답 ' + d.answered + ' / ' + d.total + '</div>' +
        list('먼저 해결해야 할 필수 항목', d.failedCritical) +
        list('보완이 필요한 항목', d.failedOther) +
        list('확인되지 않은 항목', d.unknown) +
        '<div class="note" style="margin-top:16px">이 진단은 공개된 가이드라인 요건을 기준으로 한 자가점검입니다. ' +
        '실제 수령 가능 여부는 은행의 실명계정 연결 심사에서 결정됩니다.</div>' +
      '</div>';
    $('diagOut').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  $('diagReset').addEventListener('click', function () {
    renderChecks(); $('diagOut').innerHTML = '';
  });

  /* ── 타임라인 ────────────────────────────────────── */
  function renderTimeline() {
    $('tl').innerHTML = KB.timeline.map(function (e) {
      return '<div class="tl-item' + (e.key ? ' key' : '') + '">' +
        '<span class="tl-date">' + esc(e.date) + '</span>' +
        '<span class="tl-tag">' + esc(e.tag) + '</span>' +
        '<div class="tl-title">' + esc(e.title) + '</div>' +
        '<div class="tl-body">' + esc(e.body) + '</div></div>';
    }).join('');
  }

  /* ── 체크리스트 ──────────────────────────────────── */
  function ckKey(si, ii) { return 'ck.' + si + '.' + ii; }

  function updateProg() {
    var boxes = document.querySelectorAll('#stages input[type=checkbox]');
    var done = 0;
    for (var i = 0; i < boxes.length; i++) if (boxes[i].checked) done++;
    var pct = boxes.length ? Math.round(done / boxes.length * 100) : 0;
    $('prog').style.width = pct + '%';
    $('progTxt').textContent = done + ' / ' + boxes.length + ' 완료 (' + pct + '%)';
  }

  function renderStages() {
    var saved = store('checklist') || {};
    $('stages').innerHTML = KB.stages.map(function (s, si) {
      return '<div class="stage"><div class="stage-h"><span class="n">' + esc(s.id) +
        '</span><h3>' + esc(s.name) + '</h3></div>' +
        s.items.map(function (it, ii) {
          var k = ckKey(si, ii), on = !!saved[k];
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
    var keys = Object.keys(KB.sources);
    $('srcList').innerHTML = keys.map(function (k) {
      var s = KB.sources[k];
      var nm = s.url ? '<a href="' + esc(s.url) + '" rel="noopener" target="_blank">' + esc(s.name) + '</a>'
                     : esc(s.name);
      return '<div class="src" style="padding:12px 0"><span class="g ' + esc(s.grade) + '">' + esc(s.grade) + '</span>' +
        '<span><strong>' + nm + '</strong>' +
        '<div class="loc" style="font-size:12.8px">' + esc(s.org) + ' · ' + esc(s.type) +
          (s.eff ? ' · 시행 ' + esc(s.eff) : '') + '</div>' +
          (s.note ? '<div style="font-size:12.8px;color:var(--ink2);margin-top:4px">' + esc(s.note) + '</div>' : '') +
        '</span></div>';
    }).join('');
  }

  /* ── 심화 질문 (BYOK) ────────────────────────────── */
  function kbContext(q) {
    var res = E.search(q).slice(0, 4);
    var parts = res.map(function (r) {
      var t = r.topic;
      return '[' + t.cat + '] ' + t.title + '\n' + t.answer + '\n근거: ' +
        t.basis.map(function (b) { return (KB.sources[b.s] ? KB.sources[b.s].name : b.s) + ' ' + b.loc; }).join(' / ');
    });
    return parts.join('\n\n---\n\n');
  }

  function keyState() {
    var has = !!store('apikey');
    $('keyState').textContent = has ? '키가 이 브라우저에 저장되어 있습니다' : '저장된 키 없음';
    if (has && !$('key').value) $('key').value = store('apikey');
  }

  $('keySave').addEventListener('click', function () {
    var v = $('key').value.trim();
    if (!v) { alert('키를 먼저 입력하십시오.'); return; }
    store('apikey', v); keyState();
    alert('이 브라우저에만 저장했습니다. 공용 PC라면 사용 후 지워 주십시오.');
  });
  $('keyClear').addEventListener('click', function () {
    drop('apikey'); $('key').value = ''; keyState();
  });

  $('llmGo').addEventListener('click', function () {
    var q = $('q').value.trim(), key = $('key').value.trim(), prov = $('prov').value;
    if (!q) { alert('위 상담 입력란에 질문을 적어 주십시오.'); return; }
    if (!key) { alert('API 키를 입력하십시오.'); return; }

    var sys = '당신은 한국 비영리법인의 가상자산·디지털자산 기부 실무를 돕는 상담자입니다. ' +
      '아래 참고자료는 공개된 법령과 가이드라인에서 정리한 것입니다. ' +
      '참고자료에 근거가 없는 내용은 추측해서 답하지 말고 「근거자료 부족」이라고 밝히십시오. ' +
      '답변에는 반드시 근거 조문을 함께 적고, 해석이 확정되지 않은 쟁점은 그렇다고 명시하십시오. ' +
      '한국어로, 존댓말로, 실무자가 바로 쓸 수 있게 답하십시오.\n\n' +
      '[참고자료]\n' + (kbContext(q) || '(관련 항목 없음)');

    var out = $('llmOut');
    out.innerHTML = '<div class="llm-out">답변을 받고 있습니다…</div>';

    var url, headers, body;
    if (prov === 'anthropic') {
      url = 'https://api.anthropic.com/v1/messages';
      headers = { 'content-type': 'application/json', 'x-api-key': key,
                  'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' };
      body = { model: 'claude-sonnet-5', max_tokens: 1500, system: sys,
               messages: [{ role: 'user', content: q }] };
    } else {
      url = 'https://api.openai.com/v1/chat/completions';
      headers = { 'content-type': 'application/json', authorization: 'Bearer ' + key };
      body = { model: 'gpt-4o-mini', max_tokens: 1500,
               messages: [{ role: 'system', content: sys }, { role: 'user', content: q }] };
    }

    fetch(url, { method: 'POST', headers: headers, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (!res.ok) {
          var m = (res.j && res.j.error && res.j.error.message) || '요청이 거부되었습니다.';
          out.innerHTML = '<div class="note warn"><strong>요청 실패</strong><br>' + esc(m) + '</div>';
          return;
        }
        var text = prov === 'anthropic'
          ? (res.j.content || []).map(function (c) { return c.text || ''; }).join('')
          : (res.j.choices && res.j.choices[0] && res.j.choices[0].message.content) || '';
        out.innerHTML = '<div class="llm-out">' + esc(text || '(빈 응답)') + '</div>' +
          '<div class="note" style="margin-top:10px">이 답변은 외부 모델이 생성한 것입니다. ' +
          '위 지식베이스 답변과 달리 재현되지 않을 수 있으니, 조문은 원문으로 확인하십시오.</div>';
      })
      .catch(function (err) {
        out.innerHTML = '<div class="note warn"><strong>연결 실패</strong><br>' + esc(err.message) +
          '<br>브라우저에서 직접 호출하므로 사업자가 차단하거나 CORS 정책에 막힐 수 있습니다.</div>';
      });
  });

  /* ── 시작 ────────────────────────────────────────── */
  $('asof').textContent = KB.meta.asOf;
  $('ver').textContent = KB.meta.version;
  renderChips(); renderChecks(); renderTimeline(); renderStages(); renderSources(); keyState();
  var h = location.hash.slice(1);
  if (['ask', 'check', 'time', 'list', 'src'].indexOf(h) !== -1) go(h);
})();
