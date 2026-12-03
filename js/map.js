/**
 * Interactive Hong Kong MTR Schematic Network Map
 * Modeled closely on the iconic Hong Kong MTR System Map geometry (horizontal NT East/West,
 * aligned mid-Kowloon spine, vertical East Rail / Nathan Rd / East Kowloon corridors,
 * parallel AEL+TCL / TWL+KTL / KTL+TKL / ISL+TKL tracks, Light Rail & HSR subtle accents)
 * with custom Light & Dark modern transit styling.
 *
 * Covers all 10 Heavy Rail Lines · All 98 Stations.
 */

import { LINES, STATIONS, STATION_LINES, getStationName } from '../data/mtr-data.js';

export const MAP_WIDTH = 1680;
export const MAP_HEIGHT = 1060;

/**
 * Exact schematic coordinates matching the iconic Hong Kong MTR System Map layout
 */
export const MAP_COORDS = {
  // === Top-Left: Tuen Ma Line West Loop ===
  TIS: [208, 178],
  SIH: [176, 272],
  TUM: [176, 355],
  LOP: [236, 224],
  YUL: [236, 272],
  KSR: [236, 336],
  TWW: [262, 392],

  // === Top-Center: East Rail Line (Horizontal North -> Vertical Spine) ===
  LOW: [592, 185],
  LMC: [548, 218],
  SHS: [668, 185],
  FAN: [740, 185],
  TWO: [812, 185],
  TAP: [884, 185],
  UNI: [960, 185],
  FOT: [1016, 260],
  RAC: [1054, 260],
  SHT: [1016, 326],
  TAW: [1016, 386],

  // === Top-Right: Tuen Ma Line East (Horizontal -> Vertical into TAW) ===
  WKS: [1558, 185],
  MOS: [1484, 185],
  HEO: [1410, 185],
  TSH: [1336, 185],
  SHM: [1262, 185],
  CIO: [1188, 185],
  STW: [1135, 258],
  CKT: [1135, 326],

  // === Mid Horizontal Spine (y = 452): Tsuen Wan Line + Kwun Tong Line ===
  TSW: [268, 452],
  TWH: [342, 452],
  KWH: [414, 452],
  KWF: [486, 452],
  LAK: [558, 452],
  MEF: [628, 452],
  LCK: [692, 452],
  CSW: [764, 452],
  SSP: [834, 452],

  // Kwun Tong Line East Horizontal (y = 452)
  SKM: [942, 452],
  KOT: [1016, 452],
  LOF: [1082, 452],
  WTS: [1144, 452],
  DIH: [1234, 452],
  CHH: [1302, 452],

  // === Central Kowloon Verticals ===
  PRE: [874, 496],
  MOK: [874, 548],
  YMT: [874, 598],
  JOR: [874, 646],
  TST: [874, 696],

  MKK: [1016, 548],
  HUH: [992, 696],
  EXC: [902, 775],

  // Tuen Ma Line Mid-Kowloon Sweep
  HIK: [1110, 405],
  KAT: [1234, 515],
  SUW: [1180, 566],
  TKW: [1128, 616],
  HOM: [1048, 634],
  WHA: [1112, 668],
  ETS: [915, 722],
  AUS: [780, 686],

  // === West Kowloon / Lantau (TCL + AEL + DRL) ===
  NAC: [622, 520],
  OLY: [622, 600],
  KOW: [622, 678],
  HOK: [740, 776],

  TSY: [468, 514],
  SUN: [396, 586],
  DIS: [452, 646],
  AWE: [305, 578],
  AIR: [260, 634],
  TUC: [292, 688],

  // === East Kowloon Vertical & Tseung Kwan O ===
  KOB: [1352, 494],
  NTK: [1352, 542],
  KWT: [1352, 590],
  LAT: [1352, 636],
  YAT: [1394, 662],
  TIK: [1462, 662],
  TKO: [1525, 662],
  HAH: [1565, 572],
  POA: [1565, 504],
  LHP: [1565, 718],

  // === Bottom Spine (y = 824): Island Line ===
  KET: [416, 824],
  HKU: [494, 824],
  SYP: [574, 824],
  SHW: [656, 824],
  CEN: [740, 824],
  ADM: [824, 824],
  WAC: [894, 824],
  CAB: [964, 824],
  TIH: [1034, 824],
  FOH: [1104, 824],
  NOP: [1174, 824],
  QUB: [1252, 824],
  TAK: [1330, 824],
  SWH: [1408, 824],
  SKW: [1494, 876],
  HFC: [1558, 922],
  CHW: [1558, 982],

  // === South Island Line ===
  OCP: [872, 898],
  WCH: [782, 950],
  LET: [656, 982],
  SOH: [566, 982],
};

/**
 * Smooth SVG path generator with rounded corners (quadratic Bézier arcs)
 */
function buildRoundedPath(points, radius = 20) {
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

    const r = Math.min(radius, len1 * 0.46, len2 * 0.46);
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

function resolvePoints(seq) {
  return seq.map((item) => (Array.isArray(item) ? item : MAP_COORDS[item]));
}

/**
 * Iconic Hong Kong MTR System Map octilinear track segments
 */
const TRACK_SEGMENTS = [
  // Island Line (Blue)
  {
    line: 'ISL',
    pts: resolvePoints([
      'KET', 'HKU', 'SYP', 'SHW', 'CEN', 'ADM', 'WAC', 'CAB', 'TIH', 'FOH',
      'NOP', 'QUB', 'TAK', 'SWH', [1458, 824], 'SKW', [1558, 892], 'HFC', 'CHW',
    ]),
  },
  // South Island Line (Lime)
  {
    line: 'SIL',
    pts: resolvePoints(['ADM', [872, 824], 'OCP', [872, 950], 'WCH', [720, 950], [690, 982], 'LET', 'SOH']),
  },
  // Tsuen Wan Line (Red) — left parallel lane on PRE-MOK-YMT
  {
    line: 'TWL',
    pts: resolvePoints([
      'TSW', 'TWH', 'KWH', 'KWF', 'LAK', 'MEF', 'LCK', 'CSW', 'SSP',
      [868, 452], [868, 496], [868, 548], [868, 598], [868, 646], [868, 696],
      [868, 795], [824, 816], [740, 816],
    ]),
  },
  // Kwun Tong Line (Green) — right parallel lane on PRE-MOK-YMT, continues horizontally on y=452
  {
    line: 'KTL',
    pts: resolvePoints([
      'WHA', [1072, 634], 'HOM', [880, 634], [880, 598], [880, 548], [880, 496],
      [880, 452], 'SKM', 'KOT', 'LOF', 'WTS', 'DIH', 'CHH',
      [1352, 452], 'KOB', 'NTK', 'KWT', 'LAT', [1352, 656], [1394, 656], [1462, 656],
    ]),
  },
  // Tseung Kwan O Line (Purple) — parallel below ISL on NOP/QUB & below KTL on YAT/TIK
  {
    line: 'TKL',
    pts: resolvePoints([
      [1174, 833], [1252, 833], [1328, 833], [1352, 808], [1352, 688],
      [1378, 667], [1394, 667], [1462, 667], [1525, 667], [1565, 667], 'HAH', 'POA',
    ]),
  },
  {
    line: 'TKL',
    pts: resolvePoints([[1525, 667], [1565, 688], 'LHP']),
  },
  // Tung Chung Line (Orange) — lower parallel lane on TSY -> KOW -> HOK
  {
    line: 'TCL',
    pts: resolvePoints([
      'TUC', 'SUN', 'TSY', [530, 461], [558, 461], [628, 461],
      [628, 520], [628, 600], [628, 678], [628, 770], [740, 770],
    ]),
  },
  // Airport Express (Teal) — upper parallel lane beside TCL
  {
    line: 'AEL',
    pts: resolvePoints([
      'AWE', 'AIR', [318, 654], [461, 507], [526, 452], [617, 452],
      [617, 678], [617, 781], [740, 781],
    ]),
  },
  // Disneyland Resort Line (Pink)
  {
    line: 'DRL',
    pts: resolvePoints(['SUN', [452, 586], 'DIS']),
  },
  // East Rail Line (Sky Blue) — Horizontal north -> Vertical spine -> 45° cross-harbour to ADM
  {
    line: 'EAL',
    pts: resolvePoints([
      'LOW', 'SHS', 'FAN', 'TWO', 'TAP', 'UNI', [1016, 185],
      'FOT', 'SHT', 'TAW', 'KOT', 'MKK', [1016, 666], 'HUH', 'EXC', [854, 824], 'ADM',
    ]),
  },
  {
    line: 'EAL',
    pts: resolvePoints(['LMC', [668, 218], 'SHS']),
  },
  {
    line: 'EAL',
    pts: resolvePoints([[1016, 224], [1054, 240], 'RAC', [1054, 282], [1016, 298]]),
    dashed: true,
  },
  // Tuen Ma Line (Brown) — West loop -> Horizontal above TWL -> Kowloon sweep -> Horizontal top-right
  {
    line: 'TML',
    pts: resolvePoints([
      'TUM', 'SIH', [176, 178], 'TIS', [236, 178], 'LOP', 'YUL', 'KSR',
      [236, 392], 'TWW', [628, 392], 'MEF', 'NAC', [622, 540], 'AUS',
      [808, 722], 'ETS', [966, 722], 'HUH', 'HOM', [1096, 634], 'TKW',
      'SUW', 'KAT', 'DIH', [1234, 405], 'HIK', [1016, 405], 'TAW',
      [1016, 358], [1135, 358], 'CKT', 'STW', [1135, 185], 'CIO',
      'SHM', 'TSH', 'HEO', 'MOS', 'WKS',
    ]),
  },
];

/**
 * Iconic white-pill interchange capsules spanning parallel tracks
 */
const INTERCHANGE_PILLS = [
  { code: 'CEN', x: 740, y: 820, w: 15, h: 24 },
  { code: 'HOK', x: 740, y: 775, w: 15, h: 24 },
  { code: 'ADM', x: 824, y: 821, w: 26, h: 17 },
  { code: 'NOP', x: 1174, y: 828, w: 15, h: 24 },
  { code: 'QUB', x: 1252, y: 828, w: 15, h: 24 },
  { code: 'PRE', x: 874, y: 496, w: 24, h: 15 },
  { code: 'MOK', x: 874, y: 548, w: 24, h: 15 },
  { code: 'YMT', x: 874, y: 598, w: 24, h: 15 },
  { code: 'LAK', x: 558, y: 456, w: 15, h: 24 },
  { code: 'MEF', x: 628, y: 452, w: 15, h: 24 },
  { code: 'NAC', x: 624, y: 520, w: 22, h: 15 },
  { code: 'KOW', x: 622, y: 678, w: 22, h: 15 },
  { code: 'TSY', x: 465, y: 511, w: 22, h: 16 },
  { code: 'SUN', x: 396, y: 586, w: 20, h: 16 },
  { code: 'KOT', x: 1016, y: 452, w: 22, h: 16 },
  { code: 'TAW', x: 1016, y: 386, w: 22, h: 16 },
  { code: 'DIH', x: 1234, y: 452, w: 22, h: 16 },
  { code: 'HOM', x: 1048, y: 634, w: 22, h: 16 },
  { code: 'HUH', x: 992, y: 696, w: 22, h: 16 },
  { code: 'YAT', x: 1394, y: 662, w: 15, h: 24 },
  { code: 'TIK', x: 1462, y: 662, w: 15, h: 24 },
];

const INTERCHANGE_MAP = Object.fromEntries(INTERCHANGE_PILLS.map((p) => [p.code, p]));

/**
 * Carefully tuned label placement for all 98 stations (zero overlap)
 */
const LABEL_POS = {
  TIS: 'top', SIH: 'left', TUM: 'left', LOP: 'right', YUL: 'right', KSR: 'right', TWW: 'right',
  LOW: 'top', LMC: 'bottom', SHS: 'top', FAN: 'bottom', TWO: 'bottom', TAP: 'bottom', UNI: 'bottom',
  FOT: 'left', RAC: 'right', SHT: 'left', TAW: 'left',
  WKS: 'bottom', MOS: 'bottom', HEO: 'bottom', TSH: 'bottom', SHM: 'bottom', CIO: 'bottom',
  STW: 'right', CKT: 'right',
  TSW: 'top', TWH: 'top', KWH: 'top', KWF: 'top', LAK: 'top', MEF: 'top',
  LCK: 'bottom', CSW: 'top', SSP: 'top',
  SKM: 'bottom', KOT: 'top', LOF: 'top', WTS: 'top', DIH: 'top', CHH: 'top',
  PRE: 'left', MOK: 'left', YMT: 'left', JOR: 'left', TST: 'right', ETS: 'bottom',
  MKK: 'left', HUH: 'right', EXC: 'right',
  HIK: 'top', KAT: 'right', SUW: 'right', TKW: 'right', HOM: 'top', WHA: 'right', AUS: 'top',
  NAC: 'right', OLY: 'right', KOW: 'left', HOK: 'right',
  TSY: 'right', SUN: 'left', DIS: 'bottom', AWE: 'top', AIR: 'left', TUC: 'bottom',
  KOB: 'right', NTK: 'right', KWT: 'right', LAT: 'right',
  YAT: 'bottom', TIK: 'bottom', TKO: 'top', HAH: 'left', POA: 'left', LHP: 'left',
  KET: 'bottom', HKU: 'bottom', SYP: 'bottom', SHW: 'bottom', CEN: 'bottom', ADM: 'bottom',
  WAC: 'bottom', CAB: 'bottom', TIH: 'bottom', FOH: 'bottom', NOP: 'bottom', QUB: 'bottom',
  TAK: 'bottom', SWH: 'bottom', SKW: 'left', HFC: 'left', CHW: 'left',
  OCP: 'right', WCH: 'bottom', LET: 'bottom', SOH: 'bottom',
};

/**
 * Stylized Hong Kong coastal geography backdrop matching the reference system map
 */
function renderGeographyBackdrop(lang) {
  return `
    <g class="map-geography" aria-hidden="true">
      <!-- Coastal Sea Base -->
      <rect x="-320" y="-220" width="${MAP_WIDTH + 640}" height="${MAP_HEIGHT + 440}" class="geo-sea" />

      <!-- Shenzhen / Mainland North Greyish-Soft Landmass -->
      <path class="geo-mainland" d="M 350 -100 L 1850 -100 L 1850 135 L 590 135 L 540 240 L 350 240 Z" />

      <!-- New Territories & Kowloon Landmass -->
      <path class="geo-land" d="
        M 110 140 C 110 120, 145 112, 240 112 L 545 112 L 595 140 L 1780 140 L 1780 735
        C 1675 745, 1615 752, 1540 745
        C 1465 738, 1385 718, 1320 718
        C 1225 718, 1140 745, 1020 745
        C 915 745, 845 738, 765 732
        C 685 726, 610 725, 595 660
        C 580 595, 588 525, 565 495
        C 535 462, 460 472, 375 470
        C 275 468, 175 452, 128 415
        C 102 392, 110 265, 110 140 Z
      " />

      <!-- Tsing Yi Island -->
      <path class="geo-land" d="
        M 426 495 C 455 478, 495 485, 505 512 C 514 536, 488 552, 456 548 C 425 544, 408 512, 426 495 Z
      " />

      <!-- Lantau Island -->
      <path class="geo-land" d="
        M 185 590 C 215 548, 285 526, 352 544 C 415 560, 480 605, 484 662
        C 488 712, 430 742, 345 744 C 245 746, 175 726, 156 672 C 145 638, 158 615, 185 590 Z
      " />

      <!-- Hong Kong Island -->
      <path class="geo-land" d="
        M 378 804 C 460 778, 630 764, 830 764
        C 1040 764, 1275 776, 1455 796
        C 1545 806, 1598 852, 1602 925
        C 1606 992, 1565 1032, 1465 1036
        C 1295 1044, 1085 1035, 920 1038
        C 750 1040, 560 1038, 470 1002
        C 385 968, 348 848, 378 804 Z
      " />

      <!-- Subtle Golden Light Rail (輕鐵) Schematic Accent on Top-Left -->
      <g class="geo-lightrail" fill="none" stroke="#D4A017" stroke-width="2.4" opacity="0.65">
        <path d="M 132 146 L 185 146 L 208 178 M 132 146 L 132 375 L 176 375 L 176 355" />
        <path d="M 132 212 L 176 212 M 132 272 L 236 272 M 132 325 L 176 325" />
      </g>

      <!-- Subtle Grey High Speed Rail (高鐵) Schematic Accent -->
      <path d="M 420 -40 L 420 278 Q 420 310 452 310 L 668 310 Q 702 310 702 344 L 702 685"
        fill="none" class="geo-hsr" stroke-width="4.5" stroke-linecap="round" opacity="0.5" />

      <!-- Subtle Shenzhen Boundary -->
      <path d="M 525 140 L 585 140 L 620 120 L 1060 120"
        fill="none" class="geo-border" stroke-width="2.2" stroke-dasharray="7 5" />

      <!-- Regional Watermarks -->
      <text x="380" y="180" class="geo-watermark">${lang === 'en' ? 'Shenzhen' : '深圳 · Shenzhen'}</text>
      <text x="775" y="316" class="geo-watermark">${lang === 'en' ? 'New Territories' : '新界 · New Territories'}</text>
      <text x="1105" y="542" class="geo-watermark">${lang === 'en' ? 'Kowloon' : '九龍 · Kowloon'}</text>
      <text x="180" y="762" class="geo-watermark">${lang === 'en' ? 'Lantau Island' : '大嶼山 · Lantau Island'}</text>
      <text x="1135" y="924" class="geo-watermark">${lang === 'en' ? 'Hong Kong Island' : '香港島 · Hong Kong Island'}</text>
    </g>
  `;
}

/**
 * Landmark micro-icons (Airport, Disneyland, Ngong Ping 360, Hong Kong West Kowloon HSR)
 */
function renderLandmarkBadges(lang) {
  return `
    <g class="map-landmarks" aria-hidden="true">
      <!-- Airport Icon -->
      <g transform="translate(232, 658)">
        <rect x="-12" y="-12" width="24" height="24" rx="6" fill="#00888A" />
        <path d="M-6 2 L-1 0 L-1 -6 L1 -6 L1 0 L6 2 L6 4 L1 2.5 L1 5.5 L3 7 L3 8 L0 7 L-3 8 L-3 7 L-1 5.5 L-1 2.5 L-6 4 Z" fill="#FFFFFF" />
      </g>
      <!-- Disneyland Icon -->
      <g transform="translate(452, 686)">
        <rect x="-12" y="-12" width="24" height="24" rx="6" fill="#F173AC" />
        <circle cx="-4.5" cy="-3.5" r="3" fill="#FFFFFF" />
        <circle cx="4.5" cy="-3.5" r="3" fill="#FFFFFF" />
        <circle cx="0" cy="2" r="5" fill="#FFFFFF" />
      </g>
      <!-- Ngong Ping 360 Cable Car Icon -->
      <g transform="translate(292, 730)">
        <rect x="-12" y="-12" width="24" height="24" rx="6" fill="#1E3A5F" />
        <line x1="-8" y1="-5" x2="8" y2="-5" stroke="#FFFFFF" stroke-width="1.6" />
        <line x1="0" y1="-5" x2="0" y2="-1" stroke="#FFFFFF" stroke-width="1.6" />
        <rect x="-5.5" y="-1" width="11" height="8" rx="2" fill="none" stroke="#FFFFFF" stroke-width="1.6" />
      </g>
      <!-- Hong Kong West Kowloon HSR Landmark -->
      <g transform="translate(702, 686)">
        <rect x="-13" y="-11" width="26" height="22" rx="6" fill="#334155" />
        <path d="M-7 4 L7 4 L5 -3 L-2 -3 Z" fill="#FFFFFF" />
        <text y="24" text-anchor="middle" class="map-station-sublabel" font-size="8.5">${lang === 'en' ? 'HK West Kowloon' : '香港西九龍'}</text>
      </g>
    </g>
  `;
}

/**
 * Render the interactive SVG Hong Kong MTR Network System Map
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
    const d = buildRoundedPath(seg.pts, 22);
    const dash = seg.dashed ? 'stroke-dasharray="7 5"' : '';
    const opacity = hasRoute ? '0.18' : '0.95';
    return `<path d="${d}" fill="none" stroke="${line.color}" stroke-width="${seg.dashed ? 4.5 : 7.5}" stroke-linecap="round" stroke-linejoin="round" ${dash} opacity="${opacity}" />`;
  }).join('');

  // 2. Pedestrian walking transfer bridges (CEN <-> HOK, TST <-> ETS, KOW <-> AUS)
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

  // 3. Highlighted active route overlay with animated light-flow dash
  let highlightSvg = '';
  if (hasRoute) {
    highlightSvg = activeRoute.segments
      .map((seg) => {
        if (seg.type === 'ride') {
          const line = LINES[seg.line];
          const pts = seg.stations.map((code) => MAP_COORDS[code]).filter(Boolean);
          const d = buildRoundedPath(pts, 14);
          return `
            <path d="${d}" fill="none" stroke="${line.color}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round" opacity="0.28" />
            <path d="${d}" fill="none" stroke="${line.color}" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round" />
            <path d="${d}" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="10 14" opacity="0.88" class="route-flow-dash" />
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
        <circle cx="${gx}" cy="${gy}" r="32" fill="rgba(59, 130, 246, 0.16)" stroke="rgba(59, 130, 246, 0.5)" stroke-width="1.8" class="gps-radar-pulse" />
        <circle cx="${gx}" cy="${gy}" r="16" fill="rgba(59, 130, 246, 0.25)" />
      </g>
    `;
  }

  // 5. All 98 station nodes & bilingual stacked labels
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

      const nodeOpacity = hasRoute && !isOnRoute && !isOrigin && !isDest ? '0.26' : '1';
      const primaryColor = LINES[lines[0]]?.color || '#64748B';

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
          <circle cx="${x}" cy="${y}" r="5.6" class="map-station-dot" stroke="${primaryColor}" stroke-width="2.8" />
        `;
      }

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
      const mainSize = isOrigin || isDest || pill ? 12.8 : 11.4;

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
          <text x="${lx}" y="${ly + 11.2}" text-anchor="${anchor}" class="map-station-sublabel" font-size="8.6">${escapeXml(subLabel)}</text>
          ${pinSvg}
        </g>
      `;
    })
    .join('');

  return `
    <svg id="mtr-network-svg" viewBox="0 0 ${MAP_WIDTH} ${MAP_HEIGHT}" class="mtr-network-svg" xmlns="http://www.w3.org/2000/svg">
      <g id="mtr-map-viewport">
        ${renderGeographyBackdrop(lang)}
        ${renderLandmarkBadges(lang)}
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
