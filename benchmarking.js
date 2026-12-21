// 全榜和单模型的权重都按任务类别分配。同类评测平分一份权重。
function benchmarkShares(parts) {
  const counts = new Map();
  for (const test of parts) counts.set(test.family, (counts.get(test.family) || 0) + 1);
  return parts.map(test => 1 / counts.size / counts.get(test.family));
}

// 在完整快照上标定一次。搜索、分榜、价格及预算查询都复用同一批成绩。
function scoreBenchmarks(board) {
  const {tests, domains, anchors, extra} = board.benchmarking;
  const models = [...board.models, ...extra];
  const byId = new Map(models.map(m => [m.id, m]));
  const mean = values => values.reduce((a,b) => a+b, 0) / values.length;
  const raw = (m, test) => test.source === 'live' ? m.scores?.[test.id] : test.values[m.id];
  const suites = domains.map(domain => {
    const parts = domain.tests.map(id => {
      const test = {id, ...tests[id]};
      const sample = anchors.map(mid => raw(byId.get(mid), test)).filter(Number.isFinite);
      const center = mean(sample);
      const spread = Math.sqrt(mean(sample.map(n => (n-center)**2)));
      if (sample.length < 10 || !(spread > 0)) throw Error('Invalid reference scores for ' + id);
      return {...test, center, spread, sample:sample.length,
        count:models.filter(m => Number.isFinite(raw(m,test))).length};
    });
    return {...domain, parts, columns:[...new Set(parts.map(test => test.family))]};
  });
  const scored = models.map(m => {
    const scores = {}, groups = {}, details = {};
    let sum = 0, weight = 0, count = 0, qualifying = 0;
    const sources = new Set();
    for (const suite of suites) {
      const results = suite.parts.map(test => {
        const value = raw(m, test);
        if (!Number.isFinite(value)) return null;
        const normalized = Math.max(0, Math.min(100, 50 + 15*(value-test.center)/test.spread));
        return {test, value, normalized, share:0};
      });
      const measured = results.filter(Boolean);
      const providers = new Set(measured.map(r => r.test.source));
      details[suite.id] = suite.columns.map(key => {
        const values = measured.filter(r => r.test.family === key).map(r => r.normalized);
        return values.length ? mean(values) : null;
      });
      const values = details[suite.id].filter(Number.isFinite);
      // 两个盲选榜都由 Arena 发布，不能用盲选补足综合榜要求的两个独立领域。
      const votes = suite.id === 'arena';
      const eligible = votes ? values.length > 0 : providers.size >= 2 && values.length >= 2;
      const score = eligible ? mean(values) : null;
      groups[suite.id] = {score, results, sources:providers.size, count:measured.length};
      scores[suite.id] = eligible ? Number(score.toFixed(2)) : null;
      if (!eligible) continue;
      const shares = benchmarkShares(measured.map(r => r.test));
      measured.forEach((r,i) => {
        r.share = shares[i];
        sources.add(r.test.source);
      });
      if (!votes) qualifying++;
      count += measured.length;
      weight += suite.weight;
      sum += suite.weight * score;
    }
    scores.overall = qualifying >= 2 ? Number((sum/weight).toFixed(2)) : null;
    return {...m, scores, details, groups, weight, count, sourceCount:sources.size, ranks:{}};
  });
  return {suites, models:scored};
}

// 单一来源只展示本站已匹配的实测值，不混合不同项目的量纲或套用综合榜门槛。
function sourceBenchmarks(board, source) {
  const {tests, domains, extra} = board.benchmarking;
  const suites = domains.flatMap(d => d.tests).filter(id => tests[id].source === source).map(id => {
    const test = tests[id];
    const values = Object.values(test.values);
    return {...test, id, count:values.length, maximum:Math.max(...values), versionKey:test.versionKey || source};
  });
  const models = [];
  for (const m of [...board.models, ...extra]) {
    const scores = Object.fromEntries(suites.map(s => [s.id, s.values[m.id] ?? null]));
    const count = Object.values(scores).filter(Number.isFinite).length;
    if (count) models.push({...m, scores, count, ranks:{}});
  }
  return {suites, models};
}

if (typeof module !== 'undefined') {
  module.exports = scoreBenchmarks;
  module.exports.sourceBenchmarks = sourceBenchmarks;
}

// 来源、换算参数和模型明细均取自计分使用的同一份快照。
function benchmarkGuide({board, suites, t, esc, link, label, descriptions}) {
  const {anchors, checked, tests, providers, extra} = board.benchmarking;
  const titles = {
    terminal:['终端','Shell'], coding:['修复','Fixes'], long_agentic:['长程','Agent'], program:['重建','Rebuild'],
    mirror:['迁移','Port'], vibe:['应用','Apps'], frontiercode:['仓库','Repo'], proximal:['工程','SWE'], tap:['游戏','Game'],
    math:['数学','Math'], logic:['逻辑','Logic'], oc_abstract:['抽象','Abstr.'], critpt:['物理','Phys.'],
    chess:['象棋','Chess'], game:['规则','Rules'], mystery:['机制','Laws'], terminal_science:['科研','Lab'], bio:['生物','Bio'],
    gdp:['职业','Work'], briefcase:['项目','Project'], automation:['流程','Tasks'], finance:['金融','Funds'],
    harvey:['文书','Docs'], data_analysis:['数据','Data'], legal:['法律','Law'], tax:['税务','Tax'], excel:['表格','Excel'],
    omniscience:['博识','Facts'], simpleqa:['问答','QA'], oc_knowledge:['常识','General'], connections:['词组','Words'],
    bull:['纠错','Errors'], mlcr:['长文','MLCR'], text:['文本','Text'], webdev:['网页','Web']
  };
  const notes = {
    program:['根据可执行程序的行为重建软件，核对测试结果。','Reimplement software to match a binary’s behavior on hidden tests.'],
    mirror:['用另一种语言重写程序，验证功能是否一致。','Recreate software in another language and verify its behavior.'],
    frontiercode:['对开源仓库提交修改，评估补丁能否合并。','Assess whether changes to open-source repositories are ready to merge.'],
    proximal:['完成长程工程任务，取 Proximus 下五次运行的平均成绩。','Long-running engineering tasks averaged over five runs with Proximus.'],
    tap:['在游戏引擎中验证 Lua 功能，取 L2 通过率。','Game engine checks on Lua features, using the L2 pass rate.'],
    logic:['中文逻辑月榜采用实测中位分，排除估计结果。','Monthly Chinese logic puzzles. Uses the measured median and excludes estimates.'],
    oc_reason:['考查逻辑、数量、空间和批判性推理。','Logical, quantitative, spatial and critical reasoning.'],
    oc_abstract:['考查信息筛选、理解和抽象归纳。','Identify relevant information and infer abstract concepts.'],
    critpt:['评估研究级物理难题的解答。','Solve the hard subset of research-level physics problems.'],
    mystery:['根据观察结果推断隐藏的机制。','Infer hidden mechanisms from observations.'],
    terminal_science:['评估在终端完成科学计算和数据分析的表现。','Scientific computing and analysis in a terminal environment.'],
    bio:['评估对生物学数据的解读。','Interpretation of biological data.'],
    gdp:['比较不同职业任务的交付质量，取公开等级分。','Published ratings for professional deliverables across occupations.'],
    briefcase:['评估长程知识工作的最终成果，取公开等级分。','Published ratings for deliverables from extended knowledge work.'],
    automation:['按业务目标和规则检查办公软件中的操作。','Check goal completion and rule adherence in office applications.'],
    harvey:['根据法律资料撰写和整理专业文件。','Prepare professional documents based on legal material.'],
    omniscience:['事实问答中答错会扣分，保留原榜负分。','Factual questions penalize incorrect answers. Negative scores are preserved.'],
    oc_knowledge:['考查自然科学、人文社科和生活知识。','Knowledge of science, humanities and everyday life.'],
    bull:['检查能否指出问题中的错误前提，取明确识别的比例。','Share of responses that clearly flag a false premise.'],
    mlcr:['依据长篇医疗记录回答问题，核对答案与原文的一致性。','Answer questions grounded in long medical records.'],
    text:['真人匿名对比文本回答，取总榜等级分。','Overall rating from anonymous comparisons of text responses.'],
    webdev:['真人匿名对比生成的网页，取总榜等级分。','Overall rating from anonymous comparisons of generated websites.'],
    terminal:['在终端完成软件和系统任务，用自动化测试验证结果。','Complete terminal tasks checked by automated tests.'],
    vibe:['根据需求搭建应用，按功能验收。','Build web apps from a brief and pass functional checks.'],
    math:['解答研究级数学问题，使用第 1 至 3 层题集。','Solve research-level mathematics problems in tiers 1–3.'],
    chess:['在给定棋局中选出最佳走法。','Find the best move in a chess position.'],
    game:['推断陌生游戏的规则，选择下一步。','Infer the rules of an unfamiliar game and choose a move.'],
    finance:['从财务文件获取数据并完成分析。','Extract and analyze data from financial filings.'],
    legal:['检索美国法律材料并撰写有引用的答复。','Research US law and support answers with citations.'],
    tax:['研究美国税务问题并用法规支持判断。','Investigate US tax questions using authoritative sources.'],
    excel:['在电子表格中建立财务模型，检查公式和结果。','Build financial spreadsheets with working formulas.'],
    simpleqa:['回答有明确答案的简短事实问题。','Answer brief, verifiable factual questions.'],
    connections:['在干扰词中辨认关联词组，按每题正确组数的比例平方给分。','Group related words among decoys. Credit is the squared fraction of correct groups.']
  };
  const total = Object.keys(tests).length;
  const note = test => t(...(descriptions[test.id] || notes[test.id] || notes[test.family]));
  const short = id => t(...titles[id]);
  const columnTitle = (suite, i) => esc(suite.parts.filter(p => p.family === suite.columns[i])
    .map(p => providers[p.source][0] + ' · ' + p.name).join(' / '));
  const provider = test => providers[test.source][0];
  const pct = n => Number(n.toFixed(2)) + '%';
  const raw = (n, test) => Number(n.toFixed(4)) + (test.unit === '%' ? '%'
    : test.unit === 'rating' ? t(' 等级分',' rating') : t(' 分',' pts'));
  function links(ids = Object.keys(providers), counts = false) {
    return '<div class="rank-links">' + ids.map(id => {
      const [name,url] = providers[id];
      const n = Object.values(tests).filter(test => test.source === id).length;
      return link(url, esc(name) + (counts ? ` <small>· ${n}${t(' 项',n === 1 ? ' test' : ' tests')}</small>` : ''));
    }).join('') + '</div>';
  }
  const weights = () => suites.map(s => label(s.id) + ' ' + s.weight + '%').join(' · ');

  function description(suite) {
    if (!suite) return weights() + t('。点击模型查看原始分和实际权重。',' · Select a model for raw results and weights.');
    const n = new Set(suite.parts.map(provider)).size;
    return t(`${n} 个来源 · ${suite.parts.length} 项评测。按 ${suite.columns.length} 类任务展示折算分，已测类别等权平均。`,
      `${n} ${n === 1 ? 'source' : 'sources'} · ${suite.parts.length} tests across ${suite.columns.length} equally weighted task groups. Columns show scaled group scores.`);
  }

  function meta(models) {
    const ranked = models.filter(m => m.ranks.overall).length;
    return `<b>${t('多源综合评分','Composite scores')}</b>
      <span>${t(`${Object.keys(providers).length} 个来源`, `${Object.keys(providers).length} sources`)}</span>
      <span>${t(`${total} 项评测`, `${total} benchmarks`)}</span>
      <span>${t(`综合榜 ${ranked} 款`, `${ranked} ranked overall`)}</span>
      <span>${t('核对于 ','Checked ')}${checked}</span>`;
  }

  function coverage(m, suite) {
    const n = m.ranks[suite?.id || 'overall'] ? (suite ? m.groups[suite.id].count : m.count) : 0;
    const all = suite ? suite.parts.length : total;
    return `<td class="rank-coverage"><b>${n}</b> / ${all}</td>`;
  }
  function sourceCount(m, suite) {
    const count = suite ? m.groups[suite.id].sources : m.sourceCount;
    if (!m.ranks[suite?.id || 'overall']) return ' · ' + t('覆盖不足','Low coverage');
    return ' · ' + t(`${count} 个来源`, `${count} ${count === 1 ? 'source' : 'sources'}`);
  }

  function method() {
    return `<p>${t('本站用第三方公布的单项成绩计算相对分。参照组在每项测试中的平均原始成绩对应 50 分，原始成绩每高一个标准差加 15 分。','This catalog converts independent test results to relative scores. Each test’s reference mean maps to 50, with 15 points per standard deviation.')}</p>
      ${links(Object.keys(providers), true)}
      <h3>${t('计分项目和权重','Tests and weights')}</h3>
      <p>${t('每个领域按任务类别等权平均。同类评测先取折算分均值，例如三份终端评测合计只算一类。每项评测只属于一个领域。','Each domain gives equal weight to measured task groups. Tests in the same group share its weight, including the three terminal evaluations. Each test belongs to one domain.')}</p>
      <p class="bench-credit">${t('全部项目都有成绩时，各来源占综合分的比例','Source weights for models with full coverage')}</p>
      ${contributions()}
      ${suites.map(s => `<details class="bench-domain"><summary><strong>${label(s.id)}</strong>
        <span>${t(`${s.parts.length} 项`, `${s.parts.length} tests`)}</span><b>${s.weight}%</b></summary>
        ${s.parts.map(test => `<section class="bench-test">
          ${link(test.url,esc(test.name))}<small>${provider(test)} · ${short(test.family)} · ${test.count}${t(' 款模型',' models')} · ${test.date || checked}</small>
          <p>${note(test)}</p>
          <small>${t('参照样本 ','Reference sample ')}${test.sample} · ${t('均值 ','Mean ')}${raw(test.center,test)} · ${t('标准差 ','SD ')}${test.spread.toFixed(4)}${test.file ? ' · ' + esc(test.file) : ''}</small>
        </section>`).join('')}</details>`).join('')}
      <h3>${t('参照组与缺测','Reference group and coverage')}</h3>
      <p>${t(`参照组含 ${anchors.length} 款模型，每款至少有两个来源、四类任务的成绩。每项用组内有实测值的模型计算均值和总体标准差。折算分限制在 0 到 100 之间。筛选和价格不影响评分。`,
      `The ${anchors.length} reference models each cover at least two sources and four task groups. Each test uses the mean and population standard deviation of its measured reference models. Scaled scores are bounded to 0–100. Prices and filters do not affect ranks.`)}</p>
      <p>${thresholds()}</p>
      <p>${t('缺测不补零，按合格领域的权重比例计算综合分。计算时保留完整精度，最终得分保留两位小数，同分并列。模型覆盖不同，建议同时比较共同领域。','Missing results are omitted and available domain weights are rescaled proportionally. Calculations use unrounded values. Scores tied at two decimals share a rank. Compare shared domains when coverage differs.')}</p>
      <details class="bench-anchors"><summary>${t('查看参照组','Reference models')} (${anchors.length})</summary>
        <p>${[...board.models,...extra].filter(m => anchors.includes(m.id)).map(m => esc(m.name)).join(' · ')}</p></details>
      <h3>${t('原始数据','Original data')}</h3>
      <p>${t('来源配置可能不同，按预先核对的版本和档位匹配，不按得分挑选。日期为各榜版本或更新日，未提供时列本站采集日。本站参考 AIHOT 的来源和领域权重，独立计算成绩。','Runs may differ in configuration. We preselect model versions and settings independently of scores. Dates are releases or updates, falling back to the retrieval date. We use AIHOT’s source list and domain weights with our own scoring method.')}</p>
      <div class="rank-links">${link('https://aihot.news/leaderboard/sources',t('AIHOT 来源清单','AIHOT sources'))}${link('https://aihot.news/leaderboard/rules',t('领域权重参考','Domain weight reference'))}${link(board.source+'table.csv','LiveBench CSV')}${link('https://epoch.ai/data/benchmark_data.zip','Epoch AI ZIP')}</div>
      <p class="bench-credit">${link(providers.arena[1],'LMArena Leaderboard Dataset')} · ${link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')} · ${t('总榜等级分经标准化','Overall ratings standardized')}.</p>
      <p class="bench-credit">Epoch AI, ${link('https://epoch.ai/benchmarks','Capabilities & benchmarking')} · ${link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')} · ${t('均分转为百分制并标准化','Means converted to percentages and standardized')}.</p>`;
  }

  function thresholds() {
    return t('编程、科研推理、专业办公和知识问答各需至少两个来源、两类任务。满足其中至少两个领域才能进入综合榜。真人盲选有一项实测即可计分，但不计入上述门槛。',
      'Coding, science, office and knowledge each require two sources and two task groups. At least two of those domains are needed for an overall score. One Arena result qualifies for the Arena score. Arena does not count toward this threshold.');
  }

  function contributions(m, suite) {
    const shares = new Map();
    for (const s of suite ? [suite] : suites) {
      const group = m?.groups[s.id];
      if (m && group.score == null) continue;
      const weight = suite ? 100 : 100 * s.weight / (m?.weight ?? 100);
      const full = benchmarkShares(s.parts);
      s.parts.forEach((test,i) => {
        const share = group ? group.results[i]?.share : full[i];
        if (share) shares.set(test.source, (shares.get(test.source) || 0) + weight*share);
      });
    }
    return `<div class="bench-mix"><div aria-hidden="true">${Array.from(shares, ([id,w]) =>
      `<i data-source="${id}" style="flex:${w}"></i>`).join('')}</div>
      ${Array.from(shares, ([id,w]) => `<span data-source="${id}">${providers[id][0]} <b>${pct(w)}</b></span>`).join('')}</div>`;
  }

  function model(m, suite) {
    const key = suite?.id || 'overall';
    const score = m.scores[key];
    const heading = score == null ? t('暂不排名','Unranked') : '#' + m.ranks[key] + ' <b>' + score.toFixed(2) + '</b>';
    const order = suite ? [suite, ...suites.filter(s => s !== suite)] : suites;
    const available = new Set(order.flatMap(s => m.groups[s.id].results.filter(Boolean).map(r => r.test.source)));
    return `<div class="rank-calculation"><div>${label(key)} ${heading}</div>
      <p>${t('合格领域计分项','Tests in eligible domains')} ${m.count} / ${total} · ${t('领域覆盖','Weight covered')} ${m.weight}%</p></div>
      ${score == null ? '' : '<h3>' + label(key) + t(' · 来源占比',' source weights') + '</h3>' + contributions(m,suite)}
      <p class="bench-hint">${score == null ? thresholds() : t('展开查看原始成绩、折算分和各项占综合分的实际权重。','Expand for raw results, normalized scores and effective share of the overall score.')}</p>
      ${order.map(s => {
        const g = m.groups[s.id];
        const share = g.score != null && m.ranks.overall ? s.weight / m.weight : 0;
        return `<details class="bench-domain" ${s === suite ? 'open' : ''}>
          <summary><strong>${label(s.id)}</strong><span>${g.count} / ${s.parts.length}</span>
            <b>${g.score == null ? '—' : g.score.toFixed(2)}</b><span>${pct(100*share)}</span></summary>
          ${g.score == null ? '<p>' + t('未满足计分条件，已有成绩仅供参考。','Insufficient coverage. Results shown for reference.') + '</p>' : ''}
          ${s.parts.map((test,i) => {
            const r = g.results[i];
            const version = test.source === 'live' ? m.id + ' · ' + m.effort : m.versions[test.versionKey || test.source];
            return `<section class="bench-test">
              ${link(test.url,esc(test.name))}
              <small>${provider(test)}${r ? ' · '+esc(version) : ''}</small>
              ${r ? `<div class="bench-values"><span>${t('原始','Raw')} <b>${raw(r.value,test)}</b></span>
                <span>${t('折算','Scaled')} <b>${r.normalized.toFixed(2)}</b></span>
                <span>${t('占总分','Share')} <b>${pct(100*share*(r.share || 0))}</b></span></div>`
              : '<small>' + t('无匹配成绩','No matching result') + '</small>'}
            </section>`;
          }).join('')}</details>`;
      }).join('')}
      <h3>${t('已有成绩来源','Available sources')} · ${checked}</h3>${links([...available])}`;
  }
  function sourceMeta(models) {
    const [name,url] = providers[suites[0].source];
    return `${link(url,esc(name))}<span>${t(`${suites.length} 项评测`,`${suites.length} ${suites.length === 1 ? 'test' : 'tests'}`)}</span>
      <span>${t(`已匹配 ${models.length} 款模型`,`${models.length} matched models`)}</span>
      <span>${t('核对于 ','Checked ')}${checked}</span>`;
  }

  function sourceDetails(active, m) {
    const heading = m
      ? `<div class="rank-calculation"><div>${esc(active.name)} <b>${m.ranks[active.id] ? '#' + m.ranks[active.id] : t('暂不排名','Unranked')}</b></div>
          <p>${t('已测项目','Tests covered')} ${m.count} / ${suites.length}</p></div>`
      : `<p>${t('按当前项目的原始成绩从高到低排名。仅统计本站已匹配的版本，同分并列，缺测不计分。排名按未舍入的数值计算，可能与机构完整榜单不同。各项目独立排名。',
        'Each test ranks matched versions by unrounded raw score, highest first. Ties share a rank. Missing results are excluded. Coverage and ranks may differ from the full source leaderboard.')}</p>`;
    return `${heading}<h3>${esc(provider(active))} · ${t('评测项目','Benchmarks')}</h3>
      ${[active, ...suites.filter(s => s !== active)].map(test => {
        const rank = m?.ranks[test.id];
        return `<section class="bench-test">
          ${link(test.url,esc(test.name))}
          ${m ? (rank ? `<div class="bench-values"><span>#${rank} / ${test.count}</span>
            <b>${raw(m.scores[test.id],test)}</b></div><small>${esc(m.versions[test.versionKey])}</small>`
            : '<small>' + t('无匹配成绩','No matching result') + '</small>') : `<p>${note(test)}</p>
            <small>${t(`已匹配 ${test.count} 款模型`,`${test.count} matched models`)} · ${test.date || checked}${test.file ? ' · ' + esc(test.file) : ''}</small>`}
        </section>`;
      }).join('')}
      ${links([active.source])}`;
  }
  return {short, columnTitle, meta, description, coverage, sourceCount, links, method, model, note, sourceMeta, sourceDetails};
}
