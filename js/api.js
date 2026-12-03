/**
 * Official Hong Kong MTR Real-Time Next Train API Client
 * Endpoint: https://rt.data.gov.hk/v1/transport/mtr/getSchedule.php
 */

import { STATION_LINES } from '../data/mtr-data.js';

const API_BASE = 'https://rt.data.gov.hk/v1/transport/mtr/getSchedule.php';
const REQUEST_TIMEOUT_MS = 10000;

/**
 * Fetch real-time schedule for a single (line, station) pair
 */
export async function fetchLineStationSchedule(lineCode, stationCode, lang = 'tc') {
  const apiLang = lang === 'en' ? 'EN' : 'TC';
  const url = `${API_BASE}?line=${encodeURIComponent(lineCode)}&sta=${encodeURIComponent(stationCode)}&lang=${apiLang}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const json = await res.json();
    return normalizeResponse(lineCode, stationCode, json);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetch real-time schedules for ALL lines serving a station (parallel for interchanges)
 */
export async function fetchStationAllLines(stationCode, lang = 'tc') {
  const lines = STATION_LINES[stationCode] || [];
  const results = await Promise.all(
    lines.map(async (lineCode) => {
      try {
        return await fetchLineStationSchedule(lineCode, stationCode, lang);
      } catch (err) {
        return {
          lineCode,
          stationCode,
          ok: false,
          error: err?.message || 'Network error',
          status: 0,
          isDelay: false,
          message: '',
          url: '',
          currTime: '',
          up: [],
          down: [],
        };
      }
    })
  );
  return results;
}

function normalizeResponse(lineCode, stationCode, json) {
  const key = `${lineCode}-${stationCode}`;
  const payload = json?.data?.[key] || {};
  const status = Number(json?.status ?? 0);
  const isDelay = String(json?.isdelay || '').toUpperCase() === 'Y';
  const message = typeof json?.message === 'string' ? json.message.trim() : '';
  const specialUrl = typeof json?.url === 'string' ? json.url.trim() : '';

  // Treat status === 0 or presence of specialUrl or non-"successful" message as special notice
  const isSpecialNotice =
    status === 0 ||
    Boolean(specialUrl) ||
    (message && message.toLowerCase() !== 'successful');

  const parseTrains = (list) => {
    if (!Array.isArray(list)) return [];
    return list
      .filter((item) => item && item.valid !== 'N')
      .map((item) => {
        const rawTtnt = String(item.ttnt ?? '').trim();
        const ttntNum = rawTtnt === '' || rawTtnt === '-' ? null : Number(rawTtnt);
        const timeStr = String(item.time || '').trim();
        // Extract HH:mm from "YYYY-MM-DD HH:mm:ss"
        const clock = timeStr.length >= 16 ? timeStr.slice(11, 16) : '';
        const route = String(item.route || '').trim().toUpperCase();
        const timeType = String(item.timetype || '').trim().toUpperCase();

        return {
          seq: Number(item.seq) || 0,
          dest: String(item.dest || '').trim().toUpperCase(),
          plat: String(item.plat || '').trim(),
          ttnt: rawTtnt,
          ttntNum: Number.isFinite(ttntNum) ? ttntNum : null,
          time: timeStr,
          clock,
          viaRacecourse: route === 'RAC',
          timeType: timeType === 'A' || timeType === 'D' ? timeType : '',
        };
      })
      .sort((a, b) => a.seq - b.seq);
  };

  return {
    lineCode,
    stationCode,
    ok: true,
    error: null,
    status,
    isDelay,
    isSpecialNotice,
    message,
    url: specialUrl,
    currTime: json?.curr_time || payload?.curr_time || '',
    sysTime: json?.sys_time || payload?.sys_time || '',
    up: parseTrains(payload.UP),
    down: parseTrains(payload.DOWN),
  };
}
