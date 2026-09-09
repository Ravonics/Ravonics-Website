import fs from 'node:fs/promises';
import path from 'node:path';
import { RECORD_PAGES, type RecordPage } from '../data/record-pages';
import { recordIcon, type RecordIconName } from './record-icons';

export const RECORD_EDITORIAL_SLOT = '<!-- RECORD_EDITORIAL_SLOT -->';
const RECORD_SOURCE = path.resolve(process.cwd(), 'dist/record/index.html');
const RECORD_BASE = '/record/';

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] || character
  );
}

function jsonLdFor(page: RecordPage): string {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: `${page.title} | Ravonics Record Room`,
    description: page.description,
    url: `https://ravonics.com${page.route}`,
    isPartOf: {
      '@type': 'WebSite',
      name: 'Ravonics',
      url: 'https://ravonics.com'
    }
  });
}

/** Header tab groups in presentation order. Labels describe the record itself. */
const RECORD_TAB_GROUPS: ReadonlyArray<{
  id: RecordPage['group'];
  label: string;
  icon: RecordIconName;
  description: string;
}> = [
  {
    id: 'start',
    label: 'Company',
    icon: 'start',
    description: 'Legal identity, leadership, and company context.'
  },
  {
    id: 'trust',
    label: 'Evidence',
    icon: 'evidence',
    description: 'Public records, source limits, and document lineage.'
  },
  {
    id: 'inspect',
    label: 'Website archive',
    icon: 'explore',
    description: 'Captured pages, site structure, and measured inventory.'
  },
  {
    id: 'run',
    label: 'Reference',
    icon: 'operate',
    description: 'Verification, files, and brand reference material.'
  }
];

function recordTabLink(item: RecordPage, current: boolean): string {
  return `    <li><a href="${item.route}"${current ? ' aria-current="page"' : ''}>${recordIcon(item.icon, { className: 'record-nav-icon' })}<span>${escapeHtml(item.label)}</span></a></li>`;
}

function recordSimpleMenu(group: (typeof RECORD_TAB_GROUPS)[number], page: RecordPage): string {
  const rows = RECORD_PAGES.filter((item) => item.group === group.id)
    .map(
      (item) =>
        `${recordTabLink(item, item.slug === page.slug)}\n      <p>${escapeHtml(item.description)}</p>`
    )
    .join('\n');
  return [
    `<div class="record-tab-menu" id="record-menu-${group.id}" hidden>`,
    `  <p class="record-tab-menu-intro">${recordIcon(group.icon, { className: 'record-nav-icon' })}<span>${escapeHtml(group.description)}</span></p>`,
    '<ol>',
    rows,
    '</ol>',
    '</div>'
  ].join('\n');
}

function recordInspectMenu(page: RecordPage): string {
  const entries = RECORD_PAGES.filter((item) => item.group === 'inspect')
    .map(
      (item) =>
        `    <li><a href="${item.route}"${item.slug === page.slug ? ' aria-current="page"' : ''}>${recordIcon(item.icon, { className: 'record-nav-icon' })}<span>${escapeHtml(item.label)}</span></a><p>${escapeHtml(item.description)}</p></li>`
    )
    .join('\n');
  return [
    '<div class="record-tab-menu record-tab-menu--mega" id="record-menu-inspect" hidden>',
    '  <ol class="record-tab-panels">',
    entries,
    '  </ol>',
    '</div>'
  ].join('\n');
}

function recordGroupItem(group: (typeof RECORD_TAB_GROUPS)[number], page: RecordPage): string {
  const current = group.id === page.group;
  const menu = group.id === 'inspect' ? recordInspectMenu(page) : recordSimpleMenu(group, page);
  return [
    `    <li class="record-tab-group${group.id === 'inspect' ? ' record-tab-group--mega' : ''}">`,
    `      <button type="button" id="record-tab-${group.id}" aria-haspopup="true" aria-expanded="false" aria-controls="record-menu-${group.id}"${current ? ' aria-current="true"' : ''}>${recordIcon(group.icon, { className: 'record-nav-icon' })}<span>${escapeHtml(group.label)}</span></button>`,
    ...menu.split('\n').map((line) => `      ${line}`),
    '    </li>'
  ].join('\n');
}

function recordJumpNav(page: RecordPage): string {
  const rows = page.sections
    .map(
      (section) =>
        `      <li><a href="#${section.id}">${recordIcon('jump', { className: 'record-nav-icon' })}<span>${escapeHtml(section.label)}</span></a></li>`
    )
    .join('\n');
  return [
    '<nav class="record-jump-nav" aria-label="On this page">',
    '  <details class="record-jump">',
    `    <summary>${recordIcon('jump', { className: 'record-nav-icon' })}<span>On this page</span></summary>`,
    '    <ol>',
    rows,
    '    </ol>',
    '  </details>',
    '</nav>'
  ].join('\n');
}

function recordTabs(page: RecordPage): string {
  return [
    '<nav class="record-tab-groups" aria-label="Record Room page groups">',
    '  <ol class="record-tab-groups-list">',
    ...RECORD_TAB_GROUPS.map((group) => recordGroupItem(group, page)),
    '  </ol>',
    '</nav>',
    '<nav class="record-tabs" aria-label="Record Room pages">',
    '  <ol class="record-tabs-list">',
    ...RECORD_PAGES.map((item) => recordTabLink(item, item.slug === page.slug)),
    '  </ol>',
    '</nav>',
    recordJumpNav(page)
  ].join('\n');
}

/**
 * Head snippet so the no-JavaScript experience keeps the flat scroll strip:
 * grouped dropdowns need script for toggle and keyboard support, so they hide
 * and the flat list shows at every width without script.
 */
function recordNoScriptHead(): string {
  return '<noscript><style>.record-tab-groups{display:none!important}.content header>.record-tabs{display:block!important}</style></noscript>';
}

/**
 * Disclosure-nav behavior for the grouped tabs. One menu opens at a time;
 * tap toggles, outside tap closes, Escape closes and refocuses the button,
 * arrows move between group buttons, Home and End jump to the ends, and
 * Up and Down walk the open menu links. Jump-list links close their dropdown.
 */
function recordMenuScript(): string {
  return [
    '(function(){',
    'var nav=document.querySelector(".record-tab-groups");',
    'function groupButtons(){return Array.prototype.slice.call(document.querySelectorAll(".record-tab-group > button"));}',
    'function closeGroups(except){',
    'document.querySelectorAll(".record-tab-group").forEach(function(item){',
    'if(item===except)return;',
    'var button=item.querySelector(":scope > button");',
    'var menu=item.querySelector(":scope > .record-tab-menu");',
    'if(button)button.setAttribute("aria-expanded","false");',
    'if(menu)menu.hidden=true;});}',
    'function openGroup(item){',
    'var button=item.querySelector(":scope > button");',
    'var menu=item.querySelector(":scope > .record-tab-menu");',
    'if(!button||!menu)return;',
    'closeGroups(item);',
    'button.setAttribute("aria-expanded","true");',
    'menu.hidden=false;}',
    'function menuLinks(item){return Array.prototype.slice.call(item.querySelectorAll(".record-tab-menu a"));}',
    'function focusButton(index){var buttons=groupButtons();if(!buttons.length)return;',
    'var next=buttons[(index+buttons.length)%buttons.length];closeGroups();if(next)next.focus();}',
    'if(nav){',
    'nav.addEventListener("click",function(event){',
    'var button=event.target.closest(".record-tab-group > button");',
    'if(button){var item=button.parentElement;',
    'if(button.getAttribute("aria-expanded")==="true"){closeGroups();}else{openGroup(item);}return;}',
    'if(event.target.closest(".record-tab-menu a"))closeGroups();});',
    'nav.addEventListener("keydown",function(event){',
    'var key=event.key;',
    'var buttons=groupButtons();',
    'var button=event.target.closest(".record-tab-group > button");',
    'if(button){',
    'var at=buttons.indexOf(button);',
    'var item=button.parentElement;',
    'if(key==="ArrowRight"){event.preventDefault();focusButton(at+1);}',
    'else if(key==="ArrowLeft"){event.preventDefault();focusButton(at-1);}',
    'else if(key==="Home"){event.preventDefault();focusButton(0);}',
    'else if(key==="End"){event.preventDefault();focusButton(buttons.length-1);}',
    'else if(key==="ArrowDown"||key==="Enter"||key===" "){event.preventDefault();openGroup(item);var first=menuLinks(item)[0];if(first){first.focus();}}',
    'else if(key==="Escape"){closeGroups();}',
    'return;}',
    'var link=event.target.closest(".record-tab-menu a");',
    'if(!link){return;}',
    'var group=link.closest(".record-tab-group");',
    'var links=group?menuLinks(group):[];',
    'var pos=links.indexOf(link);',
    'if(key==="Escape"){event.preventDefault();closeGroups();var owner=group?group.querySelector(":scope > button"):null;if(owner){owner.focus();}}',
    'else if(key==="ArrowDown"){event.preventDefault();if(links[pos+1]){links[pos+1].focus();}}',
    'else if(key==="ArrowUp"){event.preventDefault();if(pos<=0){var top=group?group.querySelector(":scope > button"):null;if(top){top.focus();}}else if(links[pos-1]){links[pos-1].focus();}}',
    'else if(key==="Home"){event.preventDefault();if(links[0]){links[0].focus();}}',
    'else if(key==="End"){event.preventDefault();if(links.length){links[links.length-1].focus();}}',
    '});',
    'nav.addEventListener("focusout",function(event){var next=event.relatedTarget;if(next&&nav.contains(next))return;closeGroups();});',
    'document.addEventListener("click",function(event){',
    'if(!event.target.closest(".record-tab-group"))closeGroups();',
    'var jumpLink=event.target.closest(".record-jump a");',
    'if(jumpLink){var details=jumpLink.closest("details");if(details)details.removeAttribute("open");}});}',
    '})();'
  ].join('\n');
}

function normalizeRecordAssets(document: string): string {
  // Data files live beside the retained viewer. Prefixing requests makes the
  // same shell work at /record/ and every nested editorial URL.
  let output = document.replace(
    /fetch\((['"])(manifest|meta|graph|page-metrics)\.json\1/g,
    `fetch($1${RECORD_BASE}$2.json$1`
  );
  // The manifest stores capture paths relative to the viewer directory. Keep
  // that JSON stable and normalize the paths once after the manifest loads.
  output = output.replace(
    'allEntries = entries;',
    `allEntries = entries.map((entry) => ({ ...entry, image: recordAssetUrl(entry.image), thumb: recordAssetUrl(entry.thumb) }));`
  );
  output = output.replace(
    'const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion:reduce)").matches;',
    `document.querySelector('.record-tabs [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });\n    function recordAssetUrl(value) {\n      if (!value || /^(?:[a-z]+:)?\\//i.test(value) || value.startsWith('data:')) return value;\n      return '${RECORD_BASE}' + String(value).replace(/^\\.\\//, '');\n    }\n    const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion:reduce)").matches;`
  );
  return output;
}

function injectSlot(document: string): string {
  return document
    .replace(RECORD_EDITORIAL_SLOT, '')
    .replace('<main>', '<main id="record-main" tabindex="-1">' + RECORD_EDITORIAL_SLOT);
}

function prepareRecordDocument(document: string, page: RecordPage): string {
  const title = `${page.title} | Ravonics Record Room`;
  // Editorial pages own their content. Only the screenshot archive and the
  // two retained build-time data views may activate a shell pane; legacy view
  // values are coerced here so an old registry entry can never render an empty
  // or deprecated pane over the article.
  const shellView = ['grid', 'network', 'metrics'].includes(page.initialView)
    ? page.initialView
    : 'editorial';
  let output = normalizeRecordAssets(injectSlot(document));
  if (shellView === 'editorial')
    output = output.replace('Dated website archive', 'Ravonics LLC · company report');
  output = output.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  output = output.replace(
    /<meta name="description" content="[^"]*">/i,
    `<meta name="description" content="${escapeHtml(page.description)}">`
  );
  output = output.replace(
    /<link rel="canonical" href="[^"]*">/i,
    `<link rel="canonical" href="https://ravonics.com${page.route}">`
  );
  output = output.replace(
    '</head>',
    `<meta property="og:title" content="${escapeHtml(title)}"><meta property="og:description" content="${escapeHtml(page.description)}"><meta property="og:url" content="https://ravonics.com${page.route}"><meta property="og:type" content="website"><meta name="twitter:card" content="summary"></head>`
  );
  output = output.replace(
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/i,
    `<script type="application/ld+json">${jsonLdFor(page)}</script>`
  );
  output = output.replace(
    /<body([^>]*)>/i,
    `<body$1 class="sidebar-collapsed preview-collapsed" data-record-page="${page.slug}" data-record-view="${shellView}" data-record-active-view="${shellView}">`
  );
  // Page components own the one meaningful h1. Keep the retained shell's
  // brand line as a paragraph so direct routes have a single document h1.
  // The paragraph keeps the logo only: the text node is dropped so no
  // visible "Record Room" copy remains (the tabs nav keeps the
  // aria-label="Record Room pages" name for assistive tech). Harden the logo
  // for first paint; the exact box is reserved by the head style below and
  // record.css. The width/height attributes stay put.
  output = output.replace(/<h1>([\s\S]*?)<\/h1>/i, '<p class="record-shell-brand">$1</p>');
  output = output.replace(
    /<p class="record-shell-brand"><img/i,
    '<p class="record-shell-brand"><img fetchpriority="high" decoding="async"'
  );
  output = output.replace(/>(Record)<\/p>/i, '></p>');
  // Reserve the exact logo box in <head> so first paint already sizes the
  // brand mark. The bundled stylesheet links mid-body, which would otherwise
  // flash an unsized image on slow networks.
  output = output.replace(
    '</head>',
    '<style>.record-shell-brand img{width:111px;height:18px;aspect-ratio:1829/296}</style></head>'
  );
  // Header navigation order in the DOM stays tabs-first: grouped dropdowns,
  // then the flat scroll strip (mobile and no-script fallback), then the
  // "On this page" jump list, all ahead of the breadcrumb.
  output = output.replace(/(<nav aria-label="Breadcrumb">[\s\S]*?<\/nav>)/i, (_match, breadcrumb: string) => {
    const withIcons = breadcrumb
      .replace(
        '<li aria-current="page">Record</li>',
        `<li aria-current="page">${recordIcon(page.icon, { size: 14 })}${escapeHtml(page.label)}</li>`
      )
      .replace(
        /(<a\b[^>]*>)([^<]+)(<\/a>)/g,
        (_link, open: string, label: string, close: string) =>
          `${open}${recordIcon(label.trim() === 'Home' ? 'start' : 'document', { size: 14 })}${label}${close}`
      );
    return `${recordTabs(page)}\n        ${withIcons}`;
  });
  // Pin header and toolbar as one sticky unit with no hardcoded pixel
  // offset: open the stack before the header, close it after the toolbar
  // (immediately before main). Editorial routes hide the toolbar via CSS,
  // leaving the header pinned alone.
  output = output.replace(
    '<div class="content">\n      <header>',
    '<div class="content">\n      <div class="record-sticky-stack">\n      <header>'
  );
  output = output.replace(
    '<main id="record-main" tabindex="-1">',
    '</div>\n      <main id="record-main" tabindex="-1">'
  );
  // Activate the route independently of gallery fetches. Editorial pages
  // remain usable even when archive metadata is unavailable.
  output = output.replace(
    '// __PREVIEW_END__',
    `const recordInitialView = document.body.dataset.recordView;
    const recordToolLink = document.querySelector('[data-record-tool-link]');
    if (recordToolLink) recordToolLink.hidden = false;
    if (recordInitialView === 'editorial') { grid.hidden = true; applyPreviewCollapsed(true, false); }
    else if (recordInitialView) {
      applyView(recordInitialView);
      if (!location.hash && recordInitialView === 'network') applyPreviewCollapsed(true, true);
    }
    // __PREVIEW_END__`
  );
  output = output.replace(
    'else if (entries.length) select(entries[0], entries.length, grid.querySelector(".card"));',
    'else if (entries.length && document.body.dataset.recordView === "grid") select(allEntries[0], entries.length, grid.querySelector(".card"), { writeHash: "none" });'
  );
  // Scope shell header rules to the header in both placements: bare under
  // .content, or wrapped in .record-sticky-stack for the sticky unit.
  output = output.replace(/^(\s*)header(?=\s)/gm, '$1:is(.content, .record-sticky-stack) > header');
  output = output.replace(
    '<div class="field">\n          <span class="sr-only" id="view-label">',
    '<div class="field" hidden>\n          <span class="sr-only" id="view-label">'
  );
  output = output.replace(
    'currentView = view;',
    'currentView = view; document.body.dataset.recordActiveView = view;'
  );
  const legacyRoutes: Record<string, string> = {
    gov: 'federal',
    facts: '',
    downloads: 'files',
    style: 'style',
    verify: 'verify',
    leadership: 'leadership',
    marketing: 'marketing',
    metrics: 'metrics',
    network: 'nav',
    journeys: 'journeys',
    ops: 'ops',
    grid: 'screens'
  };
  output = output.replace(
    '</head>',
    `<script>(function(){const map=${JSON.stringify(legacyRoutes)};function route(){const h=location.hash;let slug;const match=h.match(/^#view-(.+)$/);const screenHash=/^#page-[0-9]+$/.test(h);if(match && Object.hasOwn(map,match[1]))slug=map[match[1]];else if(screenHash&&location.pathname==='/record/')slug='screens';else if(h.startsWith('#/journeys/')||h.startsWith('#journeys/'))slug='journeys';else if(h.startsWith('#ops/'))slug='ops';if(slug!==undefined){const target='/record/'+(slug?slug+'/':'');const preserved=screenHash?h:'';if(location.pathname!==target)location.replace(target+location.search+preserved);else if(!preserved)history.replaceState(null,'',target+location.search);}}route();addEventListener('hashchange',route);})();</script>${recordNoScriptHead()}</head>`
  );
  output = output.replace('</body>', `<script>${recordMenuScript()}</script></body>`);
  return output;
}

export async function readRecordDocument(): Promise<string> {
  return fs.readFile(path.resolve(RECORD_SOURCE), 'utf8');
}

export interface RecordDocumentParts {
  before: string;
  after: string;
}

export function splitRecordDocument(document: string, page: RecordPage): RecordDocumentParts {
  const prepared = prepareRecordDocument(document, page);
  const markerIndex = prepared.indexOf(RECORD_EDITORIAL_SLOT);
  if (markerIndex < 0) throw new Error('Record viewer editorial slot could not be prepared.');
  return {
    before: prepared.slice(0, markerIndex),
    after: prepared.slice(markerIndex + RECORD_EDITORIAL_SLOT.length)
  };
}
