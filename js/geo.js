/**
 * Geolocation & Distance / Walking Time Utilities
 * Supports single-shot GPS locate and continuous real-time tracking (watchPosition)
 */

const EARTH_RADIUS_M = 6371000;
const WALK_SPEED_M_PER_MIN = 78; // ~4.7 km/h realistic urban Hong Kong walking speed

/**
 * Haversine distance in meters between two WGS84 coordinates
 */
export function haversineMeters(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Format meters to human-readable string (e.g., "140 m" or "1.4 km")
 */
export function formatDistance(meters) {
  if (meters == null || Number.isNaN(meters)) return '';
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  if (meters < 10000) {
    return `${(meters / 1000).toFixed(2)} km`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}

/**
 * Estimate walking minutes (with 1.25x urban street routing factor)
 */
export function estimateWalkMinutes(straightMeters) {
  if (straightMeters == null || Number.isNaN(straightMeters)) return null;
  const streetMeters = straightMeters * 1.25;
  return Math.round(streetMeters / WALK_SPEED_M_PER_MIN);
}

/**
 * Single-shot GPS location request
 */
export function getCurrentLocation(options = {}) {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject({ code: 'UNSUPPORTED' });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          timestamp: pos.timestamp || Date.now(),
        });
      },
      (err) => {
        reject(mapGeoError(err));
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 5000,
        ...options,
      }
    );
  });
}

/**
 * Continuous real-time GPS tracking via watchPosition
 * Returns a stop() function
 */
export function startLocationWatch(onUpdate, onError) {
  if (!('geolocation' in navigator)) {
    onError?.({ code: 'UNSUPPORTED' });
    return () => {};
  }
  const watchId = navigator.geolocation.watchPosition(
    (pos) => {
      onUpdate({
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
        timestamp: pos.timestamp || Date.now(),
      });
    },
    (err) => {
      onError?.(mapGeoError(err));
    },
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 3000,
    }
  );
  return () => {
    navigator.geolocation.clearWatch(watchId);
  };
}

function mapGeoError(err) {
  if (!err) return { code: 'UNAVAILABLE' };
  switch (err.code) {
    case 1:
      return { code: 'DENIED' };
    case 2:
      return { code: 'UNAVAILABLE' };
    case 3:
      return { code: 'TIMEOUT' };
    default:
      return { code: 'UNAVAILABLE' };
  }
}
