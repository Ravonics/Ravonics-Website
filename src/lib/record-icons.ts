/**
 * The Record Room icon vocabulary.
 *
 * Icons are intentionally small, monochrome, and stroke based so they read as
 * navigation markers at every density. Keep these names stable: page content
 * and future record tools can use the same visual language without importing a
 * third party icon font or shipping another asset request.
 */
export type RecordIconName =
  | 'facts'
  | 'leadership'
  | 'federal'
  | 'verify'
  | 'files'
  | 'marketing'
  | 'journeys'
  | 'nav'
  | 'metrics'
  | 'ops'
  | 'screens'
  | 'style'
  | 'start'
  | 'evidence'
  | 'explore'
  | 'operate'
  | 'jump'
  | 'arrow'
  | 'external'
  | 'info'
  | 'source'
  | 'tool'
  | 'search'
  | 'download'
  | 'check'
  | 'spark'
  | 'layers'
  | 'map'
  | 'chart'
  | 'document'
  | 'link'
  | 'shield'
  | 'briefcase'
  | 'compass'
  | 'network'
  | 'eye'
  | 'palette'
  | 'calendar'
  | 'people'
  | 'question'
  | 'route'
  | 'flag'
  | 'target'
  | 'clock'
  | 'database'
  | 'globe';

export interface RecordIconOptions {
  /** Render size in CSS pixels. CSS can still resize the icon by class. */
  size?: number;
  /** Additional classes for context-specific sizing or color. */
  className?: string;
}

type IconPath = string;

const ICON_PATHS: Readonly<Record<RecordIconName, IconPath>> = {
  facts: '<rect x="4" y="3.5" width="16" height="17" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  leadership:
    '<circle cx="9" cy="8" r="3"/><circle cx="16.5" cy="9" r="2.25"/><path d="M3.5 19c.7-3 2.5-4.5 5.5-4.5s4.8 1.5 5.5 4.5M14 14.5c2.9-.4 5.2 1.1 6 4.5"/>',
  federal: '<path d="M3.5 9.5h17M5 20h14M6 9.5V20M10 9.5V20M14 9.5V20M18 9.5V20M3.5 8 12 3l8.5 5"/>',
  verify: '<path d="m4 12 5 5L20 6"/><path d="M12 21a9 9 0 1 1 6.4-2.6"/>',
  files: '<path d="M4 4.5h6l2 2h8v13H4z"/><path d="M4 9h16M8 13h8M8 16h5"/>',
  marketing: '<path d="M4 19.5V11M10 19.5V6M16 19.5V9M22 19.5V3"/><path d="M3 20h20"/>',
  journeys:
    '<circle cx="5" cy="18" r="2"/><circle cx="19" cy="6" r="2"/><path d="M7 18c5 0 2-6 7-6h2M16 12c-5 0-2-6-7-6H7"/>',
  nav: '<circle cx="12" cy="12" r="2.5"/><path d="M12 3v6.5M12 14.5V21M3 12h6.5M14.5 12H21"/><path d="m5.5 5.5 3 3M15.5 15.5l3 3M18.5 5.5l-3 3M8.5 15.5l-3 3"/>',
  metrics: '<path d="M4 19.5V12M10 19.5V5M16 19.5V9M22 19.5V3"/><path d="M3 20h20"/>',
  ops: '<path d="M5 4h14v16H5z"/><path d="M8 8h8M8 12h5M8 16h8"/><path d="m16 14 1.5 1.5L20 13"/>',
  screens: '<rect x="3" y="4" width="18" height="13" rx="1.5"/><path d="M8 20h8M12 17v3M7 8h4M7 11h8"/>',
  style: '<path d="M12 3 4 6.5v5.2c0 4.1 3.2 7.7 8 9.3 4.8-1.6 8-5.2 8-9.3V6.5z"/><path d="M8 12h8M12 8v8"/>',
  start: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z"/>',
  evidence: '<path d="M5 3.5h10l4 4V20.5H5z"/><path d="M15 3.5v4h4M8 12h8M8 16h6"/>',
  explore: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5M10.5 7.5v6M7.5 10.5h6"/>',
  operate:
    '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/><circle cx="12" cy="12" r="4"/>',
  jump: '<path d="M5 5h14M5 12h14M5 19h14"/><path d="m16 9 3 3-3 3"/>',
  arrow: '<path d="M4 12h15M13 6l6 6-6 6"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 13v6.5H4V5.5h6.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 10.5v5M12 7.5v.25"/>',
  source: '<path d="M5 4h14v16H5z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  tool: '<path d="m14.5 6.5 3-3 3 3-3 3zM4 20l8.2-8.2M7 17l-3 3M12.5 8.5l3 3"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/>',
  spark: '<path d="m12 3 1.7 6.3L20 11l-6.3 1.7L12 19l-1.7-6.3L4 11l6.3-1.7z"/>',
  layers: '<path d="m12 3 9 4.5-9 4.5-9-4.5zM3 12l9 4.5 9-4.5M3 16.5l9 4.5 9-4.5"/>',
  map: '<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16"/>',
  chart: '<path d="M4 19V9M10 19V5M16 19v-8M22 19V3M3 20h20"/>',
  document: '<path d="M6 3.5h9l3 3v14H6z"/><path d="M15 3.5v4h3M9 12h6M9 16h6"/>',
  link: '<path d="M10 13.5 14 9.5M8.5 16H6a4 4 0 0 1 0-8h3M15.5 8H18a4 4 0 0 1 0 8h-3"/>',
  shield:
    '<path d="M12 3 20 6v5.5c0 4.5-3.1 7.7-8 9.5-4.9-1.8-8-5-8-9.5V6z"/><path d="m8.5 12 2.2 2.2 4.8-4.8"/>',
  briefcase:
    '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.8 8.2-2.4 5.2-5.2 2.4 2.4-5.2z"/>',
  network:
    '<circle cx="5" cy="12" r="2.5"/><circle cx="19" cy="6" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="m7.2 11 9.6-4M7.2 13l9.6 4"/>',
  eye: '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.5"/>',
  palette:
    '<path d="M12 3a9 9 0 0 0 0 18h1.5a2 2 0 0 0 0-4H12a2 2 0 0 1 0-4h2.5A6.5 6.5 0 0 0 12 3z"/><circle cx="7.5" cy="9" r=".7"/><circle cx="9" cy="6" r=".7"/><circle cx="14" cy="6" r=".7"/><circle cx="17" cy="9" r=".7"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 9h16M8 13h3M8 16h5"/>',
  people:
    '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2"/><path d="M3.5 19c.7-3 2.5-4.5 5.5-4.5s4.8 1.5 5.5 4.5M15 15c2.8-.1 4.8 1.4 5.5 4"/>',
  question:
    '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.7 2.7 0 1 1 4.8 1.7c-1.1 1-2.3 1.3-2.3 3M12 17v.2"/>',
  route:
    '<circle cx="5" cy="18" r="2"/><circle cx="19" cy="6" r="2"/><path d="M7 18c5 0 2-6 7-6h3M17 12l2 2 2-2"/>',
  flag: '<path d="M5 21V4M5 5c5-3 9 3 14 0v9c-5 3-9-3-14 0"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  database:
    '<ellipse cx="12" cy="5.5" rx="7" ry="3"/><path d="M5 5.5v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6M5 11.5v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
  globe:
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.2 2.5 3.2 5.5 3.2 9s-1 6.5-3.2 9c-2.2-2.5-3.2-5.5-3.2-9S9.8 5.5 12 3z"/>'
};

function escapeAttribute(value: string): string {
  return value.replace(
    /[&<>"]/g,
    (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[character] || character
  );
}

/** Render one of the inline, decorative Record Room icons. */
export function recordIcon(name: RecordIconName, options: RecordIconOptions = {}): string {
  const size = Number.isFinite(options.size) ? Math.max(12, Math.min(32, options.size || 16)) : 16;
  const className = options.className ? `record-icon ${options.className}` : 'record-icon';
  return `<svg class="${escapeAttribute(className)}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICON_PATHS[name]}</svg>`;
}
