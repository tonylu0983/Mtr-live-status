/**
 * Hong Kong MTR Route Planner (Dijkstra Multi-Criteria Routing)
 * Covers all 10 heavy rail lines, 98 stations, branch topologies (TKL & EAL),
 * and pedestrian walking interchanges (CEN <-> HOK, TST <-> ETS).
 */

import { LINES, STATION_LINES, WALKING_LINKS, getStationName } from '../data/mtr-data.js';

/**
 * Exact track adjacency per line (properly models branches on TKL and EAL)
 * Each entry is [stationA, stationB, approxMinutes]
 */
const LINE_EDGES = {
  ISL: chain(['KET', 'HKU', 'SYP', 'SHW', 'CEN', 'ADM', 'WAC', 'CAB', 'TIH', 'FOH', 'NOP', 'QUB', 'TAK', 'SWH', 'SKW', 'HFC', 'CHW'], 2),
  TWL: chain(['CEN', 'ADM', 'TST', 'JOR', 'YMT', 'MOK', 'PRE', 'SSP', 'CSW', 'LCK', 'MEF', 'LAK', 'KWF', 'KWH', 'TWH', 'TSW'], 2.2),
  KTL: chain(['WHA', 'HOM', 'YMT', 'MOK', 'PRE', 'SKM', 'KOT', 'LOF', 'WTS', 'DIH', 'CHH', 'KOB', 'NTK', 'KWT', 'LAT', 'YAT', 'TIK'], 2.2),
  TKL: [
    ...chain(['NOP', 'QUB', 'YAT', 'TIK', 'TKO'], 2.8),
    ['TKO', 'HAH', 2.2],
    ['HAH', 'POA', 2.2],
    ['TKO', 'LHP', 4.0],
  ],
  TCL: [
    ['HOK', 'KOW', 3],
    ['KOW', 'OLY', 2.5],
    ['OLY', 'NAC', 2.5],
    ['NAC', 'LAK', 3.5],
    ['LAK', 'TSY', 3],
    ['TSY', 'SUN', 6.5],
    ['SUN', 'TUC', 6],
  ],
  AEL: [
    ['HOK', 'KOW', 3],
    ['KOW', 'TSY', 7],
    ['TSY', 'AIR', 13],
    ['AIR', 'AWE', 4],
  ],
  DRL: [['SUN', 'DIS', 4.5]],
  SIL: [
    ['ADM', 'OCP', 4],
    ['OCP', 'WCH', 2],
    ['WCH', 'LET', 2.5],
    ['LET', 'SOH', 2],
  ],
  EAL: [
    ['ADM', 'EXC', 2.5],
    ['EXC', 'HUH', 3],
    ['HUH', 'MKK', 3],
    ['MKK', 'KOT', 3],
    ['KOT', 'TAW', 4],
    ['TAW', 'SHT', 2.5],
    ['SHT', 'FOT', 2.5],
    ['FOT', 'UNI', 4],
    // Racecourse loop (slightly higher weight so normal routes prefer Fo Tan unless RAC is origin/dest)
    ['SHT', 'RAC', 4.5],
    ['RAC', 'UNI', 5.5],
    ['UNI', 'TAP', 5.5],
    ['TAP', 'TWO', 2.5],
    ['TWO', 'FAN', 5],
    ['FAN', 'SHS', 2.5],
    ['SHS', 'LOW', 5],
    ['SHS', 'LMC', 7],
  ],
  TML: [
    ...chain(['WKS', 'MOS', 'HEO', 'TSH', 'SHM', 'CIO', 'STW', 'CKT', 'TAW'], 2.4),
    ['TAW', 'HIK', 2.5],
    ['HIK', 'DIH', 4.5],
    ...chain(['DIH', 'KAT', 'SUW', 'TKW', 'HOM', 'HUH', 'ETS', 'AUS', 'NAC', 'MEF'], 2.4),
    ['MEF', 'TWW', 4.5],
    ['TWW', 'KSR', 5.5],
    ['KSR', 'YUL', 3.5],
    ['YUL', 'LOP', 2],
    ['LOP', 'TIS', 3.5],
    ['TIS', 'SIH', 3.5],
    ['SIH', 'TUM', 2.5],
  ],
};

function chain(stations, minsPerHop) {
  const edges = [];
  for (let i = 0; i < stations.length - 1; i++) {
    edges.push([stations[i], stations[i + 1], minsPerHop]);
  }
  return edges;
}

// Build adjacency lookup: `${station}|${line}` -> [{ to, line, mins, type }]
const GRAPH = {};

function addEdge(uKey, edge) {
  if (!GRAPH[uKey]) GRAPH[uKey] = [];
  GRAPH[uKey].push(edge);
}

for (const [lineCode, edges] of Object.entries(LINE_EDGES)) {
  for (const [a, b, mins] of edges) {
    addEdge(`${a}|${lineCode}`, { key: `${b}|${lineCode}`, sta: b, line: lineCode, mins, type: 'ride' });
    addEdge(`${b}|${lineCode}`, { key: `${a}|${lineCode}`, sta: a, line: lineCode, mins, type: 'ride' });
  }
}

// Same-station line transfers
for (const [sta, lines] of Object.entries(STATION_LINES)) {
  if (lines.length < 2) continue;
  for (const l1 of lines) {
    for (const l2 of lines) {
      if (l1 === l2) continue;
      const isAel = l1 === 'AEL' || l2 === 'AEL';
      addEdge(`${sta}|${l1}`, {
        key: `${sta}|${l2}`,
        sta,
        line: l2,
        mins: isAel ? 7 : 4,
        type: 'transfer',
      });
    }
  }
}

// Pedestrian walking transfers (CEN <-> HOK, TST <-> ETS)
for (const [staA, staB] of Object.entries(WALKING_LINKS)) {
  const linesA = STATION_LINES[staA] || [];
  const linesB = STATION_LINES[staB] || [];
  for (const l1 of linesA) {
    for (const l2 of linesB) {
      addEdge(`${staA}|${l1}`, {
        key: `${staB}|${l2}`,
        sta: staB,
        line: l2,
        mins: 7,
        type: 'walk',
      });
    }
  }
}

/**
 * Run Dijkstra between origin and destination
 */
function findRoute(origin, dest, { transferPenalty = 4, walkPenalty = 7, allowAel = false } = {}) {
  if (!origin || !dest || origin === dest) return null;

  const startLines = STATION_LINES[origin] || [];
  const dist = {};
  const prev = {};
  const visited = new Set();
  const queue = [];

  for (const lc of startLines) {
    if (!allowAel && lc === 'AEL') continue;
    const key = `${origin}|${lc}`;
    dist[key] = 0;
    queue.push({ key, cost: 0, mins: 0, transfers: 0 });
  }

  let bestEndKey = null;
  let bestEndCost = Infinity;

  while (queue.length > 0) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (visited.has(cur.key)) continue;
    visited.add(cur.key);

    const [curSta] = cur.key.split('|');
    if (curSta === dest) {
      if (cur.cost < bestEndCost) {
        bestEndCost = cur.cost;
        bestEndKey = cur.key;
      }
      break;
    }

    const neighbors = GRAPH[cur.key] || [];
    for (const edge of neighbors) {
      if (!allowAel && edge.line === 'AEL') continue;
      if (visited.has(edge.key)) continue;

      let stepCost = edge.mins;
      let stepMins = edge.mins;
      let stepTransfers = 0;

      if (edge.type === 'transfer') {
        stepCost = transferPenalty;
        stepMins = 4;
        stepTransfers = 1;
      } else if (edge.type === 'walk') {
        stepCost = walkPenalty;
        stepMins = 7;
        stepTransfers = 1;
      }

      const nextCost = cur.cost + stepCost;
      if (nextCost < (dist[edge.key] ?? Infinity)) {
        dist[edge.key] = nextCost;
        prev[edge.key] = { from: cur.key, edge };
        queue.push({
          key: edge.key,
          cost: nextCost,
          mins: cur.mins + stepMins,
          transfers: cur.transfers + stepTransfers,
        });
      }
    }
  }

  if (!bestEndKey) return null;

  // Reconstruct path
  const rawSteps = [];
  let cursor = bestEndKey;
  while (prev[cursor]) {
    const p = prev[cursor];
    rawSteps.unshift({ from: p.from, to: cursor, edge: p.edge });
    cursor = p.from;
  }

  // Group into readable segments (ride segments + walk transfers)
  const segments = [];
  let totalMins = 0;
  let totalStops = 0;
  let transfers = 0;
  const allStations = new Set([origin, dest]);

  for (const step of rawSteps) {
    const [fromSta, fromLine] = step.from.split('|');
    const [toSta, toLine] = step.to.split('|');
    allStations.add(fromSta);
    allStations.add(toSta);

    if (step.edge.type === 'ride') {
      totalMins += step.edge.mins;
      totalStops += 1;
      const last = segments[segments.length - 1];
      if (last && last.type === 'ride' && last.line === fromLine) {
        last.stations.push(toSta);
        last.to = toSta;
        last.mins += step.edge.mins;
      } else {
        segments.push({
          type: 'ride',
          line: fromLine,
          from: fromSta,
          to: toSta,
          stations: [fromSta, toSta],
          mins: step.edge.mins,
        });
      }
    } else if (step.edge.type === 'walk') {
      totalMins += 7;
      transfers += 1;
      segments.push({
        type: 'walk',
        from: fromSta,
        to: toSta,
        toLine,
        mins: 7,
      });
    } else if (step.edge.type === 'transfer') {
      totalMins += 4;
      transfers += 1;
      segments.push({
        type: 'transfer',
        at: fromSta,
        fromLine,
        toLine,
        mins: 4,
      });
    }
  }

  // Compute direction hint for each ride segment
  for (const seg of segments) {
    if (seg.type === 'ride') {
      seg.direction = inferDirection(seg.line, seg.from, seg.to);
    }
  }

  const signature = segments
    .map((s) => (s.type === 'ride' ? `${s.line}:${s.from}-${s.to}` : `${s.type}:${s.from || s.at}`))
    .join('|');

  return {
    origin,
    dest,
    totalMins: Math.max(2, Math.round(totalMins)),
    totalStops,
    transfers,
    segments,
    stations: [...allStations],
    signature,
  };
}

function inferDirection(lineCode, fromSta, toSta) {
  const line = LINES[lineCode];
  if (!line) return { tc: '', en: '' };
  const iFrom = line.stations.indexOf(fromSta);
  const iTo = line.stations.indexOf(toSta);

  // Special branch termini
  if (lineCode === 'TKL' && toSta === 'LHP') return { tc: '康城', en: 'LOHAS Park' };
  if (lineCode === 'TKL' && (toSta === 'POA' || toSta === 'HAH')) return { tc: '寶琳', en: 'Po Lam' };
  if (lineCode === 'EAL' && toSta === 'LMC') return { tc: '落馬洲', en: 'Lok Ma Chau' };
  if (lineCode === 'EAL' && toSta === 'LOW') return { tc: '羅湖', en: 'Lo Wu' };

  if (iFrom >= 0 && iTo >= 0) {
    return iTo > iFrom ? line.upDest : line.downDest;
  }
  return line.upDest;
}

/**
 * Plan up to 2 distinct suggested routes (Fastest + Fewest Transfers)
 */
export function planMtrRoutes(origin, dest) {
  if (!origin || !dest || origin === dest) return [];

  const needsAel = origin === 'AIR' || origin === 'AWE' || dest === 'AIR' || dest === 'AWE';

  const fastest = findRoute(origin, dest, {
    transferPenalty: 4.5,
    walkPenalty: 7.5,
    allowAel: needsAel,
  });

  const fewest = findRoute(origin, dest, {
    transferPenalty: 18,
    walkPenalty: 22,
    allowAel: needsAel,
  });

  const results = [];
  if (fastest) {
    results.push({ ...fastest, tag: 'fastest' });
  }
  if (fewest && (!fastest || fewest.signature !== fastest.signature)) {
    results.push({ ...fewest, tag: 'fewest' });
  }
  return results;
}

export function formatRouteSummaryStations(seg, lang) {
  return seg.stations.map((code) => getStationName(code, lang)).join(' → ');
}
