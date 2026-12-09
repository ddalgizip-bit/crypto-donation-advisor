/* 문서 저장 — 워드·한글에 붙여도 서식이 유지되도록 인라인 스타일 HTML로 만듭니다.
   CSS 변수나 flex/grid는 워드가 무시하므로 쓰지 않습니다. */
(function (w) {
  'use strict';
  var KB = w.KB;

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function nl2br(s) { return esc(s).replace(/\n/g, '<br>'); }
  function today() {
    var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  var F = "'맑은 고딕','Malgun Gothic','Apple SD Gothic Neo',sans-serif";
  var S = {
    body:  'font-family:' + F + ';font-size:10.5pt;line-height:1.75;color:#17191c;' +
           'max-width:820px;margin:30px auto;padding:0 22px;',
    h1:    'font-size:19pt;font-weight:700;margin:0 0 6px;color:#17191c;letter-spacing:-0.5pt;',
    sub:   'font-size:9.5pt;color:#6b7280;margin:0 0 20px;',
    rule:  'border:0;border-top:1.5pt solid #a8471a;margin:0 0 22px;',
    h2:    'font-size:13pt;font-weight:700;margin:26px 0 10px;padding-bottom:7px;' +
           'border-bottom:1pt solid #e2ddd5;color:#17191c;',
    h3:    'font-size:11pt;font-weight:700;margin:18px 0 7px;color:#17191c;',
    p:     'margin:0 0 10px;',
    tbl:   'width:100%;border-collapse:collapse;margin:10px 0 16px;font-size:9.5pt;',
    th:    'border:0.75pt solid #d6d0c6;background:#f4f1ec;padding:7px 9px;text-align:left;font-weight:700;',
    td:    'border:0.75pt solid #d6d0c6;padding:7px 9px;vertical-align:top;',
    note:  'border:0.75pt solid #d6d0c6;border-left:3pt solid #a8471a;background:#faf8f5;' +
           'padding:12px 15px;margin:14px 0;font-size:9.5pt;color:#44474d;',
    foot:  'margin-top:30px;padding-top:14px;border-top:0.75pt solid #e2ddd5;' +
           'font-size:8.5pt;color:#8a9099;line-height:1.7;',
    li:    'margin:0 0 6px;'
  };

  function wrap(title, inner) {
    var m = KB.meta;
    return '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8">' +
      '<title>' + esc(title) + '</title></head><body style="' + S.body + '">' +
      '<div style="font-size:8.5pt;letter-spacing:1.6pt;color:#a8471a;font-weight:700;">' +
        'DIGITAL ASSET GIVING ADVISOR</div>' +
      '<h1 style="' + S.h1 + '">' + esc(title) + '</h1>' +
      '<p style="' + S.sub + '">앤디의 디지털자산 기부 컨설턴트 · 저장일 ' + today() +
        ' · 자료 기준일 ' + esc(m.asOf) + ' · ' + esc(m.version) + '</p>' +
      '<hr style="' + S.rule + '">' + inner +
      '<div style="' + S.foot + '">' +
        '이 문서는 공개된 법령·고시·가이드라인·정부자료를 정리한 참고 자료이며, 특정 기관의 공식 견해가 아닙니다. ' +
        '법률·세무·회계 자문을 대체하지 않습니다. 해석이 확정되지 않은 쟁점이 있고 법령은 바뀝니다. ' +
        '중요하거나 금액이 큰 사안은 반드시 소관 부서와 외부 전문가의 검토를 받으십시오.<br>' +
        'https://ddalgizip-bit.github.io/crypto-donation-advisor/' +
      '</div></body></html>';
  }

  function save(filename, html) {
    try {
      var blob = new Blob(['﻿' + html], { type: 'text/html;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.parentNode.removeChild(a); }, 400);
      return true;
    } catch (e) {
      alert('저장하지 못했습니다. 브라우저 설정에서 다운로드가 막혀 있을 수 있습니다.');
      return false;
    }
  }

  function srcRows(basis) {
    return basis.map(function (b) {
      var s = KB.sources[b.s];
      return '<tr><td style="' + S.td + 'width:34pt;text-align:center;font-weight:700;">' +
        esc(s ? s.grade : '?') + '</td><td style="' + S.td + '">' +
        esc(s ? s.name : b.s) + '</td><td style="' + S.td + '">' + esc(b.loc) + '</td></tr>';
    }).join('');
  }

  /* ── 1. 상담 답변 ──────────────────────────────── */
  function answerDoc(topic) {
    var h = '<h2 style="' + S.h2 + '">' + esc(topic.title) + '</h2>' +
      '<p style="' + S.sub + 'margin-bottom:12px;">분류 · ' + esc(topic.cat) + '</p>' +
      '<p style="' + S.p + '">' + nl2br(topic.answer) + '</p>' +
      '<h3 style="' + S.h3 + '">근거</h3>' +
      '<table style="' + S.tbl + '"><tr><th style="' + S.th + '">등급</th>' +
        '<th style="' + S.th + '">자료</th><th style="' + S.th + '">조항</th></tr>' +
        srcRows(topic.basis) + '</table>' +
      '<h3 style="' + S.h3 + '">다음 단계</h3><ol style="margin:0 0 10px;padding-left:19px;">' +
        topic.next.map(function (n) { return '<li style="' + S.li + '">' + esc(n) + '</li>'; }).join('') +
      '</ol>';
    save(today() + '_디지털자산기부_상담_' + topic.id + '.html', wrap('상담 답변 — ' + topic.title, h));
  }

  /* ── 2. 자가진단 결과 ──────────────────────────── */
  function diagDoc(d) {
    function block(title, arr) {
      if (!arr.length) return '';
      return '<h3 style="' + S.h3 + '">' + esc(title) + ' (' + arr.length + '건)</h3>' +
        '<table style="' + S.tbl + '"><tr><th style="' + S.th + 'width:46%;">점검 항목</th>' +
        '<th style="' + S.th + '">조치 사항</th><th style="' + S.th + 'width:22%;">근거</th></tr>' +
        arr.map(function (c) {
          return '<tr><td style="' + S.td + '">' + esc(c.q) + '</td>' +
                 '<td style="' + S.td + '">' + esc(c.fail) + '</td>' +
                 '<td style="' + S.td + 'font-size:8.5pt;color:#6b7280;">' + esc(c.basis) + '</td></tr>';
        }).join('') + '</table>';
    }
    var h = '<table style="' + S.tbl + 'margin-top:0;"><tr>' +
      '<td style="' + S.td + 'width:62pt;text-align:center;font-size:22pt;font-weight:700;background:#faf8f5;">' +
        esc(d.verdict) + '</td>' +
      '<td style="' + S.td + '"><div style="font-size:13pt;font-weight:700;margin-bottom:5px;">' +
        esc(d.label) + '</div><div style="font-size:9.5pt;color:#44474d;">' + esc(d.lead) + '</div></td>' +
      '</tr></table>' +
      '<p style="' + S.sub + '">응답 ' + d.answered + ' / ' + d.total + '</p>' +
      block('먼저 해결해야 할 필수 항목', d.failedCritical) +
      block('보완이 필요한 항목', d.failedOther) +
      block('확인되지 않은 항목', d.unknown) +
      '<div style="' + S.note + '">이 진단은 공개된 가이드라인 요건을 기준으로 한 자가점검입니다. ' +
      '실제 수령 가능 여부는 은행의 실명계정 연결 심사에서 결정됩니다.</div>';
    save(today() + '_디지털자산기부_수령자격진단.html', wrap('수령 자격 자가진단 결과', h));
  }

  /* ── 3. 체크리스트 ─────────────────────────────── */
  function listDoc(checked) {
    var done = 0, total = 0;
    var body = KB.stages.map(function (s, si) {
      return '<h3 style="' + S.h3 + '">' + esc(s.name) + '</h3>' +
        '<table style="' + S.tbl + '"><tr><th style="' + S.th + 'width:34pt;text-align:center;">완료</th>' +
        '<th style="' + S.th + '">할 일</th><th style="' + S.th + 'width:30%;">근거</th></tr>' +
        s.items.map(function (it, ii) {
          var on = !!checked['ck.' + si + '.' + ii];
          total++; if (on) done++;
          return '<tr><td style="' + S.td + 'text-align:center;font-size:12pt;">' + (on ? '■' : '□') + '</td>' +
            '<td style="' + S.td + (on ? 'color:#8a9099;text-decoration:line-through;' : '') + '">' +
              esc(it.t) + '</td>' +
            '<td style="' + S.td + 'font-size:8.5pt;color:#6b7280;">' + esc(it.b) + '</td></tr>';
        }).join('') + '</table>';
    }).join('');
    var head = '<div style="' + S.note + 'margin-top:0;"><b>진행률 ' + done + ' / ' + total +
      ' · ' + (total ? Math.round(done / total * 100) : 0) + '%</b></div>';
    save(today() + '_디지털자산기부_실무체크리스트.html', wrap('단계별 실무 체크리스트', head + body));
  }

  /* ── 4. 타임라인 ───────────────────────────────── */
  function timelineDoc() {
    var rows = KB.timeline.map(function (e) {
      var ag = e.org && KB.agencies[e.org];
      return '<tr><td style="' + S.td + 'width:76pt;white-space:nowrap;' +
          (e.key ? 'font-weight:700;' : '') + '">' + esc(e.date) + '</td>' +
        '<td style="' + S.td + 'width:52pt;text-align:center;font-size:8.5pt;">' + esc(e.tag) + '</td>' +
        '<td style="' + S.td + '"><b>' + esc(e.title) + '</b><br>' + esc(e.body) + '</td>' +
        '<td style="' + S.td + 'width:112pt;font-size:8.5pt;">' +
          (ag ? esc(ag.name) + '<br><span style="color:#6b7280;">' + esc(ag.url) + '</span>' : '—') +
        '</td></tr>';
    }).join('');
    var h = '<table style="' + S.tbl + 'margin-top:0;"><tr>' +
      '<th style="' + S.th + '">일자</th><th style="' + S.th + '">구분</th>' +
      '<th style="' + S.th + '">내용</th><th style="' + S.th + '">소관 부처</th></tr>' + rows + '</table>';
    save(today() + '_디지털자산기부_법령타임라인.html', wrap('법령·제도 타임라인', h));
  }

  /* ── 5. 전체 자료집 ────────────────────────────── */
  function allDoc(checked) {
    var toc = '<h2 style="' + S.h2 + '">차례</h2><ol style="margin:0 0 10px;padding-left:19px;">' +
      ['법령·제도 타임라인', '상담 주제 ' + KB.topics.length + '건', '단계별 실무 체크리스트', '근거자료']
        .map(function (t) { return '<li style="' + S.li + '">' + esc(t) + '</li>'; }).join('') + '</ol>';

    var tl = '<h2 style="' + S.h2 + '">1. 법령·제도 타임라인</h2>' +
      '<table style="' + S.tbl + '"><tr><th style="' + S.th + '">일자</th>' +
      '<th style="' + S.th + '">내용</th><th style="' + S.th + 'width:92pt;">소관</th></tr>' +
      KB.timeline.map(function (e) {
        var ag = e.org && KB.agencies[e.org];
        return '<tr><td style="' + S.td + 'width:76pt;white-space:nowrap;">' + esc(e.date) + '</td>' +
          '<td style="' + S.td + '"><b>' + esc(e.title) + '</b><br>' + esc(e.body) + '</td>' +
          '<td style="' + S.td + 'font-size:8.5pt;">' + (ag ? esc(ag.name) : '—') + '</td></tr>';
      }).join('') + '</table>';

    var topics = '<h2 style="' + S.h2 + '">2. 상담 주제</h2>' +
      KB.topics.map(function (t) {
        return '<h3 style="' + S.h3 + '">[' + esc(t.cat) + '] ' + esc(t.title) + '</h3>' +
          '<p style="' + S.p + '">' + nl2br(t.answer) + '</p>' +
          '<p style="font-size:8.5pt;color:#6b7280;margin:0 0 16px;">근거 · ' +
          t.basis.map(function (b) {
            var s = KB.sources[b.s];
            return esc((s ? s.name : b.s) + ' ' + b.loc);
          }).join(' / ') + '</p>';
      }).join('');

    var done = 0, total = 0;
    var list = '<h2 style="' + S.h2 + '">3. 단계별 실무 체크리스트</h2>' +
      KB.stages.map(function (s, si) {
        return '<h3 style="' + S.h3 + '">' + esc(s.name) + '</h3><ul style="margin:0 0 12px;padding-left:19px;">' +
          s.items.map(function (it, ii) {
            var on = !!checked['ck.' + si + '.' + ii]; total++; if (on) done++;
            return '<li style="' + S.li + (on ? 'color:#8a9099;' : '') + '">' +
              (on ? '■ ' : '□ ') + esc(it.t) +
              ' <span style="font-size:8.5pt;color:#6b7280;">(' + esc(it.b) + ')</span></li>';
          }).join('') + '</ul>';
      }).join('');

    var src = '<h2 style="' + S.h2 + '">4. 근거자료</h2>' +
      '<table style="' + S.tbl + '"><tr><th style="' + S.th + 'width:34pt;">등급</th>' +
      '<th style="' + S.th + '">자료</th><th style="' + S.th + 'width:30%;">발행기관</th></tr>' +
      Object.keys(KB.sources).map(function (k) {
        var s = KB.sources[k];
        return '<tr><td style="' + S.td + 'text-align:center;font-weight:700;">' + esc(s.grade) + '</td>' +
          '<td style="' + S.td + '">' + esc(s.name) +
            (s.eff ? '<br><span style="font-size:8.5pt;color:#6b7280;">시행 ' + esc(s.eff) + '</span>' : '') +
          '</td><td style="' + S.td + 'font-size:9pt;">' + esc(s.org) + '</td></tr>';
      }).join('') + '</table>' +
      '<h3 style="' + S.h3 + '">소관 부처</h3><table style="' + S.tbl + '">' +
      '<tr><th style="' + S.th + 'width:30%;">부처</th><th style="' + S.th + '">담당 범위</th>' +
      '<th style="' + S.th + 'width:32%;">바로가기</th></tr>' +
      Object.keys(KB.agencies).map(function (k) {
        var a = KB.agencies[k];
        return '<tr><td style="' + S.td + '"><b>' + esc(a.name) + '</b><br>' +
          '<span style="font-size:8.5pt;color:#6b7280;">' + esc(a.dept) + '</span></td>' +
          '<td style="' + S.td + '">' + esc(a.role) + '</td>' +
          '<td style="' + S.td + 'font-size:8pt;color:#6b7280;word-break:break-all;">' + esc(a.url) + '</td></tr>';
      }).join('') + '</table>';

    save(today() + '_디지털자산기부_자료집.html',
         wrap('디지털자산 기부 실무 자료집', toc + tl + topics + list + src));
  }

  w.Exporter = { answerDoc: answerDoc, diagDoc: diagDoc, listDoc: listDoc,
                 timelineDoc: timelineDoc, allDoc: allDoc };
})(window);
