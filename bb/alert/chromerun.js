// 크롬에서 한 번 계산하고 사이트에 올리기(2026-12-29). Claude in Chrome 예약 작업이 tossinvest.com 탭에서 eval. 주문 기능 없음(시세 조회·계산만).
// __chromeRun() 을 부르면 바로 돌아오고, 진행 상태와 결과는 window.__CR 에 쌓임: { st: 'run'|'done'|'err', step, out, err }
(function () {
  const N = 'https://jipsa-relay.jipsa-e3839b.workers.dev/n/', T = 'berry-3059012bcc6b7db9';
  const KEYS = /^(cardlog|crisisState|d6seen|ruleStats|vlog|wkDone|riskAlert|riskLast|fundck3:|d6c5:)/;
  // 카드 기록·규칙 성적은 브라우저마다 따로라, 중계(-s)에 있는 것이 더 새것이면 가져옴(맥·회사 PC 어느 쪽에서 돌아도 이어짐)
  const restore = async () => { const t = (await (await fetch(N + T + '-s/json?poll=1&since=latest')).text()).trim(); if (!t) return 'none'; const m = JSON.parse(t.split('\n').pop());
    if (!(m.attachment && m.attachment.url)) return 'none'; if (m.time <= +(localStorage.getItem('stateAt') || 0)) return 'local'; const o = await (await fetch(m.attachment.url)).json(); let n = 0; for (const k in o) if (KEYS.test(k)) { localStorage.setItem(k, o[k]); n++; } return 'relay ' + n; };
  const save = async () => { const o = {}; for (const k of Object.keys(localStorage)) if (KEYS.test(k)) o[k] = localStorage.getItem(k); if (!Object.keys(o).length) return 'none';
    const r = await fetch(N + T + '-s', { method: 'PUT', headers: { Filename: 'state.json', Title: 'state chrome' }, body: JSON.stringify(o) }); localStorage.setItem('stateAt', String(Math.floor(Date.now() / 1000))); return r.status; };
  const num = (x) => +String(x || '').replace(/[^0-9.]/g, '');
  // 가격이 비었거나 손절가가 매수 상한보다 높은 카드가 하나라도 있으면 올리지 않음
  window.__chromeCheck = (cards) => (cards || []).filter(c => { const js = JSON.stringify([c.px, c.buy, c.tgt, c.stop]); return /NaN|undefined|Infinity/.test(js) || (/^\$/.test(c.buy || '') && /^\$/.test(c.stop || '') && num(c.stop) >= num(c.buy)); }).map(c => c.s + ' ' + c.n);
  window.__chromeRun = function (opt) {
    if (window.__CR && window.__CR.st === 'run') return 'already running';
    const S = window.__CR = { st: 'run', step: 'restore', at: new Date().toISOString() };
    (async () => {
      try { S.restored = await restore(); } catch (e) { S.restored = 'ERR ' + e; }
      S.step = 'scan'; await window.__berryScan({ slot: new Date(Date.now() + 9 * 3600e3).getUTCHours() + '시' });
      const A = window.__D6; const bad = window.__chromeCheck(A.cards); if (bad.length) throw new Error('데이터 이상: ' + bad.join(', '));
      S.step = 'publish'; S.pub = opt && opt.dry ? 'dry' : await window.__d6Publish();
      S.step = 'save'; if (!(opt && opt.dry)) { try { S.saved = await save(); } catch (e) { S.saved = 'ERR ' + e; }
        try { await fetch(N, { method: 'POST', body: JSON.stringify({ topic: T + '-h', message: 'beat 크롬', tags: ['quiet'], priority: 1 }) }); } catch (e) {} }
      const cut = (c) => ({ s: c.s, n: c.n, kn: c.kn, g: c.g, dn: c.dn, px: c.px, ch: c.ch, buy: c.buy, tgt: c.tgt, stop: c.stop, hold: c.hold, when: c.when, why: c.why });
      S.out = { time: A.time, lastDay: A.lastDay, title: A.title, cards: (A.cards || []).map(cut), z: (A.z || []).map(cut), gone: A.gone || [], errs: Object.keys(A).filter(k => /Err$/.test(k)).map(k => k + ': ' + String(A[k]).slice(0, 120)) };
      S.step = ''; S.st = 'done';
    })().catch(e => { S.st = 'err'; S.err = S.step + ' ' + String(e).slice(0, 300); });
    return 'started';
  };
})();
'chromerun loaded';
