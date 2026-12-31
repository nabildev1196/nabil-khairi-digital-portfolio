document.getElementById('year').textContent=new Date().getFullYear();
document.getElementById('copy-email').addEventListener('click',async()=>{const status=document.getElementById('copy-status');try{await navigator.clipboard.writeText('nabilhasan100@gmail.com');status.textContent='Copied!';}catch{status.textContent='Please select and copy the email above.';}});

// Pick the section under the reading line, including when two sections
// are visible at the same time.
const sections = Array.from(document.querySelectorAll('main section[id]'));
const links = document.querySelectorAll('nav a, .rail a');
let currentSection;
let pendingFrame = false;

function syncNavigation() {
  pendingFrame = false;
  const marker = Math.max(140, Math.min(280, window.innerHeight * 0.3));
  const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
  const section = atEnd
    ? sections[sections.length - 1]
    : sections.find(item => item.getBoundingClientRect().bottom > marker);
  if (!section || currentSection === section) return;

  currentSection = section;
  links.forEach(link => {
    const active = link.hash === '#' + section.id;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

function scheduleNavigation() {
  if (pendingFrame) return;
  pendingFrame = true;
  window.requestAnimationFrame(syncNavigation);
}

window.addEventListener('scroll', scheduleNavigation, {passive:true});
window.addEventListener('resize', scheduleNavigation);
window.addEventListener('pageshow', scheduleNavigation);
syncNavigation();

const motionButton=document.getElementById('motion-toggle');
const motionPreference=window.matchMedia('(prefers-reduced-motion: reduce)');
function setMotion(paused){document.body.classList.toggle('motion-paused',paused);motionButton.setAttribute('aria-pressed',String(paused));motionButton.textContent=motionPreference.matches?'Reduced motion enabled':paused?'Resume animation':'Pause animation';motionButton.disabled=motionPreference.matches;}
setMotion(motionPreference.matches);
motionButton.addEventListener('click',()=>setMotion(!document.body.classList.contains('motion-paused')));
motionPreference.addEventListener('change',()=>setMotion(motionPreference.matches));


/* The tables stay readable and linked even without the interactive charts. */
const dashboard = document.querySelector('.dashboard');
const tablist = dashboard.querySelector('.sales-tabs');
const tabs = Array.from(tablist.querySelectorAll('a'));
const panels = tabs.map(tab => document.querySelector(tab.hash));

function showSales(index) {
  tabs.forEach((tab, i) => {
    tab.setAttribute('aria-selected', String(i === index));
    tab.tabIndex = i === index ? 0 : -1;
    panels[i].hidden = i !== index;
  });
}

tablist.setAttribute('role', 'tablist');
const stacked = window.matchMedia('(max-width:720px)');
function setTabDirection() {
  tablist.setAttribute('aria-orientation', stacked.matches ? 'vertical' : 'horizontal');
}
setTabDirection();
stacked.addEventListener('change', setTabDirection);
tabs.forEach((tab, index) => {
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-controls', panels[index].id);
  panels[index].setAttribute('role', 'tabpanel');
  panels[index].setAttribute('aria-labelledby', tab.id);
  panels[index].tabIndex = 0;
  tab.addEventListener('click', event => {
    event.preventDefault();
    showSales(index);
  });
  tab.addEventListener('keydown', event => {
    const last = tabs.length - 1;
    const next = {
      [stacked.matches ? 'ArrowUp' : 'ArrowLeft']: index === 0 ? last : index - 1,
      [stacked.matches ? 'ArrowDown' : 'ArrowRight']: index === last ? 0 : index + 1,
      Home: 0,
      End: last,
      ' ': index
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    showSales(next);
    tabs[next].focus();
  });
});
function selectLinkedPanel() {
  const target = tabs.findIndex(tab => tab.hash === location.hash);
  if (target >= 0) showSales(target);
}
showSales(tabs.findIndex(tab => tab.id === 'tab-general'));
selectLinkedPanel();
window.addEventListener('hashchange', selectLinkedPanel);

// Build every arc from the same visible table cells, using integer sen for money.
const ringgit = new Intl.NumberFormat('en-MY', {minimumFractionDigits: 2, maximumFractionDigits: 2});
function drawMix(panel, column, caption) {
  const rows = Array.from(panel.querySelectorAll('tbody tr'));
  const values = rows.map(row => Number(row.cells[column].textContent.replace(/[^0-9]/g, '')));
  const total = values.reduce((sum, value) => sum + value, 0);
  const arcs = panel.querySelector('.chart g');
  arcs.replaceChildren();
  let offset = 0;
  rows.forEach((row, index) => {
    const value = values[index];
    const arc = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    for (const [name, attr] of Object.entries({
      cx:120, cy:120, r:101, pathLength:total,
      'stroke-dasharray':value + ' ' + (total - value),
      'stroke-dashoffset':-offset
    })) arc.setAttribute(name, String(attr));
    arcs.append(arc);
    offset += value;
    row.style.setProperty('--share', value / total * 100 + '%');
  });
  const centre = panel.querySelector('.chart-centre');
  const figure = document.createElement('strong');
  const currency = document.createElement('small');
  currency.textContent = 'RM';
  figure.textContent = column === 1 ? String(total) : ringgit.format(total / 100);
  centre.replaceChildren(figure, caption);
  if (column === 2) centre.prepend(currency);
  panel.dataset.measure = column === 1 ? 'count' : 'amount';
  return values;
}
const general = document.getElementById('sales-general');
const measures = general.querySelectorAll('.mix-switch button');
function selectMeasure(index) {
  measures.forEach((button, i) => button.setAttribute('aria-pressed', String(index === i)));
  const amounts = drawMix(general, index + 1, index === 0 ? 'Policies issued' : 'Contributions');
  const total = amounts.reduce((sum, value) => sum + value, 0);
  const largest = Math.max(...amounts);
  const line = general.querySelectorAll('tbody th')[amounts.indexOf(largest)].textContent;
  const percent = Number((100 * largest / total).toFixed(1));
  general.querySelector('.detail-note').textContent = line + ' accounted for ' + percent +
    (index === 0 ? '% of policies issued.' : '% of contributions.');
}
measures.forEach((button, i) => button.addEventListener('click', () => selectMeasure(i)));
selectMeasure(0);
drawMix(document.getElementById('sales-trust'), 2, 'Year-to-date sales');
dashboard.classList.add('is-ready');
