const yearEl = document.getElementById('year');
if (yearEl) {
  yearEl.textContent = String(new Date().getFullYear());
}

// Header surface separation on scroll
const header = document.getElementById('site-header');
function syncHeader() {
  if (!header) return;
  header.classList.toggle('is-scrolled', window.scrollY > 24);
}
syncHeader();
window.addEventListener('scroll', syncHeader, { passive: true });

// Active section indicator in navigation
const sections = Array.from(document.querySelectorAll('main section[id]'));
const navLinks = Array.from(document.querySelectorAll('.site-nav a'));
let activeSectionId = '';
let rafPending = false;

function syncNavigation() {
  rafPending = false;
  const marker = Math.max(140, Math.min(280, window.innerHeight * 0.3));
  const atBottom =
    window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  const current = atBottom
    ? sections[sections.length - 1]
    : sections.find((section) => section.getBoundingClientRect().bottom > marker);

  if (!current || current.id === activeSectionId) return;
  activeSectionId = current.id;

  navLinks.forEach((link) => {
    const isActive = link.hash === `#${current.id}`;
    link.classList.toggle('active', isActive);
    if (isActive) {
      link.setAttribute('aria-current', 'location');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}

function scheduleNavigationSync() {
  if (rafPending) return;
  rafPending = true;
  window.requestAnimationFrame(syncNavigation);
}

window.addEventListener('scroll', scheduleNavigationSync, { passive: true });
window.addEventListener('resize', scheduleNavigationSync);
window.addEventListener('pageshow', scheduleNavigationSync);
syncNavigation();

// Topic-aware mailto link and clipboard copy
const emailAddress = 'nabilhasan100@gmail.com';
const emailCta = document.getElementById('email-cta');
const topicInputs = Array.from(document.querySelectorAll('input[name="topic"]'));

function updateEmailHref() {
  if (!emailCta) return;
  const selected = topicInputs.find((input) => input.checked);
  const topic = selected ? selected.value : 'Financial Planning Consultation';
  const subject = encodeURIComponent(`Consultation Inquiry: ${topic}`);
  emailCta.href = `mailto:${emailAddress}?subject=${subject}`;
}

topicInputs.forEach((input) => input.addEventListener('change', updateEmailHref));
updateEmailHref();

const copyButton = document.getElementById('copy-email');
const copyStatus = document.getElementById('copy-status');
if (copyButton && copyStatus) {
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(emailAddress);
      copyStatus.textContent = 'Email address copied.';
    } catch {
      copyStatus.textContent = 'Select and copy nabilhasan100@gmail.com.';
    }
  });
}

// Accessible sales dashboard tabs and live SVG donut charts
const dashboard = document.getElementById('sales-dashboard');
if (dashboard) {
  const tablist = dashboard.querySelector('.sales-tabs');
  const tabs = Array.from(tablist.querySelectorAll('a'));
  const panels = tabs.map((tab) => document.querySelector(tab.hash));

  function showPanel(index) {
    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[i].hidden = !selected;
    });
  }

  tablist.setAttribute('role', 'tablist');
  const stackedQuery = window.matchMedia('(max-width: 680px)');
  function syncOrientation() {
    tablist.setAttribute('aria-orientation', stackedQuery.matches ? 'vertical' : 'horizontal');
  }
  syncOrientation();
  stackedQuery.addEventListener('change', syncOrientation);

  tabs.forEach((tab, index) => {
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panels[index].id);
    panels[index].setAttribute('role', 'tabpanel');
    panels[index].setAttribute('aria-labelledby', tab.id);
    panels[index].tabIndex = 0;

    tab.addEventListener('click', (event) => {
      event.preventDefault();
      showPanel(index);
    });

    tab.addEventListener('keydown', (event) => {
      const last = tabs.length - 1;
      const prevKey = stackedQuery.matches ? 'ArrowUp' : 'ArrowLeft';
      const nextKey = stackedQuery.matches ? 'ArrowDown' : 'ArrowRight';
      const targetIndex = {
        [prevKey]: index === 0 ? last : index - 1,
        [nextKey]: index === last ? 0 : index + 1,
        Home: 0,
        End: last,
        ' ': index,
      }[event.key];

      if (targetIndex === undefined) return;
      event.preventDefault();
      showPanel(targetIndex);
      tabs[targetIndex].focus();
    });
  });

  function syncFromHash() {
    const hashIndex = tabs.findIndex((tab) => tab.hash === window.location.hash);
    if (hashIndex >= 0) showPanel(hashIndex);
  }

  showPanel(0);
  syncFromHash();
  window.addEventListener('hashchange', syncFromHash);

  const ringgit = new Intl.NumberFormat('en-MY', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  function drawDonut(panel, columnIndex, caption) {
    const rows = Array.from(panel.querySelectorAll('tbody tr'));
    const values = rows.map((row) =>
      Number(row.cells[columnIndex].textContent.replace(/[^0-9]/g, ''))
    );
    const total = values.reduce((sum, v) => sum + v, 0);
    const group = panel.querySelector('.donut-segments');
    group.replaceChildren();

    let offset = 0;
    values.forEach((value) => {
      const arc = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      arc.setAttribute('cx', '120');
      arc.setAttribute('cy', '120');
      arc.setAttribute('r', '96');
      arc.setAttribute('pathLength', String(total));
      arc.setAttribute('stroke-dasharray', `${value} ${total - value}`);
      arc.setAttribute('stroke-dashoffset', String(-offset));
      group.append(arc);
      offset += value;
    });

    const centre = panel.querySelector('.chart-centre');
    const figure = document.createElement('strong');
    const label = document.createElement('span');
    label.textContent = caption;

    if (columnIndex === 2) {
      const currency = document.createElement('small');
      currency.textContent = 'RM';
      figure.textContent = ringgit.format(total / 100);
      centre.replaceChildren(currency, figure, label);
    } else {
      figure.textContent = String(total);
      centre.replaceChildren(figure, label);
    }

    return values;
  }

  const trustPanel = document.getElementById('sales-trust');
  if (trustPanel) {
    drawDonut(trustPanel, 2, 'Year-to-date sales');
  }

  const generalPanel = document.getElementById('sales-general');
  if (generalPanel) {
    const measureButtons = Array.from(generalPanel.querySelectorAll('.segmented-switch button'));
    const noteEl = generalPanel.querySelector('.ledger-note');

    function selectMeasure(index) {
      measureButtons.forEach((button, i) => {
        button.setAttribute('aria-pressed', String(i === index));
      });
      const values = drawDonut(
        generalPanel,
        index + 1,
        index === 0 ? 'Policies issued' : 'Contributions'
      );
      const total = values.reduce((sum, v) => sum + v, 0);
      const largest = Math.max(...values);
      const rowLabel = generalPanel.querySelectorAll('tbody th')[values.indexOf(largest)].textContent.trim();
      const pct = Number(((100 * largest) / total).toFixed(1));
      if (noteEl) {
        noteEl.textContent = `${rowLabel} accounted for ${pct}% of ${
          index === 0 ? 'policies issued' : 'total contributions'
        }.`;
      }
    }

    measureButtons.forEach((button, i) =>
      button.addEventListener('click', () => selectMeasure(i))
    );
    selectMeasure(0);
  }
}
