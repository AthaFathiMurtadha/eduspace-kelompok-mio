/**
 * EduSpace Backend Configuration Module
 * Mengadopsi Twelve-Factor App Methodology — Factor III: Config
 * Seluruh konfigurasi dibaca dari Environment Variables (.env pada development).
 */

const fs = require('fs');
const path = require('path');

const envPath = path.resolve(__dirname, '.env');

try {
  require('dotenv').config({ path: envPath });
} catch (_) {
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    lines.forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) return;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) return;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();
      if (!process.env[key]) {
        process.env[key] = val;
      }
    });
  }
}

const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3000', 10),
  appName: process.env.APP_NAME || 'EduSpace Cloud REST API',
  courseInfo:
    process.env.COURSE_INFO ||
    'CAK3EAB3 Komputasi Awan dan Terdistribusi - Kelompok Mio (IF-48-07)',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  apiPrefix: process.env.API_PREFIX || '/api',
  enableRequestLog: String(process.env.ENABLE_REQUEST_LOG || 'true').toLowerCase() === 'true'
};

module.exports = config;
