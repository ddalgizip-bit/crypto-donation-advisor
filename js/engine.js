/* 규칙 엔진 — 동의어 확장 + 키워드 매칭 기반 상담 · 자가진단 판정
   LLM을 쓰지 않으므로 같은 질문에 항상 같은 답이 나옵니다. */
(function (w) {
  'use strict';

  /* ── 동의어 ────────────────────────────────────────
     실무에서 같은 것을 가리키는 말들을 한 묶음으로 봅니다.
     한 묶음 안의 단어는 서로 바꿔 써도 같은 주제를 찾습니다. */
  var SYN = [
    ['가상자산','코인','암호화폐','암호자산','디지털자산','크립토','비트코인','이더리움','btc','eth','토큰'],
    ['기부','후원','출연','증여','기증'],
    ['수령','받','접수','입금','수취','받기'],
    ['매도','매각','판매','처분','현금화','환전','팔기','팔아','현금'],
    ['영수증','기부금영수증','세액공제','소득공제','연말정산','공제'],
    ['자격','요건','조건','기준','자격요건'],
    ['내부통제','내규','규정','지침','기준문서','매뉴얼'],
    ['심의','위원회','심의기구','사전심의','의결'],
    ['전용계좌','계좌','실명계정','입출금계정','통장'],
    ['거래소','업비트','빗썸','코인원','코빗','vasp','사업자','원화거래소'],
    ['지갑','주소','월렛','입금주소','지갑주소'],
    ['체인','네트워크','메인넷','erc20','trc20','메모','태그'],
    ['세무','세금','과세','법인세','소득세','양도소득세'],
    ['회계','분류','계상','인식','재무제표','공정가치','장부','주석'],
    ['매각대금','사용의무','사후관리','출연재산','증여세','가산세'],
    ['자금세탁','aml','kyc','제재','스크리닝','고객확인','신원확인','자금출처'],
    ['개인정보','국외이전','동의','주민등록번호','고유식별정보','파기'],
    ['모금','캠페인','모집','모집등록','기부금품','이벤트'],
    ['플랫폼','중개','기빙블록','해외플랫폼','정산'],
    ['법인','기업','회사','단체'],
    ['개인','사람','개인기부자'],
    ['해외','외국','국외','해외법인','해외개인'],
    ['감사','외부감사','감사인','감사의견','회계감사'],
    ['은행','실명계정연결','심사','재심사'],
    ['보유','홀딩','들고','스테이킹','운용','투자','예치'],
    ['익명','무기명','신원비공개'],
    ['반환','거절','취소','환불','돌려'],
    ['nft','엔에프티','대체불가토큰'],
    ['스테이블코인','스테이블','usdt','usdc','테더','디페깅'],
    ['유산','상속','유증','레거시'],
    ['미성년','청소년','법정대리인','연령'],
    ['시작','처음','준비','도입','착수','순서']
  ];

  /* 단어 → 묶음 번호 */
  var GROUP = {};
  (function () {
    for (var i = 0; i < SYN.length; i++) {
      for (var j = 0; j < SYN[i].length; j++) GROUP[SYN[i][j]] = i;
    }
  })();

  /* 범용 의문사 — 뜻은 있지만 어느 주제에나 들어가므로 가중치를 낮춘다 */
  var WEAK = ['언제','얼마','어디','누가','무엇','어떤','얼마나','몇','왜','어떻게'];

  var STOP = ['그리고','하지만','그런데','우리','저희','어떻게','무엇','어떤','하나요','인가요',
              '있나요','될까요','합니까','입니까','해야','하는','되는','있는','것을','것이','경우',
              '관련','대한','대해','때문','하면','해도','정도','그냥','알려','주세요','싶은데','싶습니다',
              '등','및','수','를','을','은','는','이','가','의','에','로','와','과','도','만','까지','부터','에서'];

  /* ── 토크나이저 ────────────────────────────────── */
  function tokens(s) {
    var t = String(s || '').toLowerCase()
      .replace(/[^0-9a-z가-힣\s]/g, ' ')
      .split(/\s+/).filter(Boolean);
    var out = [], i;
    for (i = 0; i < t.length; i++) {
      if (t[i].length < 2 && !/^[a-z]{2,}$/.test(t[i])) continue;
      if (STOP.indexOf(t[i]) !== -1) continue;
      out.push(t[i]);
      /* 조사·어미가 붙은 형태를 잘라 어간 후보를 만든다 */
      if (t[i].length > 2) out.push(t[i].slice(0, -1));
      if (t[i].length > 3) out.push(t[i].slice(0, -2));
    }
    return uniq(out);
  }

  function uniq(a) {
    var seen = {}, out = [], i;
    for (i = 0; i < a.length; i++) if (!seen[a[i]]) { seen[a[i]] = 1; out.push(a[i]); }
    return out;
  }

  /* 토큰이 속한 동의어 묶음의 모든 단어를 함께 돌려준다 */
  function expand(toks) {
    var out = toks.slice(), groups = {}, i, g, j;
    for (i = 0; i < toks.length; i++) {
      g = GROUP[toks[i]];
      if (g === undefined) {
        /* 부분일치로도 묶음을 찾는다 (예: 현금화할 → 현금화) */
        for (var k in GROUP) {
          if (k.length >= 2 && (toks[i].indexOf(k) !== -1 || k.indexOf(toks[i]) !== -1)) {
            groups[GROUP[k]] = 1; break;
          }
        }
      } else groups[g] = 1;
    }
    for (g in groups) {
      for (j = 0; j < SYN[g].length; j++) out.push(SYN[g][j]);
    }
    return { toks: uniq(out), groups: Object.keys(groups) };
  }

  /* ── 상담 검색 ────────────────────────────────── */
  function search(query) {
    var base = tokens(query);
    if (!base.length) return [];
    var ex = expand(base);
    var raw = String(query || '').toLowerCase();
    var topics = w.KB.topics, scored = [], i, j, k;

    for (i = 0; i < topics.length; i++) {
      var tp = topics[i], score = 0;
      var title = tp.title.toLowerCase();
      var body = tp.answer.toLowerCase();
      var kws = tp.kw.map(function (x) { return x.toLowerCase(); });

      /* 1. 질문 원문에 등록 키워드가 통째로 들어있으면 가장 강하게 */
      for (j = 0; j < kws.length; j++) if (raw.indexOf(kws[j]) !== -1) score += 14;

      /* 2. 원래 입력한 토큰이 제목·키워드에 맞으면 강하게 */
      for (j = 0; j < base.length; j++) {
        var weak = WEAK.indexOf(base[j]) !== -1;
        if (title.indexOf(base[j]) !== -1) score += weak ? 2 : 8;
        for (k = 0; k < kws.length; k++) {
          if (kws[k].indexOf(base[j]) !== -1 || base[j].indexOf(kws[k]) !== -1) {
            score += weak ? 1 : 6; break;
          }
        }
      }

      /* 3. 동의어로 넓힌 토큰은 약하게 — 과잉매칭을 막는다 */
      for (j = 0; j < ex.toks.length; j++) {
        if (base.indexOf(ex.toks[j]) !== -1) continue;
        if (title.indexOf(ex.toks[j]) !== -1) score += 3;
        for (k = 0; k < kws.length; k++) {
          if (kws[k] === ex.toks[j]) { score += 2; break; }
        }
      }

      /* 4. 본문 매칭은 보조 */
      for (j = 0; j < base.length; j++) if (body.indexOf(base[j]) !== -1) score += 1;

      /* 5. 분류명 일치 */
      if (raw.indexOf(tp.cat.toLowerCase()) !== -1) score += 4;

      if (score > 0) scored.push({ topic: tp, score: score });
    }
    scored.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return a.topic.id < b.topic.id ? -1 : 1;
    });
    return scored;
  }

  /* 상위 결과가 충분히 뚜렷할 때만 답한다. 아니면 근거자료 부족. */
  function answer(query) {
    var res = search(query);
    if (!res.length || res[0].score < 6) return { ok: false, results: res.slice(0, 5) };
    return { ok: true, best: res[0], related: res.slice(1, 4) };
  }

  /* ── 자가진단 ─────────────────────────────────── */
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

  function sourceOf(ref) {
    var s = w.KB.sources[ref.s];
    return { grade: s ? s.grade : '?', name: s ? s.name : ref.s, loc: ref.loc,
             url: s ? s.url : null, note: s ? s.note : null };
  }

  w.Engine = { tokens: tokens, search: search, answer: answer,
               diagnose: diagnose, sourceOf: sourceOf, SYN: SYN };
})(window);
