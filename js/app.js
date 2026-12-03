/**
 * Hong Kong MTR Live Status PWA — Application Controller
 */

import {
  LINES,
  LINE_ORDER,
  STATIONS,
  STATION_LINES,
  ALL_STATION_CODES,
  WALKING_LINKS,
  getStationName,
  getLineName,
} from '../data/mtr-data.js';
import { t } from './i18n.js';
import {
  haversineMeters,
  formatDistance,
  estimateWalkMinutes,
  getCurrentLocation,
  startLocationWatch,
} from './geo.js';
import { fetchStationAllLines } from './api.js';
import { renderMtrNetworkSvg, MAP_WIDTH, MAP_HEIGHT, MAP_COORDS } from './map.js';
import { planMtrRoutes, formatRouteSummaryStations } from './planner.js';

const STORAGE_KEYS = {
  FAVORITES: 'mtr_favorites_v1',
  FAV_SORT: 'mtr_fav_sort_v1',
  LANG: 'mtr_lang_v1',
  THEME: 'mtr_theme_v1',
  SELECTED_STA: 'mtr_selected_sta_v1',
  IOS_DISMISSED: 'mtr_ios_a2hs_dismissed_v1',
};

const REFRESH_INTERVAL_SEC = 15;

// ============================================================================
// Application State
// ============================================================================
const state = {
  lang: loadStorage(STORAGE_KEYS.LANG, 'tc'),
  theme: loadInitialTheme(),
  activeTab: 'live', // 'live' | 'nearby' | 'lines'
  selectedStation: loadInitialStation(),
  selectedLine: 'ISL',
  favorites: loadFavorites(),
  favSort: loadStorage(STORAGE_KEYS.FAV_SORT, 'saved'), // 'saved' | 'distance'

  // GPS
  location: null, // { lat, lng, accuracy, timestamp }
  distances: {}, // stationCode -> meters
  sortedStations: [...ALL_STATION_CODES],
  nearestStation: null,
  gpsLoading: false,
  gpsTracking: false,
  gpsError: null,
  stopWatchFn: null,

  // Live Arrivals
  arrivalsLoading: false,
  arrivalsData: [], // normalized array from fetchStationAllLines
  lastUpdatedAt: null,
  countdown: REFRESH_INTERVAL_SEC,
  refreshTimerId: null,
  fetchSeq: 0,

  // Interactive MTR Map & Route Planner
  mapMode: 'network', // 'network' | 'lines'
  plannerOrigin: null,
  plannerDest: null,
  plannerPicking: 'origin', // 'origin' | 'dest'
  plannedRoutes: [],
  activeRouteIdx: 0,
  mapScale: 1.75,
  mapTx: -610,
  mapTy: -450,

  // PWA Install
  deferredInstallPrompt: null,
};

// ============================================================================
// DOM Elements
// ============================================================================
const el = {
  metaTheme: document.getElementById('meta-theme-color'),
  headerTitle: document.getElementById('header-title'),
  headerSubtitle: document.getElementById('header-subtitle'),
  brandHome: document.getElementById('brand-home'),
  btnInstallPwa: document.getElementById('btn-install-pwa'),
  btnOpenSearch: document.getElementById('btn-open-search'),
  btnToggleLang: document.getElementById('btn-toggle-lang'),
  btnToggleTheme: document.getElementById('btn-toggle-theme'),

  favChips: document.getElementById('fav-chips'),
  btnFavSort: document.getElementById('btn-fav-sort'),

  marqueeBar: document.getElementById('mtr-marquee-bar'),
  marqueeBadgeText: document.getElementById('marquee-badge-text'),
  marqueeTrack: document.getElementById('marquee-track'),

  offlineBanner: document.getElementById('offline-banner'),
  offlineText: document.getElementById('offline-text'),

  iosBanner: document.getElementById('ios-a2hs-banner'),
  iosTitle: document.getElementById('ios-a2hs-title'),
  iosStep1: document.getElementById('ios-a2hs-step1'),
  iosStep2: document.getElementById('ios-a2hs-step2'),
  btnDismissIos: document.getElementById('btn-dismiss-ios'),

  btnGpsOnce: document.getElementById('btn-gps-once'),
  labelGpsOnce: document.getElementById('label-gps-once'),
  btnGpsTrack: document.getElementById('btn-gps-track'),
  labelGpsTrack: document.getElementById('label-gps-track'),
  gpsStatus: document.getElementById('gps-status'),

  viewLive: document.getElementById('view-live'),
  viewNearby: document.getElementById('view-nearby'),
  viewLines: document.getElementById('view-lines'),

  liveHero: document.getElementById('live-station-hero'),
  liveArrivals: document.getElementById('live-arrivals-container'),
  nearbyHeader: document.getElementById('nearby-header'),
  nearbyList: document.getElementById('nearby-list'),

  btnModeNetwork: document.getElementById('btn-mode-network'),
  btnModeLines: document.getElementById('btn-mode-lines'),
  networkMapSection: document.getElementById('network-map-section'),
  lineListSection: document.getElementById('line-list-section'),
  plannerCard: document.getElementById('planner-card'),
  mapHint: document.getElementById('map-hint'),
  btnMapLocate: document.getElementById('btn-map-locate'),
  btnMapZoomIn: document.getElementById('btn-map-zoom-in'),
  btnMapZoomOut: document.getElementById('btn-map-zoom-out'),
  btnMapZoomReset: document.getElementById('btn-map-zoom-reset'),
  mapCanvas: document.getElementById('map-canvas'),
  plannerRoutes: document.getElementById('planner-routes-container'),

  linePills: document.getElementById('line-pills'),
  lineDiagram: document.getElementById('line-diagram-container'),

  navTabs: document.querySelectorAll('.nav-tab'),
  navLabelLive: document.getElementById('nav-label-live'),
  navLabelNearby: document.getElementById('nav-label-nearby'),
  navLabelLines: document.getElementById('nav-label-lines'),

  footerSource: document.getElementById('footer-source'),
  footerMeta: document.getElementById('footer-meta'),

  searchModal: document.getElementById('search-modal'),
  searchBackdrop: document.getElementById('search-backdrop'),
  searchInput: document.getElementById('search-input'),
  btnSearchClear: document.getElementById('btn-search-clear'),
  btnCloseSearch: document.getElementById('btn-close-search'),
  searchResults: document.getElementById('search-results'),
  searchModalTitle: document.getElementById('search-modal-title'),
};

// ============================================================================
// Persistence Helpers
// ============================================================================
function loadStorage(key, fallback) {
  try {
    const val = localStorage.getItem(key);
    return val !== null ? val : fallback;
  } catch {
    return fallback;
  }
}

function saveStorage(key, val) {
  try {
    localStorage.setItem(key, val);
  } catch {
    // Ignore storage quota / private mode errors
  }
}

function loadInitialTheme() {
  const saved = loadStorage(STORAGE_KEYS.THEME, null);
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function loadInitialStation() {
  const saved = loadStorage(STORAGE_KEYS.SELECTED_STA, 'ADM');
  return STATIONS[saved] ? saved : 'ADM';
}

function loadFavorites() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.FAVORITES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((code) => Boolean(STATIONS[code]));
  } catch {
    return [];
  }
}

function saveFavorites() {
  saveStorage(STORAGE_KEYS.FAVORITES, JSON.stringify(state.favorites));
}

// ============================================================================
// Theme & Language
// ============================================================================
function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.theme);
  const themeColor = state.theme === 'dark' ? '#0B0F17' : '#AC1E2D';
  el.metaTheme?.setAttribute('content', themeColor);
  saveStorage(STORAGE_KEYS.THEME, state.theme);
}

function applyStaticLabels() {
  const L = state.lang;
  document.documentElement.lang = L === 'en' ? 'en' : 'zh-HK';
  el.headerTitle.textContent = t(L, 'appTitle');
  el.headerSubtitle.textContent = t(L, 'appSubtitle');
  el.btnToggleLang.textContent = L === 'tc' ? 'EN' : '繁';
  el.navLabelLive.textContent = t(L, 'navLive');
  el.navLabelNearby.textContent = t(L, 'navNearby');
  el.navLabelLines.textContent = t(L, 'navLines');
  el.offlineText.textContent = t(L, 'offlineNotice');
  el.iosTitle.textContent = t(L, 'iosPromptTitle');
  el.iosStep1.textContent = t(L, 'iosPromptStep1');
  el.iosStep2.textContent = t(L, 'iosPromptStep2');
  el.footerSource.textContent = t(L, 'dataSource');
  el.footerMeta.textContent = t(L, 'allStationsCount');
  el.searchInput.placeholder = t(L, 'searchPlaceholder');
  el.searchModalTitle.textContent = t(L, 'searchTitle');
  el.btnCloseSearch.textContent = t(L, 'close');
  el.btnInstallPwa.title = t(L, 'installApp');
  el.btnModeNetwork.textContent = t(L, 'mapModeNetwork');
  el.btnModeLines.textContent = t(L, 'mapModeLines');
  el.mapHint.textContent = t(L, 'plannerTapHint');
}

// ============================================================================
// GPS Geolocation & Distance Sorting
// ============================================================================
function updateLocationData(loc, autoSelectNearest = false) {
  state.location = loc;
  state.gpsError = null;

  const distances = {};
  for (const code of ALL_STATION_CODES) {
    const sta = STATIONS[code];
    distances[code] = haversineMeters(loc.lat, loc.lng, sta.lat, sta.lng);
  }
  state.distances = distances;
  state.sortedStations = [...ALL_STATION_CODES].sort((a, b) => distances[a] - distances[b]);
  state.nearestStation = state.sortedStations[0] || null;

  if (autoSelectNearest && state.nearestStation && state.nearestStation !== state.selectedStation) {
    selectStation(state.nearestStation, { switchToLive: false });
  } else {
    renderAll();
  }
}

async function handleLocateOnce() {
  state.gpsLoading = true;
  state.gpsError = null;
  renderGpsPanel();

  try {
    const loc = await getCurrentLocation();
    state.gpsLoading = false;
    // Automatically jump to nearest station on explicit single-shot locate
    updateLocationData(loc, true);
  } catch (err) {
    state.gpsLoading = false;
    state.gpsError = err?.code || 'UNAVAILABLE';
    renderGpsPanel();
  }
}

function handleToggleTracking() {
  if (state.gpsTracking) {
    stopTracking();
    return;
  }

  state.gpsTracking = true;
  state.gpsError = null;
  renderGpsPanel();

  let firstFix = true;
  state.stopWatchFn = startLocationWatch(
    (loc) => {
      updateLocationData(loc, firstFix);
      firstFix = false;
    },
    (err) => {
      state.gpsError = err?.code || 'UNAVAILABLE';
      if (err?.code === 'DENIED' || err?.code === 'UNSUPPORTED') {
        stopTracking();
      } else {
        renderGpsPanel();
      }
    }
  );
}

function stopTracking() {
  if (state.stopWatchFn) {
    state.stopWatchFn();
    state.stopWatchFn = null;
  }
  state.gpsTracking = false;
  renderGpsPanel();
}

function formatWalkLabel(meters) {
  const mins = estimateWalkMinutes(meters);
  if (mins == null) return '';
  if (mins < 1) return t(state.lang, 'walkLess1');
  return t(state.lang, 'walkMin', mins);
}

// ============================================================================
// Favorites
// ============================================================================
function toggleFavorite(stationCode) {
  const idx = state.favorites.indexOf(stationCode);
  if (idx >= 0) {
    state.favorites.splice(idx, 1);
  } else {
    state.favorites.unshift(stationCode);
  }
  saveFavorites();
  renderFavoritesBar();
  renderLiveHero();
  if (state.activeTab === 'nearby') renderNearbyView();
  if (state.activeTab === 'lines') renderLineDiagram();
  if (!el.searchModal.hidden) renderSearchResults();
}

function getOrderedFavorites() {
  const list = [...state.favorites];
  if (state.favSort === 'distance' && state.location) {
    list.sort((a, b) => (state.distances[a] ?? Infinity) - (state.distances[b] ?? Infinity));
  }
  return list;
}

// ============================================================================
// Station Selection & 15s Auto-Refresh
// ============================================================================
function selectStation(stationCode, { switchToLive = true } = {}) {
  if (!STATIONS[stationCode]) return;
  state.selectedStation = stationCode;
  saveStorage(STORAGE_KEYS.SELECTED_STA, stationCode);

  // Sync route map's selected line to the station's first line
  const lines = STATION_LINES[stationCode];
  if (lines?.length && !lines.includes(state.selectedLine)) {
    state.selectedLine = lines[0];
  }

  if (switchToLive) {
    switchTab('live');
  }

  renderFavoritesBar();
  renderGpsPanel();
  renderLiveHero();
  loadArrivals(true);
}

async function loadArrivals(showSkeleton = false) {
  const seq = ++state.fetchSeq;
  state.arrivalsLoading = true;
  state.countdown = REFRESH_INTERVAL_SEC;

  if (showSkeleton) {
    renderArrivalsSkeleton();
  }
  updateRefreshButtonSpin(true);

  const results = await fetchStationAllLines(state.selectedStation, state.lang);
  if (seq !== state.fetchSeq) return; // Stale request

  state.arrivalsLoading = false;
  state.arrivalsData = results;
  state.lastUpdatedAt = new Date();
  state.countdown = REFRESH_INTERVAL_SEC;

  updateRefreshButtonSpin(false);
  renderLiveHero();
  renderArrivalsBoard();
  renderMarquee();
}

function startAutoRefreshLoop() {
  if (state.refreshTimerId) clearInterval(state.refreshTimerId);
  state.refreshTimerId = setInterval(() => {
    if (document.hidden || !navigator.onLine) return;
    if (state.arrivalsLoading) return;

    state.countdown -= 1;
    updateCountdownUI();

    if (state.countdown <= 0) {
      loadArrivals(false);
    }
  }, 1000);
}

function updateCountdownUI() {
  const countdownEl = document.getElementById('hero-countdown');
  const fillEl = document.getElementById('refresh-progress-fill');
  if (countdownEl) {
    countdownEl.textContent = t(state.lang, 'nextRefreshIn', Math.max(0, state.countdown));
  }
  if (fillEl) {
    const pct = Math.max(0, Math.min(100, (state.countdown / REFRESH_INTERVAL_SEC) * 100));
    fillEl.style.width = `${pct}%`;
  }
}

function updateRefreshButtonSpin(spinning) {
  const btn = document.getElementById('btn-refresh-live');
  if (btn) btn.classList.toggle('spinning', spinning);
}

// ============================================================================
// Tab Navigation
// ============================================================================
function switchTab(tab) {
  state.activeTab = tab;
  el.viewLive.hidden = tab !== 'live';
  el.viewNearby.hidden = tab !== 'nearby';
  el.viewLines.hidden = tab !== 'lines';

  el.navTabs.forEach((btn) => {
    const isActive = btn.dataset.tab === tab;
    btn.classList.toggle('active', isActive);
    if (isActive) {
      btn.setAttribute('aria-current', 'page');
    } else {
      btn.removeAttribute('aria-current');
    }
  });

  if (tab === 'nearby') renderNearbyView();
  if (tab === 'lines') {
    renderLinesTab();
  }
}

// ============================================================================
// Rendering
// ============================================================================
function renderAll() {
  applyStaticLabels();
  renderFavoritesBar();
  renderMarquee();
  renderGpsPanel();
  renderLiveHero();
  renderArrivalsBoard();
  if (state.activeTab === 'nearby') renderNearbyView();
  if (state.activeTab === 'lines') {
    renderLinesTab();
  }
}

function renderFavoritesBar() {
  const ordered = getOrderedFavorites();
  if (ordered.length === 0) {
    el.favChips.innerHTML = `<span class="fav-empty-hint">${escapeHtml(t(state.lang, 'favEmpty'))}</span>`;
    el.btnFavSort.hidden = true;
    return;
  }

  el.favChips.innerHTML = ordered
    .map((code) => {
      const active = code === state.selectedStation ? 'active' : '';
      const dots = (STATION_LINES[code] || [])
        .map((lc) => `<span class="line-dot" style="background:${LINES[lc].color}"></span>`)
        .join('');
      const dist = state.location ? `<span class="fav-chip-dist">${formatDistance(state.distances[code])}</span>` : '';
      return `
        <button type="button" class="fav-chip ${active}" data-sta="${code}" role="listitem">
          <span class="fav-chip-dots">${dots}</span>
          <span>${escapeHtml(getStationName(code, state.lang))}</span>
          ${dist}
        </button>
      `;
    })
    .join('');

  el.btnFavSort.hidden = ordered.length < 2;
  const isDistSort = state.favSort === 'distance';
  el.btnFavSort.classList.toggle('active', isDistSort && Boolean(state.location));
  el.btnFavSort.textContent = isDistSort ? `↕ ${t(state.lang, 'favSortDist')}` : `↕ ${t(state.lang, 'favSortSaved')}`;
}

function renderMarquee() {
  const L = state.lang;
  const staName = getStationName(state.selectedStation, L);
  const items = [];
  let hasAlert = false;

  for (const lineData of state.arrivalsData) {
    const lineName = getLineName(lineData.lineCode, L);
    if (lineData.isDelay) {
      hasAlert = true;
      items.push(
        L === 'en'
          ? `⚠️ ${lineName} service delay — please allow extra journey time`
          : `⚠️ ${lineName} 列車服務出現延誤，請預留充裕行程時間`
      );
    }
    if (lineData.isSpecialNotice && lineData.message) {
      hasAlert = true;
      items.push(`🚨 ${lineName}：${lineData.message}`);
    }

    const firstUp = lineData.up?.[0];
    const firstDown = lineData.down?.[0];
    for (const tr of [firstUp, firstDown]) {
      if (!tr) continue;
      const destName = getStationName(tr.dest, L);
      const isArr = tr.ttntNum === 0 || tr.ttnt === '0' || tr.ttnt === '-';
      const eta = isArr
        ? t(L, 'arriving')
        : tr.ttntNum !== null
        ? `${tr.ttntNum} ${t(L, 'minUnit')}`
        : '—';
      const rac = tr.viaRacecourse ? (L === 'en' ? ' (Via Racecourse)' : '（經馬場）') : '';
      items.push(
        L === 'en'
          ? `🚇 ${staName} · ${lineName} to ${destName}${rac}: ${eta} (Plat ${tr.plat || '-'})`
          : `🚇 ${staName}站 · ${lineName} 往${destName}${rac}：${eta}（${tr.plat || '-'}號月台）`
      );
    }
  }

  if (state.nearestStation && state.location) {
    const nearName = getStationName(state.nearestStation, L);
    const distStr = formatDistance(state.distances[state.nearestStation]);
    items.push(
      L === 'en'
        ? `📍 Nearest MTR: ${nearName} (${distStr}, ${formatWalkLabel(state.distances[state.nearestStation])})`
        : `📍 最近車站：${nearName}站（${distStr} · ${formatWalkLabel(state.distances[state.nearestStation])}）`
    );
  }

  if (items.length === 0) {
    items.push(
      L === 'en'
        ? `🚇 ${staName} Station · Real-time MTR arrivals auto-refresh every 15s`
        : `🚇 ${staName}站實時到站系統 · 每 15 秒自動更新全港 98 個車站班次`
    );
  }

  items.push(
    L === 'en'
      ? '🔔 Please stand back from the train doors · Mind the gap'
      : '🔔 請勿靠近車門 · 請小心月台空隙 · 祝旅途愉快'
  );

  el.marqueeBar.classList.toggle('alert', hasAlert);
  el.marqueeBadgeText.textContent = hasAlert ? (L === 'en' ? 'ALERT' : '提示') : 'LIVE';

  const segmentHtml = items.map((txt) => `<span>${escapeHtml(txt)}</span>`).join('');
  // Duplicate content twice for seamless -50% infinite CSS marquee loop
  el.marqueeTrack.innerHTML = `<div class="marquee-item">${segmentHtml}</div><div class="marquee-item" aria-hidden="true">${segmentHtml}</div>`;
}

function renderGpsPanel() {
  const L = state.lang;
  el.btnGpsOnce.classList.toggle('loading', state.gpsLoading);
  el.labelGpsOnce.textContent = state.gpsLoading ? t(L, 'locating') : t(L, 'locateOnce');

  el.btnGpsTrack.classList.toggle('active', state.gpsTracking);
  el.btnGpsTrack.setAttribute('aria-pressed', String(state.gpsTracking));
  el.labelGpsTrack.textContent = state.gpsTracking ? t(L, 'liveTrackOn') : t(L, 'liveTrackOff');

  if (state.gpsError) {
    const errKeyMap = {
      DENIED: 'gpsDenied',
      UNSUPPORTED: 'gpsUnsupported',
      TIMEOUT: 'gpsTimeout',
      UNAVAILABLE: 'gpsUnavailable',
    };
    el.gpsStatus.innerHTML = `<span class="gps-status-error">${escapeHtml(t(L, errKeyMap[state.gpsError] || 'gpsUnavailable'))}</span>`;
    return;
  }

  if (!state.location || !state.nearestStation) {
    el.gpsStatus.innerHTML = `<span>${escapeHtml(t(L, 'gpsIdle'))}</span>`;
    return;
  }

  const nearCode = state.nearestStation;
  const nearMeters = state.distances[nearCode];
  const acc = Math.round(state.location.accuracy || 0);
  const showJump = nearCode !== state.selectedStation;

  el.gpsStatus.innerHTML = `
    <div class="gps-status-info">
      <span>${escapeHtml(t(L, 'gpsNearest'))}:</span>
      <span class="gps-nearest-name">${escapeHtml(getStationName(nearCode, L))}</span>
      <span class="gps-metric">· ${formatDistance(nearMeters)} · ${escapeHtml(formatWalkLabel(nearMeters))}</span>
      ${acc > 0 ? `<span class="gps-metric">(±${acc}m)</span>` : ''}
    </div>
    ${
      showJump
        ? `<button type="button" class="gps-jump-btn" id="btn-jump-nearest">${escapeHtml(t(L, 'jumpNearest'))}</button>`
        : ''
    }
  `;
}

function renderLiveHero() {
  const L = state.lang;
  const code = state.selectedStation;
  const sta = STATIONS[code];
  const lines = STATION_LINES[code] || [];
  const isFav = state.favorites.includes(code);
  const walkPartner = WALKING_LINKS[code];

  const primaryName = L === 'en' ? sta.en : sta.tc;
  const secondaryName = L === 'en' ? sta.tc : sta.en;

  const linePillsHtml = lines
    .map((lc) => {
      const line = LINES[lc];
      return `<span class="line-pill" style="background:${line.color};color:${line.textColor}">${escapeHtml(getLineName(lc, L))}</span>`;
    })
    .join('');

  const interchangeHtml =
    lines.length > 1 ? `<span class="interchange-tag">${escapeHtml(t(L, 'interchangeBadge'))}</span>` : '';

  const distHtml = state.location
    ? `<span>📍 ${formatDistance(state.distances[code])} · ${escapeHtml(formatWalkLabel(state.distances[code]))}</span>`
    : '';

  const walkLinkHtml = walkPartner
    ? `<button type="button" class="hero-walk-link" data-jump-sta="${walkPartner}">🚶 ${escapeHtml(
        t(L, 'walkingLink', getStationName(walkPartner, L))
      )} →</button>`
    : '';

  const updatedStr = state.lastUpdatedAt
    ? `${t(L, 'updatedAt')} ${state.lastUpdatedAt.toTimeString().slice(0, 8)}`
    : t(L, 'loadingArrivals');

  const pct = Math.max(0, Math.min(100, (state.countdown / REFRESH_INTERVAL_SEC) * 100));

  el.liveHero.innerHTML = `
    <div class="station-hero">
      <div class="hero-top">
        <div class="hero-title-group">
          <div class="hero-name-row">
            <h2 class="hero-station-name">${escapeHtml(primaryName)}</h2>
            <span class="hero-code-badge">${code}</span>
          </div>
          <div class="hero-subname">${escapeHtml(secondaryName)}</div>
        </div>
        <div class="hero-actions">
          <button type="button" class="star-btn ${isFav ? 'active' : ''}" id="btn-hero-fav" aria-label="${escapeHtml(
            isFav ? t(L, 'removeFav') : t(L, 'addFav')
          )}">
            ${starSvg(isFav, 20)}
          </button>
          <button type="button" class="refresh-btn ${state.arrivalsLoading ? 'spinning' : ''}" id="btn-refresh-live" aria-label="${escapeHtml(
            t(L, 'refresh')
          )}">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="23 4 23 10 17 10"/>
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
            </svg>
          </button>
        </div>
      </div>

      <div class="hero-lines-row">
        ${linePillsHtml}
        ${interchangeHtml}
      </div>

      ${distHtml || walkLinkHtml ? `<div class="hero-lines-row" style="justify-content:space-between">${distHtml}${walkLinkHtml}</div>` : ''}

      <div class="hero-meta-row">
        <span>${escapeHtml(updatedStr)}</span>
        <span id="hero-countdown">${escapeHtml(t(L, 'nextRefreshIn', state.countdown))}</span>
      </div>

      <div class="refresh-progress-track">
        <div class="refresh-progress-fill" id="refresh-progress-fill" style="width:${pct}%"></div>
      </div>
    </div>
  `;
}

function renderArrivalsSkeleton() {
  const lines = STATION_LINES[state.selectedStation] || ['ISL'];
  el.liveArrivals.innerHTML = `
    <div class="arrivals-stack">
      ${lines
        .map(
          () => `
        <div class="skeleton-card">
          <div class="skeleton-line" style="width:42%"></div>
          <div class="skeleton-line" style="width:100%;height:42px"></div>
          <div class="skeleton-line" style="width:100%;height:42px"></div>
        </div>
      `
        )
        .join('')}
    </div>
  `;
}

function renderArrivalsBoard() {
  const L = state.lang;
  if (!state.arrivalsData.length) {
    renderArrivalsSkeleton();
    return;
  }

  const cardsHtml = state.arrivalsData
    .map((item) => {
      const line = LINES[item.lineCode];
      if (!line) return '';

      let bodyHtml = '';

      if (!item.ok) {
        bodyHtml = `
          <div class="empty-state-box">
            <span>${escapeHtml(t(L, 'apiError'))}</span>
            <button type="button" class="retry-btn" data-retry-arrivals="1">${escapeHtml(t(L, 'retry'))}</button>
          </div>
        `;
      } else {
        const alerts = [];
        if (item.isDelay) {
          alerts.push(`
            <div class="service-alert delay" role="alert">
              <div class="service-alert-title">⚠️ ${escapeHtml(t(L, 'delayBannerTitle'))}</div>
              <div>${escapeHtml(t(L, 'delayBannerDesc'))}</div>
            </div>
          `);
        }

        if (item.isSpecialNotice) {
          const msg = item.message || t(L, 'specialBannerTitle');
          const linkHtml = item.url
            ? `<a href="${escapeAttr(item.url)}" target="_blank" rel="noopener noreferrer" class="service-alert-link">${escapeHtml(
                t(L, 'viewDetails')
              )} ↗</a>`
            : '';
          alerts.push(`
            <div class="service-alert special" role="alert">
              <div class="service-alert-title">🚨 ${escapeHtml(t(L, 'specialBannerTitle'))}</div>
              <div>${escapeHtml(msg)}</div>
              ${linkHtml}
            </div>
          `);
        }

        const dirSections = [];
        if (item.up.length > 0) {
          dirSections.push(renderDirectionBlock(line, 'UP', item.up, L));
        }
        if (item.down.length > 0) {
          dirSections.push(renderDirectionBlock(line, 'DOWN', item.down, L));
        }

        if (dirSections.length === 0 && !item.isSpecialNotice) {
          dirSections.push(`
            <div class="empty-state-box">
              <span>${escapeHtml(t(L, 'noTrainData'))}</span>
            </div>
          `);
        }

        bodyHtml = alerts.join('') + dirSections.join('');
      }

      return `
        <article class="line-card">
          <div class="line-card-header">
            <span class="line-card-stripe" style="background:${line.color}"></span>
            <div class="line-card-title-wrap">
              <h3 class="line-card-title">${escapeHtml(getLineName(item.lineCode, L))}</h3>
              <span class="line-card-code">${item.lineCode}</span>
            </div>
            ${
              item.isDelay
                ? `<span class="status-badge-delay">${escapeHtml(t(L, 'delayBannerTitle'))}</span>`
                : ''
            }
          </div>
          ${bodyHtml}
        </article>
      `;
    })
    .join('');

  el.liveArrivals.innerHTML = `<div class="arrivals-stack">${cardsHtml}</div>`;
}

function renderDirectionBlock(line, dirKey, trains, L) {
  // Derive unique destinations for header clarity
  const uniqueDests = [...new Set(trains.map((tr) => tr.dest).filter(Boolean))];
  const destNames =
    uniqueDests.length > 0
      ? uniqueDests.map((d) => getStationName(d, L)).join(' / ')
      : dirKey === 'UP'
      ? line.upDest[L]
      : line.downDest[L];

  const rowsHtml = trains
    .map((tr) => {
      const destLabel = getStationName(tr.dest, L);
      const isArriving = tr.ttntNum === 0 || tr.ttnt === '0' || tr.ttnt === '-';
      let etaHtml = '';
      if (isArriving) {
        const label = tr.timeType === 'D' ? t(L, 'departing') : t(L, 'arriving');
        etaHtml = `<span class="train-eta arriving">${escapeHtml(label)}</span>`;
      } else if (tr.ttntNum !== null) {
        etaHtml = `<span class="train-eta">${tr.ttntNum}<span class="train-eta-unit">${escapeHtml(t(L, 'minUnit'))}</span></span>`;
      } else {
        etaHtml = `<span class="train-eta">—</span>`;
      }

      const racBadge = tr.viaRacecourse
        ? `<span class="badge-rac">🏇 ${escapeHtml(t(L, 'viaRacecourse'))}</span>`
        : '';

      const timeTypeBadge =
        tr.timeType === 'A'
          ? `<span class="badge-timetype">${escapeHtml(t(L, 'timeTypeA'))}</span>`
          : tr.timeType === 'D'
          ? `<span class="badge-timetype">${escapeHtml(t(L, 'timeTypeD'))}</span>`
          : '';

      return `
        <div class="train-row">
          <div class="train-left">
            <span class="plat-circle" style="background:${line.color};color:${line.textColor}" title="${escapeAttr(
              t(L, 'platform', tr.plat || '-')
            )}">${escapeHtml(tr.plat || '–')}</span>
            <div class="train-dest-group">
              <div class="train-dest-line">
                <span class="train-dest">${escapeHtml(destLabel)}</span>
                ${racBadge}
                ${timeTypeBadge}
              </div>
              <span class="train-plat-sub">${escapeHtml(t(L, 'platform', tr.plat || '-'))}</span>
            </div>
          </div>
          <div class="train-right">
            ${etaHtml}
            ${tr.clock ? `<span class="train-clock">${escapeHtml(tr.clock)}</span>` : ''}
          </div>
        </div>
      `;
    })
    .join('');

  const approachHtml = trains[0] ? renderTrainApproachStage(line, trains[0], L) : '';

  return `
    <div class="direction-block">
      <div class="direction-header">
        <span>${escapeHtml(t(L, 'toDest', destNames))}</span>
        <span>${escapeHtml(t(L, 'directionLabel', dirKey))}</span>
      </div>
      ${approachHtml}
      <div class="train-list">${rowsHtml}</div>
    </div>
  `;
}

function renderTrainApproachStage(line, firstTrain, L) {
  const isArriving =
    firstTrain.ttntNum === 0 || firstTrain.ttnt === '0' || firstTrain.ttnt === '-';
  const isSoon = !isArriving && firstTrain.ttntNum === 1;

  // Position train proportionally along the track (closer = further left toward platform dock)
  let posPct = 76;
  if (isArriving) {
    posPct = 18;
  } else if (isSoon) {
    posPct = 34;
  } else if (firstTrain.ttntNum !== null) {
    posPct = Math.min(78, 34 + firstTrain.ttntNum * 7);
  }

  const stateClass = isArriving ? 'arriving' : isSoon ? 'soon' : '';
  const dockLabel = isArriving
    ? L === 'en'
      ? `P${firstTrain.plat || '-'} Arriving`
      : `${firstTrain.plat || '-'}號月台 進站中`
    : L === 'en'
    ? `Plat ${firstTrain.plat || '-'}`
    : `${firstTrain.plat || '-'}號月台`;

  return `
    <div class="train-approach-stage ${stateClass}" aria-hidden="true">
      <div class="approach-platform-dock">
        <span class="dock-beacon"></span>
        <span>${escapeHtml(dockLabel)}</span>
      </div>
      <div class="approach-rail-bed"></div>
      <div class="approach-rail-line" style="background:${line.color}"></div>
      <div class="approach-train-runner" style="--train-pos:${posPct}%">
        <svg class="mtr-train-svg" viewBox="0 0 110 26" xmlns="http://www.w3.org/2000/svg">
          <!-- Glowing headlight cone -->
          <polygon points="8,16 0,11 0,21" fill="#FDE047" opacity="0.65" class="train-headlight-beam" />
          <!-- Train shadow/wheels -->
          <rect x="14" y="21" width="88" height="2.5" rx="1.2" fill="#334155" opacity="0.7" />
          <!-- Car 1 (Front cab) -->
          <path d="M16 5 L42 5 Q44 5 44 7 L44 21 L10 21 Q8 21 8 18 L11 9 Q12.5 5 16 5 Z" fill="#E2E8F0" stroke="#64748B" stroke-width="1" />
          <path d="M9.5 15 L44 15 L44 18.2 L9 18.2 Z" fill="${line.color}" />
          <path d="M15 8 L22 8 L22 13 L12.5 13 Z" fill="#0F172A" />
          <rect x="25" y="8" width="7" height="5" rx="1" fill="#38BDF8" opacity="0.85" />
          <rect x="34" y="8" width="7" height="5" rx="1" fill="#38BDF8" opacity="0.85" />
          <circle cx="10.5" cy="16.5" r="1.5" fill="#FEF08A" />
          <!-- Coupler 1 -->
          <rect x="44" y="9" width="3" height="10" fill="#475569" />
          <!-- Car 2 (Middle) -->
          <rect x="47" y="5" width="29" height="16" rx="2" fill="#E2E8F0" stroke="#64748B" stroke-width="1" />
          <rect x="47" y="15" width="29" height="3.2" fill="${line.color}" />
          <rect x="50" y="8" width="6.5" height="5" rx="1" fill="#38BDF8" opacity="0.85" />
          <rect x="58.5" y="8" width="6.5" height="5" rx="1" fill="#38BDF8" opacity="0.85" />
          <rect x="67" y="8" width="6.5" height="5" rx="1" fill="#38BDF8" opacity="0.85" />
          <!-- Coupler 2 -->
          <rect x="76" y="9" width="3" height="10" fill="#475569" />
          <!-- Car 3 (Rear) -->
          <rect x="79" y="5" width="27" height="16" rx="2.5" fill="#E2E8F0" stroke="#64748B" stroke-width="1" />
          <rect x="79" y="15" width="27" height="3.2" fill="${line.color}" />
          <rect x="82" y="8" width="6.5" height="5" rx="1" fill="#38BDF8" opacity="0.85" />
          <rect x="90.5" y="8" width="6.5" height="5" rx="1" fill="#38BDF8" opacity="0.85" />
          <rect x="99" y="8" width="4.5" height="5" rx="1" fill="#38BDF8" opacity="0.85" />
        </svg>
      </div>
    </div>
  `;
}

function renderNearbyView() {
  const L = state.lang;
  el.nearbyHeader.innerHTML = `
    <h2 class="section-title">${escapeHtml(t(L, 'nearbyTitle'))}</h2>
    <div class="section-sub">${escapeHtml(state.location ? t(L, 'nearbySortedByGps') : t(L, 'nearbyNotLocated'))}</div>
  `;

  el.nearbyList.innerHTML = state.sortedStations
    .map((code, idx) => renderStationListItem(code, idx + 1))
    .join('');
}

function renderStationListItem(code, rank = null) {
  const L = state.lang;
  const sta = STATIONS[code];
  const lines = STATION_LINES[code] || [];
  const isFav = state.favorites.includes(code);
  const isSelected = code === state.selectedStation;

  const primary = L === 'en' ? sta.en : sta.tc;
  const secondary = L === 'en' ? sta.tc : sta.en;

  const lineBadges = lines
    .map((lc) => {
      const ln = LINES[lc];
      return `<span class="mini-line-badge" style="background:${ln.color};color:${ln.textColor}">${escapeHtml(
        getLineName(lc, L)
      )}</span>`;
    })
    .join('');

  const distHtml = state.location
    ? `
      <div class="dist-col">
        <span class="dist-val">${formatDistance(state.distances[code])}</span>
        <span class="walk-val">${escapeHtml(formatWalkLabel(state.distances[code]))}</span>
      </div>
    `
    : '';

  const rankHtml =
    rank !== null && state.location
      ? `<span class="rank-num ${rank <= 3 ? 'top' : ''}">${rank}</span>`
      : '';

  return `
    <div class="station-item ${isSelected ? 'selected' : ''}" data-select-sta="${code}" role="button" tabindex="0">
      <div class="station-item-left">
        ${rankHtml}
        <div class="station-item-info">
          <div class="station-item-name-row">
            <span class="station-item-name">${escapeHtml(primary)}</span>
            <span class="station-item-sub">${escapeHtml(secondary)} · ${code}</span>
          </div>
          <div class="station-item-lines">${lineBadges}</div>
        </div>
      </div>
      <div class="station-item-right">
        ${distHtml}
        <button type="button" class="star-btn-sm ${isFav ? 'active' : ''}" data-toggle-fav="${code}" aria-label="${escapeAttr(
          isFav ? t(L, 'removeFav') : t(L, 'addFav')
        )}">
          ${starSvg(isFav, 18)}
        </button>
      </div>
    </div>
  `;
}

function renderLinePills() {
  const L = state.lang;
  el.linePills.innerHTML = LINE_ORDER.map((lc) => {
    const line = LINES[lc];
    const active = lc === state.selectedLine;
    const style = active
      ? `background:${line.color};color:${line.textColor};border-color:${line.color}`
      : '';
    return `
      <button type="button" class="line-selector-pill" data-line="${lc}" role="tab" aria-selected="${active}" style="${style}">
        <span class="line-dot" style="background:${active ? line.textColor : line.color}"></span>
        <span>${escapeHtml(getLineName(lc, L))}</span>
      </button>
    `;
  }).join('');
}

function renderLineDiagram() {
  const L = state.lang;
  const line = LINES[state.selectedLine];
  if (!line) return;

  const nodesHtml = line.stations
    .map((code) => {
      const sta = STATIONS[code];
      const isSelected = code === state.selectedStation;
      const isFav = state.favorites.includes(code);
      const otherLines = (STATION_LINES[code] || []).filter((lc) => lc !== line.code);
      const isInterchange = otherLines.length > 0;
      const primary = L === 'en' ? sta.en : sta.tc;
      const secondary = L === 'en' ? sta.tc : sta.en;

      const transferHtml = isInterchange
        ? `<div class="route-transfer-dots">${otherLines
            .map((olc) => {
              const ol = LINES[olc];
              return `<span class="mini-line-badge" style="background:${ol.color};color:${ol.textColor}">${escapeHtml(
                getLineName(olc, L)
              )}</span>`;
            })
            .join('')}</div>`
        : '';

      const distHtml = state.location
        ? `<div class="dist-col"><span class="dist-val">${formatDistance(state.distances[code])}</span><span class="walk-val">${escapeHtml(
            formatWalkLabel(state.distances[code])
          )}</span></div>`
        : '';

      return `
        <div class="route-node ${isSelected ? 'selected' : ''}" data-select-sta="${code}" role="button" tabindex="0">
          <div class="route-rail-col">
            <span class="route-rail-line" style="background:${line.color}"></span>
            <span class="route-dot ${isInterchange ? 'interchange' : ''}" style="border-color:${line.color}"></span>
          </div>
          <div class="route-node-body">
            <div class="route-node-name-row">
              <span class="route-node-name">${escapeHtml(primary)}</span>
              <span class="route-node-sub">${escapeHtml(secondary)} · ${code}</span>
            </div>
            ${transferHtml}
          </div>
          ${distHtml}
          <button type="button" class="star-btn-sm ${isFav ? 'active' : ''}" data-toggle-fav="${code}" aria-label="${escapeAttr(
            isFav ? t(L, 'removeFav') : t(L, 'addFav')
          )}">
            ${starSvg(isFav, 18)}
          </button>
        </div>
      `;
    })
    .join('');

  el.lineDiagram.innerHTML = `
    <div class="line-diagram-card">
      <div class="line-diagram-banner" style="background:${line.color};color:${line.textColor}">
        <div>
          <h2 class="line-diagram-title">${escapeHtml(getLineName(line.code, L))}</h2>
          <div class="line-diagram-meta">${escapeHtml(line.downDest[L])} ↔ ${escapeHtml(line.upDest[L])}</div>
        </div>
        <span class="line-diagram-meta">${escapeHtml(t(L, 'stationsCount', line.stations.length))}</span>
      </div>
      <div class="route-track-list">${nodesHtml}</div>
    </div>
  `;
}

// ============================================================================
// Interactive MTR Network Map & Origin-to-Destination Route Planner
// ============================================================================
function renderLinesTab() {
  const isNetwork = state.mapMode === 'network';
  el.btnModeNetwork.classList.toggle('active', isNetwork);
  el.btnModeNetwork.setAttribute('aria-selected', String(isNetwork));
  el.btnModeLines.classList.toggle('active', !isNetwork);
  el.btnModeLines.setAttribute('aria-selected', String(!isNetwork));

  el.networkMapSection.hidden = !isNetwork;
  el.lineListSection.hidden = isNetwork;

  if (isNetwork) {
    renderPlannerCard();
    renderNetworkMap();
    renderPlannedRoutes();
  } else {
    renderLinePills();
    renderLineDiagram();
  }
}

function recomputeRoutes() {
  if (state.plannerOrigin && state.plannerDest && state.plannerOrigin !== state.plannerDest) {
    state.plannedRoutes = planMtrRoutes(state.plannerOrigin, state.plannerDest);
    state.activeRouteIdx = 0;
  } else {
    state.plannedRoutes = [];
    state.activeRouteIdx = 0;
  }
}

function handleMapStationTap(stationCode) {
  if (!STATIONS[stationCode]) return;

  if (state.plannerPicking === 'origin' || !state.plannerOrigin) {
    state.plannerOrigin = stationCode;
    if (state.plannerDest === stationCode) {
      state.plannerDest = null;
    }
    state.plannerPicking = 'dest';
  } else {
    if (stationCode === state.plannerOrigin) {
      // Tapped origin again -> keep picking destination
      state.plannerPicking = 'dest';
    } else {
      state.plannerDest = stationCode;
      state.plannerPicking = 'origin';
    }
  }

  recomputeRoutes();
  renderPlannerCard();
  renderNetworkMap();
  renderPlannedRoutes();
}

function renderPlannerCard() {
  const L = state.lang;
  const originName = state.plannerOrigin ? getStationName(state.plannerOrigin, L) : t(L, 'plannerPickOrigin');
  const destName = state.plannerDest ? getStationName(state.plannerDest, L) : t(L, 'plannerPickDest');

  const quickActions = [];
  if (state.nearestStation) {
    quickActions.push(
      `<button type="button" class="planner-action-pill primary" data-planner-action="nearest">📍 ${escapeHtml(
        t(L, 'plannerUseNearest')
      )} (${escapeHtml(getStationName(state.nearestStation, L))})</button>`
    );
  }
  if (state.plannerOrigin) {
    quickActions.push(
      `<button type="button" class="planner-action-pill" data-planner-live="${state.plannerOrigin}">🚇 ${escapeHtml(
        t(L, 'plannerCheckLive', getStationName(state.plannerOrigin, L))
      )}</button>`
    );
  }
  if (state.plannerOrigin || state.plannerDest) {
    quickActions.push(
      `<button type="button" class="planner-action-pill" data-planner-action="clear">${escapeHtml(
        t(L, 'plannerClear')
      )}</button>`
    );
  }

  el.plannerCard.innerHTML = `
    <div class="planner-rows">
      <div class="planner-rows-stack">
        <button type="button" class="planner-row-btn ${state.plannerPicking === 'origin' ? 'picking' : ''}" data-pick-slot="origin">
          <span class="planner-badge-origin">↗ ${escapeHtml(t(L, 'plannerOrigin'))}</span>
          <span class="planner-slot-value ${state.plannerOrigin ? '' : 'placeholder'}">${escapeHtml(originName)}</span>
        </button>
        <button type="button" class="planner-row-btn ${state.plannerPicking === 'dest' ? 'picking' : ''}" data-pick-slot="dest">
          <span class="planner-badge-dest">↘ ${escapeHtml(t(L, 'plannerDest'))}</span>
          <span class="planner-slot-value ${state.plannerDest ? '' : 'placeholder'}">${escapeHtml(destName)}</span>
        </button>
      </div>
      <div class="planner-swap-col">
        <button type="button" class="planner-swap-btn" data-planner-action="swap" aria-label="${escapeAttr(t(L, 'plannerSwap'))}">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M7 16V4m0 0L3 8m4-4l4 4"/>
            <path d="M17 8v12m0 0l4-4m-4 4l-4-4"/>
          </svg>
        </button>
      </div>
    </div>
    ${quickActions.length ? `<div class="planner-quick-actions">${quickActions.join('')}</div>` : ''}
  `;
}

function renderNetworkMap() {
  const activeRoute = state.plannedRoutes[state.activeRouteIdx] || null;
  el.mapCanvas.innerHTML = renderMtrNetworkSvg({
    lang: state.lang,
    origin: state.plannerOrigin,
    dest: state.plannerDest,
    activeRoute,
    selectedStation: state.selectedStation,
    nearestStation: state.nearestStation,
  });
  applyMapTransform();
}

function applyMapTransform() {
  const vp = document.getElementById('mtr-map-viewport');
  if (vp) {
    vp.setAttribute('transform', `translate(${state.mapTx.toFixed(1)}, ${state.mapTy.toFixed(1)}) scale(${state.mapScale.toFixed(3)})`);
  }
  el.btnMapZoomReset.textContent = `${Math.round(state.mapScale * 100)}%`;
}

function setMapZoom(nextScale, pivotX = MAP_WIDTH / 2, pivotY = MAP_HEIGHT / 2) {
  const clamped = Math.max(0.85, Math.min(3.5, nextScale));
  const ratio = clamped / state.mapScale;
  state.mapTx = pivotX - (pivotX - state.mapTx) * ratio;
  state.mapTy = pivotY - (pivotY - state.mapTy) * ratio;
  state.mapScale = clamped;
  applyMapTransform();
}

function centerMapOnStation(stationCode, targetScale = 2.0) {
  const coords = MAP_COORDS[stationCode];
  if (!coords) return;
  state.mapScale = Math.max(state.mapScale, targetScale);
  state.mapTx = MAP_WIDTH / 2 - coords[0] * state.mapScale;
  state.mapTy = MAP_HEIGHT / 2 - coords[1] * state.mapScale;
  applyMapTransform();
}

function resetMapView() {
  state.mapScale = 1.75;
  state.mapTx = -610;
  state.mapTy = -450;
  applyMapTransform();
}

function renderPlannedRoutes() {
  const L = state.lang;
  if (!state.plannerOrigin || !state.plannerDest) {
    el.plannerRoutes.innerHTML = '';
    return;
  }

  if (state.plannerOrigin === state.plannerDest) {
    el.plannerRoutes.innerHTML = `<div class="empty-state-box"><span>${escapeHtml(t(L, 'plannerSameStation'))}</span></div>`;
    return;
  }

  if (!state.plannedRoutes.length) {
    el.plannerRoutes.innerHTML = '';
    return;
  }

  const cardsHtml = state.plannedRoutes
    .map((route, idx) => {
      const isActive = idx === state.activeRouteIdx;
      const tagLabel = route.tag === 'fewest' ? t(L, 'plannerFewest') : t(L, 'plannerFastest');
      const transferText =
        route.transfers === 0 ? t(L, 'plannerDirect') : t(L, 'plannerTransfers', route.transfers);

      const stepsHtml = route.segments
        .map((seg) => {
          if (seg.type === 'ride') {
            const line = LINES[seg.line];
            const dirName = seg.direction?.[L] || '';
            const hops = seg.stations.length - 1;
            return `
              <div class="route-step-ride" style="border-left-color:${line.color}">
                <div class="route-step-ride-top">
                  <span class="line-pill" style="background:${line.color};color:${line.textColor}">${escapeHtml(
                    getLineName(seg.line, L)
                  )}</span>
                  <span class="route-step-sub">${escapeHtml(t(L, 'toDest', dirName))} · ${escapeHtml(
                    t(L, 'plannerStops', hops)
                  )} · ${escapeHtml(t(L, 'plannerEstMins', Math.round(seg.mins)))}</span>
                </div>
                <div class="route-step-stations">${escapeHtml(getStationName(seg.from, L))} → ${escapeHtml(
                  getStationName(seg.to, L)
                )}</div>
                <div class="route-step-sub">${escapeHtml(formatRouteSummaryStations(seg, L))}</div>
              </div>
            `;
          }
          if (seg.type === 'transfer') {
            return `
              <div class="route-step-transfer">
                <span>🔄</span>
                <span>${escapeHtml(t(L, 'plannerTransferAt', getStationName(seg.at, L), getLineName(seg.toLine, L)))}</span>
              </div>
            `;
          }
          if (seg.type === 'walk') {
            return `
              <div class="route-step-transfer">
                <span>🚶</span>
                <span>${escapeHtml(t(L, 'plannerWalkTo', getStationName(seg.to, L), getLineName(seg.toLine, L)))}</span>
              </div>
            `;
          }
          return '';
        })
        .join('');

      return `
        <article class="route-option-card ${isActive ? 'active' : ''}" data-route-idx="${idx}">
          <div class="route-option-head">
            <span class="route-tag-badge">${escapeHtml(tagLabel)}</span>
            <div class="route-metrics">
              <span class="route-time-big">${escapeHtml(t(L, 'plannerEstMins', route.totalMins))}</span>
              <span class="route-sub-meta">${escapeHtml(t(L, 'plannerStops', route.totalStops))} · ${escapeHtml(transferText)}</span>
            </div>
          </div>
          <div class="route-steps">${stepsHtml}</div>
          <div class="route-card-footer">
            <button type="button" class="planner-action-pill primary" data-planner-live="${route.origin}">
              🚇 ${escapeHtml(t(L, 'plannerCheckLive', getStationName(route.origin, L)))}
            </button>
            <button type="button" class="planner-action-pill" data-planner-live="${route.dest}">
              🚇 ${escapeHtml(t(L, 'plannerCheckLive', getStationName(route.dest, L)))}
            </button>
          </div>
        </article>
      `;
    })
    .join('');

  el.plannerRoutes.innerHTML = `
    <div class="routes-section">
      <h3 class="routes-section-title">${escapeHtml(t(L, 'plannerSuggested'))}</h3>
      ${cardsHtml}
    </div>
  `;
}

function setupMapGestures() {
  const pointers = new Map();
  let dragStart = null;
  let moved = false;
  let pinchStartDist = 0;
  let pinchStartScale = 1;

  const clientToSvgDelta = (dxPx, dyPx) => {
    const rect = el.mapCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return { dx: 0, dy: 0 };
    // Match preserveAspectRatio="xMidYMid meet"
    const scaleFactor = Math.min(rect.width / MAP_WIDTH, rect.height / MAP_HEIGHT);
    return { dx: dxPx / scaleFactor, dy: dyPx / scaleFactor };
  };

  el.mapCanvas.addEventListener('pointerdown', (e) => {
    el.mapCanvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved = false;

    if (pointers.size === 1) {
      dragStart = { x: e.clientX, y: e.clientY, tx: state.mapTx, ty: state.mapTy };
    } else if (pointers.size === 2) {
      const [p1, p2] = [...pointers.values()];
      pinchStartDist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      pinchStartScale = state.mapScale;
      dragStart = null;
    }
  });

  el.mapCanvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.size === 1 && dragStart) {
      const dxPx = e.clientX - dragStart.x;
      const dyPx = e.clientY - dragStart.y;
      if (Math.hypot(dxPx, dyPx) > 7) moved = true;
      if (moved) {
        const { dx, dy } = clientToSvgDelta(dxPx, dyPx);
        state.mapTx = dragStart.tx + dx;
        state.mapTy = dragStart.ty + dy;
        applyMapTransform();
      }
    } else if (pointers.size === 2 && pinchStartDist > 0) {
      moved = true;
      const [p1, p2] = [...pointers.values()];
      const curDist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      setMapZoom(pinchStartScale * (curDist / pinchStartDist));
    }
  });

  const endPointer = (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);

    if (!moved && pointers.size === 0) {
      const target = document.elementFromPoint(e.clientX, e.clientY);
      const node = target?.closest?.('[data-map-sta]');
      if (node?.dataset.mapSta) {
        handleMapStationTap(node.dataset.mapSta);
      }
    }
    if (pointers.size === 0) {
      dragStart = null;
      pinchStartDist = 0;
    }
  };

  el.mapCanvas.addEventListener('pointerup', endPointer);
  el.mapCanvas.addEventListener('pointercancel', endPointer);

  el.mapCanvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.15 : 0.87;
      setMapZoom(state.mapScale * factor);
    },
    { passive: false }
  );
}

// ============================================================================
// Instant Search
// ============================================================================
function openSearch() {
  el.searchModal.hidden = false;
  el.searchInput.value = '';
  el.btnSearchClear.hidden = true;
  renderSearchResults();
  requestAnimationFrame(() => el.searchInput.focus());
}

function closeSearch() {
  el.searchModal.hidden = true;
}

function renderSearchResults() {
  const q = el.searchInput.value.trim().toLowerCase();
  el.btnSearchClear.hidden = q.length === 0;

  let matches;
  if (!q) {
    matches = state.sortedStations;
  } else {
    matches = state.sortedStations.filter((code) => {
      const sta = STATIONS[code];
      const lineNames = (STATION_LINES[code] || [])
        .map((lc) => `${LINES[lc].tc} ${LINES[lc].en} ${lc}`)
        .join(' ')
        .toLowerCase();
      return (
        sta.tc.toLowerCase().includes(q) ||
        sta.en.toLowerCase().includes(q) ||
        code.toLowerCase().includes(q) ||
        lineNames.includes(q)
      );
    });
  }

  if (matches.length === 0) {
    el.searchResults.innerHTML = `<div class="empty-state-box"><span>${escapeHtml(
      t(state.lang, 'searchEmpty')
    )}</span></div>`;
    return;
  }

  el.searchResults.innerHTML = matches.map((code) => renderStationListItem(code)).join('');
}

// ============================================================================
// PWA: Service Worker, iOS Safari A2HS Prompt, Android Install
// ============================================================================
function setupPwa() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  // Android / Chrome install prompt
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredInstallPrompt = e;
    el.btnInstallPwa.hidden = false;
  });

  window.addEventListener('appinstalled', () => {
    state.deferredInstallPrompt = null;
    el.btnInstallPwa.hidden = true;
  });

  // Detect iOS Safari (non-standalone) for Add to Home Screen tip
  const ua = navigator.userAgent || '';
  const isIos = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
  const isStandalone = window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const dismissed = loadStorage(STORAGE_KEYS.IOS_DISMISSED, '0') === '1';

  if (isIos && isSafari && !isStandalone && !dismissed) {
    el.iosBanner.hidden = false;
  }

  // Online / Offline indicator
  const syncOnline = () => {
    el.offlineBanner.hidden = navigator.onLine;
  };
  syncOnline();
  window.addEventListener('online', () => {
    syncOnline();
    loadArrivals(false);
  });
  window.addEventListener('offline', syncOnline);

  // Refresh immediately when returning to foreground
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && navigator.onLine) {
      loadArrivals(false);
    }
  });
}

// ============================================================================
// Helpers
// ============================================================================
function starSvg(filled, size = 18) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="${
    filled ? 'currentColor' : 'none'
  }" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
  </svg>`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function escapeAttr(str) {
  return escapeHtml(str);
}

// ============================================================================
// Event Wiring
// ============================================================================
function bindEvents() {
  el.brandHome.addEventListener('click', () => switchTab('live'));

  el.btnToggleLang.addEventListener('click', () => {
    state.lang = state.lang === 'tc' ? 'en' : 'tc';
    saveStorage(STORAGE_KEYS.LANG, state.lang);
    renderAll();
    loadArrivals(false);
  });

  el.btnToggleTheme.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
  });

  el.btnInstallPwa.addEventListener('click', async () => {
    if (!state.deferredInstallPrompt) return;
    state.deferredInstallPrompt.prompt();
    await state.deferredInstallPrompt.userChoice;
    state.deferredInstallPrompt = null;
    el.btnInstallPwa.hidden = true;
  });

  el.btnDismissIos.addEventListener('click', () => {
    el.iosBanner.hidden = true;
    saveStorage(STORAGE_KEYS.IOS_DISMISSED, '1');
  });

  // GPS buttons
  el.btnGpsOnce.addEventListener('click', handleLocateOnce);
  el.btnGpsTrack.addEventListener('click', handleToggleTracking);

  // Jump to nearest station
  el.gpsStatus.addEventListener('click', (e) => {
    if (e.target.closest('#btn-jump-nearest') && state.nearestStation) {
      selectStation(state.nearestStation, { switchToLive: true });
    }
  });

  // Favorites quick-switch bar
  el.favChips.addEventListener('click', (e) => {
    const chip = e.target.closest('.fav-chip');
    if (chip?.dataset.sta) {
      selectStation(chip.dataset.sta, { switchToLive: true });
    }
  });

  el.btnFavSort.addEventListener('click', () => {
    state.favSort = state.favSort === 'distance' ? 'saved' : 'distance';
    saveStorage(STORAGE_KEYS.FAV_SORT, state.favSort);
    if (state.favSort === 'distance' && !state.location) {
      handleLocateOnce();
    }
    renderFavoritesBar();
  });

  // Live Hero actions (Favorite, Refresh, Walking Transfer)
  el.liveHero.addEventListener('click', (e) => {
    if (e.target.closest('#btn-hero-fav')) {
      toggleFavorite(state.selectedStation);
      return;
    }
    if (e.target.closest('#btn-refresh-live')) {
      loadArrivals(false);
      return;
    }
    const jumpBtn = e.target.closest('[data-jump-sta]');
    if (jumpBtn) {
      selectStation(jumpBtn.dataset.jumpSta, { switchToLive: true });
    }
  });

  // Retry button inside arrivals board
  el.liveArrivals.addEventListener('click', (e) => {
    if (e.target.closest('[data-retry-arrivals]')) {
      loadArrivals(true);
    }
  });

  // Bottom tabs
  el.navTabs.forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Nearby & Lines & Search delegated click handler
  const handleStationListClick = (e, closeSearchAfter = false) => {
    const favBtn = e.target.closest('[data-toggle-fav]');
    if (favBtn) {
      e.stopPropagation();
      toggleFavorite(favBtn.dataset.toggleFav);
      return;
    }
    const item = e.target.closest('[data-select-sta]');
    if (item) {
      if (closeSearchAfter) closeSearch();
      selectStation(item.dataset.selectSta, { switchToLive: true });
    }
  };

  el.nearbyList.addEventListener('click', (e) => handleStationListClick(e, false));
  el.lineDiagram.addEventListener('click', (e) => handleStationListClick(e, false));
  el.searchResults.addEventListener('click', (e) => handleStationListClick(e, true));

  // Line selector pills
  el.linePills.addEventListener('click', (e) => {
    const pill = e.target.closest('[data-line]');
    if (pill) {
      state.selectedLine = pill.dataset.line;
      renderLinePills();
      renderLineDiagram();
    }
  });

  // Map Mode Switch (Network Map vs 10-Line List)
  const handleModeSwitch = (mode) => {
    state.mapMode = mode;
    renderLinesTab();
  };
  el.btnModeNetwork.addEventListener('click', () => handleModeSwitch('network'));
  el.btnModeLines.addEventListener('click', () => handleModeSwitch('lines'));

  // Map Zoom & GPS Center Controls
  el.btnMapLocate.addEventListener('click', async () => {
    if (!state.nearestStation) {
      await handleLocateOnce();
    }
    if (state.nearestStation) {
      if (!state.plannerOrigin) {
        state.plannerOrigin = state.nearestStation;
        state.plannerPicking = 'dest';
        recomputeRoutes();
        renderPlannerCard();
        renderPlannedRoutes();
      }
      renderNetworkMap();
      centerMapOnStation(state.nearestStation, 2.0);
    }
  });
  el.btnMapZoomIn.addEventListener('click', () => setMapZoom(state.mapScale * 1.25));
  el.btnMapZoomOut.addEventListener('click', () => setMapZoom(state.mapScale * 0.8));
  el.btnMapZoomReset.addEventListener('click', resetMapView);

  // Planner Card Actions (Pick Origin/Dest slot, Swap, Clear, Use Nearest, Check Live)
  el.plannerCard.addEventListener('click', (e) => {
    const slotBtn = e.target.closest('[data-pick-slot]');
    if (slotBtn) {
      state.plannerPicking = slotBtn.dataset.pickSlot;
      renderPlannerCard();
      return;
    }
    const liveBtn = e.target.closest('[data-planner-live]');
    if (liveBtn) {
      selectStation(liveBtn.dataset.plannerLive, { switchToLive: true });
      return;
    }
    const actionBtn = e.target.closest('[data-planner-action]');
    if (!actionBtn) return;
    const action = actionBtn.dataset.plannerAction;
    if (action === 'swap') {
      const tmp = state.plannerOrigin;
      state.plannerOrigin = state.plannerDest;
      state.plannerDest = tmp;
      recomputeRoutes();
      renderPlannerCard();
      renderNetworkMap();
      renderPlannedRoutes();
    } else if (action === 'clear') {
      state.plannerOrigin = null;
      state.plannerDest = null;
      state.plannerPicking = 'origin';
      state.plannedRoutes = [];
      state.activeRouteIdx = 0;
      renderPlannerCard();
      renderNetworkMap();
      renderPlannedRoutes();
    } else if (action === 'nearest' && state.nearestStation) {
      state.plannerOrigin = state.nearestStation;
      if (state.plannerDest === state.nearestStation) state.plannerDest = null;
      state.plannerPicking = 'dest';
      recomputeRoutes();
      renderPlannerCard();
      renderNetworkMap();
      renderPlannedRoutes();
    }
  });

  // Suggested Route Cards (Switch active route highlight on map, or jump to Live arrivals)
  el.plannerRoutes.addEventListener('click', (e) => {
    const liveBtn = e.target.closest('[data-planner-live]');
    if (liveBtn) {
      e.stopPropagation();
      selectStation(liveBtn.dataset.plannerLive, { switchToLive: true });
      return;
    }
    const card = e.target.closest('[data-route-idx]');
    if (card) {
      state.activeRouteIdx = Number(card.dataset.routeIdx) || 0;
      renderNetworkMap();
      renderPlannedRoutes();
    }
  });

  setupMapGestures();

  // Search modal
  el.btnOpenSearch.addEventListener('click', openSearch);
  el.btnCloseSearch.addEventListener('click', closeSearch);
  el.searchBackdrop.addEventListener('click', closeSearch);
  el.searchInput.addEventListener('input', renderSearchResults);
  el.btnSearchClear.addEventListener('click', () => {
    el.searchInput.value = '';
    renderSearchResults();
    el.searchInput.focus();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !el.searchModal.hidden) {
      closeSearch();
    }
  });
}

// ============================================================================
// Bootstrap
// ============================================================================
function init() {
  applyTheme();
  setupPwa();
  bindEvents();
  renderAll();
  loadArrivals(true);
  startAutoRefreshLoop();
}

init();
