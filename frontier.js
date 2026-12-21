// 同价取最高分，同分保留更低的起步价。排序和比较都在显示舍入之前进行。
function budgetFrontier(points) {
  const ordered = [...points].sort((a, b) => a.cost - b.cost || b.score - a.score);
  const steps = [];
  for (const p of ordered) {
    if (!steps.length || p.score > steps.at(-1).score) steps.push(p);
  }
  return steps;
}

function createFrontier({signal, listen, t, logo, esc, format, money, openDialog}) {
  const $ = id => document.getElementById(id);
  const plot = $('frontier-plot'), input = $('frontier-input'), match = $('budget-match');
  let points = [], steps = [], key, symbol, scale, best, scoreUnit;

  function budget() {
    if (!steps.length) return;
    const cap = input.valueAsNumber;
    best = Number.isFinite(cap) ? steps.findLast(p => p.cost <= cap) : steps.at(-1);
    const line = plot.querySelector('.budget-line');
    if (line) {
      line.hidden = !Number.isFinite(cap) || cap <= 0 || scale.x(cap) < scale.left || scale.x(cap) > scale.right;
      if (!line.hidden) line.style.left = scale.x(cap) + 'px';
    }
    plot.querySelector('.budget-choice')?.classList.remove('budget-choice');
    if (best && Number.isFinite(cap)) best.button.classList.add('budget-choice');
    match.innerHTML = best
      ? `<span>${t('预算内最高分','Best within budget')}</span>
        <button aria-haspopup="dialog">${logo(best.model)}${esc(best.model.name)} <b>${format(best.score, key)}</b>
        <span>· ${money(best.cost)}</span>${catalogNav.icon('chevron')}</button>`
      : t(`低于当前最低价 ${money(steps[0].cost)}，暂无可选模型。`, `No matches below the minimum price of ${money(steps[0].cost)}.`);
  }

  function axes(width, height) {
    const left = scoreUnit === 'rating' ? 43 : 37, right = width - 25, top = 22, bottom = height - 34;
    const costs = points.map(p => Math.log10(p.cost)), scores = points.map(p => p.score);
    const low = Math.min(...costs), high = Math.max(...costs);
    const pad = Math.max((high - low) * .055, (1 - high + low) / 2, .07);
    const x = cost => left + (Math.log10(cost) - low + pad) / (high - low + 2 * pad) * (right - left);
    const min = Math.min(...scores), max = Math.max(...scores);
    const step = Math.max(1, (max - min) / 7);
    const unitSize = 10 ** Math.floor(Math.log10(step));
    const tick = [1,2,5,10].map(n => n*unitSize).find(n => n >= step);
    const lower = scoreUnit === 'signed' ? -100 : 0;
    const upper = scoreUnit === 'rating' ? Infinity : 100;
    const from = Math.max(lower, Math.floor((min - tick * .25) / tick) * tick);
    const to = Math.min(upper, Math.ceil((max + tick * .25) / tick) * tick);
    // 多个零分或低分重叠时，在最低刻度下方给图标和引线留出空间。
    const nearFloor = scores.filter(n => n - from < (to - from) * .06).length;
    const gutter = nearFloor && from === lower
      ? Math.min((bottom-top) * .42, 16 + 28 * Math.ceil(nearFloor * 32 / (right-left))) : 0;
    const y = score => bottom - gutter - (score - from) / (to - from) * (bottom - gutter - top);
    let grid = '';
    for (let n = from; n <= to; n += tick) {
      grid += `<path d="M${left} ${y(n)}H${right}"/><text x="${left - 9}" y="${y(n) + 4}" text-anchor="end">${n}</text>`;
    }
    let previous = -Infinity;
    const unit = (right - left) / (high - low + 2 * pad);
    const factors = unit < 240 ? [1, 3] : [1, 2, 5];
    for (let i = Math.floor(low - pad); i <= Math.ceil(high + pad); i++) {
      for (const factor of factors) {
        const cost = factor * 10 ** i, px = x(cost);
        if (px < left || px > right || px - previous < (width < 600 ? 39 : 54)) continue;
        previous = px;
        grid += `<path d="M${px} ${top}V${bottom}"/><text x="${px}" y="${bottom + 23}" text-anchor="middle">${symbol}${Number(cost.toPrecision(3))}</text>`;
      }
    }
    return {x, y, left, right, bottom, grid};
  }

  function draw() {
    const width = plot.clientWidth, height = plot.clientHeight;
    if (!width || !points.length) return;
    const compact = width < 600 || (width < 780 && points.length > 55);
    const smallMarker = width < 360 && points.length > 55 ? 15 : 18;
    scale = axes(width, height);
    const {x, y, left, right, bottom, grid} = scale;
    const start = steps[0], last = steps.at(-1);
    const path = steps.reduce((d, p) => d + (d ? `H${x(p.cost)}V${y(p.score)}` : `M${x(p.cost)} ${y(p.score)}`), '');
    const focus = plot.querySelector('button:focus')?.dataset.point;
    plot.innerHTML = `<svg aria-hidden="true" width="${width}" height="${height}">
      <g class="frontier-grid">${grid}</g>
      <path class="frontier-area" d="${path}H${right}V${bottom}H${x(start.cost)}Z"/>
      <path class="frontier-line" d="${path}"/>
      <path class="frontier-line tail" d="M${x(last.cost)} ${y(last.score)}H${right}"/>
      <g class="frontier-stems"></g></svg><i class="budget-line" hidden></i>
      <div class="point-tip" hidden></div>`;

    // 图标和标签优先给折线拐点留位。密集区域只挪动图标，细线指向真实坐标。
    const boxes = [], lines = [];
    steps.forEach((p, i) => {
      const next = steps[i+1];
      const end = next ? x(next.cost) : right;
      lines.push({l:x(p.cost), r:end, t:y(p.score), b:y(p.score)});
      if (next) lines.push({l:end, r:end, t:y(next.score), b:y(p.score)});
    });
    function reserve(cx, cy, w, h, avoidLine = false) {
      const box = {l:cx-w/2, r:cx+w/2, t:cy-h/2, b:cy+h/2};
      const intersects = b => box.l < b.r+3 && box.r > b.l-3 && box.t < b.b+3 && box.b > b.t-3;
      if (box.l < left - 6 || box.r > width - 2 || box.t < 1 || box.b > bottom + 12 ||
          boxes.some(intersects) || (avoidLine && lines.some(intersects))) return false;
      boxes.push(box);
      return true;
    }
    function place(el, cx, cy) {
      el.style.left = cx + 'px';
      el.style.top = cy + 'px';
    }
    let stems = '';
    function marker(p, onLine) {
      const px = x(p.cost), py = y(p.score);
      const size = onLine ? (compact ? 27 : 36) : (compact ? smallMarker : 23);
      let cx = px, cy = py;
      outer: for (let distance = 0; distance <= 180; distance += 6) {
        const count = Math.max(1, Math.ceil(distance / 3));
        for (let i = 0; i < count; i++) {
          const angle = i / count * Math.PI * 2;
          const tx = px + Math.sin(angle) * distance;
          const ty = py + Math.cos(angle) * distance;
          // 避让时，非最优图标仍需落在阶梯线下方，不能产生超出上界的错觉。
          if (!onLine) {
            const tier = steps.findLast(step => x(step.cost) <= tx);
            if (!tier || ty < y(tier.score) + size/2) continue;
          }
          if (reserve(tx, ty, size, size, !onLine)) {
            cx = tx;
            cy = ty;
            break outer;
          }
        }
      }
      if (cx !== px || cy !== py) {
        stems += `<path d="M${px} ${py}L${cx} ${cy}"/><circle cx="${px}" cy="${py}" r="2"/>`;
      }
      const button = document.createElement('button');
      const score = format(p.score, key);
      button.dataset.point = p.model.id;
      button.className = 'frontier-point' + (onLine ? ' on-line' : '');
      button.style.setProperty('--point-size', size + 'px');
      button.setAttribute('aria-haspopup', 'dialog');
      button.setAttribute('aria-label', [p.model.name, score, money(p.cost), onLine ? t('斩杀线','Frontier') : ''].join(' '));
      button.innerHTML = logo(p.model);
      place(button, cx, cy);
      plot.append(button);
      p.button = button;
      p.cx = cx;
      p.cy = cy;
      if (!onLine) return;
      const label = document.createElement('div');
      label.className = 'point-name';
      label.setAttribute('aria-hidden', 'true');
      label.innerHTML = `<strong>${esc(p.model.name)}</strong><b>${score}</b> · ${money(p.cost)}`;
      plot.append(label);
      p.label = label;
    }
    steps.forEach(p => marker(p, true));
    // 窄屏先排布所有点，完整标签可在价位列表和详情中查阅。
    const others = points.filter(p => !steps.includes(p));
    if (compact) others.forEach(p => marker(p, false));
    for (const p of [...steps].reverse()) {
      const el = p.label, w = el.offsetWidth, h = el.offsetHeight;
      const dx = w/2 + (compact ? 19 : 26), dy = h/2 + (compact ? 19 : 26);
      const candidates = [[-dx,0], [0,-dy], [-dx,-h*.7], [dx,-h*.7], [12-w/2,-dy],
        [w/2-12,-dy], [0,dy], [dx,h*.7], [-dx,h*.7], [w/2-12,dy], [12-w/2,dy]];
      const offset = candidates.find(([a,b]) => reserve(p.cx+a, p.cy+b, w, h, true));
      if (!offset) { el.remove(); continue; }
      place(el, p.cx+offset[0], p.cy+offset[1]);
      el.style.textAlign = offset[0] < 0 ? 'right' : offset[0] > 0 ? 'left' : 'center';
    }
    if (!compact) others.forEach(p => marker(p, false));
    plot.querySelector('.frontier-stems').innerHTML = stems;
    budget();
    if (focus) points.find(p => p.model.id === focus)?.button.focus({preventScroll:true});
  }

  function tooltip(event) {
    const button = event.target.closest('[data-point]');
    const tip = plot.querySelector('.point-tip');
    const p = points.find(item => item.button === button);
    if (!p) { if (tip) tip.hidden = true; return; }
    tip.innerHTML = `<strong>${esc(p.model.name)}</strong><b>${format(p.score, key)}</b> · ${money(p.cost)} · ${esc(p.model.quote.p)}`;
    tip.hidden = false;
    tip.style.left = Math.max(0, Math.min(plot.clientWidth - tip.offsetWidth, p.cx - tip.offsetWidth/2)) + 'px';
    tip.style.top = (p.cy < tip.offsetHeight + 27 ? p.cy + 25 : p.cy - tip.offsetHeight - 25) + 'px';
  }
  listen(plot, 'pointerover', tooltip);
  listen(plot, 'focusin', tooltip);
  for (const name of ['pointerleave','focusout']) listen(plot, name, () => {
    const tip = plot.querySelector('.point-tip');
    if (tip) tip.hidden = true;
  });
  listen(plot, 'click', event => {
    const point = points.find(p => p.button === event.target.closest('[data-point]'));
    if (point) openDialog(point.model);
  });
  listen(input, 'input', budget);
  listen(match, 'click', event => { if (best && event.target.closest('button')) openDialog(best.model); });
  listen($('frontier-steps'), 'click', event => {
    const button = event.target.closest('button');
    if (button) openDialog(steps[button.dataset.step].model);
  });
  const observer = new ResizeObserver(draw);
  observer.observe(plot);
  signal.addEventListener('abort', () => observer.disconnect(), {once:true});

  return function show(rows, metric, unit, currency, rate, scoreType) {
    scoreUnit = scoreType;
    key = metric;
    symbol = currency;
    points = rows.map(model => ({model, cost:model.quote.usd * rate, score:model.scores[key]}));
    plot.classList.toggle('dense',points.length > 55);
    steps = budgetFrontier(points);
    $('frontier-y').textContent = unit + ' ↑';
    $('frontier-key').textContent = t(`${steps.length} 个最优价位`, `${steps.length} frontier ${steps.length === 1 ? 'price' : 'prices'}`);
    $('frontier-x').textContent = t(`折算价（${symbol} / 百万 Token，对数刻度）→`, `Blended cost (${symbol} / 1M tokens, log scale) →`);
    $('frontier-symbol').textContent = symbol;
    input.placeholder = t('不限','No limit');
    $('frontier-steps').innerHTML = steps.map((p,i) =>
      `<li><button data-step="${i}" aria-haspopup="dialog">${logo(p.model)}<span>${esc(p.model.name)}</span>
        <b>${format(p.score, key)}</b><span>${money(p.cost)}</span>${catalogNav.icon('chevron')}</button></li>`).join('');
    draw();
  };
}
