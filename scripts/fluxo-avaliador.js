#!/usr/bin/env node
// Fluxo do avaliador (passos 2 a 16 do enunciado) contra o produto rodando em $WEB/$API.
// Uso: node scripts/fluxo-avaliador.js   (produto já no ar; use ./scripts/up.sh)
// Variáveis: WEB (padrão http://localhost:3000), API (padrão = WEB), KEY, RODADAS_CARGA (padrão 3)
// Espera de verdade os atrasos de 30–40 s do gateway (cartões 0003/0004); leva ~2 minutos.
const WEB = process.env.WEB || 'http://localhost:3000';
const API = process.env.API || WEB;
const KEY = process.env.KEY || 'catraca-partner-key-dev';
const RODADAS = Number(process.env.RODADAS_CARGA || 3);

let fails = 0;
const log = [];
function check(name, ok, detail = '') {
  log.push(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' :: ' + detail : ''}`);
  console.log(log[log.length - 1]);
  if (!ok) fails++;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const t0 = Date.now();
const since = () => ((Date.now() - t0) / 1000).toFixed(1) + 's';

class Browser {
  constructor() { this.cookie = ''; }
  async req(method, path, form) {
    const res = await fetch(WEB + path, {
      method,
      redirect: 'manual',
      headers: {
        ...(this.cookie ? { cookie: this.cookie } : {}),
        ...(form ? { 'content-type': 'application/x-www-form-urlencoded' } : {}),
      },
      body: form ? new URLSearchParams(form).toString() : undefined,
    });
    const set = res.headers.get('set-cookie');
    if (set) {
      const c = set.split(';')[0];
      this.cookie = c.endsWith('=') ? '' : c;
    }
    const text = await res.text();
    return { status: res.status, location: res.headers.get('location'), text };
  }
  get(p) { return this.req('GET', p); }
  post(p, f) { return this.req('POST', p, f); }
  async login(email, password) {
    const r = await this.post('/entrar', { email, password });
    return r.status === 302;
  }
}

const partner = (method, path, body, key = KEY) =>
  fetch(API + '/api/partner' + path, {
    method,
    headers: { ...(key ? { 'X-Api-Key': key } : {}), ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }));
const buy = (eventId, card, email = 'x@example.com') => partner('POST', `/events/${eventId}/purchases`, { buyerEmail: email, cardNumber: card });

function nextMonth(days = 35) {
  const d = new Date(Date.now() + days * 86400000 - 3 * 3600000);
  return d.toISOString().slice(0, 10) + 'T21:00';
}
async function createEvent(org, { name, capacity, price, publish = true, startsAt = nextMonth() }) {
  const r = await org.post('/organizador/eventos', { name, location: 'Bar do Teste', startsAt, capacity: String(capacity), price });
  if (r.status !== 302) throw new Error(`criar evento falhou: ${r.status} ${r.text.slice(0, 200)}`);
  const url = r.location;
  const id = url.split('/').pop();
  if (publish) await org.post(`${url}/publicar`, {});
  return { id, url };
}
const panel = async (org, url) => {
  const html = (await org.get(url)).text;
  const out = {};
  for (const m of html.matchAll(/<th>([^<]+)<\/th><td>([^<]*)<\/td>/g)) out[m[1]] = m[2].replace(/&#39;/g, "'");
  return out;
};
const flash = (html) => (html.match(/id="mensagem">([^<]*)</) || [])[1];
const money = (s) => String(s).replace(/ /g, ' ');
const ticketStatus = async (id) => (await partner('GET', `/tickets/${id}`)).json?.status;
async function waitStatus(id, want, maxMs) {
  const end = Date.now() + maxMs;
  let s;
  while (Date.now() < end) { s = await ticketStatus(id); if (s === want) return s; await sleep(500); }
  return s;
}

(async () => {
  const A = new Browser(), B = new Browser(), P = new Browser(), V = new Browser();
  check('passo 1: health', (await fetch(WEB + '/health')).ok);
  check('login organizador A (seed)', await A.login('organizador.a@catraca.test', 'OrgA@123'));
  check('login organizador B (seed)', await B.login('organizador.b@catraca.test', 'OrgB@123'));
  check('login participante da seed', await V.login('participante@catraca.test', 'Part@123'));

  // 2: rascunho fora da vitrine e da API
  const E1 = await createEvent(A, { name: `Jazz ${Date.now()}`, capacity: 2, price: '100,00', publish: false });
  check('passo 2: rascunho fora da vitrine', !(await (await fetch(WEB + '/')).text()).includes(E1.id));
  check('passo 2: rascunho fora da API', !(await partner('GET', '/events')).json.some((e) => e.id === E1.id));
  // 3: data no passado
  const past = await A.post('/organizador/eventos', { name: 'Ontem', location: 'x', startsAt: new Date(Date.now() - 86400000).toISOString().slice(0, 10) + 'T21:00', capacity: '5', price: '10' });
  check('passo 3: data de ontem rejeitada', past.status === 422);
  // 4: publicar
  await A.post(`${E1.url}/publicar`, {});
  const lst = (await partner('GET', '/events')).json.find((e) => e.id === E1.id);
  check('passo 4: publicado na API com availableSeats 2 e priceCents 10000', lst && lst.availableSeats === 2 && lst.priceCents === 10000, JSON.stringify(lst));
  check('passo 4: publicado na vitrine', (await (await fetch(WEB + '/')).text()).includes('Vagas disponíveis: 2'));

  // 5: participante novo compra pela vitrine
  const email = `part${Date.now()}@example.com`;
  const su = await P.post('/cadastro', { name: 'Participante Novo', email, password: 'senha123' });
  check('passo 5: cadastro de participante', su.status === 302);
  const tBuy = Date.now();
  const rb = await P.post(`/eventos/${E1.id}/comprar`, { cardNumber: '4000000000000001' });
  check('passo 5: compra na vitrine redireciona', rb.status === 302, String(rb.status));
  let my = (await P.get('/meus-ingressos')).text;
  check('passo 5: meus ingressos mostra pendente', /pendente/i.test(my), my.replace(/\s+/g, ' ').slice(0, 0));
  let confirmedAt = null;
  while (Date.now() - tBuy < 8000) { my = (await P.get('/meus-ingressos')).text; if (/confirmado/i.test(my)) { confirmedAt = Date.now() - tBuy; break; } await sleep(500); }
  check('passo 5: confirmado em até 5 s', confirmedAt !== null && confirmedAt <= 5500, `${confirmedAt} ms`);
  const C1 = (my.match(/<code>([A-Z0-9]+)<\/code>/) || [])[1];
  check('passo 5: código C1 presente', !!C1, C1);

  // 6: cartão lento recusado pela API
  const t6 = Date.now();
  const r6 = await buy(E1.id, '4000000000000004', 't2@example.com');
  check('passo 6: compra API 202 pending', r6.status === 202 && r6.json.status === 'pending', JSON.stringify(r6.json));
  const T2 = r6.json.ticketId, C2 = r6.json.code;
  check('passo 6: availableSeats 0', (await partner('GET', '/events')).json.find((e) => e.id === E1.id).availableSeats === 0);
  // 7: antes de 30 s
  const r7 = await buy(E1.id, '4000000000000001', 't3@example.com');
  check('passo 7: 409 sold_out antes de 30 s', r7.status === 409 && r7.json.error === 'sold_out', `${r7.status} ${JSON.stringify(r7.json)} @${((Date.now() - t6) / 1000).toFixed(1)}s`);
  const sold = await (await fetch(WEB + '/')).text();
  check('passo 7: vitrine sem compra para E1 (esgotado)', !sold.includes(`/eventos/${E1.id}/comprar`));
  const rs = await P.post(`/eventos/${E1.id}/comprar`, { cardNumber: '4000000000000001' });
  check('passo 7: tentativa na vitrine exibe "Ingressos esgotados"', rs.status === 409 && rs.text.includes('Ingressos esgotados'), String(rs.status));
  // 8: após 45 s, T2 recusado
  const wait8 = 45000 - (Date.now() - t6);
  console.log(`  ... aguardando ${Math.round(wait8 / 1000)} s (gateway lento) [${since()}]`);
  if (wait8 > 0) await sleep(wait8);
  check('passo 8: T2 declined', (await ticketStatus(T2)) === 'declined');
  check('passo 8: availableSeats 1', (await partner('GET', '/events')).json.find((e) => e.id === E1.id).availableSeats === 1);
  const r8 = await buy(E1.id, '4000000000000001', 't3@example.com');
  const T3 = r8.json?.ticketId;
  check('passo 8: nova compra aceita (202)', r8.status === 202, String(r8.status));
  check('passo 8: T3 confirmed em até 5 s', (await waitStatus(T3, 'confirmed', 6000)) === 'confirmed');

  // 9: edição
  const edit = (cap, price) => A.post(`${E1.url}/editar`, { name: 'Jazz E1', location: 'Bar do Teste', startsAt: nextMonth(), capacity: String(cap), price });
  check('passo 9: reduzir lotação para 1 rejeitado', (await edit(1, '100,00')).status === 422);
  check('passo 9: preço 150 e lotação 3 aceito', (await edit(3, '150,00')).status === 302);
  const r9 = await buy(E1.id, '4000000000000001', 't4@example.com');
  const T4 = r9.json?.ticketId;
  check('passo 9: T4 confirmed', (await waitStatus(T4, 'confirmed', 8000)) === 'confirmed');
  let pn = await panel(A, E1.url);
  check('passo 9: painel E1', pn['Confirmados'] === '3' && pn['Pendentes'] === '0' && pn['Check-ins'] === '0' && pn['Vagas disponíveis'] === '0' && money(pn['Receita']) === 'R$ 350,00' && pn['Estornados'] === '0', JSON.stringify(pn));

  // 10: check-in
  const ci = async (code) => flash((await A.post(`${E1.url}/checkin`, { code })).text);
  check('passo 10: C1 Entrada liberada', (await ci(C1)) === 'Entrada liberada');
  check('passo 10: C1 de novo Ingresso já utilizado', (await ci(C1)) === 'Ingresso já utilizado');
  check('passo 10: C2 Ingresso não confirmado', (await ci(C2)) === 'Ingresso não confirmado');
  check('passo 10: ZZZZZZZZ inválido', (await ci('ZZZZZZZZ')) === 'Ingresso inválido para este evento');
  pn = await panel(A, E1.url);
  check('passo 10: painel Check-ins 1', pn['Check-ins'] === '1', JSON.stringify(pn));

  // 11: organizador B, participante e visitante
  const lstB = (await B.get('/organizador')).text;
  check('passo 11: B não vê E1 na lista', !lstB.includes(E1.id));
  const direct = await B.get(E1.url);
  check('passo 11: B na URL direta de E1 sem dados', ![E1.id, 'Jazz E1', 'Confirmados', C1].some((s) => direct.text.includes(s)), String(direct.status));
  const E2 = await createEvent(B, { name: `E2 ${Date.now()}`, capacity: 1, price: '20,00' });
  const r11 = await buy(E2.id, '4000000000000001', 'c3@example.com');
  const C3 = r11.json?.code;
  check('passo 11: compra de E2 pela API', r11.status === 202);
  const dv = await V.get(E1.url), dd = await new Browser().get(E1.url);
  check('passo 11: participante da seed sem dados de E1', dv.status === 403 && !dv.text.includes('Confirmados'), String(dv.status));
  check('passo 11: deslogado sem dados de E1', dd.status === 302 && !dd.text.includes('Confirmados'), String(dd.status));
  check('passo 11: C3 inválido em E1', (await ci(C3)) === 'Ingresso inválido para este evento');

  // 12–14: cancelamento
  const E3 = await createEvent(A, { name: `E3 ${Date.now()}`, capacity: 5, price: '50,00' });
  const t12 = Date.now();
  const r5 = await buy(E3.id, '4000000000000003', 't5@example.com');
  const r6b = await buy(E3.id, '4000000000000001', 't6@example.com');
  const T5 = r5.json.ticketId, T6 = r6b.json.ticketId, C6 = r6b.json.code;
  check('passo 12: T6 confirmed', (await waitStatus(T6, 'confirmed', 8000)) === 'confirmed');
  const canc = await A.post(`${E3.url}/cancelar`, {});
  const tC = Date.now();
  check('passo 12: cancelar < 30 s da compra de T5', canc.status === 302 && Date.now() - t12 < 30000, `${((Date.now() - t12) / 1000).toFixed(1)}s`);
  check('passo 13: E3 fora da vitrine', !(await (await fetch(WEB + '/')).text()).includes(E3.id));
  check('passo 13: E3 fora da API', !(await partner('GET', '/events')).json.some((e) => e.id === E3.id));
  const rc = await buy(E3.id, '4000000000000001');
  check('passo 13: compra de E3 404 event_not_available', rc.status === 404 && rc.json.error === 'event_not_available');
  check('passo 13: T6 refunded', (await waitStatus(T6, 'refunded', 10000)) === 'refunded', `${Date.now() - tC} ms após cancelar`);
  check('passo 13: T5 cancelled', (await ticketStatus(T5)) === 'cancelled');
  const mg = (await A.get(E3.url)).text;
  check('passo 13: gestão de E3 sem formulário de edição', !mg.includes('/editar'));
  const w14 = 45000 - (Date.now() - t12);
  console.log(`  ... aguardando ${Math.round(w14 / 1000)} s (resposta tardia do gateway) [${since()}]`);
  if (w14 > 0) await sleep(w14);
  check('passo 14: T5 continua cancelled', (await ticketStatus(T5)) === 'cancelled');
  check('passo 14: T6 continua refunded', (await ticketStatus(T6)) === 'refunded');
  const m14 = (await A.post(`${E3.url}/checkin`, { code: C6 })).text;
  check('passo 14: C6 Evento cancelado', flash(m14) === 'Evento cancelado' || m14.includes('Evento cancelado'));
  pn = await panel(A, E3.url);
  check('passo 14: painel E3', pn['Confirmados'] === '0' && pn['Pendentes'] === '0' && pn['Check-ins'] === '0' && pn['Vagas disponíveis'] === '0' && money(pn['Receita']) === 'R$ 0,00' && pn['Estornados'] === '1', JSON.stringify(pn));

  // 15: carga
  for (let i = 1; i <= RODADAS; i++) {
    const E = await createEvent(A, { name: `Carga ${i} ${Date.now()}`, capacity: 5, price: '10,00' });
    const results = await Promise.all(Array.from({ length: 30 }, (_, k) => buy(E.id, '4000000000000001', `carga${k}@example.com`).then((r) => r.status)));
    const c = results.reduce((a, s) => ((a[s] = (a[s] || 0) + 1), a), {});
    check(`passo 15: rodada ${i}: 5x202 e 25x409`, c[202] === 5 && c[409] === 25 && Object.keys(c).length === 2, JSON.stringify(c));
    const end = Date.now() + 12000;
    let p2;
    while (Date.now() < end) { p2 = await panel(A, E.url); if (p2['Confirmados'] === '5') break; await sleep(500); }
    check(`passo 15: rodada ${i}: painel Confirmados 5 e Vagas 0`, p2['Confirmados'] === '5' && p2['Vagas disponíveis'] === '0' && p2['Pendentes'] === '0', JSON.stringify(p2));
  }

  // 16: API de parceiros
  for (const [m, p, b] of [['GET', '/events'], ['POST', `/events/${E1.id}/purchases`, { buyerEmail: 'a@b.co', cardNumber: '4000000000000001' }], ['GET', '/tickets/' + T3]]) {
    const sem = await partner(m, p, b, null), err = await partner(m, p, b, 'chave-errada');
    check(`passo 16: ${m} ${p.split('/')[1]} sem chave 401`, sem.status === 401 && sem.json.error === 'unauthorized');
    check(`passo 16: ${m} ${p.split('/')[1]} chave errada 401`, err.status === 401 && err.json.error === 'unauthorized');
  }
  const bad = await buy(E1.id, '123');
  check('passo 16: cartão 123 -> 422 invalid_request', bad.status === 422 && bad.json.error === 'invalid_request');
  check('passo 16: e-mail inválido -> 422', (await partner('POST', `/events/${E1.id}/purchases`, { buyerEmail: 'x', cardNumber: '4000000000000001' })).status === 422);
  const nt = await partner('GET', '/tickets/tkt_inexistente');
  check('passo 16: ticket inexistente 404 ticket_not_found', nt.status === 404 && nt.json.error === 'ticket_not_found');
  const ne = await buy('evt_inexistente', '4000000000000001');
  check('passo 16: evento inexistente 404 event_not_available', ne.status === 404 && ne.json.error === 'event_not_available');
  const tk = await partner('GET', `/tickets/${T3}`);
  check('passo 16: formato de GET ticket', tk.json && ['ticketId', 'code', 'eventId', 'status', 'checkedIn'].every((k) => k in tk.json) && tk.json.checkedIn === false, JSON.stringify(tk.json));

  console.log(`\n${fails === 0 ? 'FLUXO DO AVALIADOR: TUDO PASSOU' : `FLUXO DO AVALIADOR: ${fails} FALHA(S)`} (${log.length} verificações, ${since()})`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('ERRO', e); process.exit(2); });
