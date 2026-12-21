function mountLeaderboard(scope) {
  'use strict';
  const {signal, listen} = scope;
  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const t = (zh, en) => root.lang === 'zh-CN' ? zh : en;
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const search = $('rank-search'), developer = $('rank-developer');
  const china = $('rank-china'), openWeights = $('rank-open'), currency = $('rank-currency');
  const budget = $('frontier-input');
  const table = document.querySelector('.rank-table');
  const disclosure = $('rank-disclosure'), unranked = $('rank-unranked');
  const toggleUnranked = $('rank-toggle-unranked');
  const compactTable = matchMedia('(max-width: 840px)');
  function syncDisclosureWidth() {
    // 窄屏只保留名次、模型、分数和详情列。
    const header = table.tHead.rows[0];
    if (header) disclosure.querySelector('td').colSpan = compactTable.matches ? 4 : header.cells.length;
  }
  listen(compactTable, 'change', syncDisclosureWidth);
  const plot = $('frontier');
  const dialog = document.querySelector('.rank-dialog');
  const params = new URLSearchParams(location.search);
  const basis = $('rank-basis'), testPicker = $('rank-test');
  let multi, singleSource;
  let view = ['prices','frontier'].includes(params.get('view')) ? params.get('view') : 'scores';
  china.checked = params.get('china') === '1';
  openWeights.checked = params.get('open') === '1';
  currency.value = ['CNY','USD'].includes(params.get('currency')) ? params.get('currency') : t('CNY','USD');
  if (params.has('budget') && Number(params.get('budget')) >= 0 && Number.isFinite(Number(params.get('budget')))) {
    budget.value = params.get('budget');
  }
  let fx;
  const rate = () => currency.value === 'CNY' ? fx.rate : 1;
  const symbol = () => currency.value === 'CNY' ? '¥' : '$';
  const money = n => symbol() + n.toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:n < 1 ? 4 : 2});
  const price = usd => money(usd * rate());
  const weights = {cr:7, in:2, out:1};
  const prices = Object.keys(weights);
  const priceLabel = () => [t('缓存命中','Cached'), t('普通输入','Input'), t('输出','Output')];
  let catalog, catalogFailed = false;
  const brands = {
    Google:'gemini', OpenAI:'openai', Anthropic:'claude', 'Z.AI':'zai', Alibaba:'qwen',
    'Moonshot AI':'kimi', DeepSeek:'deepseek', xAI:'xai', MiniMax:'minimax', Meta:'meta',
    'Mistral AI':'mistral', NVIDIA:'nvidia', Amazon:'amazon-web-services', Xiaomi:'xiaomi',
    Tencent:'tencent', InclusionAI:'antgroup', ByteDance:'bytedance', StepFun:'stepfun',
    Baidu:'baidu', Inception:'inceptionlabs', Reflection:'reflection', 'Thinking Machines':'thinking-machines'
  };
  const developerIcon = name => `assets/brands/${brands[name] || 'model'}.svg`;
  const labels = {
    overall:['综合','Overall'], long_agentic:['长程任务','Agentic'], coding:['编程','Coding'],
    reasoning:['推理','Reasoning'], research:['研究','Research'], data_analysis:['数据分析','Data'],
    browser:['浏览器','Browser'], design:['设计','Design'], arena:['真人盲选','Arena'], office:['专业办公','Office'], knowledge:['知识问答','Knowledge']
  };
  const label = key => multi && key === 'reasoning' ? t('科研推理','Science') : t(...labels[key]);
  const descriptions = {
    overall:['综合分按 7 项成绩加权平均。长程任务权重为 2，编程和设计各为 1.5，其余各为 1。','Weighted average across seven suites. Agentic counts twice, coding and design count 1.5× each, and all others count once.'],
    long_agentic:['模型在多轮需求变化下维护应用、处理业务或优化程序。评测脚本核对最终数据、运行结果和性能。','Models maintain apps, run operations or optimize software as requirements change. Scripts check final data, behavior and performance.'],
    coding:['模型根据缺陷报告修复真实代码库中的问题，评测方用隐藏测试检查修改结果。','Models fix real issues in a frozen repository from a short bug report. Hidden tests check each patch.'],
    reasoning:['模型不借助工具，回答逻辑、空间和人物认知问题。评测方按标准答案判分。','Models solve logic, spatial and theory-of-mind questions without tools. Each answer is checked against a reference.'],
    research:['模型撰写研究报告。评测方根据每道题的评分细则，检查报告中的论据和结论。','Models write reports on open research questions. Task-specific rubrics assess the evidence and conclusions.'],
    data_analysis:['模型从表格找出连续变化、匹配列或转换格式。评测方将结果与标准答案比对。','Models identify trends, match columns and convert tables. Results are checked against reference answers.'],
    browser:['模型根据截图在浏览器中完成多步操作，按通过任务的比例计分。无法读取截图的模型得 0 分。','Models complete multi-step tasks in web apps using screenshots. The score is the percentage passed. Models unable to read screenshots score zero.'],
    design:['模型制作文档、PDF 和演示稿，评测方检查成品的版面、结构和视觉呈现。','Models produce documents, PDFs and slide decks. Graders check layout, structure and visual presentation.']
  };
  const partsZh = {
    'Finance & Compliance Apps':'财务合规应用', 'Operations & Commerce Apps':'运营与电商',
    'Long-Run Operations':'长期运营', 'Delegated Operations':'委托运营', 'Systems Engineering':'系统工程',
    'Performance Optimisation':'性能优化', 'Theory of mind':'心理推断', 'Zebra puzzles':'斑马谜题',
    Spatial:'空间推理', 'Logic with navigation':'逻辑判断', 'LLM & Model Integration':'模型接入',
    'Agents & Tools':'智能体与工具', 'Product, Data & Infrastructure':'产品、数据与基础设施',
    'Data Aggregation':'数据汇总', 'Sequential Planning':'步骤规划', 'Analysis-Driven Action':'分析与操作',
    'Structural Integrity':'结构完整性', 'Constraint Adherence':'约束遵循', 'Consecutive events':'连续事件',
    'Table join':'表格关联', 'Table reformat':'格式转换', 'Regulatory & Compliance':'监管合规',
    Legal:'法律', 'Tax & Finance':'财税', Strategy:'战略', 'Science & Evidence':'科学证据',
    'Documents (DOCX)':'文档 (DOCX)', 'Presentations (PPT)':'演示稿 (PPT)'
  };
  const partLabel = part => esc(t(partsZh[part.name] || part.name, part.name));
  const shortNames = {
    'Finance & Compliance Apps':'Finance', 'Operations & Commerce Apps':'Commerce',
    'Long-Run Operations':'Long-run ops', 'Delegated Operations':'Delegated ops',
    'Systems Engineering':'Systems', 'Performance Optimisation':'Efficiency',
    'Analysis-Driven Action':'Analysis', 'Structural Integrity':'Structure',
    'Constraint Adherence':'Constraints', 'Data Aggregation':'Aggregation',
    'Sequential Planning':'Planning', 'Regulatory & Compliance':'Regulation'
  };
  const paths = {
    arena:'M4 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0M1 20c0-7 14-7 14 0M16 4a4 4 0 0 1 0 8M17 15q5 1 5 5',
    office:'M3 7h18v13H3zM8 7V4h8v3M3 12h18M10 12v2h4v-2',
    knowledge:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
    overall:'M3 19V9h6v10m0-10V4h6v15m0-7h6v7M2 19h20',
    long_agentic:'M3 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 6h11a3 3 0 0 1 0 6H6a3 3 0 0 0 0 6h14m-4-4 4 4-4 4',
    coding:'m7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18',
    reasoning:'M9 18h6M10 21h4M9 15c0-2-4-3-4-7a7 7 0 0 1 14 0c0 4-4 5-4 7Z',
    research:'M9 3h6M10 3v6l-6 10q-1 2 2 2h12q3 0 2-2L14 9V3M7 14h10',
    data_analysis:'M3 5h18v14H3zM3 10h18M3 14.5h18M9 5v14',
    browser:'M3 4h18v16H3zM3 9h18M6 6.5h.2m2.8 0h.2',
    design:'m3 21 3-11 8-3 3 3-3 8ZM3 21l6-6M12 5l3-3 7 7-3 3zM9 14a1 1 0 1 0 2 0 1 1 0 1 0-2 0',
    out:'M5 19 19 5M7 5h12v12', down:'M12 4v16m-6-6 6 6 6-6', up:'M12 20V4m-6 6 6-6 6 6'
  };
  const icon = key => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[key]}"/></svg>`;
  const link = (url, text) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${text}${icon('out')}</a>`;
  const taskCount = suite => suite.parts.reduce((n, p) => n + p.tasks, 0);
  const tasks = n => t(`${n} 项任务`, `${n} tasks`);
  const modelCount = n => t(`${n} 款模型`, `${n} ${n === 1 ? 'model' : 'models'}`);
  const format = (score, id) => singleSource ? score.toFixed(2) + (suite.unit === '%' ? '%' : '')
    : score.toFixed(multi || id === 'overall' ? 2 : 1);
  const rawLabel = () => suite.unit === 'rating' ? t('等级分','Rating') : t('原始分','Raw score');
  let board, models, suite, suites, totalWeight, selected, guide;
  let catalogIds = new Set();
  let sort = -1, ascending = view === 'prices';
  const current = () => suite?.id || 'overall';
  const source = () => link('https://livebench.ai/#/release/' + board.release, 'LiveBench 2.0');
  const drawFrontier = createFrontier({signal, listen, t, logo, esc, format, money, openDialog});

  function attachPrices() {
    if (!models || !catalog) return;
    const entries = new Map(catalog.models.map(m => [m.p + '/' + m.id, m]));
    for (const m of models) {
      const item = m.priceKey && entries.get(m.priceKey.join('/'));
      if (!item || (item.billing && item.billing.kind !== 'paid') || item.imagePricing ||
          !prices.every(k => Number.isFinite(item[k]) && item[k] >= 0)) continue;
      const usd = prices.reduce((sum, k) => sum + item[k] * weights[k], 0) / 10;
      if (usd > 0) m.quote = {...item, usd:Number(usd.toFixed(10))};
    }
  }

  function prepareScores(requested) {
    multi = basis.value === 'multi';
    singleSource = !multi && basis.value !== 'live';
    unranked.hidden = true;
    document.querySelector('.rankings').classList.toggle('multi-source', multi);
    document.querySelector('.rankings').classList.toggle('single-source', singleSource);
    totalWeight = board.suites.reduce((sum, s) => sum + s.weight, 0);
    if (multi || singleSource) {
      ({suites, models} = singleSource ? sourceBenchmarks(board, basis.value) : scoreBenchmarks(board));
      guide = benchmarkGuide({board, suites, t, esc, link, label, descriptions});
    } else {
      suites = board.suites;
      models = board.models.map(m => {
        const sum = suites.reduce((n, s) => n + Math.round(m.scores[s.id] * 10) * s.weight, 0) / 10;
        const overall = Number((sum / totalWeight).toFixed(2));
        return {...m, sum, scores:{...m.scores, overall}, ranks:{}};
      });
    }
    attachPrices();
    const keys = suites.map(s => s.id);
    if (!singleSource) keys.push('overall');
    for (const key of keys) {
      const ordered = models.map(m => m.scores[key]).filter(Number.isFinite).sort((a, b) => b - a);
      for (const m of models) m.ranks[key] = ordered.indexOf(m.scores[key]) + 1 || null;
    }
    suite = suites.find(s => s.id === requested) || (singleSource ? suites[0] : undefined);
    if (singleSource) {
      testPicker.replaceChildren(...suites.map(s => new Option(s.name, s.id)));
      testPicker.value = suite.id;
    }
    const active = developer.options.length ? developer.value : params.get('developer');
    const names = [...new Set(models.map(m => m.developer))].sort((a, b) => a.localeCompare(b, 'en'));
    developer.replaceChildren(...['', ...names].map(name => {
      const option = new Option(name, name, false, name === active);
      option.dataset.icon = developerIcon(name);
      return option;
    }));
  }

  function prepare(data) {
    board = data;
    fx = board.fx;
    for (const [id,[name]] of Object.entries(board.benchmarking.providers)) {
      if (id === 'live') continue;
      const option = new Option(name,id);
      const ext = ['terminal','tap','logic','bull'].includes(id) ? 'png' : 'svg';
      option.dataset.icon = `assets/benchmarks/${id}.${ext}`;
      basis.add(option);
    }
    const legacy = ['long_agentic','research','data_analysis','browser','design'].includes(params.get('suite'));
    basis.value = params.get('basis') || (legacy ? 'live' : 'multi');
    if (!basis.value) basis.value = 'multi';
    prepareScores(params.get('suite'));
    search.value = params.get('q') || '';
  }

  function renderBoard() {
    const key = current();
    const priced = view !== 'scores';
    const prefix = view === 'frontier' ? t('斩杀线','Frontier') : t('价格','Prices');
    document.title = (priced ? prefix + ' · ' : '') + t('模型评测榜 · 模型图鉴','Model leaderboard · Model Catalog');
    for (const button of $('rank-views').children) button.setAttribute('aria-pressed', button.dataset.rankView === view);
    document.querySelector('.rank-legend').hidden = priced || singleSource;
    $('price-method').hidden = currency.hidden = !priced;
    currency.dropdown.sync();
    table.classList.toggle('rank-prices', view === 'prices');
    table.hidden = view === 'frontier';
    if (singleSource) {
      $('rank-test-link').innerHTML = link(suite.url,suites.length === 1 ? esc(suite.name) : t('原始数据','Source data'));
    }
    for (const button of $('rank-boards').children) button.setAttribute('aria-pressed', button.dataset.suite === key);
    const explanation = view === 'frontier'
      ? t('阶梯线表示各档预算内的最高分。模型落在线下，说明同等预算还能选到得分更高的模型。','The step line shows the best score within each budget. Points below it have higher-scoring alternatives at the same or lower cost.')
      : t('价格按每百万 Token 折算，点击模型可查看报价渠道和用量明细。','Prices are per million tokens. Select a model to inspect the provider and rates.');
    $('rank-description').textContent = priced
      ? explanation + t(' 缓存命中、普通输入、输出按 7∶2∶1 折算。',' The mix is 70% cached input, 20% regular input and 10% output.')
      : singleSource ? guide.note(suite) + t(' 按原始成绩排名，仅含本站已匹配的型号。',' Ranked by raw score among matched models.')
      : multi ? guide.description(suite) : (suite ? tasks(taskCount(suite)) + ' · ' : '') + t(...descriptions[key]);
    const columns = priced ? [singleSource ? rawLabel() : t('得分','Score'), ...priceLabel()] : singleSource ? [] : suite
      ? multi ? suite.columns.map(guide.short) : suite.parts.map(part => t(partLabel(part), shortNames[part.name] || partLabel(part)))
      : suites.map(s => label(s.id));
    function heading(name, i) {
      const dir = ascending ? 'ascending' : 'descending';
      const attr = sort === i ? ` aria-sort="${dir}"` : '';
      const title = !priced && suite && i >= 0 ? ` title="${multi ? guide.columnTitle(suite,i) : partLabel(suite.parts[i])}"` : '';
      return `<th scope="col"${attr}><button data-sort="${i}"${title}>${name}${sort === i ? icon(ascending ? 'up' : 'down') : ''}</button></th>`;
    }
    const primary = priced ? t('折算价','Blended') : singleSource ? rawLabel() : suite ? t('得分','Score') : t('综合分','Overall');
    const extra = priced ? '<th>' + t('报价渠道','Provider') + '</th>'
      : singleSource ? `<th class="rank-version">${t('来源中的型号与配置','Model and configuration at source')}</th>` +
        (suites.length > 1 ? `<th class="rank-measured">${t('已测项目','Tests')}</th>` : '')
      : multi ? '<th class="coverage-head">' + t('计分项','Coverage') + '</th>' : '';
    $('rank-head').innerHTML = `<tr><th scope="col">${t('名次','Rank')}</th><th scope="col">${t('模型','Model')}</th>
      ${heading(primary,-1)}${columns.map(heading).join('')}${extra}
      <th><span class="visually-hidden">${t('明细','Details')}</span></th></tr>`;
    syncDisclosureWidth();
    renderRows();
  }

  function logo(model) {
    return `<img class="brand-icon" width="28" height="28" src="${developerIcon(model.developer)}" alt="">`;
  }
  function rankBadge(rank) {
    if (!rank) return '—';
    if (rank > 3) return String(rank);
    return `<span class="rank-medal place-${rank}"><svg viewBox="0 0 32 36" aria-hidden="true">
      <path fill="currentColor" d="M8 19 4 34l7-3 3 4 3-14M24 19l4 15-7-3-3 4-3-14"/>
      <circle cx="16" cy="14" r="13" fill="currentColor"/><circle cx="16" cy="14" r="10.5" stroke="white" stroke-opacity=".65" fill="none"/>
      </svg><b>${rank}</b></span>`;
  }
  function bar(score) {
    let width = score;
    if (singleSource && suite.unit === 'rating') width = 100 * score / suite.maximum;
    if (singleSource && suite.unit === 'signed') width = (score+100)/2;
    return `<span class="rank-track" aria-hidden="true"><i style="width:${width}%"></i></span>`;
  }
  const fields = m => suite ? m.details[suite.id] : suites.map(s => m.scores[s.id]);
  function setUnrankedExpanded(expanded) {
    const count = unranked.rows.length;
    disclosure.hidden = count === 0;
    unranked.hidden = !expanded || !count;
    toggleUnranked.setAttribute('aria-expanded', String(!unranked.hidden));
    toggleUnranked.querySelector('span').textContent = t(
      `${unranked.hidden ? '展开' : '收起'} ${count} 款暂不排名的模型`,
      `${unranked.hidden ? 'Show' : 'Hide'} ${count} unranked ${count === 1 ? 'model' : 'models'}`
    );
  }
  function renderRows() {
    const key = current();
    const terms = search.value.toLowerCase().trim().split(/[\s-]+/);
    const priced = view !== 'scores';
    const metric = m => priced ? (sort === -1 ? m.quote.usd : sort === 0 ? m.scores[key] : m.quote[prices[sort-1]])
      : sort === -1 ? m.scores[key] : fields(m)[sort];
    const rows = models.filter(m => {
      const haystack = [m.name, m.id, m.developer, m.catalogId].join(' ').toLowerCase();
      return (!china.checked || m.china) && (!openWeights.checked || m.openWeights) &&
        (!developer.value || m.developer === developer.value) && terms.every(word => haystack.includes(word));
    });
    const ranked = rows.filter(m => m.ranks[key]);
    const available = priced ? ranked.filter(m => m.quote) : ranked;
    const filtered = rows.length !== models.length || sort !== -1 || ascending;
    $('rank-count').textContent = priced
      ? t(`${available.length} / ${rows.length} 款模型可比价`, `${available.length} of ${modelCount(rows.length)} comparable`)
      : singleSource ? t(`${ranked.length} 款有本项成绩`, `${ranked.length} with results`) +
        (rows.length > ranked.length ? t(` · ${rows.length-ranked.length} 款缺测`, ` · ${rows.length-ranked.length} untested`) : '')
      : multi ? t(`${ranked.length} 款参与排名 · ${rows.length - ranked.length} 款暂不排名`, `${ranked.length} ranked · ${rows.length - ranked.length} unranked`)
        : filtered ? modelCount(rows.length) + t(' · 保留原名次',' · Original ranks') : '';
    $('rank-empty').hidden = rows.length !== 0;
    plot.hidden = view !== 'frontier' || !available.length;
    $('price-status').hidden = !priced || !rows.length || available.length > 0;
    $('price-status').textContent = catalogFailed ? t('价格目录加载失败，请刷新页面。','Price catalog unavailable. Reload the page.')
      : !ranked.length ? t('当前筛选下没有参与排名的模型。','No ranked models for this selection.')
      : catalog ? t('当前筛选下没有可比的按量报价。','No comparable rates for this selection.') : t('正在读取报价…','Loading prices…');
    $('price-footnote').hidden = !priced || !catalog || !rows.length;
    const missing = priced ? ranked.filter(m => !m.quote).map(m => esc(m.name)) : [];
    $('price-footnote').innerHTML = priced ? [
      currency.value === 'CNY' ? link('https://api.frankfurter.dev/v1/' + fx.date + '?base=USD&symbols=CNY', `1 USD ≈ ${fx.rate} CNY · ${fx.date}`) : '',
      rows.length > ranked.length ? t(`${rows.length-ranked.length} 款因缺少本榜成绩未参与比价。`, `${rows.length-ranked.length} unranked models excluded.`) : '',
      missing.length ? t(`${missing.join('、')} 缺少可比报价，未纳入计算。`, `No comparable rate for ${missing.join(', ')}. Excluded from calculations.`) : ''
    ].filter(Boolean).join(' · ') : '';
    if (view === 'frontier') {
      unranked.replaceChildren();
      setUnrankedExpanded(false);
      const axis = singleSource ? rawLabel() + (suite.unit === '%' ? ' (%)' : '') : t(label(key) + '评分', label(key) + ' score');
      drawFrontier(available, key, axis, symbol(), rate(), singleSource ? suite.unit : 'points');
      return;
    }
    function compare(a, b) {
      const left = metric(a), right = metric(b);
      if ((left == null) !== (right == null)) return left == null ? 1 : -1;
      return (right - left) * (ascending ? -1 : 1) || a.ranks[key] - b.ranks[key] || a.id.localeCompare(b.id);
    }
    function renderRow(m) {
      const score = m.scores[key];
      const cells = priced ? `<td>${format(score,key)}</td>${prices.map(k => '<td>' + price(m.quote[k]) + '</td>').join('')}<td>${esc(m.quote.p)}</td>`
        : singleSource ? `<td class="rank-version">${score == null ? '—' : esc(m.versions[suite.versionKey])}</td>` +
          (suites.length > 1 ? `<td class="rank-coverage"><b>${m.count}</b> / ${suites.length}</td>` : '')
        : fields(m).map((value, i) => {
        if (value == null) return '<td>—</td>';
        const level = 1 + (multi ? [35,45,55,65] : [60,70,80,90]).filter(n => value >= n).length;
        const title = suite ? (multi ? guide.columnTitle(suite,i) : partLabel(suite.parts[i])) : label(suites[i].id);
        return `<td><span class="rank-heat heat-${level}" title="${title} · ${value.toFixed(1)}">${value.toFixed(1)}</span></td>`;
      }).join('');
      const result = score == null ? `<small>${t('暂不排名','Unranked')}</small>` : priced ? price(m.quote.usd) : format(score,key) + bar(score);
      return `<tr data-model="${esc(m.id)}"><td>${rankBadge(m.ranks[key])}</td>
        <th scope="row"><button aria-haspopup="dialog">${logo(m)}<span>${esc(m.name)}<small>${esc(m.developer)}${multi ? guide.sourceCount(m, suite) : ''}</small></span></button></th>
        <td><div class="rank-score">${result}</div></td>
        ${cells}${multi && !priced ? guide.coverage(m, suite) : ''}<td>${catalogNav.icon('chevron')}</td></tr>`;
    }
    $('rank-rows').innerHTML = available.sort(compare).map(renderRow).join('');
    unranked.innerHTML = priced ? '' : rows.filter(m => !m.ranks[key]).sort(compare).map(renderRow).join('');
    setUnrankedExpanded(!unranked.hidden);
  }

  function sources() {
    if (singleSource) return guide.links([basis.value]);
    if (multi) return guide.links();
    return `<div class="rank-links">${source()}
      ${link('https://livebench.ai/#/methodology', t('评测方法','Methodology'))}
      ${link(board.source + 'table.csv', t('原始分数','Scores'))}
      ${link(board.source + 'categories.json', t('权重','Weights'))}
      ${link(board.source + 'breakdown.json', t('子项成绩','Breakdown'))}
      ${link(board.source + 'notes.json', t('版本说明','Release notes'))}</div>`;
  }

  function methodDetails() {
    if (singleSource) return guide.sourceDetails(suite);
    if (multi) return guide.method();
    return `<p>${t('LiveBench 2.0 独立评测模型完成实际任务的表现。本站采用','LiveBench 2.0 independently evaluates models on practical tasks. This board uses the ')}
      ${board.release}${t(' 版的公开成绩，按该版的权重计算综合分。',' release and its published weights.')}</p>
      ${sources()}
      <h3>${t('综合分怎么算','How scoring works')}</h3>
      <p>${t('每项得分乘以对应权重，相加后除以权重总和。本版所有模型都测了 7 项，权重总和为 9。','Multiply each score by its weight and divide the sum by the total weight. Every model has all seven scores in this release, for a total weight of 9.')}</p>
      <p>${t('综合分保留两位小数，分项保留一位。同分并列，后续名次按排在前面的模型数顺延。筛选和按列排序保留当前榜单名次。','Overall scores use two decimals and suite scores use one. Ties share a rank and skip subsequent places. Filtering or sorting preserves the current board’s ranks.')}</p>
      <h3>${t('评测任务与权重','Tasks and weights')}</h3>
      ${board.suites.map(s => `<section class="rank-rule"><strong>${icon(s.id)}${label(s.id)} · ${tasks(taskCount(s))}<b>×${s.weight}</b></strong>
        <p>${t(...descriptions[s.id])}</p></section>`).join('')}
      <h3>${t('如何解读成绩','Interpreting scores')}</h3>
      <p>${t('推理和数据分析对子类等权平均，其他维度按任务汇总。单次运行有波动，重试一次仍无法评定的任务计 0 分。模型使用的推理档位见各自明细。','Reasoning and data analysis weight subcategories equally. Other suites aggregate tasks. Scores come from a single run. Tasks still unmeasurable after one retry score zero. See each model for its effort setting.')}</p>
      <p>${t('本版调整了编程题目和设计评分规则，这两项不宜与旧版直接比较。子项保留原始数值，个别性能优化成绩超过 100。','The coding tasks and design grading changed in this release. Avoid comparing these suites across releases. Raw optimization scores can exceed 100.')}</p>`;
  }

  function pricingDetails() {
    return `<p>${t('每百万 Token 中，假设 70 万命中输入缓存、20 万按普通输入收费、10 万为输出。折算价是三笔费用之和。','One million tokens consist of 700k cache reads, 200k regular inputs and 100k outputs. The blended cost adds these three charges.')}</p>
      <p>${t('价格取自本站模型目录，优先用研发方按量 API。缺少对应的原厂固定版本时，选用指定的 OpenRouter、Hugging Face 或 Vercel AI Gateway 入口。点击模型可核对渠道和原始单价。','Rates come from this catalog. We use a direct API when available or a designated OpenRouter, Hugging Face or Vercel AI Gateway entry for the specific model version. Select a model for the source and rates.')}</p>
      <p>${t('排除缺价和订阅入口，不计缓存写入、长上下文加价、优惠和税费。实际账单取决于用量与渠道。','Missing rates and subscriptions are excluded. Estimates omit cache writes, context surcharges, discounts and tax. Actual charges depend on usage and provider.')}</p>
      <h3>${t('斩杀线怎么算','How the frontier works')}</h3>
      <p>${t('将模型按折算价从低到高排列，得分每创新高，曲线就上升一级。同价取最高分，同分取更低价。计算使用四舍五入前的价格。','Models are compared in order of increasing cost. A step rises only at a new high score. Ties favor lower cost, then higher score. Comparisons use prices before display rounding.')}</p>
      <p>${t('切换分榜、研发方或搜索条件后，曲线根据当前结果重新计算。国产按研发方归属筛选，开放权重只显示已确认开放的版本。','Changing the suite, developer or filters recalculates the curve. Origin follows the developer. The open weights filter only includes confirmed releases.')}</p>
      ${link('https://api.frankfurter.dev/v1/' + fx.date + '?base=USD&symbols=CNY', `Frankfurter · ${fx.date} · 1 USD ≈ ${fx.rate} CNY`)}`;
  }

  function quoteDetails(m) {
    if (view === 'scores' || !m.quote) return '';
    const q = m.quote;
    const query = new URLSearchParams({provider:q.p, model:q.id});
    return `<div class="quote-detail">
      <strong>${t('折算价','Blended')} ${price(q.usd)} / ${t('百万 Token','1M tokens')}</strong>
      <a href="index.html?${esc(query)}">${esc(q.p)} · ${esc(q.id)}${catalogNav.icon('chevron')}</a>
      <ul>${prices.map((k, i) => `<li>${priceLabel()[i]} <b>${price(q[k])} × ${weights[k]*10}%</b></li>`).join('')}</ul>
      ${q.priceNote ? `<p>${esc(t(q.priceNote.zh, q.priceNote.en))}</p>` : ''}
    </div>`;
  }

  function modelDetails(m) {
    const profile = `<div class="rank-profile">${logo(m)}<div>${esc(m.developer)}${multi ? guide.sourceCount(m, suite) : singleSource ? '' : ' · ' + t('推理档位','Effort') + ' ' + esc(m.effort)}
      <code>${esc(m.id)}</code></div><a id="rank-catalog" hidden>${t('查看目录','Catalog')}${catalogNav.icon('chevron')}</a></div>
      ${quoteDetails(m)}`;
    if (multi) return profile + guide.model(m, suite);
    if (singleSource) return profile + guide.sourceDetails(suite,m);
    const groups = board.suites.map(s => {
      const score = m.scores[s.id];
      const items = s.parts.map((part, i) => {
        const result = m.details[s.id][i];
        return `<li><span>${partLabel(part)} <small>· ${tasks(part.tasks)}</small></span>
          <b>${result.toFixed(1)}${result > 100 ? t('（原值）',' (raw)') : ''}</b></li>`;
      });
      return `<details class="rank-suite" ${s.id === suite?.id ? 'open' : ''}>
        <summary>${catalogNav.icon('chevron')}<strong>${label(s.id)}</strong><span>#${m.ranks[s.id]}</span>
          ${bar(score)}<b>${score.toFixed(1)}</b><span>×${s.weight}</span></summary>
        <div><p>${t(...descriptions[s.id])}</p><ul>${items.join('')}</ul></div></details>`;
    });
    return `${profile}
      <div class="rank-calculation"><div>${t('综合榜','Overall')} #${m.ranks.overall}<b>${format(m.scores.overall, 'overall')}</b></div>
      <p>${t('加权总分','Weighted sum')} ${m.sum} ÷ ${t('总权重','total weight')} ${totalWeight}</p></div>
      <h3>${t('分项成绩与权重','Scores and weights')}</h3>
      ${groups.join('')}
      <h3>${t('评测来源','Benchmark sources')} · ${board.release}</h3>${sources()}`;
  }

  function showCatalogLink() {
    const anchor = $('rank-catalog');
    if (anchor && catalogIds.has(selected?.catalogId)) {
      anchor.href = 'index.html?model=' + encodeURIComponent(selected.catalogId);
      anchor.hidden = false;
    }
  }

  function openDialog(model, pricing = false) {
    selected = model;
    $('rank-dialog-title').textContent = model ? model.name : pricing ? t('价格怎么算','Pricing method') : t('评测来源与依据','Sources & scoring');
    $('rank-detail').innerHTML = model ? modelDetails(model) : pricing ? pricingDetails() : methodDetails();
    showCatalogLink();
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  function updateUrl() {
    const url = new URL(location.href);
    for (const [name, value] of Object.entries({suite:suite?.id, developer:developer.value, q:search.value.trim(),
      basis:multi ? '' : basis.value,
      view:view === 'scores' ? '' : view, currency:view === 'scores' ? '' : currency.value,
      budget:view === 'frontier' && budget.valueAsNumber >= 0 ? budget.value : '',
      china:china.checked ? '1' : '', open:openWeights.checked ? '1' : ''})) {
      if (value) url.searchParams.set(name, value);
      else url.searchParams.delete(name);
    }
    history.replaceState(history.state, '', url);
  }

  function filter() {
    if (!models) return;
    unranked.hidden = true;
    renderRows();
    updateUrl();
  }
  listen(search, 'input', filter);
  listen(developer, 'change', filter);
  listen(basis, 'change', () => {
    prepareScores(current());
    sort = -1;
    ascending = view === 'prices';
    language();
    updateUrl();
  });
  listen(testPicker, 'change', () => {
    suite = suites.find(s => s.id === testPicker.value);
    unranked.hidden = true;
    sort = -1;
    ascending = view === 'prices';
    renderBoard();
    updateUrl();
  });
  listen(china, 'change', filter);
  listen(openWeights, 'change', filter);
  listen(budget, 'input', updateUrl);
  listen(currency, 'change', () => {
    if (Number.isFinite(budget.valueAsNumber)) {
      budget.value = Number((budget.valueAsNumber * (rate() === 1 ? 1/fx.rate : fx.rate)).toFixed(8));
    }
    filter();
  });
  listen($('rank-views'), 'click', event => {
    const button = event.target.closest('button');
    if (!button || view === button.dataset.rankView) return;
    view = button.dataset.rankView;
    sort = -1;
    ascending = view === 'prices';
    renderBoard();
    updateUrl();
  });
  listen($('rank-empty').querySelector('button'), 'click', () => {
    search.value = developer.value = '';
    china.checked = openWeights.checked = false;
    developer.dropdown.sync();
    filter();
    search.focus();
  });
  listen($('rank-boards'), 'click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.suite !== current()) unranked.hidden = true;
    suite = suites.find(s => s.id === button.dataset.suite);
    sort = -1;
    ascending = view === 'prices';
    renderBoard();
    updateUrl();
  });
  listen($('rank-head'), 'click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const index = Number(button.dataset.sort);
    ascending = sort === index ? !ascending : view === 'prices' && index !== 0;
    sort = index;
    renderBoard();
    $('rank-head').querySelector(`[data-sort="${sort}"]`).focus({preventScroll:true});
  });
  listen(toggleUnranked, 'click', () => {
    setUnrankedExpanded(unranked.hidden);
    if (!unranked.hidden) unranked.rows[0].scrollIntoView({block:'nearest'});
  });
  listen(table, 'click', event => {
    const row = event.target.closest('tr[data-model]');
    if (!row) return;
    row.querySelector('button').focus({preventScroll:true});
    openDialog(models.find(m => m.id === row.dataset.model));
  });
  listen($('rank-method'), 'click', () => openDialog());
  listen($('price-method'), 'click', () => openDialog(null, true));
  listen($('rank-close'), 'click', () => dialog.close());
  listen(dialog, 'click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  listen(document, 'keydown', event => {
    if (event.key === '/' && !dialog.open && !event.isComposing && !event.metaKey && !event.ctrlKey &&
        !event.altKey && event.target !== search && !$('rank-content').hidden) {
      event.preventDefault();
      search.focus();
    }
  });

  function language() {
    document.title = t('模型评测榜 · 模型图鉴','Model leaderboard · Model Catalog');
    document.querySelector('meta[name=description]').content = t('比较多家独立评测的模型排名、原始成绩、计分依据和价格。','Compare AI models across independent benchmarks, with original results, weights and pricing.');
    catalogNav.sync();
    $('lang-toggle').querySelector('span').textContent = t('中文','EN');
    $('lang-toggle').title = t('切换语言','Switch language');
    $('lang-toggle').removeAttribute('aria-label');
    $('theme-toggle').title = t('切换明暗主题','Toggle color theme');
    $('theme-toggle').setAttribute('aria-label', $('theme-toggle').title);
    $('rank-close').setAttribute('aria-label', t('关闭','Close'));
    if (!board) return;
    const count = board.suites.reduce((n, s) => n + taskCount(s), 0);
    basis.setAttribute('aria-label', t('评测来源','Benchmark source'));
    basis.options[0].textContent = t('多源加权','Multi-source');
    basis.dropdown.sync();
    $('rank-meta').innerHTML = multi ? guide.meta(models) : singleSource ? guide.sourceMeta(models) : `${source()}<span>${board.release}${t(' 版',' release')}</span>
      <span>${modelCount(models.length)}</span><span>${tasks(count)}</span>`;
    $('rank-boards').setAttribute('aria-label', t('选择榜单','Leaderboard category'));
    $('rank-views').setAttribute('aria-label', t('榜单视图','Leaderboard view'));
    currency.setAttribute('aria-label', t('价格货币','Currency'));
    $('rank-boards').hidden = singleSource;
    $('rank-test-picker').hidden = !singleSource;
    testPicker.hidden = !singleSource || suites.length === 1;
    testPicker.setAttribute('aria-label', t('评测项目','Benchmark'));
    testPicker.dropdown.sync();
    $('rank-boards').innerHTML = singleSource ? '' : ['overall', ...suites.map(s => s.id)].map(id =>
      `<button data-suite="${id}">${icon(id)}${label(id)}</button>`).join('');
    search.placeholder = t('搜索模型或研发方','Search models');
    search.setAttribute('aria-label', t('搜索模型或研发方','Search models or developers'));
    developer.setAttribute('aria-label', t('研发方','Developer'));
    developer.options[0].textContent = t('全部研发方','All developers');
    developer.dropdown.sync();
    $('rank-footer').innerHTML = sources();
    renderBoard();
  }
  listen($('lang-toggle'), 'click', () => {
    root.lang = t('en','zh-CN');
    try { localStorage.setItem('pi-lang', root.lang); } catch {}
    language();
    if (catalog) catalogNav.secondary(catalog, signal);
  });
  listen($('theme-toggle'), 'click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('pi-theme', root.dataset.theme); } catch {}
  });

  // 计分不依赖价格目录，目录稍后返回时只刷新需要价格的视图。
  language();
  loadCatalogJSON('data.json').then(data => {
    if (signal.aborted) return;
    catalog = data;
    catalogIds = new Set(data.models.map(m => m.id));
    attachPrices();
    if (models && view !== 'scores') renderRows();
    showCatalogLink();
    catalogNav.secondary(data, signal).catch(() => {});
  }, () => {
    if (signal.aborted) return;
    catalogFailed = true;
    if (models && view !== 'scores') renderRows();
  });

  async function load() {
    $('rank-status').innerHTML = '<span lang="zh-CN">正在读取评测成绩…</span><span lang="en">Loading benchmark scores…</span>';
    try {
      const data = await loadCatalogJSON('leaderboard.json');
      if (signal.aborted) return;
      prepare(data);
      language();
      $('rank-status').hidden = true;
      document.querySelector('.rank-methods').hidden = $('rank-content').hidden = false;
    } catch (error) {
      if (signal.aborted) return;
      console.error(error);
      board = null;
      $('rank-status').innerHTML = '<span lang="zh-CN">评测成绩读取失败。</span><span lang="en">Unable to load scores. </span><button><span lang="zh-CN">重试</span><span lang="en">Retry</span></button>';
      $('rank-status').querySelector('button').onclick = load;
    }
  }
  load();
}
