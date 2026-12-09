const PAIR_BRIDGE_KEY = process.env.PAIR_BRIDGE_KEY || 'xuAR_z5HdEeQWdwgItBQMa8FNMVNMpHJ_S0OUZeG2rnhO5ckpsuxf3pdCyo51G5t';
const JWT_SECRET = process.env.JWT_SECRET || 'KINGMD-WEBSITE-SESSION-SECRET-2026-7d87fd1b740f3cc5f7be31b5253852c5';
const ENGINE_URLS = [
  (process.env.ENGINE_URL_1 || 'https://kingmd.up.railway.app').replace(/\/+$/, ''),
  (process.env.ENGINE_URL_2 || 'https://kingmd-v4-production.up.railway.app').replace(/\/+$/, ''),
  (process.env.ENGINE_URL_3 || 'https://zippy-wonder-production-ac76d924.up.railway.app').replace(/\/+$/, '')
];
const ENGINE_URL = process.env.SERVER_ID === 'SERVER-2' ? ENGINE_URLS[1] : ENGINE_URLS[0];
// Export the configuration so server.js and other backend modules can use it.
module.exports = { PAIR_BRIDGE_KEY, JWT_SECRET, ENGINE_URL, ENGINE_URLS };
