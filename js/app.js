(() => {
  'use strict';
  const T = window.TRIP, C = window.CREDITS || {};
  const app = document.getElementById('app'), sheet = document.getElementById('sheet'), toastEl = document.getElementById('toast');
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem('santa14.' + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('santa14.' + k, JSON.stringify(v)); } catch { /* 私密瀏覽時略過 */ } }
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const WD = '日一二三四五六';

  /* ---------- 日期 ---------- */
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const start = () => { const s = store.get('start', T.defaultStart); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : T.defaultStart; };
  const dateOf = i => { const d = parse(start()); d.setDate(d.getDate() + i); return d; };
  const md = d => `${d.getMonth() + 1}/${d.getDate()}`;
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const isSet = () => !!store.get('start', null);
  const wd = (d, f) => isSet() ? f(WD[d.getDay()]) : ''; // 日期未定時不顯示星期
  const dayIndex = () => !isSet() ? -1 : Math.round((today() - parse(start())) / 864e5);

  /* 依出發日檢查會撲空的行程；季節以 2026–27 公告為準 */
  function notices(i) {
    const d = dateOf(i), n = (d.getMonth() + 1) * 100 + d.getDate(), w = isSet() ? d.getDay() : -1, has = p => T.days[i].items.some(x => x.p === p), out = [];
    if (has('market') && (n < 1127 || n > 1222)) out.push('聖誕市集通常只開 11 月底到 12/22，這天可能沒有。改逛老市集大廳與阿曼達廣場。');
    if (has('santapark') && n > 115 && n < 1031) out.push('聖誕公園這時休園。12/18–4/3 可改搭凱米破冰船 Sampo。');
    if (has('snowman') && n > 317 && n < 1206) out.push('雪人世界通常 12/6 才開幕，改玩村內的雪地滑胎。');
    if (has('arktikum') && ((w === 1 && n >= 301 && n <= 1130) || n === 1224)) out.push('北極博物館這天休館，請和隔天對調。');
    if (has('siida') && w === 0) out.push('Siida 冬季週日休館，請和前一天對調。');
    if (n >= 1224 && n <= 1226) out.push('芬蘭聖誕假期，商店與大眾運輸多半停擺或減班。');
    if (n === 1206) out.push('芬蘭獨立紀念日，許多商店休息。');
    if (n === 1231) out.push('跨年夜，商店與大眾運輸提早收班。');
    if (n === 101) out.push('元旦假日，商店與巴士減班。');
    return out;
  }

  /* ---------- 小元件 ---------- */
  const POS = { santa: '50% 62%', aurora: '50% 60%', santapark: '50% 60%', suomenlinna: '50% 65%', post: '50% 45%' };
  const img = (k, alt, eager) => `<img src="images/${k}.webp" srcset="images/${k}-s.webp 560w, images/${k}.webp 1280w" sizes="(min-width:900px) 560px, 92vw" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"${POS[k] ? ` style="object-position:${POS[k]}"` : ''}>`;
  const chip = r => `<span class="chip c-${T.regions[r].color}">${T.regions[r].name}</span>`;
  const leg = d => d.from === d.to ? '全天在' + d.to : `${d.from} → ${d.to}`;
  const maps = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
  const deer = `<svg class="deer" viewBox="0 0 120 120" aria-hidden="true"><g fill="none" stroke="#8a5a3c" stroke-width="5" stroke-linecap="round"><path d="M42 40C34 32 32 22 34 12M35 25l-11-6M78 40c8-8 10-18 8-28M85 25l11-6"/></g><ellipse cx="28" cy="50" rx="12" ry="7" fill="#b97f57" transform="rotate(18 28 50)"/><ellipse cx="92" cy="50" rx="12" ry="7" fill="#b97f57" transform="rotate(-18 92 50)"/><path d="M60 34c20 0 29 14 28 32-1 22-12 36-28 36S33 88 32 66c-1-18 8-32 28-32z" fill="#c98f66"/><ellipse cx="60" cy="82" rx="21" ry="18" fill="#f3dcc4"/><g class="blink"><circle cx="46" cy="61" r="4.500" fill="#2b2233"/><circle cx="74" cy="61" r="4.500" fill="#2b2233"/></g><circle cx="38" cy="72" r="5" fill="#f29a93" opacity=".6"/><circle cx="82" cy="72" r="5" fill="#f29a93" opacity=".6"/><circle cx="60" cy="76" r="8.500" fill="#e0465a"/><circle cx="57" cy="73" r="2.500" fill="#fff" opacity=".8"/><path d="M53 90q7 6 14 0" fill="none" stroke="#8a5a3c" stroke-width="3" stroke-linecap="round"/></svg>`;
  const hills = `<svg class="hills" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40Q60 8 130 32T270 26T400 34V60H0z"/></svg>`;
  const head = (h, sub) => `<header class="top"><h1>${h}</h1><p>${sub}</p></header>`;
  const placeCard = k => { const p = T.places[k]; return `<button class="card" data-place="${k}"><span class="ph">${img(p.img, p.name)}</span><span class="card-b"><strong>${p.name}</strong><small>${p.en}</small>${chip(p.region)}</span></button>`; };

  /* ---------- 頁面 ---------- */
  function home() {
    const i = dayIndex(), n = T.days.length;
    const count = !isSet() ? `<b class="tbd">日期未定</b><span>行程以 12/25 在聖誕老人村安排</span>` : i < 0 ? `<b>${-i}</b><span>天後出發</span>` : i < n ? `<b>第 ${i + 1} 天</b><span>${T.days[i].title}</span>` : `<b>旅程完成</b><span>期待下次再見聖誕老人</span>`;
    const next = i >= 0 && i < n ? i : 0;
    const stops = [['hel', '赫爾辛基', '第 2–4 天', 2], ['village', '聖誕老人村', '第 5–6 天', 5], ['rvn', '羅瓦涅米', '第 7–9 天', 7], ['north', '極光玻璃屋', '第 10–11 天', 10]];
    return `<section class="hero"><div class="hero-img">${img('hero', '夜裡的雪地森林與發亮的玻璃屋', true)}</div><div class="snow" aria-hidden="true">${'<i></i>'.repeat(18)}</div>
      <div class="hero-t"><p>芬蘭・北極圈・14 天</p><h1>去聖誕老人村<br>找聖誕老人！</h1></div>${deer}${hills}</section>
    <div class="wrap">
      <section class="count"><div>${count}</div><label>${isSet() ? '出發日期' : '決定後選出發日'}<input type="date" id="start" value="${isSet() ? start() : ''}"></label></section>
      <a class="next" href="#plan/${next + 1}"><span class="ph">${img(T.days[next].img, T.days[next].title)}</span><span><small>${i >= 0 && i < n ? '今天' : '從這裡開始'}・${md(dateOf(next))}</small><strong>${T.days[next].title}</strong><em>打開第 ${next + 1} 天</em></span></a>
      <p class="btns"><a class="btn" href="#plan">看 14 天行程總覽</a></p>
      <h2>一路向北的路線</h2>
      <ol class="route">${stops.map(s => `<li class="c-${T.regions[s[0]].color}"><a href="#plan/${s[3]}"><strong>${s[1]}</strong><small>${s[2]}</small></a></li>`).join('')}</ol>
      <h2>最期待的時刻</h2>
      <div class="scroller">${['santa', 'husky', 'igloo', 'train', 'reindeer', 'aurora'].map(placeCard).join('')}</div>
      <h2>大概要花多少</h2>
      <a class="budcard" href="#budget"><span aria-hidden="true">💶</span><span><small>${budTotal().n} 人總共約</small><strong>NT$${budTotal().all.toLocaleString()}</strong><small>每人 €${budTotal().p.toLocaleString()}，點進來看明細和調整</small></span></a>
      <h2>先訂這些就對了</h2>
      <ol class="book">${T.bookings.map(b => `<li><small>${b.w}</small><strong>${b.h}</strong><span>${b.d}</span></li>`).join('')}</ol>
    </div>`;
  }

  /* 14 天總覽：依地區分段，點任一天進入當日行程 */
  function overview() {
    const done = store.get('done', {}), now = dayIndex(), groups = [];
    T.days.forEach((d, i) => { const g = groups[groups.length - 1]; g && g.r === d.region ? g.days.push(i) : groups.push({ r: d.region, days: [i] }); });
    const row = i => { const d = T.days[i], dt = dateOf(i), n = d.items.filter((_, k) => done[i + '-' + k]).length, warn = notices(i).length;
      return `<li><a class="ov" href="#plan/${i + 1}" ${i === now ? 'aria-current="date"' : ''}><span class="ph">${img(d.img, '')}<b>${i + 1}</b></span><span class="ov-b"><small>${i === now ? '今天・' : ''}${md(dt)}${wd(dt, x => `（${x}）`) || '　'}${leg(d)}</small><strong>${d.title}</strong><span>${d.items.map(x => x.p ? T.places[x.p].name : x.h).join('、')}</span><small class="ov-m"><i>🛏️ ${d.stay}</i>${warn ? '<i class="w">注意日期</i>' : ''}${n ? `<i class="k">完成 ${n}/${d.items.length}</i>` : ''}</small></span></a></li>`; };
    return head('行程總覽', `${md(dateOf(0))}–${md(dateOf(13))}，14 天 13 夜${isSet() ? '' : '（日期未定，以聖誕節為例）'}`) + `<div class="wrap">
      <div class="facts"><p><b>7 晚</b>在拉普蘭，看極光機會多</p><p><b>2 晚</b>住在聖誕老人村裡</p><p><b>1 晚</b>聖誕老人夜車臥鋪</p></div>
      ${groups.map(g => { const a = g.days[0] + 1, z = g.days[g.days.length - 1] + 1; return `<section class="seg c-${T.regions[g.r].color}"><h2>${T.regions[g.r].name}<small>第 ${a === z ? a : a + '–' + z} 天</small></h2><ol>${g.days.map(row).join('')}</ol></section>`; }).join('')}
    </div>`;
  }

  function plan(day) {
    if (!day) return overview();
    const i = Math.min(Math.max(day - 1, 0), T.days.length - 1), d = T.days[i], done = store.get('done', {});
    const strip = T.days.map((x, k) => { const t = dateOf(k); return `<a href="#plan/${k + 1}" class="day ${k === i ? 'on' : ''} c-${T.regions[x.region].color}" ${k === i ? 'aria-current="true"' : ''} aria-label="第 ${k + 1} 天 ${x.title}"><small>${wd(t, x => '週' + x) || '第'}</small><b>${k + 1}</b><small>${md(t)}</small></a>`; }).join('');
    const dt = dateOf(i);
    return `<div class="planbar"><div class="strip"><a class="day all" href="#plan" aria-label="回到 14 天總覽"><b>☰</b><small>總覽</small></a>${strip}</div></div>
    <article class="wrap dayview" id="dayview">
      <div class="day-hero"><span class="ph">${img(d.img, d.title, true)}</span><div><small>第 ${i + 1} 天・${md(dt)}${wd(dt, x => `（${x}）`)}</small><h1>${d.title}</h1></div><span class="ico" aria-hidden="true">${d.icon}</span></div>
      <div class="day-main">
      <p class="legs">${chip(d.region)}<span>${leg(d)}</span></p>
      ${notices(i).map(n => `<p class="notice"><b>注意日期</b>${n}</p>`).join('')}
      <ol class="tl">${d.items.map((x, k) => { const id = i + '-' + k, p = x.p && T.places[x.p];
        return `<li class="${done[id] ? 'done' : ''}"><label class="tick"><input type="checkbox" data-done="${id}" ${done[id] ? 'checked' : ''} aria-label="完成：${esc(p ? p.name : x.h)}"><span></span></label><div class="ev"><time>${x.t}</time><h3>${p ? p.name : x.h}</h3><p>${x.d}</p>${p ? `<button class="mini" data-place="${x.p}"><span class="ph">${img(p.img, p.name)}</span><span>看照片與開放資訊</span></button>` : ''}</div></li>`; }).join('')}</ol>
      </div><aside>
      <div class="note tip">${deer}<p><b>馴鹿小提醒</b>${d.tip}</p></div>
      <div class="note stay"><span aria-hidden="true">🛏️</span><p><b>今晚住</b>${d.stay}</p></div>
      <div class="pn">${i ? `<a href="#plan/${i}">前一天</a>` : '<span></span>'}${i < 13 ? `<a class="go" href="#plan/${i + 2}">下一天</a>` : ''}</div></aside>
    </article>`;
  }

  function village() {
    const keys = ['santa', 'post', 'circle', 'husky', 'reindeer', 'snowman'];
    return `<section class="vh">${img('village', '下雪的聖誕老人村', true)}<div><h1>聖誕老人村</h1><p>全年無休、免費入村，就在北極圈線上</p></div>${hills}</section>
    <div class="wrap">
      <div class="facts"><p><b>免費</b>入村與見聖誕老人</p><p><b>8–20 點</b>聖誕旺季辦公室時間</p><p><b>8 公里</b>距離羅瓦涅米市區</p></div>
      <h2>村裡必做的六件事</h2><div class="grid">${keys.map(placeCard).join('')}</div>
      <h2>在這裡過聖誕節</h2>
      <div class="two xmas"><div class="note tip"><span aria-hidden="true">🌟</span><p><b>12/24 平安夜</b>聖誕老人辦公室照常 8–20 點，但馴鹿、寵物園與雪地滑胎等約 15 點就結束。</p></div><div class="note tip"><span aria-hidden="true">🎄</span><p><b>12/25 聖誕節</b>村子照常開放，部分商店與餐廳休息，公車只有 8 號線行駛。哈士奇與晚餐都要先預約。</p></div></div>
      <p class="sub cal">依 2026 年聖誕節公告整理，其他年份請於出發前再確認。</p>
      <h2>怎麼排最順</h2>
      <ol class="flow"><li><b>早上</b>辦公室 8 點開門就先去見聖誕老人，隊伍最短。</li><li><b>11:00–13:30</b>聖誕節前後僅有的日光時段，留給哈士奇、馴鹿和北極圈合照。</li><li><b>下午</b>天黑後進郵局寫明信片，配一杯熱莓果汁。</li><li><b>晚上</b>遊客散去，雪燈亮起，住在村裡的人獨享整座村子。</li></ol>
      <h2>怎麼去</h2>
      <div class="two"><div class="note"><span aria-hidden="true">🚌</span><p><b>Linkkari 8 號公車</b>羅瓦涅米市區出發，屬 A 區，車上感應或現金 €3.60。</p></div><div class="note"><span aria-hidden="true">🎅</span><p><b>Santa’s Express</b>11–3 月行駛，串起車站、市區、聖誕村與機場，時刻看 airportbus.fi。</p></div></div>
      <p class="btns"><a class="btn" href="${maps('Santa Claus Village Rovaniemi')}" target="_blank" rel="noopener">開啟地圖</a><a class="btn alt" href="https://santaclausvillage.info/info-and-tips/opening-hours-and-dates/" target="_blank" rel="noopener">查各店營業時間</a></p>
    </div>`;
  }

  let filter = 'all';
  function spots() {
    const rs = ['all', 'hel', 'village', 'rvn', 'north'];
    return head('實景景點', '點照片看開放時間、票價與地圖') + `<div class="wrap"><div class="filters" role="group" aria-label="依地區篩選">${rs.map(r => `<button data-filter="${r}" aria-pressed="${r === filter}">${r === 'all' ? '全部' : T.regions[r].name}</button>`).join('')}</div>
      <div class="grid">${Object.keys(T.places).filter(k => filter === 'all' || T.places[k].region === filter).map(placeCard).join('')}</div>
      <p class="btns"><button class="btn alt" data-credits>照片來源與授權</button></p></div>`;
  }

  const seg = on => `<nav class="filters" aria-label="準備項目">${[['pack', '🧳 行李清單'], ['budget', '💶 旅行預算']].map(x => `<a href="#${x[0]}" ${x[0] === on ? 'aria-current="page"' : ''}>${x[1]}</a>`).join('')}</nav>`;
  const budVals = () => { const v = store.get('budget-xmas', null); return Array.isArray(v) && v.length === T.budget.length ? v.map(x => Math.max(0, +x || 0)) : T.budget.map(b => b.v[1]); };
  const budTotal = () => { const p = budVals().reduce((a, b) => a + b, 0), n = store.get('ppl', 2), x = store.get('rate', 37); return { p, n, all: Math.round(p * n * x) }; };

  function budget() {
    const v = budVals();
    return head('旅行預算', '14 天聖誕行程，每個數字都能改') + `<div class="wrap">${seg('budget')}
      <output class="total" id="sum"></output>
      <div class="bud-s"><label>人數<input type="number" inputmode="numeric" min="1" max="20" id="ppl" value="${+store.get('ppl', 2)}"></label><label>1 歐元 = 台幣<input type="number" inputmode="decimal" min="1" step="0.1" id="rate" value="${+store.get('rate', 37)}"></label></div>
      <h2>選一種旅行方式</h2>
      <div class="tiers" role="group" aria-label="預算等級">${T.tiers.map((t, i) => `<button data-tier="${i}"><strong>${t[0]}</strong><b>€${T.budget.reduce((a, b) => a + b.v[i], 0).toLocaleString()}</b><small>${t[1]}</small></button>`).join('')}</div>
      <h2>每人明細（歐元）</h2>
      <div class="bud">${T.budget.map((b, i) => `<label><i aria-hidden="true">${b.i}</i><span><strong>${b.k}</strong><small>${b.d}</small></span><span class="amt"><input type="number" inputmode="numeric" min="0" data-bud="${i}" value="${v[i]}"><small data-pct></small></span></label>`).join('')}</div>
      <p class="sub cal">這是以兩人一室、聖誕旺季估算的參考值，匯率也請換成當天的數字。訂到實際價格後直接改，總額會自動重算。</p>
      <div class="two gap"><section><h2>常用票價</h2><dl>${T.prices.map(x => `<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join('')}</dl><p class="sub cal">2026 年 12 月查詢</p></section>
      <section><h2>省錢小撇步</h2><ol class="flow">${T.save.map(x => `<li>${x}</li>`).join('')}</ol></section></div>
    </div>`;
  }

  function pack() {
    const ck = store.get('pack', {}), all = T.packing.reduce((a, g) => a + g.items.length, 0), n = Object.values(ck).filter(Boolean).length;
    return head('出發準備', '勾選會存在這台裝置裡') + `<div class="wrap">${seg('pack')}
      <div class="prog"><p><b id="pn">${n}</b> / ${all} 項打包好了</p><progress id="pp" max="${all}" value="${n}"></progress></div>
      <div class="packs">${T.packing.map((g, a) => `<fieldset><legend>${g.icon} ${g.name}</legend>${g.items.map((x, b) => `<label><input type="checkbox" data-pack="${a}-${b}" ${ck[a + '-' + b] ? 'checked' : ''}><span>${x}</span></label>`).join('')}</fieldset>`).join('')}</div>
      <h2>旅行小知識</h2>
      <div class="two">${T.tips.map(t => `<div class="note"><span aria-hidden="true">${t.icon}</span><p><b>${t.h}</b>${t.d}</p></div>`).join('')}</div>
      <p class="foot">票價與開放時間查詢於 2026 年 12 月，季節性設施以 2026–27 公告為準，出發前請再看一次官網。<button data-credits>照片來源與授權</button></p></div>`;
  }
  function sum() {
    const o = document.getElementById('sum'); if (!o) return;
    const el = [...document.querySelectorAll('[data-bud]')], v = el.map(e => Math.max(0, +e.value || 0)), t = v.reduce((a, b) => a + b, 0);
    const p = Math.max(1, Math.round(+document.getElementById('ppl').value) || 1), r = Math.max(0, +document.getElementById('rate').value || 0), nt = x => 'NT$' + Math.round(x).toLocaleString();
    store.set('budget-xmas', v); store.set('ppl', p); store.set('rate', r);
    document.querySelectorAll('[data-pct]').forEach((e, i) => { e.textContent = t ? `佔 ${Math.round(v[i] / t * 100)}%` : ''; });
    document.querySelectorAll('[data-tier]').forEach(e => e.setAttribute('aria-pressed', T.budget.every((b, i) => b.v[e.dataset.tier] === v[i])));
    o.innerHTML = `<span><small>${p} 人總共約</small><b>${nt(t * p * r)}</b></span><span><small>每人</small><strong>€${t.toLocaleString()}</strong>（${nt(t * r)}）</span><span><small>加 10% 預備金，${p} 人</small><strong>${nt(t * p * r * 1.1)}</strong></span>`;
  }

  /* ---------- 底部抽屜 ---------- */
  const lic = l => { const m = l.match(/^CC (BY(?:-SA)?) ([\d.]+)/); return m ? `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/` : l === 'CC0' ? 'https://creativecommons.org/publicdomain/zero/1.0/' : 'https://commons.wikimedia.org/wiki/Help:Public_domain'; };
  const by = k => { const c = C[k]; return c ? `<a href="${esc(c.src)}" target="_blank" rel="noopener">${esc(c.author)}</a>，<a href="${lic(c.license)}" target="_blank" rel="noopener">${esc(c.license)}</a>` : ''; };
  function openSheet(html) { sheet.innerHTML = `<div class="sheet-in"><button class="x" data-close aria-label="關閉">✕</button>${html}</div>`; if (!sheet.open) sheet.showModal(); sheet.firstChild.scrollTop = 0; }
  function openPlace(k) {
    const p = T.places[k], c = C[p.img], days = T.days.map((d, i) => d.items.some(x => x.p === k) ? i + 1 : 0).filter(Boolean);
    openSheet(`<div class="ph big">${img(p.img, p.name)}</div><div class="sb">${chip(p.region)}<h2>${p.name}</h2><p class="en">${p.en}</p><p>${p.desc}</p>${c && c.note ? `<p class="cap">${esc(c.note)}</p>` : ''}
      <dl>${p.info.map(r => `<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('')}</dl>
      <p class="btns"><a class="btn" href="${maps(p.q)}" target="_blank" rel="noopener">開啟地圖</a><a class="btn alt" href="${p.url}" target="_blank" rel="noopener">官方網站</a></p>
      ${days.length ? `<p class="btns"><a class="btn soft" href="#plan/${days[0]}" data-close>看第 ${days[0]} 天行程</a></p>` : ''}<p class="by">照片：${by(p.img)}</p></div>`);
  }
  function credits() {
    openSheet(`<div class="sb"><h2>照片來源與授權</h2><p>照片皆來自 Wikimedia Commons，經縮小與轉檔；感謝每一位攝影者。</p><ul class="cr">${Object.keys(C).map(k => `<li><img src="images/${k}-s.webp" alt="" loading="lazy"><span>${esc(C[k].title)}<br>${by(k)}</span></li>`).join('')}</ul></div>`);
  }
  let tt; const toast = m => { toastEl.textContent = m; toastEl.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('on'), 2200); };

  /* ---------- 路由 ---------- */
  const views = { home, plan, village, spots, pack, budget }; let last = '', lastDay = 0;
  function render() {
    const [t, a] = location.hash.slice(1).split('/'), tab = views[t] ? t : 'home';
    if (sheet.open) sheet.close();
    const old = document.querySelector('.strip'), sx = old ? old.scrollLeft : 0;
    app.innerHTML = views[tab](+a); app.className = 'v-' + tab;
    document.querySelectorAll('[data-tab]').forEach(e => e.dataset.tab === (tab === 'budget' ? 'pack' : tab) ? e.setAttribute('aria-current', 'page') : e.removeAttribute('aria-current'));
    window.scrollTo(0, 0);
    const inDay = !!app.querySelector('.dayview');
    if (inDay) {
      const s = app.querySelector('.strip'), on = s.querySelector('.on'), k = [...s.children].indexOf(on) - 1;
      s.scrollLeft = sx; const x = on.offsetLeft - (s.clientWidth - on.offsetWidth) / 2;
      last === 'day' ? s.scrollTo({ left: x, behavior: 'smooth' }) : (s.scrollLeft = x);
      if (last === 'day' && k !== lastDay) app.querySelector('.dayview').classList.add(k > lastDay ? 'from-r' : 'from-l');
      lastDay = k;
    }
    if (tab === 'budget') sum();
    last = inDay ? 'day' : tab;
  }
  addEventListener('hashchange', render);

  document.addEventListener('click', e => {
    const q = s => e.target.closest(s); let b;
    if ((b = q('[data-place]'))) openPlace(b.dataset.place);
    else if (q('[data-credits]')) credits();
    else if (q('[data-close]') || e.target === sheet) sheet.close();
    else if ((b = q('[data-tier]'))) { document.querySelectorAll('[data-bud]').forEach((x, i) => { x.value = T.budget[i].v[b.dataset.tier]; }); sum(); }
    else if ((b = q('[data-filter]'))) { filter = b.dataset.filter; const y = scrollY; render(); scrollTo(0, y); app.querySelector(`[data-filter="${filter}"]`).focus(); }
  });
  document.addEventListener('input', e => { if (e.target.closest('.bud, .bud-s')) sum(); });
  document.addEventListener('change', e => {
    const el = e.target, d = el.dataset;
    if (d.done) { const s = store.get('done', {}); s[d.done] = el.checked; store.set('done', s); el.closest('li').classList.toggle('done', el.checked); if (el.checked) toast('蓋章！又完成一站 🎉'); }
    if (d.pack) { const s = store.get('pack', {}); s[d.pack] = el.checked; store.set('pack', s); const n = Object.values(s).filter(Boolean).length; document.getElementById('pn').textContent = n; document.getElementById('pp').value = n; }
    if (el.id === 'start') { store.set('start', el.value || null); render(); toast(el.value ? '日期更新好了，每天行程已跟著調整' : '已改回日期未定'); }
  });

  /* 左右滑切換天數；抽屜往下拉關閉 */
  let sx, sy, onDay;
  document.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; onDay = !sheet.open && e.touches.length === 1 && e.target.closest('.dayview'); }, { passive: true });
  document.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (onDay && Math.abs(dx) > 70 && Math.abs(dy) < 50) { const n = lastDay + (dx < 0 ? 2 : 0); if (n >= 1 && n <= 14) location.hash = 'plan/' + n; }
    else if (sheet.open && dy > 110 && Math.abs(dx) < 60 && e.target.closest('.ph.big')) sheet.close();
  }, { passive: true });

  render();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    // 有新版接手時自動重新整理一次；第一次造訪不需要
    if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    }).catch(() => {});
  }
})();
