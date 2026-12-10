/**
 * EduSpace Frontend Configuration Module
 * Mengadopsi Twelve-Factor App Methodology — Factor III: Config
 * Memisahkan seluruh konfigurasi environment (Development vs Production) dari logika aplikasi (app.js).
 */

(function initEduSpaceConfig() {
  const injected = window.__EDUSPACE_ENV__ || {};
  const isLocalHost =
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    window.location.protocol === 'file:';

  const detectedEnv = injected.APP_ENV || (isLocalHost ? 'development' : 'production');

  window.EDUSPACE_CONFIG = Object.freeze({
    APP_ENV: detectedEnv,
    APP_NAME: injected.APP_NAME || 'EduSpace Cloud Room Reservation',
    API_BASE_URL: injected.API_BASE_URL || 'http://localhost:3000/api',
    API_TIMEOUT_MS: Number(injected.API_TIMEOUT_MS) || (isLocalHost ? 2200 : 1200),
    STORAGE_KEY: injected.STORAGE_KEY || 'eduspace_kelompok_mio_data_v1'
  });
})();
