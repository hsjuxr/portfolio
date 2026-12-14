const home = document.querySelector('#home');
const projects = document.querySelector('#projects');
const study = document.querySelector('#study');
const resume = document.querySelector('#resume');
const nav = document.querySelector('#nav');
const menu = document.querySelector('.menu');
const navLinks = Array.from(nav.querySelectorAll('a'));
const sections = navLinks.map(link => document.querySelector(link.hash));
const cards = document.querySelector('#work .case-grid');
const mapPreview = study.querySelector('.map-preview');
const mapViewer = document.querySelector('.map-viewer');
const mapScroll = mapViewer.querySelector('.map-scroll');
const mapImage = mapScroll.querySelector('img');
const mapZoom = mapViewer.querySelector('.map-zoom');
const homeTitle = document.title;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const caseList = projects.querySelector('#case-list');
const clearFilters = projects.querySelector('#reset-filters');
const toggleFilters = projects.querySelector('#toggle-filters');
const share = projects.querySelector('.copy-link');
const shareUrl = projects.querySelector('.share-url');

function element(name, className, text) {
  const node = document.createElement(name);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

function industryIcon(path) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('viewBox', '0 0 24 24');
  const line = document.createElementNS(svg.namespaceURI, 'path');
  line.setAttribute('d', path);
  svg.append(line);
  return svg;
}

function caseRow(item) {
  const card = item.detail && cards.querySelector('a[href="#' + item.detail + '"]');
  const row = element(card ? 'a' : 'details', 'project-row');
  const head = card ? row : element('summary', '');
  const label = element('span', 'project-label');
  label.append(
    element('strong', '', card ? card.querySelector('h3').textContent : item.title),
    element('span', 'project-question', card ? caseStudies[item.detail].question : item.question)
  );
  head.append(label, element('small', '', item.types.map(key => researchTypes[key]).join(' · ')));
  if (card) {
    row.href = card.hash;
    head.append(card.querySelector('.icon').cloneNode(true));
  } else {
    const toggle = element('span', 'toggle');
    toggle.setAttribute('aria-hidden', 'true');
    head.append(toggle);
    row.append(head, element('p', 'project-method', item.method), element('p', '', item.text));
  }
  return row;
}

function makeFilters(key, labels) {
  const group = projects.querySelector('[data-key="' + key + '"]');
  for (const [value, name] of Object.entries({'': '全部', ...labels})) {
    const button = element('button', '', name);
    button.type = 'button';
    button.value = value;
    button.addEventListener('click', () => changeFilters(key, value));
    group.append(button);
  }
}

const sectorNames = {};
for (const [key, sector] of Object.entries(industries)) {
  sectorNames[key] = sector.name;
  const link = element('a', 'industry-link');
  link.href = '#projects?industry=' + key;
  link.append(industryIcon(sector.icon), element('span', '', sector.name));
  home.querySelector('.industry-links').append(link);

  const group = element('section', 'industry-group');
  group.id = 'sector-' + key;
  const intro = element('div', 'industry-intro');
  const title = element('h2', '');
  title.append(industryIcon(sector.icon), element('span', '', sector.name));
  intro.append(title, element('p', '', sector.focus));
  const rows = element('div', 'industry-items');
  rows.append(...sector.items.map(caseRow));
  group.append(intro, rows);
  caseList.append(group);
}
makeFilters('industry', sectorNames);
makeFilters('topic', researchTypes);

function selectedFilters() {
  const params = new URLSearchParams(location.hash.split('?')[1]);
  const sector = params.get('industry');
  const industry = Object.hasOwn(industries, sector) ? sector : '';
  const topic = params.get('topic');
  const available = value => !industry || industries[industry].items.some(item => item.types.includes(value));
  return {industry, topic: Object.hasOwn(researchTypes, topic) && available(topic) ? topic : '', available};
}

function setFilterPanel(expanded) {
  toggleFilters.setAttribute('aria-expanded', expanded);
  toggleFilters.textContent = expanded ? '收起筛选' : '更换筛选';
  projects.classList.toggle('filters-collapsed', !expanded);
}

toggleFilters.addEventListener('click', () => setFilterPanel(toggleFilters.getAttribute('aria-expanded') !== 'true'));

function renderCatalog(entering = false) {
  const filters = selectedFilters();
  const {industry, topic, available} = filters;
  for (const group of projects.querySelectorAll('.filters')) {
    for (const button of group.children) {
      button.setAttribute('aria-pressed', button.value === filters[group.dataset.key]);
      button.disabled = group.dataset.key === 'topic' && !!button.value && !available(button.value);
    }
  }
  let count = 0;
  let sectorCount = 0;
  for (const [key, sector] of Object.entries(industries)) {
    const group = document.getElementById('sector-' + key);
    group.querySelector('h2 span').textContent = industry ? '研究重点' : sector.name;
    const rows = group.querySelectorAll('.project-row');
    let matches = 0;
    sector.items.forEach((item, i) => {
      const match = (!industry || industry === key) && (!topic || item.types.includes(topic));
      rows[i].hidden = !match;
      if (rows[i].matches('details')) rows[i].open = !!industry && match && !matches;
      if (match) matches++;
    });
    group.hidden = !matches;
    if (matches) sectorCount++;
    count += matches;
  }
  const labels = [sectorNames[industry], researchTypes[topic]].filter(Boolean);
  const summary = industry ? researchTypes[topic] : sectorCount + ' 个行业方向';
  projects.querySelector('#result-count').textContent = (summary ? summary + ' · ' : '') + count + ' 个案例';
  projects.querySelector('h1').textContent = sectorNames[industry] || researchTypes[topic] || '全部案例';
  projects.classList.toggle('one-industry', !!industry);
  if (entering || !labels.length) setFilterPanel(!labels.length);
  clearFilters.hidden = !labels.length;
  shareUrl.hidden = true;
  share.querySelector('span').textContent = '复制网页链接';
  document.title = [...labels, '全部案例', homeTitle].join(' · ');
}

function changeFilters(key, value) {
  const filters = selectedFilters();
  if (!key) filters.industry = filters.topic = '';
  else filters[key] = value;
  const {industry, topic} = filters;
  const params = new URLSearchParams();
  if (industry) params.set('industry', industry);
  if (topic && (!industry || industries[industry].items.some(item => item.types.includes(topic)))) {
    params.set('topic', topic);
  }
  history.replaceState(history.state, '', '#projects' + (params.size ? '?' + params : ''));
  renderCatalog();
}

clearFilters.addEventListener('click', () => changeFilters());
share.addEventListener('click', async () => {
  const url = 'https://hsjuxr.github.io/portfolio/' + location.hash;
  try {
    await navigator.clipboard.writeText(url);
    share.querySelector('span').textContent = '链接已复制';
  } catch {
    shareUrl.value = url;
    shareUrl.hidden = false;
    shareUrl.select();
  }
});

function surveyFigure(chart) {
  const figure = document.createElement('figure');
  figure.className = 'survey';
  const caption = document.createElement('figcaption');
  caption.textContent = chart.title;
  const rows = document.createElement('dl');
  const largest = Math.max(...chart.values.map(([, value]) => value));
  for (const [reason, value] of chart.values) {
    const row = document.createElement('div');
    const label = document.createElement('dt');
    label.textContent = reason;
    const result = document.createElement('dd');
    result.style.setProperty('--width', (value / largest) * 100 + '%');
    result.textContent = value + '%';
    row.append(label, result);
    rows.append(row);
  }
  const note = document.createElement('p');
  note.textContent = chart.note;
  figure.append(caption, rows, note);
  return figure;
}

function showMapAtFullSize(fullSize) {
  mapScroll.classList.toggle('zoomed', fullSize);
  mapZoom.textContent = fullSize ? '查看全图' : '查看原图';
  mapScroll.scrollTo(0, 0);
}

mapPreview.addEventListener('click', () => {
  mapImage.src = mapPreview.querySelector('img').src;
  mapViewer.showModal();
  showMapAtFullSize(mapScroll.clientWidth < 730);
});
mapZoom.addEventListener('click', () => showMapAtFullSize(!mapScroll.classList.contains('zoomed')));
mapImage.addEventListener('click', event => {
  const zoomIn = !mapScroll.classList.contains('zoomed');
  const x = event.offsetX / mapImage.clientWidth;
  const y = event.offsetY / mapImage.clientHeight;
  showMapAtFullSize(zoomIn);
  if (zoomIn) {
    mapScroll.scrollTo(x * mapImage.clientWidth - mapScroll.clientWidth / 2,
                       y * mapImage.clientHeight - mapScroll.clientHeight / 2);
  }
});
mapViewer.querySelector('.map-close').addEventListener('click', () => mapViewer.close());
mapViewer.addEventListener('click', event => {
  if (event.target === mapViewer) mapViewer.close();
});

function renderStudy(id, source) {
  const entry = caseStudies[id];
  const card = cards.querySelector(`a[href="#${id}"]`);
  const next = card.nextElementSibling || cards.firstElementChild;
  const back = study.querySelector('.back');
  const fromProjects = source?.startsWith('#projects');
  back.href = fromProjects ? source : '#work';
  back.querySelector('span').textContent = fromProjects ? '返回全部案例' : '返回精选案例';

  study.querySelector('h1').textContent = card.querySelector('h3').textContent;
  study.querySelector('.meta').textContent = card.querySelector('.cover span').textContent + '  ·  ' + entry.date;
  const cover = study.querySelector('.study-cover');
  cover.hidden = id === 'journey';
  mapPreview.hidden = id !== 'journey';
  if (!cover.hidden) cover.src = card.querySelector('img').src;
  for (const field of ['question', 'context', 'approach', 'outcome', 'reflection']) {
    study.querySelector('.' + field).textContent = entry[field];
  }
  const diagram = study.querySelector('.diagram');
  diagram.setAttribute('aria-label', entry.diagram.label);
  diagram.replaceChildren();
  for (const [label, note] of entry.diagram.items) {
    const item = document.createElement('li');
    const heading = document.createElement('strong');
    heading.textContent = label;
    item.append(heading, note);
    diagram.append(item);
  }
  study.querySelector('.steps-title').textContent = entry.stepsTitle;
  study.querySelector('.outcome-title').textContent = entry.outcomeTitle || '研究产出';
  const steps = study.querySelector('.steps');
  steps.replaceChildren();
  for (const step of entry.steps) {
    const title = document.createElement('h3');
    title.textContent = step.title;
    const text = document.createElement('p');
    text.textContent = step.text;
    steps.append(title, text);
    if (step.chart) steps.append(surveyFigure(step.chart));
  }
  const nextLink = document.querySelector('#next-study');
  nextLink.href = next.hash;
  nextLink.querySelector('span').textContent = '下一篇 · ' + next.querySelector('h3').textContent;
}

function setMenu(open) {
  menu.setAttribute('aria-expanded', open);
  menu.setAttribute('aria-label', open ? '收起导航' : '展开导航');
  nav.classList.toggle('is-open', open);
}

menu.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('is-open')) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});

function markSection(id) {
  for (const link of navLinks) {
    if (link.hash === '#' + id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}

function updateSection() {
  if (home.hidden) return;
  const nearBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  const active = sections.filter(section => section.getBoundingClientRect().top <= window.innerHeight * .32);
  markSection(nearBottom ? 'about' : active.at(-1)?.id || 'home');
}

function navigate(restore = false) {
  if (mapViewer.open) mapViewer.close();
  const id = location.hash.slice(1).split('?')[0];
  const onHome = !home.hidden;
  let page = home;
  if (id === 'projects') page = projects;
  if (id === 'resume') page = resume;
  if (Object.hasOwn(caseStudies, id)) {
    page = study;
    renderStudy(id, history.state?.source);
  }
  for (const view of [home, projects, study, resume]) view.hidden = view !== page;
  document.title = page === home ? homeTitle : page.querySelector('h1').textContent + ' · ' + homeTitle;
  if (page === projects) renderCatalog(true);
  const destination = page === home ? sections.find(section => section.id === id) || home : page;
  const smooth = onHome && page === home && !restore && !reducedMotion.matches;
  if (id) {
    destination.tabIndex = -1;
    destination.focus({preventScroll: true});
  }
  const offset = document.querySelector('.site-header').offsetHeight + 26;
  const target = destination === page ? 0 : destination.getBoundingClientRect().top + window.scrollY - offset;
  const top = restore ? history.state?.scrollY ?? target : target;
  window.scrollTo({top, behavior: smooth ? 'smooth' : 'instant'});
  if (page === home) updateSection();
  else markSection(page === resume ? 'about' : 'work');
}

history.scrollRestoration = 'manual';
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.button !== 0 ||
      event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (link.hash !== location.hash) {
    const source = projects.hidden ? history.state?.source : location.hash;
    history.replaceState({...history.state, scrollY: window.scrollY}, '');
    history.pushState({source: home.hidden ? source : 'home'}, '', link.hash);
  }
  navigate();
});
window.addEventListener('popstate', () => navigate(true));
window.addEventListener('scroll', updateSection, {passive: true});
document.querySelector('#print').addEventListener('click', () => window.print());
document.querySelector('#top').addEventListener('click', () => {
  window.scrollTo({top: 0, behavior: reducedMotion.matches ? 'instant' : 'smooth'});
});
navigate(true);
