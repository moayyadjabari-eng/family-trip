// Fetches official exchange rates (per 1 US dollar) and writes rates.json.
// JOD and SAR are fixed by their central banks (CBJ 0.709, SAMA 3.75).
// EGP comes from the Central Bank of Egypt, CHF from the Swiss National Bank, ILS from the Bank of Israel.
// If a source can't be read, the last good value is kept so the app never gets a wrong number.
import { readFileSync, writeFileSync } from 'node:fs';

const old = (() => { try { return JSON.parse(readFileSync('rates.json', 'utf8')); } catch { return null; } })();
const out = { date: new Date().toISOString().slice(0, 10), perUsd: { JOD: 0.709, SAR: 3.75 }, sources: {
  JOD: 'Central Bank of Jordan (fixed rate)', SAR: 'Saudi Central Bank (fixed rate)' } };
const UA = { 'User-Agent': 'Mozilla/5.0 (family-trip rates bot)', Accept: 'text/html,application/json,text/csv,*/*' };
const get = async u => { const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error(u + ' ' + r.status); return r.text(); };
const inRange = (v, lo, hi) => Number.isFinite(v) && v > lo && v < hi;

async function chf() {
  // SNB daily rates cube: rows like "2026-12-14";"USD1";"0.8646"
  // devkua = daily rates (devkum is the monthly average, which we don't want).
  const csv = await get('https://data.snb.ch/api/cube/devkua/data/csv/en');
  const rows = csv.split(/\r?\n/).map(l => l.replace(/"/g, '').split(';')).filter(r => r.length >= 3 && /^\d{4}-\d{2}-\d{2}$/.test(r[0]) && /USD1/.test(r.join(';')));
  rows.sort((a, b) => (a[0] < b[0] ? -1 : 1));
  const last = rows.reverse().find(r => inRange(parseFloat(r.at(-1)), 0.5, 1.5));
  if (!last) throw new Error('SNB: no USD row');
  return { v: parseFloat(last.at(-1)), src: `Swiss National Bank, ${last[0]}` };
}
async function egp() {
  const html = await get('https://www.cbe.org.eg/en/economic-research/statistics/exchange-rates');
  const i = html.search(/US\s*Dollar/i); if (i < 0) throw new Error('CBE: no US Dollar row');
  const nums = (html.slice(i, i + 1500).match(/\d{2,3}\.\d{2,4}/g) || []).map(Number).filter(v => inRange(v, 20, 200));
  if (nums.length < 2) throw new Error('CBE: no buy/sell');
  const [buy, sell] = nums;
  return { v: +((buy + sell) / 2).toFixed(4), src: `Central Bank of Egypt (buy ${buy}, sell ${sell})` };
}
async function ils() {
  const j = JSON.parse(await get('https://boi.org.il/PublicApi/GetExchangeRate?key=USD'));
  const v = +(j.currentExchangeRate ?? j.CurrentExchangeRate); if (!inRange(v, 2, 6)) throw new Error('BOI: bad value');
  return { v, src: `Bank of Israel, ${String(j.lastUpdate || j.LastUpdate || '').slice(0, 10)}` };
}
async function market(c) {
  const j = JSON.parse(await get('https://open.er-api.com/v6/latest/USD'));
  const v = j?.rates?.[c]; if (!inRange(v, 0, 1000)) throw new Error('er-api: no ' + c);
  return { v: +v.toFixed(4), src: 'market rate (official source unavailable today)' };
}
for (const [c, fn, lo, hi] of [['CHF', chf, 0.5, 1.5], ['EGP', egp, 20, 200], ['ILS', ils, 2, 6]]) {
  let r = null;
  try { r = await fn(); } catch (e) { console.log('official', c, 'failed:', e.message); }
  if (!r) try { r = await market(c); } catch (e) { console.log('market', c, 'failed:', e.message); }
  if (r && inRange(r.v, lo, hi)) { out.perUsd[c] = r.v; out.sources[c] = r.src; }
  else if (old?.perUsd?.[c]) { out.perUsd[c] = old.perUsd[c]; out.sources[c] = (old.sources?.[c] || '') + ' (kept from ' + old.date + ')'; }
  else throw new Error('No rate for ' + c);
}
writeFileSync('rates.json', JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify(out, null, 2));
