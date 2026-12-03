/**
 * Interactive Hong Kong MTR Schematic Network Map (Custom Modern Transit Style)
 * Inspired by Hong Kong MTR schematic geometry with stylized harbour/landmass geography,
 * smooth octilinear rounded-corner tracks, parallel multi-line corridors, capsule interchanges,
 * bilingual stacked labels, landmark micro-icons, and live GPS radar halo.
 *
 * Covers all 10 Heavy Rail Lines · All 98 Stations.
 */

import { LINES, STATIONS, STATION_LINES, getStationName } from '../data/mtr-data.js';

export const MAP_WIDTH = 1660;
export const MAP_HEIGHT = 1040;

/**
 * Schematic octilinear coordinates for all 98 Hong Kong MTR stations
 */
export const MAP_COORDS = {
  // Island Line (Horizontal spine y=825)
  KET: [410, 825],
  HKU: [480, 825],
  SYP: [550, 825],
  SHW: [625, 825],
  CEN: [715, 825],
  ADM: [815, 825],
  WAC: [890, 825],
  CAB: [955, 825],
  TIH: [1015, 825],
  FOH: [1075, 825],
  NOP: [1135, 825],
  QUB: [1205, 825],
  TAK: [1270, 825],
  SWH: [1330, 825],
  SKW: [1390, 825],
  HFC: [1455, 825],
  CHW: [1525, 825],

  // South Island Line
  OCP: [880, 905],
  WCH: [815, 950],
  LET: [725, 968],
  SOH: [635, 968],

  // Tsuen Wan Line (Horizontal y=425, then vertical Nathan Rd spine x=865)
  TSW: [295, 425],
  TWH: [370, 425],
  KWH: [445, 425],
  KWF: [515, 425],
  LAK: [590, 425],
  MEF: [670, 425],
  LCK: [730, 425],
  CSW: [790, 425],
  SSP: [850, 425],
  PRE: [870, 488],
  MOK: [870, 545],
  YMT: [870, 602],
  JOR: [870, 654],
  TST: [870, 705],

  // Tung Chung Line, Airport Express & Disneyland
  AWE: [145, 520],
  AIR: [110, 585],
  TUC: [175, 675],
  SUN: [305, 600],
  DIS: [355, 682],
  TSY: [425, 520],
  NAC: [635, 525],
  OLY: [635, 598],
  KOW: [635, 675],
  HOK: [715, 768],

  // Kwun Tong Line (parallel right of TWL at PRE/MOK/YMT, east corridor y=475 -> SE)
  WHA: [1045, 690],
  HOM: [985, 650],
  SKM: [945, 475],
  KOT: [1025, 475],
  LOF: [1090, 475],
  WTS: [1155, 475],
  DIH: [1225, 475],
  CHH: [1295, 475],
  KOB: [1345, 520],
  NTK: [1385, 562],
  KWT: [1425, 604],
  LAT: [1465, 645],
  YAT: [1495, 682],
  TIK: [1555, 682],

  // Tseung Kwan O Line
  TKO: [1595, 682],
  HAH: [1595, 605],
  POA: [1595, 535],
  LHP: [1595, 755],

  // East Rail Line
  LMC: [715, 130],
  LOW: [855, 85],
  SHS: [925, 115],
  FAN: [985, 148],
  TWO: [1030, 185],
  TAP: [1065, 225],
  UNI: [1065, 268],
  FOT: [1065, 312],
  RAC: [1128, 312],
  SHT: [1065, 354],
  TAW: [1065, 400],
  MKK: [965, 555],
  HUH: [965, 705],
  EXC: [905, 775],

  // Tuen Ma Line (West loop + East Ma On Shan sweep)
  TUM: [125, 355],
  SIH: [125, 285],
  TIS: [125, 215],
  LOP: [195, 185],
  YUL: [265, 185],
  KSR: [295, 255],
  TWW: [295, 355],
  AUS: [755, 665],
  ETS: [830, 712],
  TKW: [1055, 612],
  SUW: [1115, 575],
  KAT: [1175, 540],
  HIK: [1150, 428],
  CKT: [1135, 365],
  STW: [1195, 330],
  CIO: [1248, 295],
  SHM: [1295, 258],
  TSH: [1345, 220],
  HEO: [1395, 182],
  MOS: [1445, 145],
  WKS: [1500, 108],
};

/**
 * Build a smooth SVG path string with rounded corners using quadratic Bézier arcs
 */
function buildRoundedPath(points, radius = 16) {
  if (!points || points.length < 2) return '';
  let d = `M ${points[0][0]} ${points[0][1]}`;
  for (let i = 1; i < points.length - 1; i++) {
    const p0 = points[i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];

    const v1x = p0[0] - p1[0];
    const v1y = p0[1] - p1[1];
    const len1 = Math.hypot(v1x, v1y);

    const v2x = p2[0] - p1[0];
    const v2y = p2[1] - p1[1];
    const len2 = Math.hypot(v2x, v2y);

    if (len1 < 1 || len2 < 1) {
      d += ` L ${p1[0]} ${p1[1]}`;
      continue;
    }

    const r = Math.min(radius, len1 * 0.45, len2 * 0.45);
    const sx = p1[0] + (v1x / len1) * r;
    const sy = p1[1] + (v1y / len1) * r;
    const ex = p1[0] + (v2x / len2) * r;
    const ey = p1[1] + (v2y / len2) * r;

    d += ` L ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${p1[0]} ${p1[1]} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last[0]} ${last[1]}`;
  return d;
}

/**
 * Helper to resolve station codes (and optional intermediate bend waypoints [x,y]) to point list
 */
function resolvePoints(seq, dx = 0, dy = 0) {
  return seq.map((item) => {
    if (Array.isArray(item)) return [item[0] + dx, item[1] + dy];
    const c = MAP_COORDS[item];
    return [c[0] + dx, c[1] + dy];
  });
}

/**
 * Official-inspired octilinear track geometry with clean parallel lanes
 */
const TRACK_SEGMENTS = [
  // Island Line (Blue)
  {
    line: 'ISL',
    pts: resolvePoints(['KET', 'HKU', 'SYP', 'SHW', 'CEN', 'ADM', 'WAC', 'CAB', 'TIH', 'FOH', 'NOP', 'QUB', 'TAK', 'SWH', 'SKW', 'HFC', 'CHW']),
  },
  // South Island Line (Lime)
  {
    line: 'SIL',
    pts: resolvePoints(['ADM', [880, 865], 'OCP', 'WCH', 'LET', 'SOH']),
  },
  // Tsuen Wan Line (Red) — left parallel lane on PRE/MOK/YMT
  {
    line: 'TWL',
    pts: resolvePoints(['TSW', 'TWH', 'KWH', 'KWF', 'LAK', 'MEF', 'LCK', 'CSW', 'SSP', [864, 425], [864, 488], [864, 545], [864, 602], [864, 654], [864, 705], [864, 785], [815, 818], [715, 818]]),
  },
  // Kwun Tong Line (Green) — right parallel lane on PRE/MOK/YMT
  {
    line: 'KTL',
    pts: resolvePoints(['WHA', 'HOM', [935, 650], [876, 602], [876, 545], [876, 488], [895, 475], 'SKM', 'KOT', 'LOF', 'WTS', 'DIH', 'CHH', 'KOB', 'NTK', 'KWT', 'LAT', 'YAT', 'TIK']),
  },
  // Tseung Kwan O Line (Purple) — parallel below ISL on NOP/QUB & below KTL on YAT/TIK
  {
    line: 'TKL',
    pts: resolvePoints([[1135, 834], [1205, 834], [1345, 834], [1495, 691], [1555, 691], [1595, 691], 'HAH', 'POA']),
  },
  {
    line: 'TKL',
    pts: resolvePoints([[1595, 691], 'LHP']),
  },
  // Tung Chung Line (Orange) — lower parallel lane on TSY->KOW->HOK
  {
    line: 'TCL',
    pts: resolvePoints(['TUC', 'SUN', 'TSY', [540, 434], [590, 434], [635, 434], 'NAC', 'OLY', 'KOW', [635, 768], 'HOK']),
  },
  // Airport Express (Teal) — upper parallel lane beside TCL
  {
    line: 'AEL',
    pts: resolvePoints(['AWE', 'AIR', [185, 655], [418, 511], [538, 425], [626, 425], [626, 675], [626, 777], [715, 777]]),
  },
  // Disneyland Resort Line (Pink)
  {
    line: 'DRL',
    pts: resolvePoints(['SUN', [355, 600], 'DIS']),
  },
  // East Rail Line (Sky Blue)
  {
    line: 'EAL',
    pts: resolvePoints(['LOW', 'SHS', 'FAN', 'TWO', 'TAP', 'UNI', 'FOT', 'SHT', 'TAW', [1065, 435], 'KOT', 'MKK', 'HUH', [965, 745], 'EXC', [855, 825], 'ADM']),
  },
  {
    line: 'EAL',
    pts: resolvePoints(['LMC', [855, 130], 'SHS']),
  },
  {
    line: 'EAL',
    pts: resolvePoints(['UNI', [1128, 285], 'RAC', [1128, 338], 'SHT']),
    dashed: true,
  },
  // Tuen Ma Line (Brown)
  {
    line: 'TML',
    pts: resolvePoints([
      'TUM', 'SIH', 'TIS', 'LOP', 'YUL', 'KSR', 'TWW',
      [295, 392], [670, 392], 'MEF', [645, 525], [645, 575], [755, 665], 'ETS',
      'HUH', 'HOM', 'TKW', 'SUW', 'KAT', 'DIH', 'HIK', 'TAW',
      'CKT', 'STW', 'CIO', 'SHM', 'TSH', 'HEO', 'MOS', 'WKS',
    ]),
  },
];

/**
 * Interchange capsule definitions (for crisp official-style white pill markers)
 */
const INTERCHANGE_PILLS = [
  { code: 'CEN', x: 715, y: 821, w: 16, h: 24, vertical: true }, // CEN-ISL/TWL
  { code: 'HOK', x: 715, y: 772, w: 16, h: 22, vertical: true }, // HOK-TCL/AEL
  { code: 'ADM', x: 815, y: 825, w: 26, h: 16 },
  { code: 'NOP', x: 1135, y: 829, w: 16, h: 22 },
  { code: 'QUB', x: 1205, y: 829, w: 16, h: 22 },
  { code: 'PRE', x: 870, y: 488, w: 24, h: 15 },
  { code: 'MOK', x: 870, y: 545, w: 24, h: 15 },
  { code: 'YMT', x: 870, y: 602, w: 24, h: 15 },
  { code: 'LAK', x: 590, y: 429, w: 16, h: 22 },
  { code: 'MEF', x: 670, y: 425, w: 16, h: 22 },
  { code: 'NAC', x: 640, y: 525, w: 22, h: 15 },
  { code: 'KOW', x: 630, y: 675, w: 22, h: 15 },
  { code: 'TSY', x: 422, y: 516, w: 22, h: 16 },
  { code: 'SUN', x: 305, y: 600, w: 20, h: 16 },
  { code: 'KOT', x: 1025, y: 475, w: 22, h: 16 },
  { code: 'TAW', x: 1065, y: 400, w: 22, h: 16 },
  { code: 'DIH', x: 1225, y: 475, w: 22, h: 16 },
  { code: 'HOM', x: 985, y: 650, w: 22, h: 16 },
  { code: 'HUH', x: 965, y: 705, w: 22, h: 16 },
  { code: 'YAT', x: 1495, y: 686, w: 16, h: 22 },
  { code: 'TIK', x: 1555, y: 686, w: 16, h: 22 },
];

const INTERCHANGE_MAP = Object.fromEntries(INTERCHANGE_PILLS.map((p) => [p.code, p]));

/**
 * Label placement hints: 'top' | 'bottom' | 'left' | 'right'
 */
const LABEL_POS = {
  KET: 'bottom', HKU: 'top', SYP: 'bottom', SHW: 'top', CEN: 'bottom', ADM: 'bottom',
  WAC: 'top', CAB: 'bottom', TIH: 'top', FOH: 'bottom', NOP: 'bottom', QUB: 'bottom',
  TAK: 'top', SWH: 'bottom', SKW: 'top', HFC: 'bottom', CHW: 'bottom',
  OCP: 'right', WCH: 'right', LET: 'bottom', SOH: 'left',
  TSW: 'bottom', TWH: 'top', KWH: 'bottom', KWF: 'top', LAK: 'top', MEF: 'top',
  LCK: 'bottom', CSW: 'top', SSP: 'top',
  PRE: 'left', MOK: 'left', YMT: 'left', JOR: 'left', TST: 'right', ETS: 'bottom',
  HOK: 'right', KOW: 'left', OLY: 'left', NAC: 'left', AUS: 'left',
  AWE: 'top', AIR: 'left', TUC: 'bottom', SUN: 'bottom', DIS: 'bottom', TSY: 'right',
  WHA: 'right', HOM: 'right', SKM: 'top', KOT: 'top', LOF: 'bottom', WTS: 'top',
  DIH: 'top', CHH: 'top', KOB: 'right', NTK: 'right', KWT: 'right', LAT: 'right',
  YAT: 'bottom', TIK: 'bottom', TKO: 'bottom', HAH: 'left', POA: 'left', LHP: 'left',
  LMC: 'bottom', LOW: 'top', SHS: 'top', FAN: 'right', TWO: 'right', TAP: 'right',
  UNI: 'left', FOT: 'left', RAC: 'right', SHT: 'left', TAW: 'left', MKK: 'right',
  HUH: 'bottom', EXC: 'right',
  TUM: 'left', SIH: 'left', TIS: 'left', LOP: 'top', YUL: 'top', KSR: 'right', TWW: 'right',
  TKW: 'right', SUW: 'right', KAT: 'right', HIK: 'bottom',
  CKT: 'right', STW: 'right', CIO: 'right', SHM: 'right', TSH: 'right',
  HEO: 'right', MOS: 'right', WKS: 'right',
};

/**
 * Stylized Hong Kong coastal geography backdrop (Harbour, Islands, New Territories)
 */
function renderGeographyBackdrop(lang) {
  return `
    <g class="map-geography" aria-hidden="true">
      <!-- Coastal Sea Base -->
      <rect x="-300" y="-200" width="${MAP_WIDTH + 600}" height="${MAP_HEIGHT + 400}" class="geo-sea" />

      <!-- Kowloon & New Territories Landmass -->
      <path class="geo-land" d="
        M -120 -60 L 1780 -60 L 1780 715
        C 1660 725, 1590 735, 1520 728
        C 1430 720, 1340 705, 1245 715
        C 1135 728, 1020 742, 915 740
        C 820 738, 745 722, 665 715
        C 590 708, 560 640, 565 555
        C 570 490, 515 470, 445 468
        C 340 465, 250 458, 175 435
        C 85 408, 45 360, 45 270
        L 45 -60 Z
      " />

      <!-- Tsing Yi Island -->
      <path class="geo-land" d="
        M 370 505 C 395 480, 450 482, 465 512 C 478 538, 450 562, 412 560 C 375 558, 352 528, 370 505 Z
      " />

      <!-- Lantau Island & Airport Island -->
      <path class="geo-land" d="
        M 40 535 C 65 490, 145 475, 200 495 C 235 508, 255 540, 325 565
        C 380 585, 405 630, 395 685 C 385 735, 325 752, 240 748
        C 135 742, 40 715, 30 640 C 22 595, 25 560, 40 535 Z
      " />

      <!-- Hong Kong Island -->
      <path class="geo-land" d="
        M 340 805 C 430 778, 590 765, 760 760
        C 930 756, 1135 768, 1320 780
        C 1455 788, 1560 805, 1575 848
        C 1590 895, 1525 945, 1390 955
        C 1220 968, 1020 975, 845 995
        C 700 1012, 540 1005, 440 960
        C 345 918, 305 845, 340 805 Z
      " />

      <!-- Subtle Shenzhen Boundary Line -->
      <path d="M 650 110 C 740 105, 810 62, 920 68 C 1020 74, 1120 88, 1240 82"
        fill="none" class="geo-border" stroke-width="2.5" stroke-dasharray="8 6" />

      <!-- Subtle Regional Watermarks -->
      <text x="1220" y="130" class="geo-watermark">${lang === 'en' ? 'New Territories' : '新界 · New Territories'}</text>
      <text x="1150" y="645" class="geo-watermark">${lang === 'en' ? 'Kowloon' : '九龍 · Kowloon'}</text>
      <text x="165" y="728" class="geo-watermark">${lang === 'en' ? 'Lantau Island' : '大嶼山 · Lantau Island'}</text>
      <text x="1135" y="925" class="geo-watermark">${lang === 'en' ? 'Hong Kong Island' : '香港島 · Hong Kong Island'}</text>
      <text x="1030" y="772" class="geo-water-label">${lang === 'en' ? 'Victoria Harbour' : '維多利亞港'}</text>
    </g>
  `;
}

/**
 * Landmark micro-badges for Airport, Disneyland, Tung Chung, Racecourse
 */
function renderLandmarkBadges() {
  return `
    <g class="map-landmarks" aria-hidden="true">
      <!-- Airport Icon near AIR -->
      <g transform="translate(82, 608)">
        <rect x="-12" y="-12" width="24" height="24" rx="6" fill="#00888A" />
        <path d="M-6 2 L-1 0 L-1 -6 L1 -6 L1 0 L6 2 L6 4 L1 2.5 L1 5.5 L3 7 L3 8 L0 7 L-3 8 L-3 7 L-1 5.5 L-1 2.5 L-6 4 Z" fill="#FFFFFF" />
      </g>
      <!-- Disneyland Icon near DIS -->
      <g transform="translate(355, 718)">
        <rect x="-12" y="-12" width="24" height="24" rx="6" fill="#F173AC" />
        <circle cx="-4.5" cy="-3.5" r="3" fill="#FFFFFF" />
        <circle cx="4.5" cy="-3.5" r="3" fill="#FFFFFF" />
        <circle cx="0" cy="2" r="5" fill="#FFFFFF" />
      </g>
      <!-- Ngong Ping / Cable Car Icon near TUC -->
      <g transform="translate(175, 712)">
        <rect x="-12" y="-12" width="24" height="24" rx="6" fill="#1E3A5F" />
        <line x1="-8" y1="-5" x2="8" y2="-5" stroke="#FFFFFF" stroke-width="1.6" />
        <line x1="0" y1="-5" x2="0" y2="-1" stroke="#FFFFFF" stroke-width="1.6" />
        <rect x="-5.5" y="-1" width="11" height="8" rx="2" fill="none" stroke="#FFFFFF" stroke-width="1.6" />
      </g>
    </g>
  `;
}

/**
 * Render the full interactive SVG Hong Kong MTR network map
 */
export function renderMtrNetworkSvg({
  lang = 'tc',
  origin = null,
  dest = null,
  activeRoute = null,
  selectedStation = null,
  nearestStation = null,
} = {}) {
  const hasRoute = Boolean(activeRoute && activeRoute.segments?.length);
  const routeStationSet = new Set(activeRoute?.stations || []);

  // 1. Base rounded octilinear tracks
  const tracksSvg = TRACK_SEGMENTS.map((seg) => {
    const line = LINES[seg.line];
    const d = buildRoundedPath(seg.pts, 18);
    const dash = seg.dashed ? 'stroke-dasharray="7 5"' : '';
    const opacity = hasRoute ? '0.18' : '0.94';
    return `<path d="${d}" fill="none" stroke="${line.color}" stroke-width="${seg.dashed ? 4.5 : 7.5}" stroke-linecap="round" stroke-linejoin="round" ${dash} opacity="${opacity}" />`;
  }).join('');

  // 2. Pedestrian walking transfer bridges (CEN <-> HOK, TST <-> ETS)
  const walkBridgesSvg = [
    ['CEN', 'HOK'],
    ['TST', 'ETS'],
  ]
    .map(([a, b]) => {
      const [x1, y1] = MAP_COORDS[a];
      const [x2, y2] = MAP_COORDS[b];
      return `
        <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--surface)" stroke-width="8" stroke-linecap="round" opacity="${hasRoute ? 0.35 : 0.9}" />
        <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--text-secondary)" stroke-width="3.2" stroke-dasharray="4 4" stroke-linecap="round" opacity="${hasRoute ? 0.4 : 0.85}" />
      `;
    })
    .join('');

  // 3. Highlighted active route overlay (with luminous halo + animated flow)
  let highlightSvg = '';
  if (hasRoute) {
    highlightSvg = activeRoute.segments
      .map((seg) => {
        if (seg.type === 'ride') {
          const line = LINES[seg.line];
          const pts = seg.stations.map((code) => MAP_COORDS[code]).filter(Boolean);
          const d = buildRoundedPath(pts, 14);
          return `
            <path d="${d}" fill="none" stroke="${line.color}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round" opacity="0.26" />
            <path d="${d}" fill="none" stroke="${line.color}" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round" />
            <path d="${d}" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="10 14" opacity="0.85" class="route-flow-dash" />
          `;
        }
        if (seg.type === 'walk') {
          const [x1, y1] = MAP_COORDS[seg.from];
          const [x2, y2] = MAP_COORDS[seg.to];
          return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--brand)" stroke-width="6" stroke-dasharray="6 4" stroke-linecap="round" />`;
        }
        return '';
      })
      .join('');
  }

  // 4. GPS Nearest Station Radar Halo
  let gpsHaloSvg = '';
  if (nearestStation && MAP_COORDS[nearestStation]) {
    const [gx, gy] = MAP_COORDS[nearestStation];
    gpsHaloSvg = `
      <g class="map-gps-halo" aria-hidden="true">
        <circle cx="${gx}" cy="${gy}" r="30" fill="rgba(59, 130, 246, 0.16)" stroke="rgba(59, 130, 246, 0.45)" stroke-width="1.8" />
        <circle cx="${gx}" cy="${gy}" r="16" fill="rgba(59, 130, 246, 0.25)" />
      </g>
    `;
  }

  // 5. Station nodes (capsule pills for interchanges, crisp circles for regular stations) & bilingual stacked labels
  const nodesSvg = Object.keys(STATIONS)
    .map((code) => {
      const coords = MAP_COORDS[code];
      if (!coords) return '';
      const [x, y] = coords;
      const sta = STATIONS[code];
      const lines = STATION_LINES[code] || [];
      const pill = INTERCHANGE_MAP[code];
      const isOrigin = code === origin;
      const isDest = code === dest;
      const isOnRoute = routeStationSet.has(code);
      const isCurrent = code === selectedStation;

      const nodeOpacity = hasRoute && !isOnRoute && !isOrigin && !isDest ? '0.28' : '1';
      const primaryColor = LINES[lines[0]]?.color || '#64748B';

      // Node shape
      let markerSvg = '';
      if (isOrigin || isDest) {
        const pinColor = isOrigin ? '#AC1E2D' : '#0071CE';
        markerSvg = `
          <circle cx="${x}" cy="${y}" r="11" fill="${pinColor}" stroke="#FFFFFF" stroke-width="3.2" />
          <circle cx="${x}" cy="${y}" r="4" fill="#FFFFFF" />
        `;
      } else if (pill) {
        markerSvg = `
          <rect x="${pill.x - pill.w / 2}" y="${pill.y - pill.h / 2}" width="${pill.w}" height="${pill.h}" rx="${Math.min(pill.w, pill.h) / 2}"
            class="map-interchange-pill" stroke-width="2.6" />
        `;
      } else {
        markerSvg = `
          <circle cx="${x}" cy="${y}" r="5.8" class="map-station-dot" stroke="${primaryColor}" stroke-width="2.8" />
        `;
      }

      // Label coordinates
      const pos = LABEL_POS[code] || 'top';
      let lx = x;
      let ly = y - 16;
      let anchor = 'middle';
      if (pos === 'bottom') {
        ly = y + 23;
      } else if (pos === 'left') {
        lx = x - (pill ? pill.w / 2 + 7 : 12);
        ly = y - 1;
        anchor = 'end';
      } else if (pos === 'right') {
        lx = x + (pill ? pill.w / 2 + 7 : 12);
        ly = y - 1;
        anchor = 'start';
      }

      const mainLabel = lang === 'en' ? sta.en : sta.tc;
      const subLabel = lang === 'en' ? sta.tc : sta.en;
      const mainSize = isOrigin || isDest || pill ? 13 : 11.5;

      // Pin callout above Origin / Destination
      let pinSvg = '';
      if (isOrigin || isDest) {
        const pinColor = isOrigin ? '#AC1E2D' : '#0071CE';
        const pinText = isOrigin ? (lang === 'en' ? 'FROM' : '起點') : (lang === 'en' ? 'TO' : '終點');
        pinSvg = `
          <g transform="translate(${x}, ${y - 26})" class="map-pin-badge">
            <rect x="-22" y="-12" width="44" height="20" rx="10" fill="${pinColor}" stroke="#FFFFFF" stroke-width="2" />
            <text y="2" text-anchor="middle" fill="#FFFFFF" font-size="10.5" font-weight="800">${pinText}</text>
          </g>
        `;
      }

      const currentRing =
        isCurrent && !isOrigin && !isDest
          ? `<circle cx="${x}" cy="${y}" r="14" fill="none" stroke="var(--brand)" stroke-width="2" stroke-dasharray="3 2.5" />`
          : '';

      return `
        <g class="map-station-node" data-map-sta="${code}" opacity="${nodeOpacity}" role="button" tabindex="0" aria-label="${escapeXml(getStationName(code, lang))}">
          <circle cx="${x}" cy="${y}" r="22" fill="transparent" />
          ${currentRing}
          ${markerSvg}
          <text x="${lx}" y="${ly}" text-anchor="${anchor}" class="map-station-label" font-size="${mainSize}" font-weight="${isOrigin || isDest || pill || isOnRoute ? 800 : 700}">${escapeXml(mainLabel)}</text>
          <text x="${lx}" y="${ly + 11.5}" text-anchor="${anchor}" class="map-station-sublabel" font-size="8.8">${escapeXml(subLabel)}</text>
          ${pinSvg}
        </g>
      `;
    })
    .join('');

  return `
    <svg id="mtr-network-svg" viewBox="0 0 ${MAP_WIDTH} ${MAP_HEIGHT}" class="mtr-network-svg" xmlns="http://www.w3.org/2000/svg">
      <g id="mtr-map-viewport">
        ${renderGeographyBackdrop(lang)}
        ${renderLandmarkBadges()}
        ${walkBridgesSvg}
        ${tracksSvg}
        ${highlightSvg}
        ${gpsHaloSvg}
        ${nodesSvg}
      </g>
    </svg>
  `;
}

function escapeXml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
