/* 규칙 엔진 — 키워드 매칭 기반 상담 · 자가진단 판정
   LLM을 쓰지 않으므로 같은 질문에 항상 같은 답이 나옵니다. */
(function (w) {
  'use strict';

  /* ── 한국어 간이 토크나이저 ───────────────────────── */
  var STOP = ['그리고','하지만','그런데','우리','저희','어떻게','무엇','어떤','하나요','인가요',
              '있나요','될까요','합니까','입니까','해야','하는','되는','있는','것을','것이','경우',
              '관련','대한','대해','때문','하면','해도','정도','그냥','좀','등','및','수','를','을',
              '은','는','이','가','의','에','로','와','과','도','만','까지','부터','에서'];

  function tokens(s) {
    var t = String(s || '').toLowerCase()
      .replace(/[^0-9a-z가-힣\s]/g, ' ')
      .split(/\s+/).filter(Boolean);
    var out = [];
    for (var i = 0; i < t.length; i++) {
      if (t[i].length < 2) continue;
      if (STOP.indexOf(t[i]) !== -1) continue;
      out.push(t[i]);
      /* 조사가 붙은 형태도 매칭되도록 어간 후보를 추가 */
      if (t[i].length > 2) out.push(t[i].slice(0, -1));
      if (t[i].length > 3) out.push(t[i].slice(0, -2));
    }
    return out;
  }

  /* ── 상담 검색 ────────────────────────────────────── */
  function search(query) {
    var toks = tokens(query);
    if (!toks.length) return [];
    var raw = String(query || '').toLowerCase();
    var topics = w.KB.topics, scored = [], i, j, k;

    for (i = 0; i < topics.length; i++) {
      var tp = topics[i], score = 0, hits = [];

      /* 등록 키워드 — 원문에 통째로 들어있으면 가중 */
      for (j = 0; j < tp.kw.length; j++) {
        var kwv = tp.kw[j].toLowerCase();
        if (raw.indexOf(kwv) !== -1) { score += 12; hits.push(tp.kw[j]); }
      }
      /* 토큰 대 키워드 부분일치 */
      for (j = 0; j < toks.length; j++) {
        for (k = 0; k < tp.kw.length; k++) {
          var kv = tp.kw[k].toLowerCase();
          if (kv.indexOf(toks[j]) !== -1 || toks[j].indexOf(kv) !== -1) { score += 4; break; }
        }
      }
      /* 제목·본문 매칭 */
      var title = tp.title.toLowerCase(), body = tp.answer.toLowerCase();
      for (j = 0; j < toks.length; j++) {
        if (title.indexOf(toks[j]) !== -1) score += 6;
        if (body.indexOf(toks[j]) !== -1) score += 1;
      }
      if (raw.indexOf(tp.cat.toLowerCase()) !== -1) score += 3;

      if (score > 0) scored.push({ topic: tp, score: score, hits: hits });
    }
    scored.sort(function (a, b) { return b.score - a.score; });
    return scored;
  }

  /* 상위 결과가 충분히 뚜렷한지 — 아니면 "근거자료 부족"으로 답한다 */
  function answer(query) {
    var res = search(query);
    if (!res.length || res[0].score < 8) {
      return { ok: false, results: res.slice(0, 3) };
    }
    return { ok: true, best: res[0], related: res.slice(1, 4) };
  }

  /* ── 자가진단 ─────────────────────────────────────── */
  function diagnose(answers) {
    var checks = w.KB.checks, failedCritical = [], failedOther = [], unknown = [], i, c, v;
    for (i = 0; i < checks.length; i++) {
      c = checks[i]; v = answers[c.id];
      if (v === 'y') continue;
      if (v === 'n') { (c.critical ? failedCritical : failedOther).push(c); }
      else unknown.push(c);
    }

    var verdict, label, tone, lead;
    if (failedCritical.length) {
      verdict = 'D'; label = '현재로서는 수령·현금화가 어렵습니다'; tone = 'stop';
      lead = '아래 필수 항목이 충족되지 않아 매각용 실명계정 연결 대상이 아닙니다. 먼저 이 항목부터 해결해야 합니다.';
    } else if (unknown.some(function (x) { return x.critical; })) {
      verdict = 'E'; label = '판단을 보류합니다'; tone = 'hold';
      lead = '필수 항목 중 확인되지 않은 것이 있습니다. 모르는 것을 충족한 것으로 보지 않습니다. 확인 후 다시 진단하십시오.';
    } else if (failedOther.length || unknown.length) {
      verdict = 'B'; label = '조건부 가능합니다'; tone = 'cond';
      lead = '필수 요건은 갖추었습니다. 아래 항목을 보완하면 실무를 시작할 수 있습니다.';
    } else {
      verdict = 'A'; label = '요건을 갖추었습니다'; tone = 'ok';
      lead = '점검 항목을 모두 충족했습니다. 단계별 체크리스트에 따라 진행하십시오.';
    }

    return {
      verdict: verdict, label: label, tone: tone, lead: lead,
      failedCritical: failedCritical, failedOther: failedOther, unknown: unknown,
      answered: checks.length - unknown.length, total: checks.length
    };
  }

  /* ── 근거 표시 ────────────────────────────────────── */
  function sourceOf(ref) {
    var s = w.KB.sources[ref.s];
    return { grade: s ? s.grade : '?', name: s ? s.name : ref.s, loc: ref.loc,
             url: s ? s.url : null, note: s ? s.note : null };
  }

  w.Engine = { tokens: tokens, search: search, answer: answer,
               diagnose: diagnose, sourceOf: sourceOf };
})(window);
