/**
 * Interactive Hong Kong MTR Schematic Network Map (SVG)
 * All 10 Heavy Rail Lines · All 98 Stations
 * Tap any station to set Origin / Destination or inspect live arrivals.
 */

import { LINES, STATIONS, STATION_LINES, getStationName } from '../data/mtr-data.js';

export const MAP_WIDTH = 1320;
export const MAP_HEIGHT = 910;

/**
 * Hand-crafted schematic coordinates for all 98 HK MTR stations
 */
export const MAP_COORDS = {
  // Island Line (horizontal spine y=745)
  KET: [275, 745],
  HKU: [330, 745],
  SYP: [385, 745],
  SHW: [440, 745],
  CEN: [505, 745],
  ADM: [590, 745],
  WAC: [655, 745],
  CAB: [710, 745],
  TIH: [760, 745],
  FOH: [810, 745],
  NOP: [865, 745],
  QUB: [925, 745],
  TAK: [980, 745],
  SWH: [1030, 745],
  SKW: [1080, 745],
  HFC: [1135, 745],
  CHW: [1195, 745],

  // South Island Line
  OCP: [625, 815],
  WCH: [575, 855],
  LET: [510, 870],
  SOH: [445, 870],

  // Tsuen Wan Line
  TSW: [320, 315],
  TWH: [375, 315],
  KWH: [405, 355],
  KWF: [405, 395],
  LAK: [385, 440],
  MEF: [425, 465],
  LCK: [465, 465],
  CSW: [505, 465],
  SSP: [545, 465],
  PRE: [590, 465],
  MOK: [590, 510],
  YMT: [590, 555],
  JOR: [590, 595],
  TST: [590, 635],

  // Tung Chung Line & Airport Express & Disneyland
  AWE: [70, 480],
  AIR: [70, 540],
  TUC: [95, 620],
  SUN: [210, 575],
  DIS: [255, 650],
  TSY: [295, 515],
  NAC: [445, 525],
  OLY: [445, 570],
  KOW: [445, 625],
  HOK: [445, 700],

  // Kwun Tong Line
  WHA: [730, 635],
  HOM: [690, 595],
  SKM: [645, 465],
  KOT: [700, 485],
  LOF: [745, 485],
  WTS: [790, 485],
  DIH: [835, 485],
  CHH: [885, 485],
  KOB: [930, 515],
  NTK: [965, 545],
  KWT: [1000, 575],
  LAT: [1035, 605],
  YAT: [1075, 635],
  TIK: [1130, 635],

  // Tseung Kwan O Line
  TKO: [1185, 635],
  HAH: [1225, 585],
  POA: [1255, 535],
  LHP: [1255, 675],

  // East Rail Line
  LMC: [545, 60],
  LOW: [665, 60],
  SHS: [665, 115],
  FAN: [665, 160],
  TWO: [665, 205],
  TAP: [665, 250],
  UNI: [700, 295],
  FOT: [700, 345],
  RAC: [755, 345],
  SHT: [700, 390],
  TAW: [700, 435],
  MKK: [660, 540],
  HUH: [660, 635],
  EXC: [660, 700],

  // Tuen Ma Line (East + West)
  WKS: [995, 175],
  MOS: [955, 210],
  HEO: [915, 245],
  TSH: [875, 280],
  SHM: [840, 320],
  CIO: [815, 360],
  STW: [785, 398],
  CKT: [745, 422],
  HIK: [765, 458],
  KAT: [835, 540],
  SUW: [785, 568],
  TKW: [740, 590],
  ETS: [555, 635],
  AUS: [495, 595],
  TWW: [350, 370],
  KSR: [320, 270],
  YUL: [265, 225],
  LOP: [205, 225],
  TIS: [145, 225],
  SIH: [95, 270],
  TUM: [95, 325],
};

/**
 * Polyline segments per line for clean visual drawing (handles branches cleanly)
 */
const LINE_PATHS = [
  { line: 'ISL', stops: ['KET', 'HKU', 'SYP', 'SHW', 'CEN', 'ADM', 'WAC', 'CAB', 'TIH', 'FOH', 'NOP', 'QUB', 'TAK', 'SWH', 'SKW', 'HFC', 'CHW'] },
  { line: 'SIL', stops: ['ADM', 'OCP', 'WCH', 'LET', 'SOH'] },
  { line: 'TWL', stops: ['TSW', 'TWH', 'KWH', 'KWF', 'LAK', 'MEF', 'LCK', 'CSW', 'SSP', 'PRE', 'MOK', 'YMT', 'JOR', 'TST', 'ADM', 'CEN'] },
  { line: 'KTL', stops: ['WHA', 'HOM', 'YMT', 'MOK', 'PRE', 'SKM', 'KOT', 'LOF', 'WTS', 'DIH', 'CHH', 'KOB', 'NTK', 'KWT', 'LAT', 'YAT', 'TIK'] },
  { line: 'TKL', stops: ['NOP', 'QUB', 'YAT', 'TIK', 'TKO', 'HAH', 'POA'] },
  { line: 'TKL', stops: ['TKO', 'LHP'] },
  { line: 'TCL', stops: ['TUC', 'SUN', 'TSY', 'LAK', 'NAC', 'OLY', 'KOW', 'HOK'] },
  { line: 'AEL', stops: ['AWE', 'AIR', 'TSY', 'KOW', 'HOK'], offset: -6 },
  { line: 'DRL', stops: ['SUN', 'DIS'] },
  { line: 'EAL', stops: ['LOW', 'SHS', 'FAN', 'TWO', 'TAP', 'UNI', 'FOT', 'SHT', 'TAW', 'KOT', 'MKK', 'HUH', 'EXC', 'ADM'] },
  { line: 'EAL', stops: ['LMC', 'SHS'] },
  { line: 'EAL', stops: ['UNI', 'RAC', 'SHT'], dashed: true },
  { line: 'TML', stops: ['WKS', 'MOS', 'HEO', 'TSH', 'SHM', 'CIO', 'STW', 'CKT', 'TAW', 'HIK', 'DIH', 'KAT', 'SUW', 'TKW', 'HOM', 'HUH', 'ETS', 'AUS', 'NAC', 'MEF', 'TWW', 'KSR', 'YUL', 'LOP', 'TIS', 'SIH', 'TUM'] },
];

/**
 * Label placement hints to avoid overlaps on dense Kowloon/HK Island corridors
 * Values: 'top' | 'bottom' | 'left' | 'right'
 */
const LABEL_POS = {
  KET: 'bottom', HKU: 'top', SYP: 'bottom', SHW: 'top', CEN: 'bottom', ADM: 'bottom',
  WAC: 'top', CAB: 'bottom', TIH: 'top', FOH: 'bottom', NOP: 'bottom', QUB: 'bottom',
  TAK: 'top', SWH: 'bottom', SKW: 'top', HFC: 'bottom', CHW: 'bottom',
  HOK: 'left', KOW: 'left', OLY: 'left', NAC: 'left', AUS: 'left',
  PRE: 'left', MOK: 'left', YMT: 'left', JOR: 'left', TST: 'right', ETS: 'bottom',
  HUH: 'bottom', MKK: 'left', EXC: 'right', HOM: 'right', WHA: 'right',
  SKM: 'top', KOT: 'top', LOF: 'bottom', WTS: 'top', DIH: 'top', CHH: 'top',
  MEF: 'bottom', LCK: 'top', CSW: 'bottom', SSP: 'top', LAK: 'left',
  KWF: 'right', KWH: 'right', TWH: 'top', TSW: 'top',
  KOB: 'right', NTK: 'right', KWT: 'right', LAT: 'right', YAT: 'bottom', TIK: 'bottom',
  TKO: 'bottom', HAH: 'right', POA: 'right', LHP: 'right',
  TAW: 'left', SHT: 'left', FOT: 'left', RAC: 'right', UNI: 'left',
  TAP: 'left', TWO: 'left', FAN: 'left', SHS: 'left', LOW: 'right', LMC: 'left',
  WKS: 'right', MOS: 'right', HEO: 'right', TSH: 'right', SHM: 'right',
  CIO: 'right', STW: 'right', CKT: 'bottom', HIK: 'bottom',
  KAT: 'right', SUW: 'right', TKW: 'right',
  TUM: 'left', SIH: 'left', TIS: 'top', LOP: 'top', YUL: 'top', KSR: 'right', TWW: 'left',
  TUC: 'bottom', SUN: 'top', DIS: 'right', TSY: 'top', AIR: 'right', AWE: 'right',
  OCP: 'right', WCH: 'right', LET: 'bottom', SOH: 'left',
};

/**
 * Render the interactive SVG Hong Kong MTR network map
 */
export function renderMtrNetworkSvg({ lang = 'tc', origin = null, dest = null, activeRoute = null, selectedStation = null } = {}) {
  const hasRoute = Boolean(activeRoute && activeRoute.segments?.length);
  const routeStationSet = new Set(activeRoute?.stations || []);

  // Build base dim/normal lines
  const baseLinesSvg = LINE_PATHS.map((p) => {
    const line = LINES[p.line];
    const off = p.offset || 0;
    const pts = p.stops
      .map((code) => {
        const [x, y] = MAP_COORDS[code];
        return `${x + off},${y + off}`;
      })
      .join(' ');
    const dash = p.dashed ? 'stroke-dasharray="6 5"' : '';
    const opacity = hasRoute ? '0.2' : '0.88';
    return `<polyline points="${pts}" fill="none" stroke="${line.color}" stroke-width="${p.dashed ? 4 : 6.5}" stroke-linecap="round" stroke-linejoin="round" ${dash} opacity="${opacity}" />`;
  }).join('');

  // Walking interchange dashed connectors (CEN-HOK, TST-ETS)
  const walkConnectors = [
    ['CEN', 'HOK'],
    ['TST', 'ETS'],
  ]
    .map(([a, b]) => {
      const [x1, y1] = MAP_COORDS[a];
      const [x2, y2] = MAP_COORDS[b];
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--text-muted)" stroke-width="3" stroke-dasharray="4 4" opacity="${hasRoute ? 0.35 : 0.7}" />`;
    })
    .join('');

  // Active highlighted route overlay
  let highlightSvg = '';
  if (hasRoute) {
    highlightSvg = activeRoute.segments
      .map((seg) => {
        if (seg.type === 'ride') {
          const line = LINES[seg.line];
          const pts = seg.stations
            .map((code) => {
              const [x, y] = MAP_COORDS[code];
              return `${x},${y}`;
            })
            .join(' ');
          return `
            <polyline points="${pts}" fill="none" stroke="${line.color}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" opacity="0.28" />
            <polyline points="${pts}" fill="none" stroke="${line.color}" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round" />
          `;
        }
        if (seg.type === 'walk') {
          const [x1, y1] = MAP_COORDS[seg.from];
          const [x2, y2] = MAP_COORDS[seg.to];
          return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--brand)" stroke-width="5" stroke-dasharray="6 4" />`;
        }
        return '';
      })
      .join('');
  }

  // Station nodes & labels
  const nodesSvg = Object.keys(STATIONS)
    .map((code) => {
      const coords = MAP_COORDS[code];
      if (!coords) return '';
      const [x, y] = coords;
      const lines = STATION_LINES[code] || [];
      const isInterchange = lines.length > 1;
      const isOrigin = code === origin;
      const isDest = code === dest;
      const isOnRoute = routeStationSet.has(code);
      const isCurrent = code === selectedStation;

      const nodeOpacity = hasRoute && !isOnRoute && !isOrigin && !isDest ? '0.32' : '1';
      const primaryColor = LINES[lines[0]]?.color || '#666';
      const r = isOrigin || isDest ? 9.5 : isInterchange ? 7.5 : 5.5;
      const strokeW = isOrigin || isDest ? 3.5 : isInterchange ? 3 : 2.5;
      const fill = isOrigin ? '#16A34A' : isDest ? '#DC2626' : 'var(--surface)';
      const stroke = isOrigin || isDest ? '#FFFFFF' : isInterchange ? 'var(--text-primary)' : primaryColor;

      const name = getStationName(code, lang);
      const pos = LABEL_POS[code] || 'top';
      let lx = x;
      let ly = y - 12;
      let anchor = 'middle';
      if (pos === 'bottom') {
        ly = y + 20;
      } else if (pos === 'left') {
        lx = x - 12;
        ly = y + 4;
        anchor = 'end';
      } else if (pos === 'right') {
        lx = x + 12;
        ly = y + 4;
        anchor = 'start';
      }

      const fontSize = isOrigin || isDest || isInterchange ? 12.5 : 11;
      const fontWeight = isOrigin || isDest || isInterchange || isOnRoute ? 800 : 600;

      // Origin/Destination badge pin above node
      let pinSvg = '';
      if (isOrigin || isDest) {
        const pinColor = isOrigin ? '#16A34A' : '#DC2626';
        const pinText = isOrigin ? (lang === 'en' ? 'A' : '起') : (lang === 'en' ? 'B' : '終');
        pinSvg = `
          <g transform="translate(${x}, ${y - 22})" class="map-pin">
            <circle r="11" fill="${pinColor}" stroke="#FFFFFF" stroke-width="2.2" />
            <text y="4" text-anchor="middle" fill="#FFFFFF" font-size="11" font-weight="800">${pinText}</text>
          </g>
        `;
      }

      const currentRing = isCurrent && !isOrigin && !isDest
        ? `<circle cx="${x}" cy="${y}" r="${r + 4.5}" fill="none" stroke="var(--brand)" stroke-width="2" stroke-dasharray="3 2" />`
        : '';

      return `
        <g class="map-station-node" data-map-sta="${code}" opacity="${nodeOpacity}" role="button" tabindex="0" aria-label="${escapeXml(name)}">
          <circle cx="${x}" cy="${y}" r="18" fill="transparent" />
          ${currentRing}
          <circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}" />
          <text x="${lx}" y="${ly}" text-anchor="${anchor}" class="map-station-label" font-size="${fontSize}" font-weight="${fontWeight}">${escapeXml(name)}</text>
          ${pinSvg}
        </g>
      `;
    })
    .join('');

  return `
    <svg id="mtr-network-svg" viewBox="0 0 ${MAP_WIDTH} ${MAP_HEIGHT}" class="mtr-network-svg" xmlns="http://www.w3.org/2000/svg">
      <g id="mtr-map-viewport">
        ${walkConnectors}
        ${baseLinesSvg}
        ${highlightSvg}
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
