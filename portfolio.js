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

projects.querySelector('#all-cards').replaceWith(cards.cloneNode(true));
projects.querySelector('.filters').addEventListener('click', event => {
  const selected = event.target.closest('button');
  if (!selected) return;
  const filter = selected.dataset.filter;
  for (const button of projects.querySelectorAll('[data-filter]')) {
    button.setAttribute('aria-pressed', button === selected);
  }
  for (const item of projects.querySelectorAll('[data-topic]')) {
    item.hidden = filter !== 'all' && item.dataset.topic !== filter;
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
  const fromProjects = source === 'projects';
  back.href = fromProjects ? '#projects' : '#work';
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
  const id = location.hash.slice(1);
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
    const source = projects.hidden ? history.state?.source : 'projects';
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
