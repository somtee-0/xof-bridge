/* ================= helpers ================= */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const FX = 598.5; /* XOF per USD */
const fmtUsd = n => n >= 1 ? '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : '$' + n.toLocaleString('en-US', { maximumSignificantDigits: 4 });
const fmtXof = n => Math.round(n).toLocaleString('en-US');
const fmtVol = n => n >= 1e9 ? '$' + (n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? '$' + (n / 1e6).toFixed(1) + 'M' : '$' + (n / 1e3).toFixed(0) + 'K';

/* ================= data ================= */
const COINS = [
    { sym: 'BTC', name: 'Bitcoin', glyph: '₿', color: '#F7931A', usd: 118245.32, chg: 2.34, vol: 28.4e9, hot: 1 },
    { sym: 'ETH', name: 'Ethereum', glyph: 'Ξ', color: '#627EEA', usd: 4286.18, chg: 3.12, vol: 14.1e9, hot: 1 },
    { sym: 'SOL', name: 'Solana', glyph: 'S', color: '#9945FF', usd: 192.44, chg: -1.28, vol: 3.9e9, hot: 1 },
    { sym: 'BNB', name: 'BNB', glyph: 'B', color: '#F3BA2F', usd: 684.90, chg: 0.87, vol: 1.8e9, hot: 1 },
    { sym: 'XRP', name: 'XRP', glyph: 'X', color: '#23A9F2', usd: 2.41, chg: 5.63, vol: 2.6e9, hot: 1 },
    { sym: 'USDT', name: 'Tether', glyph: '₮', color: '#26A17B', usd: 1.00, chg: 0.01, vol: 52e9 },
    { sym: 'DOGE', name: 'Dogecoin', glyph: 'Ð', color: '#C2A633', usd: 0.2134, chg: -2.45, vol: 1.1e9 },
    { sym: 'ADA', name: 'Cardano', glyph: 'A', color: '#0033AD', usd: 0.8612, chg: 1.74, vol: 640e6 },
    { sym: 'TON', name: 'Toncoin', glyph: 'T', color: '#0098EA', usd: 5.87, chg: 4.02, vol: 410e6, isNew: 1 },
    { sym: 'SUI', name: 'Sui', glyph: 'S', color: '#4DA2FF', usd: 3.62, chg: 6.90, vol: 520e6, isNew: 1 },
    { sym: 'PEPE', name: 'Pepe', glyph: 'P', color: '#4C9637', usd: 0.0000121, chg: 9.40, vol: 890e6, isNew: 1 },
    { sym: 'AVAX', name: 'Avalanche', glyph: 'A', color: '#E84142', usd: 29.84, chg: -0.60, vol: 380e6, isNew: 1 }
];
COINS.forEach(c => {
    const pts = []; let v = c.usd / (1 + c.chg / 100); const stepN = (c.usd - v) / 31;
    for (let i = 0; i < 32; i++) { pts.push(v + (Math.random() - 0.5) * c.usd * 0.008); v += stepN; }
    pts[31] = c.usd; c.spark = pts;
});

/* ================= toast ================= */
let toastTimer;
function toast(msg, type) { const t = $('#toast'); t.textContent = msg; t.className = 'toast show' + (type === 'err' ? ' err' : ''); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3400); }

/* ================= ticker ================= */
function tickerHTML() {
    return COINS.map(c => {
        const up = c.chg >= 0;
        return `<span class="tk" data-tk="${c.sym}"><b>${c.sym}</b><span class="p">${fmtUsd(c.usd)}</span><span class="${up ? 'u' : 'd'}">${up ? '▲' : '▼'} ${Math.abs(c.chg).toFixed(2)}%</span></span>`;
    }).join('');
}
function buildTicker() { const half = `<div class="tk-group">${tickerHTML()}</div>`; $('#tickerTrack').innerHTML = half + half; }
buildTicker();

/* ================= markets ================= */
let curTab = 'hot';
function renderMarkets() {
    let list = curTab === 'gainers' ? [...COINS].sort((a, b) => b.chg - a.chg).slice(0, 8)
        : curTab === 'new' ? COINS.filter(c => c.isNew)
            : COINS.filter(c => c.hot).concat(COINS.filter(c => !c.hot && !c.isNew));
    $('#marketBody').innerHTML = list.map((c, i) => `
 <tr>
 <td style="color:var(--muted2)">${i + 1}</td>
 <td><div class="coin-cell"><span class="cicon" style="background:${c.color}">${c.glyph}</span><div><b>${c.name}</b><i>${c.sym}</i></div></div></td>
 <td class="price-cell" data-p="${c.sym}">${fmtUsd(c.usd)}</td>
 <td class="chg ${c.chg >= 0 ? 'up' : 'down'}" data-c="${c.sym}">${c.chg >= 0 ? '+' : ''}${c.chg.toFixed(2)}%</td>
 <td class="vol-cell" data-v="${c.sym}">${fmtVol(c.vol)}</td>
 <td><canvas class="spark" data-s="${c.sym}"></canvas></td>
 <td><button class="btn-mini" data-trade="${c.sym}">Trade</button></td>
 </tr>`).join('');
    drawAllSparks();
}
function drawSpark(cv, data, up) {
    const dpr = window.devicePixelRatio || 1, w = cv.clientWidth || 120, h = cv.clientHeight || 36;
    cv.width = w * dpr; cv.height = h * dpr;
    const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    const mn = Math.min(...data), mx = Math.max(...data), rg = (mx - mn) || 1;
    ctx.beginPath();
    data.forEach((v, i) => { const x = 1 + i / (data.length - 1) * (w - 2), y = h - 3 - ((v - mn) / rg) * (h - 6); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.strokeStyle = up ? '#16c784' : '#ea3943'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.lineTo(w - 1, h); ctx.lineTo(1, h); ctx.closePath();
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, up ? 'rgba(22,199,132,.28)' : 'rgba(234,57,67,.28)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fill();
}
function drawAllSparks() { $$('.spark').forEach(cv => { const c = COINS.find(k => k.sym === cv.dataset.s); if (c) drawSpark(cv, c.spark, c.chg >= 0); }); }
$('#mtabs').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#mtabs button').forEach(x => x.classList.remove('on')); b.classList.add('on');
    curTab = b.dataset.tab; renderMarkets();
});
$('#marketBody').addEventListener('click', e => {
    const b = e.target.closest('[data-trade]'); if (!b) return;
    toast(` Opening ${b.dataset.trade}/USDT spot market…`);
});
renderMarkets();

/* ================= price engine ================= */
function flash(el, up) { if (!el) return; el.classList.remove('f-up', 'f-down'); void el.offsetWidth; el.classList.add(up ? 'f-up' : 'f-down'); }
function updateCoinCells(c) {
    const up = c.chg >= 0;
    const pc = $$(`[data-p="${c.sym}"]`); pc.forEach(el => { el.textContent = fmtUsd(c.usd); flash(el, c.lastUp); });
    const cc = $$(`[data-c="${c.sym}"]`); cc.forEach(el => { el.textContent = (up ? '+' : '') + c.chg.toFixed(2) + '%'; el.className = 'chg ' + (up ? 'up' : 'down'); });
    const vc = $$(`[data-v="${c.sym}"]`); vc.forEach(el => el.textContent = fmtVol(c.vol));
    $$(`[data-tk="${c.sym}"]`).forEach(tk => {
        tk.querySelector('.p').textContent = fmtUsd(c.usd);
        const s = tk.querySelector('.u,.d'); s.className = up ? 'u' : 'd'; s.textContent = `${up ? '▲' : '▼'} ${Math.abs(c.chg).toFixed(2)}%`;
    });
    const sp = $$(`.spark[data-s="${c.sym}"]`); sp.forEach(cv => drawSpark(cv, c.spark, up));
}
setInterval(() => {
    COINS.forEach((c, i) => {
        if (i === 0) return; /* BTC driven by candle engine */
        const drift = (Math.random() - 0.5) * 0.004;
        c.lastUp = drift >= 0; c.usd *= 1 + drift; c.chg += drift * 60; c.vol *= 1 + (Math.random() - 0.5) * 0.02;
        c.spark.push(c.usd); c.spark.shift();
        updateCoinCells(c);
    });
    convRefresh();
}, 2500);

/* ================= candle chart ================= */
const cvEl = $('#candleCanvas'), cctx = cvEl.getContext('2d');
let candles = [], hoverIdx = -1, geo = null;
function genCandles() {
    candles = []; let p = 116400;
    for (let i = 0; i < 80; i++) {
        const o = p, cl = o + (Math.random() - 0.485) * o * 0.008;
        const h = Math.max(o, cl) * (1 + Math.random() * 0.0035), l = Math.min(o, cl) * (1 - Math.random() * 0.0035);
        candles.push({ o, h, l, c: cl }); p = cl;
    }
    COINS[0].usd = candles[candles.length - 1].c;
}
function drawChart() {
    const dpr = window.devicePixelRatio || 1, W = cvEl.clientWidth, H = cvEl.clientHeight;
    if (!W) return;
    if (cvEl.width !== Math.round(W * dpr)) { cvEl.width = W * dpr; cvEl.height = H * dpr; }
    cctx.setTransform(dpr, 0, 0, dpr, 0, 0); cctx.clearRect(0, 0, W, H);
    const padR = 66, padT = 16, padB = 10, padL = 8, plotW = W - padR - padL, plotH = H - padT - padB;
    let hi = -Infinity, lo = Infinity;
    candles.forEach(k => { hi = Math.max(hi, k.h); lo = Math.min(lo, k.l); });
    const rg = (hi - lo) || 1, y = v => padT + (hi - v) / rg * plotH;
    cctx.font = '10px Inter, sans-serif'; cctx.textAlign = 'left';
    for (let i = 0; i <= 4; i++) {
        const gy = padT + plotH * i / 4;
        cctx.strokeStyle = 'rgba(255,255,255,.06)'; cctx.beginPath(); cctx.moveTo(padL, gy); cctx.lineTo(W - padR, gy); cctx.stroke();
        cctx.fillStyle = '#5c6478'; cctx.fillText('$' + (hi - rg * i / 4).toLocaleString('en-US', { maximumFractionDigits: 0 }), W - padR + 8, gy + 3);
    }
    const stepN = plotW / candles.length, bw = Math.max(2, stepN * 0.6);
    candles.forEach((k, i) => {
        const x = padL + stepN * i + stepN / 2, up = k.c >= k.o;
        const col = up ? '#16c784' : '#ea3943';
        cctx.strokeStyle = col; cctx.lineWidth = 1;
        cctx.beginPath(); cctx.moveTo(x, y(k.h)); cctx.lineTo(x, y(k.l)); cctx.stroke();
        const yo = y(k.o), yc = y(k.c);
        cctx.fillStyle = col; cctx.fillRect(x - bw / 2, Math.min(yo, yc), bw, Math.max(1, Math.abs(yo - yc)));
    });
    const lp = candles[candles.length - 1].c;
    cctx.setLineDash([4, 4]); cctx.strokeStyle = 'rgba(0,224,164,.55)';
    cctx.beginPath(); cctx.moveTo(padL, y(lp)); cctx.lineTo(W - padR, y(lp)); cctx.stroke(); cctx.setLineDash([]);
    cctx.fillStyle = '#00e0a4'; cctx.fillText('$' + lp.toLocaleString('en-US', { maximumFractionDigits: 0 }), W - padR + 8, y(lp) + 3);
    geo = { padL, stepN, W, H, padT, plotH, hi, rg };
    if (hoverIdx >= 0) drawCross();
}
function drawCross() {
    if (!geo) return;
    const k = candles[hoverIdx]; if (!k) return;
    const x = geo.padL + geo.stepN * hoverIdx + geo.stepN / 2;
    const yv = geo.padT + (geo.hi - k.c) / geo.rg * geo.plotH;
    cctx.strokeStyle = 'rgba(255,255,255,.25)'; cctx.setLineDash([3, 3]);
    cctx.beginPath(); cctx.moveTo(x, geo.padT); cctx.lineTo(x, geo.H - geo.padB); cctx.stroke();
    cctx.beginPath(); cctx.moveTo(geo.padL, yv); cctx.lineTo(geo.W - 66, yv); cctx.stroke(); cctx.setLineDash([]);
    const lines = [`O ${k.o.toFixed(0)}`, `H ${k.h.toFixed(0)}`, `L ${k.l.toFixed(0)}`, `C ${k.c.toFixed(0)}`];
    const bx = Math.min(Math.max(x - 70, 8), geo.W - 160), by = 10;
    cctx.fillStyle = 'rgba(14,18,32,.94)'; cctx.strokeStyle = 'rgba(0,224,164,.4)';
    cctx.beginPath();
    if (cctx.roundRect) cctx.roundRect(bx, by, 150, 26, 8); else cctx.rect(bx, by, 150, 26);
    cctx.fill(); cctx.stroke();
    cctx.fillStyle = k.c >= k.o ? '#16c784' : '#ea3943'; cctx.font = '10.5px Inter, sans-serif';
    cctx.fillText(lines.join(' · '), bx + 10, by + 17);
}
cvEl.addEventListener('mousemove', e => {
    if (!geo) return;
    const idx = Math.floor((e.offsetX - geo.padL) / geo.stepN);
    hoverIdx = Math.max(0, Math.min(candles.length - 1, idx)); drawChart();
});
cvEl.addEventListener('mouseleave', () => { hoverIdx = -1; drawChart(); });
$('#tfRow').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#tfRow button').forEach(x => x.classList.remove('on')); b.classList.add('on');
    genCandles(); drawChart(); toast(` Switched to ${b.textContent} timeframe`);
});
genCandles(); drawChart();
let candleTick = 0;
setInterval(() => {
    candleTick++;
    const last = candles[candles.length - 1];
    const j = (Math.random() - 0.5) * last.c * 0.0028;
    last.c += j; last.h = Math.max(last.h, last.c); last.l = Math.min(last.l, last.c);
    if (candleTick % 12 === 0) { candles.push({ o: last.c, h: last.c * 1.0006, l: last.c * 0.9994, c: last.c }); candles.shift(); hoverIdx = -1; }
    const btc = COINS[0];
    btc.lastUp = j >= 0; btc.usd = last.c; btc.chg += (j / last.c) * 100 * 8; btc.vol *= 1 + (Math.random() - 0.5) * 0.01;
    btc.spark.push(btc.usd); btc.spark.shift();
    updateCoinCells(btc);
    renderBook();
    drawChart();
}, 2000);

/* ================= order book ================= */
function renderBook() {
    const mid = COINS[0].usd, rows = 8;
    const asks = [], bids = []; let maxQ = 0;
    for (let i = 0; i < rows; i++) {
        const a = { p: mid * (1 + 0.00045 * (i + 1) + Math.random() * 0.0002), q: Math.random() * 2.2 + 0.04 };
        const b = { p: mid * (1 - 0.00045 * (i + 1) - Math.random() * 0.0002), q: Math.random() * 2.2 + 0.04 };
        asks.push(a); bids.push(b); maxQ = Math.max(maxQ, a.q, b.q);
    }
    $('#bookAsks').innerHTML = asks.reverse().map(a => `
 <div class="book-row ask"><span class="depth" style="width:${(a.q / maxQ * 100).toFixed(0)}%"></span>
 <span class="bp">${a.p.toFixed(2)}</span><span class="bt">${a.q.toFixed(4)}</span><span class="bq">${(a.p * a.q / 1000).toFixed(1)}K</span></div>`).join('');
    $('#bookBids').innerHTML = bids.map(b => `
 <div class="book-row bid"><span class="depth" style="width:${(b.q / maxQ * 100).toFixed(0)}%"></span>
 <span class="bp">${b.p.toFixed(2)}</span><span class="bt">${b.q.toFixed(4)}</span><span class="bq">${(b.p * b.q / 1000).toFixed(1)}K</span></div>`).join('');
    $('#bookMid').textContent = '$' + mid.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const mc = $('#bookMidChg'), up = COINS[0].chg >= 0;
    mc.textContent = (up ? '+' : '') + COINS[0].chg.toFixed(2) + '%'; mc.className = 'chg ' + (up ? 'up' : 'down');
}
renderBook();

/* ================= converter ================= */
let convDir = 'sell';
const topIn = $('#topIn'), botIn = $('#botIn'), coinSel = $('#coinSel');
function coinMeta() { return COINS.find(c => c.sym === coinSel.value); }
function coinPx() { return coinMeta().usd * FX; }
function convRefresh() {
    const c = coinMeta(), px = coinPx();
    $('#selIcon').style.background = c.color; $('#selIcon').textContent = c.glyph;
    $('#convRate').textContent = `1 ${c.sym} ≈ ${fmtXof(px)} XOF`;
    if (convDir === 'sell') {
        const a = parseFloat(topIn.value) || 0;
        botIn.value = fmtXof(a * px * 0.999);
    } else {
        const a = parseFloat((botIn.value || '').replace(/,/g, '')) || 0;
        topIn.value = (a / px).toFixed(6);
    }
    $('#convCta').textContent = convDir === 'sell' ? `Sell ${c.sym} for XOF` : `Buy ${c.sym} with XOF`;
    $('#topLbl').textContent = convDir === 'sell' ? 'You sell' : 'You receive';
    $('#botLbl').textContent = convDir === 'sell' ? 'You receive' : 'You pay';
    topIn.readOnly = convDir === 'buy';
    botIn.readOnly = convDir !== 'buy';
}
function setDir(d) {
    convDir = d;
    $('#tabSell').classList.toggle('on', d === 'sell');
    $('#tabBuy').classList.toggle('on', d === 'buy');
    convRefresh();
}
$('#tabSell').addEventListener('click', () => setDir('sell'));
$('#tabBuy').addEventListener('click', () => setDir('buy'));
$('#swapBtn').addEventListener('click', () => setDir(convDir === 'sell' ? 'buy' : 'sell'));
coinSel.addEventListener('change', convRefresh);
topIn.addEventListener('input', () => { if (convDir === 'sell') convRefresh(); });
botIn.addEventListener('input', () => { if (convDir === 'buy') convRefresh(); });
$('#convCta').addEventListener('click', () => {
    const c = coinMeta();
    toast(convDir === 'sell'
        ? ` Order placed: selling ${topIn.value || '0'} ${c.sym} → XOF payout in ~4s`
        : ` Order placed: buying ${c.sym} with XOF at live market rate`);
});
convRefresh();

/* ================= hero form ================= */
$('#heroForm').addEventListener('submit', e => {
    e.preventDefault();
    const v = $('#heroEmail').value.trim();
    if (/^\S+@\S+\.\S+$/.test(v)) { toast(' Welcome aboard! Check your inbox to verify your account.'); $('#heroEmail').value = ''; }
    else toast('Please enter a valid email address.', 'err');
});
['loginBtn', 'loginBtnM'].forEach(id => $('#' + id).addEventListener('click', () => toast(' Login opens in the XOF Bridge app or web terminal.')));
['iosBtn', 'androidBtn'].forEach(id => $('#' + id).addEventListener('click', () => toast(' Redirecting to store listing…')));

/* ================= counters ================= */
function animateCount(el) {
    const target = parseFloat(el.dataset.target), dec = parseInt(el.dataset.dec || '0'), suf = el.dataset.suffix || '';
    const t0 = performance.now(), dur = 1500;
    (function step(t) {
        const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3), v = target * e;
        el.textContent = v.toFixed(dec) + suf;
        if (k < 1) requestAnimationFrame(step);
    })(t0);
}

/* ================= reveal ================= */
const io = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) {
        en.target.classList.add('in');
        if (en.target.classList.contains('stat-num')) animateCount(en.target);
        io.unobserve(en.target);
    }
}), { threshold: .15 });
$$('.reveal, .stat-num').forEach(el => io.observe(el));

/* ================= faq ================= */
$$('.faq-q').forEach(btn => btn.addEventListener('click', () => {
    const item = btn.parentElement, wasOpen = item.classList.contains('open');
    $$('.faq-item.open').forEach(i => { i.classList.remove('open'); i.querySelector('.faq-a').style.maxHeight = null; });
    if (!wasOpen) {
        item.classList.add('open');
        const a = item.querySelector('.faq-a'); a.style.maxHeight = a.scrollHeight + 'px';
    }
}));

/* ================= nav ================= */
const burger = $('#burger'), mMenu = $('#mobileMenu');
burger.addEventListener('click', () => mMenu.classList.toggle('open'));
mMenu.querySelectorAll('a,button').forEach(el => el.addEventListener('click', () => mMenu.classList.remove('open')));
window.addEventListener('scroll', () => $('#header').classList.toggle('scrolled', window.scrollY > 10));
window.addEventListener('resize', () => { drawChart(); drawAllSparks(); });