// ===== KING MD V4 - FULL server.js - START =====
'use strict';
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const APP_CONFIG = require('./config');
const { createSupabaseClient, SUPABASE_CONFIGURED } = require('./supabase.config');

// Supabase is the persistent store for Vercel/serverless deployments.
const supabase = createSupabaseClient();
let supabaseWriteChain = Promise.resolve();
let supabaseHydrateAt = 0;
let supabaseHydratePromise = null;
const SUPABASE_STATE_TABLE = 'app_state';
function persistSupabaseState(key, value) {
  if (!supabase) return Promise.resolve(false);
  const snapshot = JSON.parse(JSON.stringify(value));
  supabaseHydrateAt = Date.now();
  supabaseWriteChain = supabaseWriteChain.then(async () => {
    const { error } = await supabase.from(SUPABASE_STATE_TABLE).upsert({ key, value: snapshot, updated_at: new Date().toISOString() }, { onConflict: 'key' });
    if (error) throw error;
    return true;
  }).catch(error => { console.error('[Supabase] State save failed (' + key + '):', error.message || error); return false; });
  return supabaseWriteChain;
}
async function hydrateSupabaseState(force = false) {
  if (!supabase) return;
  if (!force && Date.now() - supabaseHydrateAt < 1500) return;
  if (supabaseHydratePromise) return supabaseHydratePromise;
  supabaseHydratePromise = (async () => {
    const keys = ['users','bots','servers','admin-controls','announcements','ratings','reports','redeem-codes','private-support','v12-social','settings','bot_passwords','payments','community-settings','premium_numbers','reacts','auto-react','managebot-settings','hold-numbers'];
    const { data, error } = await supabase.from(SUPABASE_STATE_TABLE).select('key,value').in('key', keys);
    if (error) throw error;
    const state = Object.fromEntries((data || []).map(row => [row.key, row.value]));
    // First deployment migration: seed Supabase from existing local JSON state only
    // when a key does not yet exist. Existing cloud data is never overwritten here.
    const seed = { users, bots: botRecords, servers: SERVER_LIST, 'admin-controls': adminControls, announcements, ratings: siteRatings, reports: supportReports, 'redeem-codes': redeemCodes, 'private-support': privateSupport, 'v12-social': (typeof v12Data !== 'undefined' ? v12Data : { posts: [], aiChats: {}, adminChats: {}, gifts: [] }), settings: (typeof botSettings !== 'undefined' ? botSettings : {}), bot_passwords: (typeof botPasswords !== 'undefined' ? botPasswords : {}), payments: (typeof payments !== 'undefined' ? payments : []),
      'community-settings': (typeof communitySettings !== 'undefined' ? communitySettings : {}),
      premium_numbers: (typeof premiumNumberData !== 'undefined' ? premiumNumberData : { numbers: [], history: [], userLogs: {} }),
      reacts: (typeof channelReacts !== 'undefined' ? channelReacts : []),
      'auto-react': (typeof autoReactData !== 'undefined' ? autoReactData : {}),
      'managebot-settings': (typeof manageBotSettings !== 'undefined' ? manageBotSettings : {}),
      'hold-numbers': (typeof holdNumbers !== 'undefined' ? holdNumbers : []) };
    for (const key of keys) { if (!Object.prototype.hasOwnProperty.call(state, key)) await persistSupabaseState(key, seed[key]); }
    if (Array.isArray(state.users)) users = state.users;
    if (state.settings && typeof state.settings === 'object' && typeof botSettings !== 'undefined') botSettings = state.settings;
    if (state.bot_passwords && typeof state.bot_passwords === 'object' && typeof botPasswords !== 'undefined') botPasswords = state.bot_passwords;
    if (Array.isArray(state.payments) && typeof payments !== 'undefined') payments = state.payments;
    if (state['community-settings'] && typeof communitySettings !== 'undefined') communitySettings = state['community-settings'];
    if (state.premium_numbers && typeof premiumNumberData !== 'undefined') premiumNumberData = state.premium_numbers;
    if (Array.isArray(state.reacts) && typeof channelReacts !== 'undefined') channelReacts = state.reacts;
    if (state['auto-react'] && typeof autoReactData !== 'undefined') autoReactData = state['auto-react'];
    if (state['managebot-settings'] && typeof manageBotSettings !== 'undefined') manageBotSettings = state['managebot-settings'];
    if (Array.isArray(state['hold-numbers']) && typeof holdNumbers !== 'undefined') holdNumbers = state['hold-numbers'];
    if (Array.isArray(state.bots)) botRecords = state.bots;
    if (Array.isArray(state.servers)) { SERVER_LIST = state.servers; refreshServerUrls(); }
    if (state['admin-controls'] && typeof state['admin-controls'] === 'object') {
      const cloudControls = state['admin-controls'];
      adminControls = { ...DEFAULT_ADMIN_CONTROLS, ...cloudControls,
        pages: { ...DEFAULT_ADMIN_CONTROLS.pages, ...(cloudControls.pages || {}) },
        freeLimits: { ...DEFAULT_ADMIN_CONTROLS.freeLimits, ...(cloudControls.freeLimits || {}) },
        ads: { ...DEFAULT_ADMIN_CONTROLS.ads, ...(cloudControls.ads || {}) },
        app: { ...DEFAULT_ADMIN_CONTROLS.app, ...(cloudControls.app || {}) },
        followers: { ...DEFAULT_ADMIN_CONTROLS.followers, ...(cloudControls.followers || {}) },
        followerOrders: Array.isArray(cloudControls.followerOrders) ? cloudControls.followerOrders : [],
        stickers: Array.isArray(cloudControls.stickers) ? cloudControls.stickers : DEFAULT_ADMIN_CONTROLS.stickers,
        followJobs: Array.isArray(cloudControls.followJobs) ? cloudControls.followJobs : [],
        dailyUsage: cloudControls.dailyUsage && typeof cloudControls.dailyUsage === 'object' ? cloudControls.dailyUsage : {},
        databaseTools: { ...DEFAULT_ADMIN_CONTROLS.databaseTools, ...(cloudControls.databaseTools || {}) }
      };
    }
    if (Array.isArray(state.announcements)) announcements = state.announcements;
    if (Array.isArray(state.ratings)) siteRatings = state.ratings;
    if (Array.isArray(state.reports)) supportReports = state.reports;
    if (Array.isArray(state['redeem-codes'])) redeemCodes = state['redeem-codes'];
    if (state['private-support'] && typeof state['private-support'] === 'object') privateSupport = state['private-support'];
    if (state['v12-social'] && typeof state['v12-social'] === 'object' && typeof v12Data !== 'undefined') {
      v12Data.posts = Array.isArray(state['v12-social'].posts) ? state['v12-social'].posts : [];
      v12Data.aiChats = state['v12-social'].aiChats || {};
      v12Data.adminChats = state['v12-social'].adminChats || {};
      v12Data.gifts = Array.isArray(state['v12-social'].gifts) ? state['v12-social'].gifts : [];
    }
    supabaseHydrateAt = Date.now();
  })().finally(() => { supabaseHydratePromise = null; });
  return supabaseHydratePromise;
}

const app = express();
app.set('trust proxy', 1);
app.use(cors());
app.use(express.json({ limit: '12mb' }));
app.use(express.urlencoded({ extended: true }));
const PUBLIC_DIR = path.join(__dirname, 'public');
// Only files inside public/ are web-accessible. Backend source and config stay private.
app.use(express.static(PUBLIC_DIR, { index: false }));

const PORT = process.env.PORT || 10000;
const PAIRING_CONFIG = require('./pairing.config');
// Read OAuth credentials from the existing project config as well as the
// original Render environment variables. Environment variables take priority.
const OAUTH_CONFIG_FILE = path.join(__dirname, 'oauth.config.json');
let OAUTH_FILE_CONFIG = {};
try {
  OAUTH_FILE_CONFIG = JSON.parse(fs.readFileSync(OAUTH_CONFIG_FILE, 'utf8')) || {};
} catch (err) {
  console.warn('[OAuth] oauth.config.json unavailable; using environment variables:', err.message);
}
const APP_URL = (process.env.APP_URL || OAUTH_FILE_CONFIG.appUrl || 'kingmd-v4-254.up.railway.app').replace(/\/+$/, '');
const JWT_SECRET = process.env.JWT_SECRET || PAIRING_CONFIG.JWT_SECRET;
// Vercel functions are read-only except for /tmp. Local JSON is only a cache;
// Supabase is the shared persistent store when configured.
const DATA_DIR = process.env.DATA_DIR || ((process.env.VERCEL || process.env.NETLIFY) ? path.join('/tmp', 'king-md-v4-data') : path.join(__dirname, 'data'));
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const BOTS_FILE = path.join(DATA_DIR, 'bots.json');
const PAIR_BRIDGE_KEY = process.env.PAIR_BRIDGE_KEY || PAIRING_CONFIG.PAIR_BRIDGE_KEY;
fs.mkdirSync(DATA_DIR, { recursive: true });
const SERVERS_FILE = path.join(DATA_DIR, 'servers.json');
const configuredEngineValue = process.env.SERVERS || process.env.ENGINE_URLS || process.env.ENGINE_URL;
const DEFAULT_ENGINE_URLS = (configuredEngineValue
  ? configuredEngineValue.split(',')
  : (PAIRING_CONFIG.ENGINE_URLS || []))
  .map(s => String(s || '').trim())
  .filter(Boolean)
  .map(s => (/^https?:\/\//i.test(s) ? s : 'https://' + s).replace(/\/+$/, ''));
let SERVER_LIST = loadJsonFile(SERVERS_FILE, null);
if (!Array.isArray(SERVER_LIST)) SERVER_LIST = [];
// Keep existing admin settings, but make sure every configured default engine
// is present. Older saved servers.json files must not hide newly configured engines.
for (const [i, url] of DEFAULT_ENGINE_URLS.entries()) {
  if (!SERVER_LIST.some(x => x && String(x.url || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '').toLowerCase() === url.replace(/^https?:\/\//i, '').toLowerCase())) {
    SERVER_LIST.push({ id: 'server-' + (i + 1), name: 'KING MD Server ' + (i + 1), url,
      capacity: Number(process.env.SLOTS_PER_SERVER || 25), enabled: true, createdAt: new Date().toISOString() });
  }
}
if (!SERVER_LIST.length) {
  SERVER_LIST = DEFAULT_ENGINE_URLS.map((url, i) => ({ id: 'server-' + (i + 1), name: 'KING MD Server ' + (i + 1), url,
    capacity: Number(process.env.SLOTS_PER_SERVER || 25), enabled: true, createdAt: new Date().toISOString() }));
}
saveJsonFile(SERVERS_FILE, SERVER_LIST);
let ENGINE_URLS = [];
function refreshServerUrls() {
  // Normalize legacy saved entries such as "kingmd.up.railway.app".
  // Without the scheme, the previous filter silently discarded healthy servers.
  for (const server of SERVER_LIST) {
    if (!server || !server.url) continue;
    const value = String(server.url).trim();
    server.url = (/^https?:\/\//i.test(value) ? value : 'https://' + value).replace(/\/+$/, '');
  }
  ENGINE_URLS = SERVER_LIST
    .filter(x => x && x.enabled !== false && /^https:\/\//i.test(String(x.url || '')))
    .map(x => String(x.url).replace(/\/+$/, ''));
}
refreshServerUrls();
const ENGINE_URL = ENGINE_URLS[0] || 'kingmd.up.railway.app';
function saveServers() {
  saveJsonFile(SERVERS_FILE, SERVER_LIST);
  refreshServerUrls();
  // Keep admin-added engine URLs across restarts and server instances.
  persistSupabaseState('servers', SERVER_LIST).catch(error =>
    console.error('[Servers] Cloud registry save failed:', error.message || error)
  );
}
function serverInfoForEngine(engineUrl) {
  const usedUrl = String(engineUrl || '').replace(/\/+$/, '');
  const serverIndex = SERVER_LIST.findIndex(server =>
    String(server && server.url || '').replace(/\/+$/, '') === usedUrl
  );
  const serverNumber = serverIndex >= 0 ? serverIndex + 1 : 0;
  return {
    serverNumber,
    message: 'Pairing code generated from this server ' + serverNumber
  };
}
function serverStatsConfig() {
  return { totalServers: ENGINE_URLS.length, activeServers: ENGINE_URLS.length,
    totalSlots: SERVER_LIST.filter(x => x.enabled !== false).reduce((n, x) => n + Math.max(0, Number(x.capacity) || 25), 0) };
}

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 7 * 1024 * 1024 }, fileFilter: (req, file, cb) => { cb(null, /^image\/(png|jpe?g|webp|gif)$/i.test(file.mimetype)); } });
const SECRET = JWT_SECRET || crypto.randomBytes(48).toString('hex');

const SLOTS_PER_SERVER = Number(process.env.SLOTS_PER_SERVER || 15);

const FREE_SLOTS = 3;
const PREMIUM_SLOTS = 6;

fs.mkdirSync(DATA_DIR, { recursive: true });

// ===== HELPERS =====
function loadJsonFile(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (_) { return fallback; }
}

function saveJsonFile(file, value) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, file);
  // Keep the local JSON as a development cache; Supabase is authoritative on Vercel.
  if (supabase) {
    const key = path.basename(file, '.json');
    persistSupabaseState(key, value);
  }
}

// Persistent owner controls used by Admin → Page Management.
const ADMIN_CONTROLS_FILE = path.join(DATA_DIR, 'admin-controls.json');
const BUILTIN_STICKERS = [
  { id: 'thanks', name: 'Thank you', src: '/stickers/thanks.svg?v=1', builtin: true },
  { id: 'ok', name: 'Okay', src: '/stickers/ok.svg?v=1', builtin: true },
  { id: 'lol', name: 'LOL', src: '/stickers/lol.svg?v=1', builtin: true },
  { id: 'sorry', name: 'Sorry', src: '/stickers/sorry.svg?v=1', builtin: true },
  { id: 'congrats', name: 'Congrats', src: '/stickers/congrats.svg?v=1', builtin: true }
];
const DEFAULT_ADMIN_CONTROLS = {
  pages: { channelReact: true, channelVote: true, manageBot: true, referEarn: true },
  maintenanceMode: false, paymentsOff: false, flwAllMethods: false, defaultBotSpaces: 3,
  followers: { price: 0, min: 1000, on: false }, followerOrders: [],
  freeLimits: { react: 3, vote: 3, max: 50 },
  ads: { banner: false, popunder: false, socialbar: false, adcoin: false },
  app: { disabled: false, useSite: false }, season: '',
  stickers: BUILTIN_STICKERS.map(x => ({ ...x, premium: false, hidden: false })),
  followJobs: [], dailyUsage: {},
  databaseTools: { smallerBackups: false, fullNotifications: false, keepBotsOffMain: false }
};
let adminControls = loadJsonFile(ADMIN_CONTROLS_FILE, null);
if (!adminControls || typeof adminControls !== 'object' || Array.isArray(adminControls)) adminControls = {};
adminControls = {
  ...DEFAULT_ADMIN_CONTROLS, ...adminControls,
  pages: { ...DEFAULT_ADMIN_CONTROLS.pages, ...(adminControls.pages || {}) },
  freeLimits: { ...DEFAULT_ADMIN_CONTROLS.freeLimits, ...(adminControls.freeLimits || {}) },
  ads: { ...DEFAULT_ADMIN_CONTROLS.ads, ...(adminControls.ads || {}) },
  app: { ...DEFAULT_ADMIN_CONTROLS.app, ...(adminControls.app || {}) },
  stickers: Array.isArray(adminControls.stickers) ? adminControls.stickers : DEFAULT_ADMIN_CONTROLS.stickers,
  followJobs: Array.isArray(adminControls.followJobs) ? adminControls.followJobs : [],
  dailyUsage: adminControls.dailyUsage && typeof adminControls.dailyUsage === 'object' ? adminControls.dailyUsage : {},
  databaseTools: { ...DEFAULT_ADMIN_CONTROLS.databaseTools, ...(adminControls.databaseTools || {}) },
  followers: { ...DEFAULT_ADMIN_CONTROLS.followers, ...(adminControls.followers || {}) },
  followerOrders: Array.isArray(adminControls.followerOrders) ? adminControls.followerOrders : []
};
function saveAdminControls() { saveJsonFile(ADMIN_CONTROLS_FILE, adminControls); }
function dailyActionAllowed(account, kind) {
  if (isPremiumUser(account)) return { ok:true, used:0, limit:999 };
  const day=new Date().toISOString().slice(0,10), key=account.id+'|'+day;
  const row=adminControls.dailyUsage[key] || { react:0, vote:0 };
  const limit=Math.max(0,Number(adminControls.freeLimits[kind]||0));
  return { ok:limit>0 && Number(row[kind]||0)<limit, used:Number(row[kind]||0), limit };
}
function recordDailyAction(account, kind) {
  const day=new Date().toISOString().slice(0,10), key=account.id+'|'+day;
  const row=adminControls.dailyUsage[key] || { react:0, vote:0 };
  row[kind]=Number(row[kind]||0)+1; adminControls.dailyUsage[key]=row;
  const cutoff=Date.now()-3*86400000;
  for(const k of Object.keys(adminControls.dailyUsage)) { const d=k.split('|').pop(); if(Date.parse(d+'T00:00:00Z')<cutoff) delete adminControls.dailyUsage[k]; }
  saveAdminControls();
}
function publicStickers() { return adminControls.stickers.filter(x => !x.hidden).map(({ hidden, ...x }) => x); }

function normalizePhone(p) {
  let s = String(p || '').replace(/[\s\-\(\)\+]/g, '');
  if (s.startsWith('0')) s = '254' + s.slice(1);
  return s;
}

let botRecords = loadJsonFile(BOTS_FILE, []);
if (!Array.isArray(botRecords)) botRecords = [];

function dedupeBotRecords() {
  const seen = new Map();
  for (const b of botRecords) {
    const num = normalizePhone(b.number || b.phoneNumber || '');
    if (!num) continue;
    if (!seen.has(num)) seen.set(num, { ...b, number: num });
    else {
      const old = seen.get(num);
      if (new Date(b.updatedAt || b.createdAt || 0) > new Date(old.updatedAt || old.createdAt || 0)) {
        seen.set(num, { ...old, ...b, number: num, ownerId: old.ownerId || b.ownerId });
      }
    }
  }
  const cleaned = [...seen.values()];
  if (cleaned.length !== botRecords.length) {
    botRecords = cleaned;
    saveJsonFile(BOTS_FILE, botRecords);
  }
  return botRecords;
}
dedupeBotRecords();

function uniqueBots(list) {
  const m = new Map();
  for (const b of (list || botRecords)) {
    const num = normalizePhone(b.number || '');
    if (num && !m.has(num)) m.set(num, b);
  }
  return [...m.values()];
}

function normalizeBotState(value, info) {
  const raw = String(value || '').toLowerCase().trim();
  if ((info && typeof info === 'object' && info.connected === true) ||
    ['online', 'connected', 'open', 'active', 'ready'].includes(raw)) return 'online';
  if (['offline', 'close', 'closed', 'disconnected', 'logged_out', 'logout', 'dead'].includes(raw)) return 'offline';
  if (['pairing', 'connecting', 'qr', 'starting', 'reconnecting'].includes(raw)) return 'pairing';
  return raw || 'offline';
}

function countBots() {
  const uniq = uniqueBots();
  const online = uniq.filter(b => normalizeBotState(typeof b.state === 'object' ? b.state.state : b.state) === 'online').length;
  return { total: uniq.length, online, offline: uniq.length - online, unique: uniq.length };
}

const notificationList = user => Array.isArray(user.notifications) ? user.notifications : [];

function addUserNotification(user, type, title, body, meta) {
  if (!Array.isArray(user.notifications)) user.notifications = [];
  user.notifications.unshift({
    _id: crypto.randomBytes(9).toString('hex'),
    type, title, body, meta: meta || {},
    read: false, createdAt: new Date().toISOString()
  });
  user.notifications = user.notifications.slice(0, 100);
  user.unreadNotifs = user.notifications.filter(n => !n.read).length;
}

// ===== ENGINE =====
async function fetchFromEngine(base, route, options) {
  const response = await fetch(base + route, {
    ...(options || {}),
    headers: {
      'content-type': 'application/json',
      'x-pair-bridge-key': PAIR_BRIDGE_KEY,
      ...((options || {}).headers || {})
    },
    signal: AbortSignal.timeout(25000)
  });
  const text = await response.text().catch(() => '');
  let data = {};
  try { data = text ? JSON.parse(text) : {}; }
  catch (_) { data = { raw: text }; }
  if (!response.ok || data.success === false) {
    const error = new Error(data.error || data.raw || 'WhatsApp engine request failed');
    error.status = response.status || 502;
    error.code = data.code;
    error.data = data;
    throw error;
  }
  return data;
}

async function engineFetch(route, options) {
  let lastErr = null;
  for (const base of ENGINE_URLS) {
    try { return await fetchFromEngine(base, route, options); }
    catch (e) {
      lastErr = e;
      if (e.status === 409 || e.status === 400) throw e;
    }
  }
  throw lastErr || new Error('All engines offline');
}

async function engineFetchAll(route, options) {
  const results = await Promise.all(ENGINE_URLS.map(async (base) => {
    try { return await fetchFromEngine(base, route, options); }
    catch (_) { return null; }
  }));
  return results.filter(Boolean);
}

// Query the engine recorded when each bot was paired. Polling every engine and
// allowing the last response to win caused a healthy bot on engine 1 to be
// overwritten as OFFLINE by engine 2, which does not own that session.
// If the owning engine cannot be reached, report CHECKING instead of OFFLINE.
async function fetchBotStatuses(numbers, records) {
  const requested = [...new Set((numbers || []).map(normalizePhone).filter(n => /^\d{8,15}$/.test(n)))];
  const output = {};
  const groups = new Map();
  const fallback = [];
  for (const number of requested) {
    const record = (records || botRecords).find(b => normalizePhone(b.number) === number);
    const ownerEngine = String(record && record.engine || '').replace(/\/+$/, '');
    if (ownerEngine && ENGINE_URLS.includes(ownerEngine)) {
      if (!groups.has(ownerEngine)) groups.set(ownerEngine, []);
      groups.get(ownerEngine).push(number);
    } else fallback.push(number);
  }
  await Promise.all([...groups.entries()].map(async ([base, nums]) => {
    try {
      const data = await fetchFromEngine(base, '/api/status?numbers=' + encodeURIComponent(nums.join(',')));
      for (const n of nums) {
        const info = data.bots && data.bots[n];
        output[n] = info ? { info, available: true } : { info: null, available: true };
      }
    } catch (_) {
      for (const n of nums) output[n] = { info: null, available: false };
    }
  }));
  if (fallback.length) {
    const all = await engineFetchAll('/api/status?numbers=' + encodeURIComponent(fallback.join(',')));
    for (const n of fallback) {
      const infos = all.map(d => d.bots && d.bots[n]).filter(Boolean);
      // Any confirmed live session wins over another engine's "not found" result.
      const chosen = infos.find(x => x.connected === true || normalizeBotState(x.state, x) === 'online') ||
        infos.find(x => normalizeBotState(x.state, x) === 'pairing') || infos[0] || null;
      output[n] = { info: chosen, available: all.length > 0 };
    }
  }
  return output;
}

async function getRealEngineNumbers() {
  // Do not prune the website's bot records when even one configured engine is
  // unreachable: it may be the engine that owns those sessions.
  const checks = await Promise.all(ENGINE_URLS.map(async base => {
    try { return await fetchFromEngine(base, '/api/count'); } catch (_) { return null; }
  }));
  if (!checks.length || checks.some(x => !x)) return null;
  let numbers = [];
  for (const d of checks) {
    if (Array.isArray(d.numbers)) numbers.push(...d.numbers.map(normalizePhone));
    else if (d.bots && typeof d.bots === 'object') numbers.push(...Object.keys(d.bots).map(normalizePhone));
  }
  return [...new Set(numbers.filter(n => /^\d{8,15}$/.test(n)))];
}

async function syncBotRecordsWithEngine() {
  try {
    const real = await getRealEngineNumbers();
    // Engine status/count endpoints are not a reliable source of ownership:
    // disconnected sessions and temporarily unavailable engines may be absent.
    // Never delete website bot records based on an incomplete engine listing.
    if (real === null) return false;
    let changed = false;
    for (const num of real) {
      if (!botRecords.some(b => normalizePhone(b.number) === num)) {
        botRecords.push({
          ownerId: '', username: '', number: num, state: 'checking',
          createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), fromEngineSync: true
        });
        changed = true;
      }
    }
    if (changed) saveJsonFile(BOTS_FILE, botRecords);
    return true;
  } catch (_) { return false; }
}

// ===== USERS / AUTH =====
const ADMIN_EMAILS = ['affiliateguru547@gmail.com', 'kred61601@gmail.com'];
const ADMIN_PHONES = ['254726476468'];
const ADMIN_GITHUB_USERNAMES = ['kred61601-crypto'];

function isOwner(email, phone, githubUsername) {
  const e = String(email || '').toLowerCase().trim();
  const ph = normalizePhone(phone || '');
  if (ADMIN_EMAILS.includes(e)) return true;
  if (ADMIN_PHONES.includes(ph) || ADMIN_PHONES.includes(String(phone || '').trim())) return true;
  if (ADMIN_GITHUB_USERNAMES.includes(String(githubUsername || '').toLowerCase().replace(/^@/, '').trim())) return true;
  return false;
}

function isPremiumUser(u) {
  if (!u) return false;
  if (isOwner(u.email, u.phone, u.githubUsername) || u.isAdmin === true) return true;
  const until = Date.parse(u.premiumUntil || u.proPlanUntil || '');
  if (Number.isFinite(until)) return until > Date.now();
  return u.isPremium === true || u.proPlan === true;
}

function loadUsers() {
  try {
    const d = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
    return Array.isArray(d) ? d : [];
  } catch (_) { return []; }
}

let users = loadUsers();
users.forEach(u => {
  if (isOwner(u.email, u.phone, u.githubUsername)) {
    u.isAdmin = true; u.isVerified = true; u.isPremium = true; u.botSpaces = 999999;
    if (!u.adminCoinGrantVersion) { u.coins = 9999; u.adminCoinGrantVersion = 1; }
  }
  if (!Array.isArray(u.followers)) u.followers = [];
  if (!Array.isArray(u.following)) u.following = [];
  if (!u.avatar && u.photo) u.avatar = u.photo;
  if (!u.cover) u.cover = '';
});
saveJsonFile(USERS_FILE, users);

let messages = [{
  _id: 'welcome1', username: 'KING MD',
  text: 'Welcome to KING MD V4 Community! 👑',
  createdAt: new Date().toISOString(), reactions: [], pinned: true, isAdmin: true, isVerified: true
}];
let communityMessages = messages;
let typingUsers = new Map();
let onlineUsers = new Map();

let usersWriteChain = Promise.resolve();

function saveUsers() {
  const snapshot = JSON.parse(JSON.stringify(users));
  try {
    const tmp = USERS_FILE + '.tmp';
    fs.mkdirSync(path.dirname(USERS_FILE), { recursive: true });
    fs.writeFileSync(tmp, JSON.stringify(snapshot, null, 2), { mode: 0o600 });
    fs.renameSync(tmp, USERS_FILE);
  } catch (error) {
    console.warn('[storage] Local user cache is unavailable:', error.message || error);
  }
  if (supabase) return persistSupabaseState('users', snapshot);
  return usersWriteChain;
}

function publicUser(u) {
  if (!u) return null;
  const x = { ...u };
  delete x.password; delete x.providerId; delete x.email; delete x.phone; delete x.adminPreviousPremium;
  x.avatar = u.avatar || u.photo || '';
  x.photo = u.photo || u.avatar || '';
  x.cover = u.cover || '';
  x.hasCover = !!u.cover; x.coverAt = Number(u.coverAt || 0);
  x.isOwner = !!(u.isOwner || isOwner(u.email, u.phone, u.githubUsername));
  x.isAdmin = !!(u.isAdmin || x.isOwner);
  x.isPremium = isPremiumUser(u);
  x.proPlan = x.isPremium;
  x.isVerified = !!(x.isAdmin || x.isPremium || (Date.parse(u.verificationUntil || '') > Date.now()));
  x.verified = x.isVerified;
  x.followersCount = (u.followers || []).length;
  x.followingCount = (u.following || []).length;
  x.likesCount = Number(u.likes || 0);
  x.botSpaces = x.isAdmin ? 999999 : Number(u.botSpaces || (x.isPremium ? PREMIUM_SLOTS : FREE_SLOTS));
  x.usedSpaces = uniqueBots(botRecords.filter(b => b.ownerId === u.id)).length;
  x.coins = Number(u.coins || 0);
  return x;
}

function tokenFor(u) {
  const owner = !!(u.isOwner || isOwner(u.email, u.phone, u.githubUsername) || (u.isAdmin && String(u.username || '').toLowerCase() === 'owner'));
  const isAdmin = !!(u.isAdmin || owner);
  const isPremium = isPremiumUser(u);
  // Keep a compact signed profile snapshot in the token. This lets Vercel
  // serverless instances validate the same session even when their local
  // memory/cache differs. Supabase is the persistent source of truth.
  const profile = {
    id: u.id, username: u.username || '', email: u.email || '',
    phone: u.phone || '', githubUsername: u.githubUsername || '',
    firstName: u.firstName || '', lastName: u.lastName || '',
    name: u.name || '', bio: u.bio || '', accentColor: u.accentColor || 'pink',
    photo: /^https:\/\//i.test(String(u.photo || u.avatar || '')) ? String(u.photo || u.avatar).slice(0, 2048) : '',
    isAdmin, isOwner: owner, isModerator: !!u.isModerator, isPremium, isVerified: !!(isAdmin || isPremium || u.isVerified),
    premiumUntil: u.premiumUntil || u.proPlanUntil || null,
    botSpaces: isAdmin ? 999999 : Number(u.botSpaces || (isPremium ? PREMIUM_SLOTS : FREE_SLOTS)),
    coins: Number(u.coins || 0), adminPermissions: Array.isArray(u.adminPermissions) ? u.adminPermissions : []
  };
  return jwt.sign(
    { ...profile, profile },
    SECRET, { expiresIn: '30d' }
  );
}

function auth(req, res, next) {
  const h = req.headers.authorization || '';
  const token = req.headers['x-auth-token'] || h.replace(/^Bearer\s+/i, '');
  req.user = null;
  if (token) {
    try { req.user = jwt.verify(token, SECRET); } catch (_) {}
  }
  next();
}

app.use((req, res, next) => auth(req, res, next));

function currentUser(req) {
  if (!req.user || !req.user.id) return null;
  const stored = users.find(u => u.id === req.user.id);
  if (stored) return stored;
  const c = req.user;
  const p = c.profile && typeof c.profile === 'object' ? c.profile : null;
  // Compatibility for the existing owner JWT (created before profile snapshots).
  const legacyOwner = c.isAdmin === true && String(c.username || '').toLowerCase() === 'owner';
  if (!p && !c.isOwner && !legacyOwner) return null;
  const source = p || c;
  return {
    id: c.id, username: source.username || c.username || 'owner',
    email: source.email || c.email || '', phone: source.phone || c.phone || '',
    githubUsername: source.githubUsername || c.githubUsername || '',
    firstName: source.firstName || '', lastName: source.lastName || '',
    name: source.name || source.username || c.username || 'KING MD Admin',
    bio: source.bio || '', accentColor: source.accentColor || 'pink',
    photo: source.photo || '', avatar: source.photo || '',
    isAdmin: !!(source.isAdmin || c.isAdmin || legacyOwner),
    isOwner: !!(source.isOwner || legacyOwner || isOwner(source.email || c.email, source.phone || c.phone, source.githubUsername || c.githubUsername)),
    isModerator: !!source.isModerator,
    isVerified: !!(source.isVerified || c.isVerified || legacyOwner),
    isPremium: !!(source.isPremium || c.isPremium || legacyOwner),
    premiumUntil: source.premiumUntil || c.premiumUntil || null,
    botSpaces: Number(source.botSpaces || c.botSpaces || (legacyOwner ? 999999 : FREE_SLOTS)),
    coins: Number(source.coins || c.coins || 0),
    adminPermissions: Array.isArray(source.adminPermissions) ? source.adminPermissions : [],
    followers: [], following: [], apiKeys: []
  };
}

function requireUser(req, res, next) {
  const u = currentUser(req);
  if (!u) return res.status(401).json({ success: false, error: 'Please sign in again.' });
  req.account = u;
  next();
}

// ===== SUPPORT REPORTS + KING MD AI SUPPORT =====
const REPORTS_FILE = path.join(DATA_DIR, 'reports.json');
let supportReports = loadJsonFile(REPORTS_FILE, []);
if (!Array.isArray(supportReports)) supportReports = [];
const supportSessions = new Map();
const RATINGS_FILE = path.join(DATA_DIR, 'ratings.json');
let siteRatings = loadJsonFile(RATINGS_FILE, []);
if (!Array.isArray(siteRatings)) siteRatings = [];
const ANNOUNCEMENTS_FILE = path.join(DATA_DIR, 'announcements.json');
let announcements = loadJsonFile(ANNOUNCEMENTS_FILE, []);
if (!Array.isArray(announcements)) announcements = [];
const REDEEM_CODES_FILE = path.join(DATA_DIR, 'redeem-codes.json');
let redeemCodes = loadJsonFile(REDEEM_CODES_FILE, []);
if (!Array.isArray(redeemCodes)) redeemCodes = [];
const PRIVATE_SUPPORT_FILE = path.join(DATA_DIR, 'private-support.json');
let privateSupport = loadJsonFile(PRIVATE_SUPPORT_FILE, {});
if (!privateSupport || typeof privateSupport !== 'object' || Array.isArray(privateSupport)) privateSupport = {};
function savePrivateSupport() { saveJsonFile(PRIVATE_SUPPORT_FILE, privateSupport); }
function isAdminAccount(u) { return !!(u && (u.isAdmin || isOwner(u.email, u.phone, u.githubUsername))); }

// Load shared state before each request so separate Vercel instances see the same data.
app.use(async (req, res, next) => {
  try {
    await hydrateSupabaseState();
    next();
  } catch (error) {
    console.error('[Supabase] State load failed:', error.message || error);
    // Authentication must not continue against an empty per-instance cache on
    // Vercel: doing so can create duplicate users or reject valid existing users.
    if (/^\/api\/auth\/(register|login|check-email)/.test(req.path) && (process.env.VERCEL || process.env.NETLIFY)) {
      return res.status(503).json({ success: false, error: 'Account storage is temporarily unavailable. Please check the Supabase connection and try again.' });
    }
    next();
  }
});

// Do not finish a serverless response while a write triggered by that request
// is still pending. This keeps Supabase writes alive through Vercel invocation end.
app.use((req, res, next) => {
  if (supabase) {
    const originalEnd = res.end;
    let ending = false;
    res.end = function (...args) {
      if (ending) return res;
      ending = true;
      supabaseWriteChain.then(() => originalEnd.apply(res, args), () => originalEnd.apply(res, args));
      return res;
    };
  }
  next();
});

app.get('/api/health', (req, res) => res.json({ success: true, status: 'ok', service: 'KING MD V4', supabaseConfigured: SUPABASE_CONFIGURED, storage: SUPABASE_CONFIGURED ? 'supabase' : 'local-cache-fallback' }));

// Ratings API used by the in-app rating prompt and Admin > Ratings.
app.post('/api/rating', (req, res) => {
  const b = req.body || {}, stars = Math.max(1, Math.min(5, Math.round(Number(b.stars) || 0)));
  if (!stars) return res.status(400).json({ success: false, error: 'Choose a star rating first.' });
  const account = currentUser(req);
  const row = { id: crypto.randomUUID(), userId: account ? account.id : null, username: account ? account.username : String(b.name || 'Guest').slice(0, 60), stars, comment: String(b.comment || '').trim().slice(0, 500), feature: String(b.feature || 'site').slice(0, 80), createdAt: new Date().toISOString() };
  siteRatings.unshift(row); siteRatings = siteRatings.slice(0, 2000); saveJsonFile(RATINGS_FILE, siteRatings);
  if (account) { account.ratingDismissed = true; saveUsers(); }
  res.json({ success: true });
});
app.post('/api/rating/dismiss', (req, res) => { const account = currentUser(req); if (account) { account.ratingDismissed = true; saveUsers(); } res.json({ success: true }); });
app.get('/api/admin/ratings', requireUser, requireReportAdmin, (req, res) => {
  const total = siteRatings.length, average = total ? siteRatings.reduce((n, x) => n + Number(x.stars || 0), 0) / total : 0;
  const distribution = {}; for (let i = 1; i <= 5; i++) { const count = siteRatings.filter(x => Number(x.stars) === i).length; distribution[i] = { count, percent: total ? Math.round(count * 100 / total) : 0 }; }
  res.json({ success: true, total, average, distribution, comments: siteRatings.filter(x => x.comment).slice(0, 50).map(x => ({ username: x.username, stars: x.stars, comment: x.comment, createdAt: x.createdAt })) });
});

// Private one-to-one support inbox. A normal account can only access its own thread;
// the inbox and replies are restricted to administrators.
function supportThread(user) {
  const id = String(user.id); if (!Array.isArray(privateSupport[id])) privateSupport[id] = [];
  return privateSupport[id];
}
function validSupportPhoto(photo) {
  return !photo || (typeof photo === 'string' && photo.length <= 2_900_000 && /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(photo));
}
app.get('/api/admin-chat/messages', requireUser, (req, res) => res.json({ success: true, messages: supportThread(req.account) }));
app.post('/api/admin-chat/messages', requireUser, (req, res) => {
  const b = req.body || {}, text = String(b.message || '').trim().slice(0, 2000), photo = b.photo || '';
  if (!text && !photo) return res.status(400).json({ success: false, error: 'Write a message or attach a photo.' });
  if (!validSupportPhoto(photo)) return res.status(400).json({ success: false, error: 'Please attach an image smaller than 2 MB.' });
  const row = { id: crypto.randomUUID(), from: 'user', userId: req.account.id, username: req.account.username, message: text, photo: photo || null, createdAt: new Date().toISOString(), read: false };
  const thread = supportThread(req.account); thread.push(row); privateSupport[req.account.id] = thread.slice(-300); savePrivateSupport();
  res.json({ success: true, message: row });
});
app.get('/api/admin/private-support', requireUser, requireReportAdmin, (req, res) => {
  const threads = Object.entries(privateSupport).map(([userId, msgs]) => {
    const last = (msgs || []).slice(-1)[0]; const u = users.find(x => x.id === userId);
    return { userId, username: (u && u.username) || (last && last.username) || 'User', count: (msgs || []).length, unread: (msgs || []).filter(m => m.from === 'user' && !m.read).length, lastMessage: last ? (last.message || (last.photo ? '📷 Photo attachment' : '')) : '', updatedAt: last && last.createdAt };
  }).sort((a,b) => Date.parse(b.updatedAt || 0) - Date.parse(a.updatedAt || 0));
  res.json({ success: true, threads });
});
app.get('/api/admin/private-support/:userId', requireUser, requireReportAdmin, (req, res) => {
  const msgs = privateSupport[String(req.params.userId)] || []; msgs.forEach(m => { if (m.from === 'user') m.read = true; }); savePrivateSupport();
  res.json({ success: true, messages: msgs.map(m => ({ ...m })) });
});
app.post('/api/admin/private-support/:userId', requireUser, requireReportAdmin, (req, res) => {
  const userId = String(req.params.userId), b = req.body || {}, message = String(b.message || '').trim().slice(0, 2000), photo = b.photo || '';
  if (!users.some(u => u.id === userId)) return res.status(404).json({ success: false, error: 'User not found.' });
  if (!message && !photo) return res.status(400).json({ success: false, error: 'Write a reply or attach a photo.' });
  if (!validSupportPhoto(photo)) return res.status(400).json({ success: false, error: 'Please attach an image smaller than 2 MB.' });
  const row = { id: crypto.randomUUID(), from: 'admin', userId, username: req.account.username || 'KING MD Admin', message, photo: photo || null, createdAt: new Date().toISOString(), read: false };
  if (!Array.isArray(privateSupport[userId])) privateSupport[userId] = []; privateSupport[userId].push(row); privateSupport[userId] = privateSupport[userId].slice(-300); savePrivateSupport();
  res.json({ success: true, message: row });
});

// Announcements power the home ticker, What's New admin panel and Change Log.
app.get('/api/announcements', (req,res)=>{
  const active=announcements.filter(x=>x.active!==false);
  res.json({success:true,items:active.map(x=>({id:x.id,type:x.type,title:x.title,body:x.body,version:x.version,date:x.createdAt})),features:active.filter(x=>x.type==='feature').map(x=>({id:x.id,title:x.title,body:x.body})),changelog:active.filter(x=>x.type==='changelog').map(x=>({id:x.id,title:x.title,body:x.body,version:x.version,date:x.createdAt}))});
});
app.get('/api/admin/announcements', requireUser, requireAnnouncementAdmin, (req,res)=>res.json({success:true,items:announcements.map(x=>({id:x.id,type:x.type,title:x.title,body:x.body,version:x.version,active:x.active!==false,createdAt:x.createdAt}))}));
app.post('/api/admin/announcements', requireUser, requireAnnouncementAdmin, (req,res)=>{
  const b=req.body||{}, type=String(b.type||''), title=String(b.title||'').trim().slice(0,140), body=String(b.body||'').trim().slice(0,5000), version=String(b.version||'').trim().slice(0,40);
  if(!['feature','changelog'].includes(type)) return res.status(400).json({success:false,error:'Choose a valid announcement type.'});
  if(!title) return res.status(400).json({success:false,error:'Add a title first.'});
  const row={id:crypto.randomUUID(),type,title,body,version,active:true,createdAt:new Date().toISOString()}; announcements.unshift(row); announcements=announcements.slice(0,300); saveJsonFile(ANNOUNCEMENTS_FILE,announcements); res.json({success:true,item:row});
});
app.post('/api/admin/announcements/:id/toggle', requireUser, requireAnnouncementAdmin, (req,res)=>{
  const row=announcements.find(x=>x.id===req.params.id); if(!row) return res.status(404).json({success:false,error:'Announcement not found.'});
  row.active=row.active===false; saveJsonFile(ANNOUNCEMENTS_FILE,announcements); res.json({success:true,active:row.active});
});
app.delete('/api/admin/announcements/:id', requireUser, requireAnnouncementAdmin, (req,res)=>{
  const before=announcements.length; announcements=announcements.filter(x=>x.id!==req.params.id); if(before===announcements.length) return res.status(404).json({success:false,error:'Announcement not found.'});
  saveJsonFile(ANNOUNCEMENTS_FILE,announcements); res.json({success:true});
});

// Admin-managed redeem codes and user redemption.
app.get('/api/admin/redeemcodes', requireUser, requireReportAdmin, (req, res) => {
  res.json({ success: true, codes: redeemCodes.map(c => ({ code:c.code, type:c.type, value:c.value, usedCount:(c.usedBy||[]).length, maxUses:c.maxUses, expiresAt:c.expiresAt, permanent:!c.expiresAt })) });
});
app.post('/api/admin/redeemcodes/create', requireUser, requireReportAdmin, (req, res) => {
  const b=req.body||{}, allowed=['bot_space','referral','coins','pro','verification'], type=String(b.type||'');
  const value=Math.floor(Number(b.value)), maxUses=Math.floor(Number(b.maxUses)), days=b.expiresInDays==null?null:Math.floor(Number(b.expiresInDays));
  if(!allowed.includes(type)) return res.status(400).json({success:false,error:'Choose a valid code type.'});
  if(!Number.isFinite(value)||value<1||value>1000000||!Number.isFinite(maxUses)||maxUses<1||maxUses>100000) return res.status(400).json({success:false,error:'Enter a valid reward value and maximum uses.'});
  if(days!==null&&(!Number.isFinite(days)||days<1||days>3650)) return res.status(400).json({success:false,error:'Expiry must be between 1 and 3650 days.'});
  const custom=String(b.customCode||'').trim().toUpperCase();
  if(custom&&!/^[A-Z0-9_-]{4,32}$/.test(custom)) return res.status(400).json({success:false,error:'Custom codes must be 4–32 letters, numbers, hyphens or underscores.'});
  const code=custom||('KING'+crypto.randomBytes(4).toString('hex').toUpperCase());
  if(redeemCodes.some(c=>c.code===code)) return res.status(409).json({success:false,error:'That code already exists.'});
  const row={code,type,value,maxUses,usedBy:[],createdAt:new Date().toISOString(),expiresAt:days?new Date(Date.now()+days*86400000).toISOString():null,planKey:String(b.planKey||'premium')};
  redeemCodes.unshift(row); saveJsonFile(REDEEM_CODES_FILE,redeemCodes); res.json({success:true,code:{code:row.code,type:row.type,value:row.value,maxUses:row.maxUses,usedCount:0,expiresAt:row.expiresAt,permanent:!row.expiresAt}});
});
app.delete('/api/admin/redeemcodes/:code', requireUser, requireReportAdmin, (req,res)=>{
  const code=String(req.params.code||'').toUpperCase(), before=redeemCodes.length; redeemCodes=redeemCodes.filter(c=>c.code!==code);
  if(redeemCodes.length===before) return res.status(404).json({success:false,error:'Code not found.'});
  saveJsonFile(REDEEM_CODES_FILE,redeemCodes); res.json({success:true});
});
app.post('/api/redeem', requireUser, (req,res)=>{
  const code=String((req.body||{}).code||'').trim().toUpperCase(); if(!code) return res.status(400).json({success:false,error:'Enter a code.'});
  const row=redeemCodes.find(c=>c.code===code); if(!row) return res.status(404).json({success:false,error:'Invalid redeem code.'});
  if(row.expiresAt&&Date.parse(row.expiresAt)<=Date.now()) return res.status(410).json({success:false,error:'This code has expired.'});
  if((row.usedBy||[]).length>=Number(row.maxUses||0)) return res.status(410).json({success:false,error:'This code has reached its maximum uses.'});
  if((row.usedBy||[]).includes(req.account.id)) return res.status(409).json({success:false,error:'You have already used this code.'});
  const v=Number(row.value)||0;
  if(row.type==='bot_space') req.account.botSpaces=Number(req.account.botSpaces||(isPremiumUser(req.account)?PREMIUM_SLOTS:FREE_SLOTS))+v;
  else if(row.type==='referral') req.account.referralCredits=Number(req.account.referralCredits||0)+v;
  else if(row.type==='coins') req.account.coins=Number(req.account.coins||0)+v;
  else if(row.type==='pro') { const base=Math.max(Date.now(),Date.parse(req.account.premiumUntil||'')||0); req.account.premiumUntil=new Date(base+v*30*86400000).toISOString(); req.account.isPremium=true; }
  else if(row.type==='verification') { const base=Math.max(Date.now(),Date.parse(req.account.verificationUntil||'')||0); req.account.verificationUntil=new Date(base+v*86400000).toISOString(); }
  row.usedBy=Array.isArray(row.usedBy)?row.usedBy:[]; row.usedBy.push(req.account.id); row.lastUsedAt=new Date().toISOString();
  // A successful redeem unlocks the Gift leaderboard for this account.
  req.account.hasRedeemedGiftCode = true;
  req.account.lastRedeemedAt = row.lastUsedAt;
  saveJsonFile(REDEEM_CODES_FILE,redeemCodes); saveUsers();
  const names={bot_space:'bot space(s)',referral:'referral credit(s)',coins:'KM coins',pro:'Premium month(s)',verification:'verified badge day(s)'};
  res.json({success:true,message:`Code redeemed! You received ${v} ${names[row.type]||'reward(s)'}.`});
});

// Task data endpoint: return an explicit empty state instead of leaving the client spinner forever.
const adcoinSessions = new Map();
const SOCIAL_TASK_LINKS = [
  { id: 'whatsapp', title: 'WhatsApp Channel', url: 'https://whatsapp.com/channel/0029Vb9AwScF6sn47ClubG1Z', active: true },
  { id: 'tiktok', title: 'TikTok', url: 'https://www.tiktok.com/@denzel2572', active: true },
  { id: 'youtube', title: 'YouTube', url: '', active: false }
];
app.get('/api/tasks', requireUser, (req, res) => {
  const segments = ['coin1','none','none','none','none','coin1','none','coin2'].map(id => ({ id }));
  const today = new Date().toISOString().slice(0,10), done = req.account.lastSpinDate === today;
  if (req.account.adcoinDate !== today) { req.account.adcoinDate=today; req.account.adcoinProgress=0; req.account.adcoinCoinsToday=0; saveUsers(); }
  const opened = Array.isArray(req.account.socialTaskOpened) ? req.account.socialTaskOpened : [];
  const claimed = !!req.account.socialTaskClaimed;
  const activeSocials = SOCIAL_TASK_LINKS.filter(x => x.active);
  const progress = activeSocials.filter(x => opened.includes(x.id)).length;
  const oneTime = claimed ? [] : [{
    id: 'follow-socials', type: 'socials', title: 'Follow KING MD on our channels',
    progress, target: activeSocials.length, reward: 1, completed: false,
    eligible: progress >= activeSocials.length,
    links: SOCIAL_TASK_LINKS.map(x => ({ id:x.id, title:x.title, url:x.url, opened:opened.includes(x.id), active:x.active }))
  }];
  const openEntry=[...adcoinSessions.entries()].find(([,v])=>v.userId===req.account.id);
  const adcoinOn=!!(adminControls.ads.adcoin && process.env.ADCOIN_URL);
  res.json({ success: true, oneTime, spin: { canSpin: !done, respin: false, todayPrize: req.account.lastSpinPrize || '', nextSpinAt: done ? new Date(Date.now() + Math.max(1000, 86400000 - (Date.now() - Date.parse(req.account.lastSpinAt || new Date().toISOString())))).toISOString() : null, segments, needAd: false, adOpen: null }, adcoin: { on:adcoinOn, link:adcoinOn?process.env.ADCOIN_URL:'', perCoin:5, wait:20, maxCoins:2, progress:Number(req.account.adcoinProgress||0), coinsToday:Number(req.account.adcoinCoinsToday||0), done:Number(req.account.adcoinCoinsToday||0)>=2, open:openEntry?{token:openEntry[0],at:new Date(openEntry[1].at).toISOString()}:null } });
});
app.post('/api/adcoin/start', requireUser, (req,res)=>{
  if(!adminControls.ads.adcoin || !process.env.ADCOIN_URL) return res.status(503).json({success:false,error:'Watch ads for coins is not configured. Enable it in Admin and set ADCOIN_URL in your hosting settings.'});
  const today=new Date().toISOString().slice(0,10);
  if(req.account.adcoinDate!==today){req.account.adcoinDate=today;req.account.adcoinProgress=0;req.account.adcoinCoinsToday=0;saveUsers();}
  if(Number(req.account.adcoinCoinsToday||0)>=2) return res.json({success:false,done:true,error:'You have earned the maximum 2 ad coins today.'});
  for(const [k,v] of adcoinSessions) if(v.userId===req.account.id) adcoinSessions.delete(k);
  const token=crypto.randomBytes(24).toString('hex'); adcoinSessions.set(token,{userId:req.account.id,at:Date.now()});
  res.json({success:true,token});
});
app.post('/api/adcoin/finish', requireUser, (req,res)=>{
  const token=String((req.body||{}).token||''), session=adcoinSessions.get(token);
  if(!session || session.userId!==req.account.id) return res.status(400).json({success:false,error:'Ad session expired. Open the ad again.'});
  const waitMs=20_000, remaining=waitMs-(Date.now()-session.at);
  if(remaining>0) return res.status(429).json({success:false,wait:true,error:'Please keep the ad open a little longer.',remainingMs:remaining});
  adcoinSessions.delete(token);
  const today=new Date().toISOString().slice(0,10);
  if(req.account.adcoinDate!==today){req.account.adcoinDate=today;req.account.adcoinProgress=0;req.account.adcoinCoinsToday=0;}
  req.account.adcoinProgress=Number(req.account.adcoinProgress||0)+1;
  let earned=false;
  if(req.account.adcoinProgress>=5 && Number(req.account.adcoinCoinsToday||0)<2){req.account.adcoinProgress-=5;req.account.adcoinCoinsToday=Number(req.account.adcoinCoinsToday||0)+1;req.account.coins=Number(req.account.coins||0)+1;earned=true;}
  saveUsers();
  res.json({success:true,earned,coins:req.account.coins,adcoin:{on:true,perCoin:5,wait:20,maxCoins:2,progress:req.account.adcoinProgress,coinsToday:req.account.adcoinCoinsToday,done:req.account.adcoinCoinsToday>=2,link:process.env.ADCOIN_URL}});
});
app.post('/api/tasks/visited', requireUser, (req, res) => { req.account.hasVisitedTasksPage = true; saveUsers(); res.json({ success: true }); });
app.post('/api/tasks/social', requireUser, (req, res) => {
  const id = String((req.body || {}).id || '');
  const task = SOCIAL_TASK_LINKS.find(x => x.id === id);
  if (!task || !task.active) return res.status(400).json({ success:false, error:'This channel is coming soon.' });
  if (!Array.isArray(req.account.socialTaskOpened)) req.account.socialTaskOpened = [];
  if (!req.account.socialTaskOpened.includes(id)) req.account.socialTaskOpened.push(id);
  saveUsers();
  res.json({ success:true, opened:req.account.socialTaskOpened });
});
app.post('/api/tasks/complete', requireUser, (req, res) => {
  if (String((req.body || {}).taskId || '') !== 'follow-socials') return res.status(404).json({ success:false, error:'This task is no longer available.' });
  if (req.account.socialTaskClaimed) return res.json({ success:false, error:'You already claimed this reward.' });
  const opened = Array.isArray(req.account.socialTaskOpened) ? req.account.socialTaskOpened : [];
  if (!SOCIAL_TASK_LINKS.filter(x => x.active).every(x => opened.includes(x.id))) return res.status(400).json({ success:false, error:'Open both active social channels first.' });
  req.account.socialTaskClaimed = true;
  req.account.coins = Number(req.account.coins || 0) + 1;
  saveUsers();
  res.json({ success:true, reward:1, coins:req.account.coins });
});
app.post('/api/spin', requireUser, (req, res) => {
  const today = new Date().toISOString().slice(0,10);
  if (req.account.lastSpinDate === today) return res.status(409).json({ success: false, error: 'You have already used today’s spin.' });
  const segment = Math.max(0, Math.min(7, Math.floor(Number((req.body || {}).segment) || 0)));
  const prize = ['coin1','none','none','none','none','coin1','none','coin2'][segment];
  const labels = { coin1: '1 KM coin', coin2: '2 KM coins', none: 'No coins' };
  if (prize === 'coin1') req.account.coins = Number(req.account.coins || 0) + 1;
  if (prize === 'coin2') req.account.coins = Number(req.account.coins || 0) + 2;
  req.account.lastSpinDate = today; req.account.lastSpinAt = new Date().toISOString(); req.account.lastSpinPrize = prize; saveUsers();
  res.json({ success: true, prize, label: labels[prize], coins: Number(req.account.coins || 0), respin: false });
});

function supportAnswer(message, history) {
  const raw = String(message || '').trim();
  const q = raw.toLowerCase();
  const has = (...terms) => terms.some(t => q.includes(t));
  if (!raw) return 'Please type your question so I can help.';
  if (/^(hi|hey|hello|good morning|good afternoon|good evening)\b/.test(q))
    return 'Hello! 👑 Welcome to KING MD V4 support. I can help with pairing codes, bot deployment, passwords, connection problems, coins, Premium, reports and app errors. What is happening?';
  if (has('pair', 'link whatsapp', 'linking', 'pairing code', 'qr code', 'qr scan'))
    return 'To connect WhatsApp: 1) Open Deploy/Pair Bot in KING MD V4. 2) Enter your WhatsApp number with country code (Kenya: 254, without the leading 0). 3) Request the pairing code or use QR scan if that option is available. 4) On WhatsApp open Linked devices → Link a device and enter the code. Keep the bot engine online while pairing. If it fails, tell me the exact error and whether you requested a code or QR.';
  if (has('password', 'wrong password', 'incorrect password', 'bot password'))
    return 'For a bot password error, copy the password exactly as the bot generated it. Check for spaces before or after it, letter case, and whether the code has expired. Do not share your password publicly. If the correct password is still rejected, send the exact error text and the page where you entered it so this can be traced.';
  if (has('deploy', 'deployment', 'host', 'hosting', 'server logs'))
    return 'For deployment: confirm the bot engine service is deployed and running, then check its deployment logs for a successful start and a listening port. Next confirm the app is configured with the correct engine URL and shared bridge key. If deployment fails, share your hosting provider and the last error lines from its logs (hide all secrets and tokens).';
  if (has('offline', 'not connected', 'disconnected', 'server down', 'server is down', 'not responding', 'connection'))
    return 'Let’s check the connection: 1) Confirm the phone and hosting service have internet. 2) Open the bot dashboard and refresh its status. 3) Check the engine service logs for crashes or authentication errors. 4) Do not delete the WhatsApp session unless you are ready to pair again. Is the app server offline, the bot engine offline, or WhatsApp itself disconnected?';
  if (has('full', 'capacity', 'slots', 'server is full', 'no space'))
    return 'A “server is full” message usually means the selected engine has reached its configured bot capacity. Check the admin server list, enabled status and slot capacity, then try an enabled server with free slots. If all servers are full, an administrator needs to add capacity or enable another engine.';
  if (has('coin', 'coins', 'balance', '9999'))
    return 'Your KM coin balance is shown in your account area. If the balance looks wrong, sign out and back in once, then refresh. If it is still incorrect, report your username and the displayed balance—never send your password.';
  if (has('premium', 'payment', 'mpesa', 'm-pesa', 'upgrade'))
    return 'Open Premium from the home screen and follow the payment instructions displayed there. Keep the M-Pesa confirmation message. If payment completed but Premium did not activate, report your username, approximate payment time and transaction reference; never share your M-Pesa PIN.';
  if (has('report', 'issue', 'error', 'failed', 'not working', 'bug'))
    return 'I can help troubleshoot that. Please tell me: 1) which page or button you used, 2) what you expected to happen, and 3) the exact error message you saw. You can also use Report an Issue to send the details and a screenshot to the administrator.';
  if (has('command', 'commands', 'menu', 'whatsapp bot'))
    return 'For commands supported by your deployed bot, send `.menu` in the connected WhatsApp chat. Common commands may include `.ping`, `.menu`, `.owner` and `.sticker`, but the exact list depends on the bot engine configuration.';
  if (has('thank', 'thanks')) return 'You’re welcome! 👑 If anything else is not working in KING MD V4, tell me what happened and I’ll help you troubleshoot it.';
  return 'I’m KING MD V4 Assistant. I can help with WhatsApp pairing, QR scan, bot passwords, deployment, hosting, server capacity, connection problems, Premium and KM coins. I don’t want to guess about your issue—what page are you using, and what exact message or error do you see?';
}

app.post('/api/report', async (req, res) => {
  try {
    const body = req.body || {};
    const name = String(body.name || 'Anonymous').trim().slice(0, 100) || 'Anonymous';
    const issue = String(body.issue || '').trim().slice(0, 5000);
    const workedStatus = String(body.workedStatus || '').trim().slice(0, 1000);
    const photo = typeof body.photo === 'string' ? body.photo : '';
    if (!issue) return res.status(400).json({ success: false, error: 'Please describe the issue before submitting.' });
    if (photo && (!/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(photo) || photo.length > 4_200_000))
      return res.status(400).json({ success: false, error: 'The image must be a PNG, JPG, WEBP or GIF smaller than 3 MB.' });
    const report = { id: crypto.randomUUID(), name, issue, workedStatus, photo: photo || null, createdAt: new Date().toISOString(), status: 'new', forwardedToTelegram: false };
    supportReports.unshift(report);
    supportReports = supportReports.slice(0, 500);
    saveJsonFile(REPORTS_FILE, supportReports);

    const token = process.env.TELEGRAM_BOT_TOKEN || '';
    const chatId = process.env.TELEGRAM_CHAT_ID || '';
    if (token && chatId) {
      const caption = '👑 KING MD V4 — New issue report\nName: ' + name + '\n\nIssue: ' + issue + (workedStatus ? '\n\n' + workedStatus : '');
      try {
        let tg;
        if (photo) {
          const match = photo.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
          const bytes = Buffer.from(match[2], 'base64');
          const form = new FormData();
          form.append('chat_id', chatId); form.append('caption', caption);
          form.append('photo', new Blob([bytes], { type: match[1] }), 'report-image');
          tg = await fetch('https://api.telegram.org/bot' + token + '/sendPhoto', { method: 'POST', body: form });
        } else {
          tg = await fetch('https://api.telegram.org/bot' + token + '/sendMessage', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: chatId, text: caption }) });
        }
        const result = await tg.json().catch(() => ({}));
        report.forwardedToTelegram = !!(tg.ok && result.ok);
        report.telegramError = report.forwardedToTelegram ? undefined : String(result.description || 'Telegram forwarding failed').slice(0, 300);
        saveJsonFile(REPORTS_FILE, supportReports);
      } catch (e) {
        report.telegramError = String(e.message || 'Telegram forwarding failed').slice(0, 300);
        saveJsonFile(REPORTS_FILE, supportReports);
      }
    }
    return res.json({ success: true, saved: true, forwarded: report.forwardedToTelegram, message: report.forwardedToTelegram ? 'Your report has been sent to Denzel.' : 'Your report has been saved. Administrator Telegram forwarding is not configured or is temporarily unavailable.' });
  } catch (e) {
    console.error('Report submission failed:', e);
    return res.status(500).json({ success: false, error: 'The report could not be saved. Please try again.' });
  }
});

function requireReportAdmin(req, res, next) {
  if (!(req.account && (req.account.isAdmin || isOwner(req.account.email, req.account.phone, req.account.githubUsername))))
    return res.status(403).json({ success: false, error: 'Admin only' });
  if (!req.account.isOwner && !isOwner(req.account.email,req.account.phone,req.account.githubUsername) && Array.isArray(req.account.adminPermissions) && !req.account.adminPermissions.includes('support'))
    return res.status(403).json({success:false,error:'Your admin role does not include support access.'});
  next();
}
app.get('/api/admin/reports', requireUser, requireReportAdmin, (req, res) => {
  res.json({ success: true, reports: supportReports.map(({ photo, ...r }) => ({ ...r, hasPhoto: !!photo })) });
});
app.get('/api/admin/reports/:id/photo', requireUser, requireReportAdmin, (req, res) => {
  const report = supportReports.find(r => r.id === req.params.id);
  if (!report) return res.status(404).json({ success: false, error: 'Report not found' });
  if (!report.photo) return res.status(404).json({ success: false, error: 'This report has no image attachment' });
  res.json({ success: true, photo: report.photo });
});
app.post('/api/admin/reports/:id/status', requireUser, requireReportAdmin, (req, res) => {
  const report = supportReports.find(r => r.id === req.params.id);
  if (!report) return res.status(404).json({ success: false, error: 'Report not found' });
  const status = String((req.body || {}).status || '');
  if (!['new', 'resolved'].includes(status)) return res.status(400).json({ success: false, error: 'Invalid report status' });
  report.status = status;
  report.updatedAt = new Date().toISOString();
  saveJsonFile(REPORTS_FILE, supportReports);
  res.json({ success: true, report: { id: report.id, status: report.status } });
});

app.post('/api/support/start', (req, res) => {
  const sid = crypto.randomUUID();
  supportSessions.set(sid, { createdAt: Date.now(), history: [] });
  res.json({ success: true, sid });
});
app.post('/api/support/chat', (req, res) => {
  const body = req.body || {};
  let sid = String(body.sid || '');
  let session = supportSessions.get(sid);
  if (!session || Date.now() - session.createdAt > 12 * 60 * 60 * 1000) {
    sid = crypto.randomUUID(); session = { createdAt: Date.now(), history: [] }; supportSessions.set(sid, session);
  }
  const message = String(body.message || '').trim().slice(0, 600);
  if (!message) return res.status(400).json({ success: false, error: 'Please enter a message.' });
  const reply = supportAnswer(message, session.history);
  session.history.push({ role: 'user', content: message }, { role: 'assistant', content: reply });
  session.history = session.history.slice(-16);
  session.createdAt = Date.now();
  res.json({ success: true, sid, reply, message: reply, pending: false });
});
app.post('/api/support/result', (req, res) => {
  const sid = String((req.body || {}).sid || '');
  if (!supportSessions.has(sid)) return res.status(404).json({ success: false, error: 'Support session expired. Please send your question again.' });
  res.json({ success: true, sid, pending: false, reply: '' });
});

function slugOK(s) { return /^[a-zA-Z0-9_]{3,20}$/.test(s || ''); }
function findUsername(s) { return users.find(u => u.username.toLowerCase() === String(s || '').toLowerCase()); }

function oauth(provider) {
  const p = provider.toUpperCase();
  const fileProvider = OAUTH_FILE_CONFIG[provider] || {};
  const rawId = process.env[p + '_CLIENT_ID'] || fileProvider.clientId || '';
  const rawSecret = process.env[p + '_CLIENT_SECRET'] || fileProvider.clientSecret || '';
  const id = String(rawId).startsWith('PASTE_') ? '' : rawId;
  const secret = String(rawSecret).startsWith('PASTE_') ? '' : rawSecret;
  return {
    id,
    secret,
    callback: APP_URL + '/api/auth/' + provider + '/callback'
  };
}

const resetTokens = new Map();
const pendingQrLinks = new Map();

// ===== SETTINGS + BOT PASSWORD =====
// Server is the ONLY thing that can access bot password.
// Bot brings password when it deploys. That password logs into Manage Bot.
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');

function loadSettings() {
  try { return JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8')); }
  catch (_) {
    return { botCommands: true, channelLink: '', channelRequired: false, channelName: '', autoReact: true, welcome: true };
  }
}

function saveSettingsFile() {
  try { fs.writeFileSync(SETTINGS_FILE, JSON.stringify(botSettings, null, 2)); } catch (_) {}
  if (supabase) persistSupabaseState('settings', botSettings);
}

let botSettings = loadSettings();

const BOT_PASS_FILE = path.join(DATA_DIR, 'bot_passwords.json');

function loadBotPass() {
  try { return JSON.parse(fs.readFileSync(BOT_PASS_FILE, 'utf8')); }
  catch (_) { return {}; }
}

function saveBotPass() {
  try { fs.writeFileSync(BOT_PASS_FILE, JSON.stringify(botPasswords, null, 2)); } catch (_) {}
  if (supabase) persistSupabaseState('bot_passwords', botPasswords);
}

let botPasswords = loadBotPass();

botRecords.forEach(b => {
  if (b.botPassword && !botPasswords[normalizePhone(b.number)]) {
    botPasswords[normalizePhone(b.number)] = b.botPassword;
  }
});

function cleanBotPassword(value) {
  return String(value || '').replace(/\s/g, '').trim().toUpperCase();
}

function makeBotPassword() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let p = '';
  for (let i = 0; i < 8; i++) p += chars[Math.floor(Math.random() * chars.length)];
  return p.replace(/\s/g, '').trim();
}

function getOrCreateBotPassword(number, ownerUser) {
  const n = normalizePhone(number);
  const rec = botRecords.find(b => normalizePhone(b.number) === n);
  let pw = cleanBotPassword(botPasswords[n] || (rec && rec.botPassword) || '');
  const needsNewPassword = !/^[A-HJKMNP-Z2-9]{8}$/.test(pw);
  if (needsNewPassword) pw = makeBotPassword();
  pw = cleanBotPassword(pw).replace(/\s/g, '').trim();
  botPasswords[n] = pw;
  if (rec) rec.botPassword = pw;
  saveBotPass();
  if (rec) saveJsonFile(BOTS_FILE, botRecords);
  if (needsNewPassword && ownerUser) {
    addUserNotification(ownerUser, 'bot_password', 'Your Bot Password 🔑',
      'Bot +' + n + ' deployed! Your bot password is: ' + pw + ' - Use it in Manage Bot to Sign In.',
      { number: n, botPassword: pw });
  }
  return pw;
}

// ===== PAIRING =====
app.get('/api/pair-token', (req, res) => {
  const token = jwt.sign({ purpose: 'pair-request', nonce: crypto.randomBytes(16).toString('hex') }, SECRET, { expiresIn: '5m' });
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, token });
});
function validPairTicket(token) {
  try {
    const claims = jwt.verify(String(token || ''), SECRET);
    return claims && claims.purpose === 'pair-request';
  } catch (_) { return null; }
}

app.post('/request-qr', async (req, res) => {
  const body = req.body || {};
  const token = String(body.pairToken || '');
  if (!validPairTicket(token)) {
    return res.status(403).json({ success: false, error: 'Pairing request expired or invalid. Refresh and try again.' });
  }
  const deviceId = String(body.deviceId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 100);
  if (deviceId.length < 8) return res.status(400).json({ success: false, error: 'Invalid device session. Refresh and try again.' });
  const account = currentUser(req);
  if (account) {
    const myUnique = uniqueBots(botRecords.filter(b => b.ownerId === account.id));
    const allowed = isAdminAccount(account) ? 999999 : Math.max(1, Number(account.botSpaces || (isPremiumUser(account) ? PREMIUM_SLOTS : (adminControls.defaultBotSpaces || FREE_SLOTS))));
    if (myUnique.length >= allowed) return res.status(403).json({ success: false, code: 'NO_BOT_SPACE', error: 'You have used all ' + allowed + ' bot spaces.' });
  }
  if (botSettings && botSettings.botCommands === false) return res.status(403).json({ success: false, error: 'Bot commands are turned OFF by the owner.' });
  try {
    let lastError = 'QR engine is unavailable.';
    let qrEngines = [...ENGINE_URLS];
    try {
      const counts = await Promise.all(ENGINE_URLS.map(async base => {
        try { const d = await fetchFromEngine(base, '/api/count'); return { base, total: serverBotCount(d) }; }
        catch (_) { return { base, total: Number.MAX_SAFE_INTEGER }; }
      }));
      qrEngines = counts.sort((a, b) => a.total - b.total).map(x => x.base);
    } catch (_) {}
    for (const base of qrEngines) {
      try {
        const upstream = await fetch(base + '/api/qr?deviceId=' + encodeURIComponent(deviceId), {
          method: 'GET', headers: { 'x-pair-bridge-key': PAIR_BRIDGE_KEY }, signal: AbortSignal.timeout(25000)
        });
        const data = await upstream.json().catch(() => ({}));
        if (!upstream.ok || !data.success || !data.qrImage) {
          lastError = data.error || 'The engine could not create a QR code.';
          if (upstream.status === 400 || upstream.status === 409 || upstream.status === 429) return res.status(upstream.status).json(data);
          continue;
        }
        pendingQrLinks.set(deviceId, { ownerId: account?.id || '', username: account?.username || '', engine: base, createdAt: new Date().toISOString(), at: Date.now() });
        return res.json({ success: true, mode: 'qr', qrImage: data.qrImage, qr: data.qrImage, expiresInMs: 30000, state: data.state || 'pairing', serverInfo: serverInfoForEngine(base) });
      } catch (e) { lastError = e.message || lastError; }
    }
    return res.status(502).json({ success: false, error: lastError });
  } catch (error) { return res.status(502).json({ success: false, error: 'QR pairing engine is offline.' }); }
});

app.get('/request-qr-status', async (req, res) => {
  const deviceId = String(req.query.deviceId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 100);
  const pendingLink = pendingQrLinks.get(deviceId);
  if (!deviceId || !pendingLink || Date.now() - pendingLink.at > 30 * 60 * 1000) return res.status(404).json({ success: false, error: 'QR session expired.' });
  try {
    const upstream = await fetch(pendingLink.engine + '/api/qr-status?deviceId=' + encodeURIComponent(deviceId), {
      headers: { 'x-pair-bridge-key': PAIR_BRIDGE_KEY }, signal: AbortSignal.timeout(10000)
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok || !data.success) return res.status(502).json({ success: false, error: data.error || 'Could not check QR session.' });
    if (data.connected && /^\d{8,15}$/.test(String(data.number || ''))) {
      const number = normalizePhone(data.number);
      const existing = botRecords.find(b => normalizePhone(b.number) === number);
      const record = { ownerId: pendingLink.ownerId || existing?.ownerId || '', username: pendingLink.username || existing?.username || '', number, engine: pendingLink.engine, createdVia: 'king-md-app', deviceId, state: 'online', createdAt: existing?.createdAt || pendingLink.createdAt, updatedAt: new Date().toISOString() };
      if (existing) Object.assign(existing, record); else botRecords.push(record);
      dedupeBotRecords(); saveJsonFile(BOTS_FILE, botRecords);
      pendingQrLinks.delete(deviceId);
      return res.json({ success: true, connected: true, number });
    }
    return res.json({ success: true, connected: false, qrImage: data.qrImage || data.qr || null, expired: !!data.expired, state: data.state || 'pairing' });
  } catch (_) { return res.status(502).json({ success: false, error: 'QR status service is unavailable.' }); }
});

app.post('/request-pairing', async (req, res) => {
  const body = req.body || {};
  const token = String(body.pairToken || '');
  if (!validPairTicket(token)) {
    return res.status(403).json({ success: false, error: 'Pairing request expired or invalid. Refresh and try again.' });
  }
  // Pairing numbers must be entered in international format: country code + subscriber number,
  // digits only. Do not silently turn local numbers or +-prefixed values into another number.
  const rawPhoneNumber = String(body.phoneNumber || '').trim();
  if (!/^[1-9][0-9]{7,14}$/.test(rawPhoneNumber)) {
    return res.status(400).json({ success: false, error: 'Enter digits only, starting with your country code, without + or a leading 0. Kenya example: 254726476468.' });
  }
  const phoneNumber = rawPhoneNumber;
  if (Array.isArray(holdNumbers) && holdNumbers.some(x => normalizePhone(x.number) === phoneNumber)) {
    return res.status(403).json({ success: false, error: 'Your number is on hold. Contact KING MD support.' });
  }
  if (!/^\d{8,15}$/.test(phoneNumber)) {
    return res.status(400).json({ success: false, error: 'Enter a valid phone number with country code.' });
  }
  const account = currentUser(req);
  if (account) {
    const myUnique = uniqueBots(botRecords.filter(b => b.ownerId === account.id));
    const alreadyOwned = myUnique.some(b => normalizePhone(b.number) === phoneNumber);
    const allowed = isAdminAccount(account) ? 999999 : Math.max(1, Number(account.botSpaces || (isPremiumUser(account) ? PREMIUM_SLOTS : (adminControls.defaultBotSpaces || FREE_SLOTS))));
    if (!alreadyOwned && myUnique.length >= allowed) {
      return res.status(403).json({ success: false, code: 'NO_BOT_SPACE', error: 'You have used all ' + allowed + ' bot spaces.' });
    }
  }
  if (botSettings && botSettings.botCommands === false) {
    return res.status(403).json({ success: false, error: 'Bot commands are turned OFF by the owner.' });
  }
  try {
    // Avoid a separate count request here: this is a short-lived Vercel
    // function, and a slow sleeping engine must not consume its execution
    // window before the actual pairing request begins.
    const orderedEngines = [...ENGINE_URLS];

    let upstream = null;
    let data = null;
    let usedEngine = orderedEngines[0];
    let lastError = null;

    for (const base of orderedEngines) {
      try {
        const r = await fetch(base + '/api/pair', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-pair-bridge-key': PAIR_BRIDGE_KEY },
          body: JSON.stringify({ phoneNumber }),
          signal: AbortSignal.timeout(22000)
        });
        const j = await r.json().catch(() => ({}));
        if (r.status === 409 && j.code === 'ALREADY_CONNECTED') { upstream = r; data = j; usedEngine = base; break; }
        if (r.ok && j.success) { upstream = r; data = j; usedEngine = base; break; }
        lastError = j.error || 'Engine could not generate code';
        if (r.status === 429 || r.status === 400) { upstream = r; data = j; break; }
      } catch (e) {
        lastError = e.message || 'Pairing engine request failed';
        if (e.name === 'TimeoutError' || e.name === 'AbortError') {
          return res.status(504).json({ success: false, error: 'The selected bot server is still waking up or preparing WhatsApp. Wait 10 seconds and request again; no replacement code was generated.' });
        }
      }
    }

    if (!upstream || !data) return res.status(502).json({ success: false, error: lastError || 'Pairing engine is offline.' });

    if (upstream.status === 409 && data.code === 'ALREADY_CONNECTED') {
      const botPassword = getOrCreateBotPassword(phoneNumber, account);
      {
        const existing = botRecords.find(b => normalizePhone(b.number) === phoneNumber);
        const record = {
          ownerId: account?.id || existing?.ownerId || '', username: account?.username || existing?.username || '',
          number: phoneNumber, engine: usedEngine, createdVia: 'king-md-app',
          deviceId: String(body.deviceId || '').slice(0, 100), state: 'online', botPassword,
          createdAt: existing ? existing.createdAt : new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        if (existing) Object.assign(existing, record);
        else botRecords.push(record);
        dedupeBotRecords();
        saveJsonFile(BOTS_FILE, botRecords);
      }
      return res.json({ success: true, alreadyConnected: true, state: 'online', botPassword, password: botPassword, serverInfo: serverInfoForEngine(usedEngine) });
    }

    if (!upstream.ok || !data.success) {
      return res.status(upstream.status || 502).json({ success: false, error: data.error || 'The bot engine could not generate a pairing code.' });
    }

    const rawPairingCode = String(data.pairingCode || data.code || data.pairing_code || '').trim();
    const compactPairingCode = rawPairingCode.replace(/[^A-Z0-9]/gi, '').toUpperCase();
    // Baileys returns a Crockford Base32 pairing code. Reject arbitrary/random
    // alphanumeric strings instead of showing a code WhatsApp cannot accept.
    if (!/^[0-9A-HJKMNP-TV-Z]{8}$/.test(compactPairingCode)) {
      return res.status(502).json({ success: false, error: 'The bot engine did not return a valid WhatsApp pairing code. Please retry after the engine is ready.' });
    }
    const realCode = compactPairingCode.slice(0, 4) + '-' + compactPairingCode.slice(4);

    const botPassword = getOrCreateBotPassword(phoneNumber, account);

    {
      const existing = botRecords.find(b => normalizePhone(b.number) === phoneNumber);
      const record = {
        ownerId: account?.id || existing?.ownerId || '', username: account?.username || existing?.username || '',
        number: phoneNumber, engine: usedEngine, createdVia: 'king-md-app',
        deviceId: String(body.deviceId || '').slice(0, 100), state: 'pairing', botPassword,
        createdAt: existing ? existing.createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      if (existing) Object.assign(existing, record);
      else botRecords.push(record);
      dedupeBotRecords();
      saveJsonFile(BOTS_FILE, botRecords);
      if (account) saveUsers();
    }

    res.json({
      success: true, pairingCode: realCode, kingCode: realCode, displayCode: realCode,
      state: data.state || 'pairing', botPassword, password: botPassword,
      message: 'Bot deployed! Your bot password is: ' + botPassword,
      serverInfo: serverInfoForEngine(usedEngine)
    });
  } catch (error) {
    res.status(502).json({ success: false, error: 'Pairing engine is offline.' });
  }
});

// ===== HEALTH =====
// ALTCHA challenge endpoint used by the QR, Channel React and Poll Vote widgets.
// Keep both paths because older deployed frontend settings may still request /altcha/challenge.
function makeAltchaChallenge() {
  const salt = Date.now().toString(36) + '-' + crypto.randomBytes(16).toString('hex');
  const maxnumber = 50000;
  const number = crypto.randomInt(0, maxnumber + 1);
  const challenge = crypto.createHash('sha256').update(salt + number).digest('hex');
  const secret = process.env.ALTCHA_HMAC_KEY || process.env.JWT_SECRET || 'KING-MD-V4-ALTCHA-CHALLENGE-2026';
  const signature = crypto.createHmac('sha256', secret).update(challenge).digest('hex');
  return { algorithm: 'SHA-256', challenge, maxnumber, salt, signature };
}
app.get(['/api/altcha/challenge', '/altcha/challenge'], (req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.json(makeAltchaChallenge());
});

// Public, cache-safe build version used by the website and app header.
const VERSION_FILE = path.join(__dirname, 'version.json');
function readAppVersion() {
  try {
    const data = JSON.parse(fs.readFileSync(VERSION_FILE, 'utf8'));
    return { name: data.name || 'KING MD V4', version: data.version || 'v0.0.2.0', updatedAt: data.updatedAt || null };
  } catch (_) { return { name: 'KING MD V4', version: 'v0.0.2.0', updatedAt: null }; }
}
app.get('/api/version', (req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.json({ success: true, ...readAppVersion() });
});

app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'KING MD V4' }));
app.get('/health', (req, res) => res.json({ status: 'ok', service: 'KING MD V4' }));

// ===== AUTH =====
app.post('/api/auth/register', async (req, res) => {
  try {
    const b = req.body || {};
    const email = String(b.email || '').trim().toLowerCase();
    const password = String(b.password || '');
    const name = String(b.name || '').trim();
    const phone = normalizePhone(b.phone || b.number || b.whatsapp || '');
    if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ success: false, error: 'Enter a valid email address.' });
    if (password.length < 8) return res.status(400).json({ success: false, error: 'Password must be at least 8 characters.' });
    if (name.length < 2 || name.length > 60) return res.status(400).json({ success: false, error: 'Enter your name (2–60 characters).' });
    if (users.some(u => (u.email || '').toLowerCase() === email)) {
      return res.status(409).json({ success: false, error: 'An account with this email already exists. Please sign in.' });
    }
    const parts = name.split(/\s+/);
    const firstName = parts.shift();
    const lastName = parts.join(' ');
    let base = (email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 15) || 'kinguser');
    if (base.length < 3) base = 'user' + base;
    let username = base, n = 1;
    while (findUsername(username)) { username = (base.slice(0, 16) + n++).slice(0, 20); }
    const owner = isOwner(email, phone);
    const u = {
      id: crypto.randomUUID(), username, email, phone,
      password: await bcrypt.hash(password, 12),
      provider: 'email', firstName, lastName, name,
      photo: '', avatar: '', cover: '', bio: '', accentColor: 'pink',
      isAdmin: owner, isVerified: owner, isPremium: owner,
      botSpaces: owner ? PREMIUM_SLOTS : Number(adminControls.defaultBotSpaces || FREE_SLOTS),
      followers: [], following: [], likes: 0, coins: owner ? 9999 : 3,
      adminCoinGrantVersion: owner ? 1 : 0, bots: [],
      createdAt: new Date().toISOString(),
      hideBalance: false, hideFollowers: false, hideFollowing: false, hideLikes: false, apiKeys: []
    };
    // Vercel instances are ephemeral. Never report a successful signup unless
    // the account has been committed to the shared Supabase state store.
    if ((process.env.VERCEL || process.env.NETLIFY) && !supabase) {
      return res.status(503).json({ success: false, error: 'Account storage is not configured. Please contact the site administrator.' });
    }
    users.push(u);
    let saved = false;
    try { saved = await saveUsers(); } catch (saveError) {
      console.error('[Auth] User persistence failed:', saveError && (saveError.message || saveError));
    }
    if ((process.env.VERCEL || process.env.NETLIFY) && (!supabase || saved !== true)) {
      users = users.filter(x => x.id !== u.id);
      return res.status(503).json({ success: false, error: !supabase
        ? 'Account database is not configured on this deployment. Please contact the administrator.'
        : 'KING MD could not save your account to Supabase. Please try again shortly.' });
    }
    res.status(201).json({ success: true, token: tokenFor(u), user: publicUser(u), signupBonusCoins: owner ? 9999 : 3 });
  } catch (e) {
    console.error('[Auth] Registration failed:', e && (e.stack || e.message) || e);
    res.status(500).json({ success: false, error: 'Could not create your account. Please try again.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const b = req.body || {};
  const email = String(b.email || '').trim().toLowerCase();
  const password = String(b.password || '');
  const phone = normalizePhone(b.phone || '');
  const u = users.find(x => (x.email || '').toLowerCase() === email);
  if (!u || !u.password || !(await bcrypt.compare(password, u.password))) {
    return res.status(401).json({ success: false, error: 'Incorrect email or password.' });
  }
  if (isOwner(u.email, u.phone || phone, u.githubUsername)) {
    u.isAdmin = true; u.isVerified = true; u.isPremium = true; u.botSpaces = 999999;
    if (phone && !u.phone) u.phone = phone;
    saveUsers();
  }
  res.json({ success: true, token: tokenFor(u), user: publicUser(u) });
});

app.post('/api/make-me-admin', requireUser, async (req, res) => {
  const u = req.account;
  if (!isOwner(u.email, u.phone, u.githubUsername)) return res.status(403).json({ success: false, error: 'Only the owner account can be admin.' });
  u.isAdmin = true; u.isVerified = true; u.isPremium = true; u.botSpaces = 999999;
  saveUsers();
  res.json({ success: true, message: 'Now ADMIN + Blue Tick', user: publicUser(u) });
});

app.get('/api/auth/check-email', (req, res) => {
  const email = String(req.query.email || '').trim().toLowerCase();
  res.json({ success: true, exists: users.some(u => (u.email || '').toLowerCase() === email) });
});

app.post('/api/auth/forgot-password', async (req, res) => {
  // Password reset tokens must only be delivered to the account owner's verified email.
  // This deployment has no configured email delivery provider, so never expose a reset token in the API response.
  const email = String((req.body || {}).email || '').trim().toLowerCase();
  if (!/^\\S+@\\S+\\.\\S+$/.test(email)) {
    return res.status(400).json({ success: false, error: 'Enter a valid email address.' });
  }
  return res.status(503).json({
    success: false,
    error: 'Email password recovery is not configured yet. Please contact KING MD support.'
  });
});

app.post('/api/auth/reset-password', async (req, res) => {
  const { resetToken, newPassword } = req.body || {};
  const item = resetTokens.get(String(resetToken || ''));
  if (!item || Date.now() - item.at > 15 * 60 * 1000) return res.json({ success: false, error: 'Reset code expired.' });
  if (!newPassword || String(newPassword).length < 8) return res.json({ success: false, error: 'New password must be at least 8 characters.' });
  const u = users.find(x => (x.email || '').toLowerCase() === item.email);
  if (!u) return res.json({ success: false, error: 'Account not found.' });
  u.password = await bcrypt.hash(String(newPassword), 12);
  saveUsers();
  resetTokens.delete(String(resetToken));
  res.json({ success: true, message: 'Password reset.' });
});

app.get('/api/auth/:provider/start', (req, res) => {
  const provider = String(req.params.provider || '').toLowerCase();
  if (!['google', 'github'].includes(provider)) return res.status(404).send('Unsupported provider');
  const cfg = oauth(provider);
  if (!APP_URL || !cfg.id || !cfg.secret) return res.status(503).type('text').send('Login is not configured.');
  const state = jwt.sign(
    { provider, nonce: crypto.randomBytes(16).toString('hex'), returnTo: req.query.returnTo === 'app' ? 'app' : 'site' },
    SECRET, { expiresIn: '10m' }
  );
  const params = new URLSearchParams({ client_id: cfg.id, redirect_uri: cfg.callback, state });
  let url;
  if (provider === 'google') {
    params.set('response_type', 'code');
    params.set('scope', 'openid email profile');
    params.set('prompt', 'select_account');
    url = 'https://accounts.google.com/o/oauth2/v2/auth?' + params;
  } else {
    params.set('scope', 'read:user user:email');
    url = 'https://github.com/login/oauth/authorize?' + params;
  }
  res.redirect(url);
});

app.get('/api/auth/:provider/callback', async (req, res) => {
  const provider = String(req.params.provider || '').toLowerCase();
  let returnPath = '/';
  const fail = msg => res.redirect(returnPath + '?authError=' + encodeURIComponent(msg));
  try {
    if (!['google', 'github'].includes(provider)) return res.status(404).send('Unsupported provider');
    const st = jwt.verify(String(req.query.state || ''), SECRET);
    returnPath = st.returnTo === 'app' ? '/app.html' : '/';
    if (st.provider !== provider) return fail('Sign-in state mismatch.');
    if (req.query.error || !req.query.code) return fail('Sign-in was cancelled.');
    const cfg = oauth(provider);
    const tr = await fetch(provider === 'google' ? 'https://oauth2.googleapis.com/token' : 'https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ client_id: cfg.id, client_secret: cfg.secret, code: req.query.code, redirect_uri: cfg.callback, grant_type: 'authorization_code' })
    });
    const td = await tr.json();
    if (!tr.ok || !td.access_token) return fail('OAuth token exchange failed.');
    const headers = { Authorization: 'Bearer ' + td.access_token, Accept: 'application/json', 'User-Agent': 'KING-MD-V4' };
    let profile, email, picture = '';
    if (provider === 'google') {
      const pr = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', { headers });
      profile = await pr.json();
      if (!pr.ok || !profile.id || !profile.email || profile.verified_email === false) return fail('Google did not return a verified email.');
      email = profile.email.toLowerCase();
      picture = profile.picture || '';
    } else {
      const pr = await fetch('https://api.github.com/user', { headers });
      profile = await pr.json();
      if (!pr.ok || !profile.id) return fail('Could not read your GitHub profile.');
      email = profile.email && profile.email.toLowerCase();
      if (!email) {
        const er = await fetch('https://api.github.com/user/emails', { headers });
        const es = er.ok ? await er.json() : [];
        const e = Array.isArray(es) && (es.find(x => x.primary && x.verified) || es.find(x => x.verified));
        email = e && e.email && e.email.toLowerCase();
      }
      picture = profile.avatar_url || '';
    }
    if (!email) return fail('Your provider account needs a verified email address.');
    let u = users.find(x => x.email && x.email.toLowerCase() === email);
    if (u) {
      u.provider = provider;
      u.providerId = String(profile.id);
      if (provider === 'github' && profile.login) u.githubUsername = String(profile.login).toLowerCase();
      if (!u.photo && picture) { u.photo = picture; u.avatar = picture; }
      if (isOwner(email, u.phone, u.githubUsername)) { u.isAdmin = true; u.isVerified = true; u.isPremium = true; u.botSpaces = 999999; }
      saveUsers();
      const sessionToken = tokenFor(u);
      const code = jwt.sign({ purpose: 'auth-exchange', sessionToken }, SECRET, { expiresIn: '5m' });
      return res.redirect((st.returnTo === 'app' ? '/app.html' : '/') + '?authCode=' + encodeURIComponent(code));
    }
    const onb = jwt.sign({
      purpose: 'onboarding', provider, providerId: String(profile.id),
      githubUsername: provider === 'github' ? String(profile.login || '').toLowerCase() : '',
      email, picture,
      suggestedFirstName: String(profile.given_name || profile.name || profile.login || '').split(/\s+/)[0],
      suggestedLastName: String(profile.family_name || (profile.name || '').split(/\s+/).slice(1).join(' '))
    }, SECRET, { expiresIn: '2h' });
    res.redirect((st.returnTo === 'app' ? '/app.html' : '/') + '?onboardToken=' + encodeURIComponent(onb));
  } catch (e) { return fail('Sign-in failed.'); }
});

app.post('/api/auth/exchange', (req, res) => {
  const code = String((req.body || {}).code || '');
  let ticket;
  try { ticket = jwt.verify(code, SECRET); } catch (_) {}
  if (!ticket || ticket.purpose !== 'auth-exchange' || !ticket.sessionToken) {
    return res.status(401).json({ success: false, error: 'Sign-in link expired. Please sign in again.' });
  }
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, token: ticket.sessionToken });
});

app.post('/api/logout', (req, res) => res.json({ success: true }));
app.get('/api/me', requireUser, (req, res) => res.json({ success: true, user: publicUser(req.account), token: tokenFor(req.account) }));

function readOnboardingTicket(token) {
  try {
    const claims = jwt.verify(String(token || ''), SECRET);
    return claims && claims.purpose === 'onboarding' ? claims : null;
  } catch (_) { return null; }
}
app.get('/api/onboarding/info', (req, res) => {
  const x = readOnboardingTicket(req.query.token);
  if (!x) return res.status(401).json({ success: false, error: 'Your sign-up session expired. Please sign in again.' });
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, email: x.email, provider: x.provider, picture: x.picture, suggestedFirstName: x.suggestedFirstName, suggestedLastName: x.suggestedLastName });
});

app.get('/api/onboarding/check-username', (req, res) => {
  const u = String(req.query.u || '');
  if (!slugOK(u)) return res.json({ available: false, reason: 'Use 3–20 letters, numbers or underscores.' });
  const taken = !!findUsername(u);
  const suggestions = taken ? [u + '1', u + '_md', u + 'official'].filter(slugOK).filter(s => !findUsername(s)).slice(0, 3) : [];
  res.json({ available: !taken, reason: taken ? 'Username already taken' : '', suggestions });
});

app.post('/api/onboarding/complete', upload.single('photo'), async (req, res) => {
  const key = String(req.body.token || '');
  const x = readOnboardingTicket(key);
  if (!x) return res.status(401).json({ success: false, error: 'Your sign-up session expired. Please sign in again.' });
  const existingAccount = users.find(u => String(u.email || '').toLowerCase() === String(x.email || '').toLowerCase());
  if (existingAccount) {
    return res.json({ success: true, token: tokenFor(existingAccount), signupBonusCoins: 0, numberLinked: !!existingAccount.phone });
  }
  const username = String(req.body.username || '').trim();
  const firstName = String(req.body.firstName || '').trim();
  const lastName = String(req.body.lastName || '').trim();
  if (!firstName || !lastName || !slugOK(username)) return res.json({ success: false, error: 'Enter your name and a valid username.' });
  if (findUsername(username)) return res.json({ success: false, error: 'That username is already taken.' });
  const photoChoice = req.body.photoChoice || 'none';
  let photo = photoChoice === 'provider' ? x.picture : '';
  if (photoChoice === 'upload' && req.file) photo = 'data:' + req.file.mimetype + ';base64,' + req.file.buffer.toString('base64');
  const signupPhone = req.body.phone || req.body.botNumber || '';
  const owner = isOwner(x.email, signupPhone, x.githubUsername);
  const u = {
    id: crypto.randomUUID(), username, email: x.email, phone: normalizePhone(signupPhone),
    provider: x.provider, providerId: x.providerId, githubUsername: x.githubUsername || '', firstName, lastName, name: firstName + ' ' + lastName,
    photo, avatar: photo, cover: '', bio: '', accentColor: req.body.accentColor || 'pink',
    isAdmin: owner, isVerified: owner, isPremium: owner,
    botSpaces: owner ? PREMIUM_SLOTS : Number(adminControls.defaultBotSpaces || FREE_SLOTS),
    followers: [], following: [], likes: 0, coins: 3, bots: [],
    createdAt: new Date().toISOString(),
    hideBalance: false, hideFollowers: false, hideFollowing: false, hideLikes: false, apiKeys: []
  };
  users.push(u);
  let saved = false;
  try { saved = await saveUsers(); } catch (saveError) {
    console.error('[Auth] OAuth onboarding persistence failed:', saveError && (saveError.message || saveError));
  }
  if ((process.env.VERCEL || process.env.NETLIFY) && (!supabase || saved !== true)) {
    users = users.filter(item => item.id !== u.id);
    return res.status(503).json({ success: false, error: 'KING MD could not save your account to the database. Please try again shortly.' });
  }
  res.json({ success: true, token: tokenFor(u), signupBonusCoins: owner ? 9999 : 3, numberLinked: false });
});

// ===== PROFILE =====
app.post('/api/profile/edit', requireUser, (req, res) => {
  const u = req.account;
  const b = req.body || {};
  const nm = String(b.username || u.username).trim();
  if (!slugOK(nm)) return res.json({ success: false, error: 'Username must be 3–20 letters, numbers or underscores.' });
  const other = findUsername(nm);
  if (other && other.id !== u.id) return res.json({ success: false, error: 'Username already taken.' });
  u.username = nm;
  u.firstName = String(b.firstName || '').trim();
  u.lastName = String(b.lastName || '').trim();
  u.name = (u.firstName + ' ' + u.lastName).trim();
  saveUsers();
  res.json({ success: true, user: publicUser(u) });
});

app.post('/api/profile/update', requireUser, (req, res) => {
  req.account.bio = String((req.body || {}).bio || '').slice(0, 500);
  saveUsers();
  res.json({ success: true });
});

app.post('/api/profile/accent', requireUser, (req, res) => {
  req.account.accentColor = String((req.body || {}).accentColor || 'pink');
  saveUsers();
  res.json({ success: true });
});

app.post('/api/profile/privacy', requireUser, (req, res) => {
  Object.keys(req.body || {}).forEach(k => {
    if (['hideBalance', 'hideFollowers', 'hideFollowing', 'hideLikes'].includes(k)) req.account[k] = !!req.body[k];
  });
  saveUsers();
  res.json({ success: true });
});

app.post('/api/profile/photo', requireUser, upload.single('photo'), (req, res) => {
  if (!req.file) return res.json({ success: false, error: 'Choose an image first.' });
  const url = 'data:' + req.file.mimetype + ';base64,' + req.file.buffer.toString('base64');
  req.account.photo = url;
  req.account.avatar = url;
  saveUsers();
  res.json({ success: true, photo: url, avatar: url });
});

app.post('/api/profile/cover', requireUser, upload.single('cover'), (req, res) => {
  if (!req.file) return res.json({ success: false, error: 'Choose an image first.' });
  req.account.cover = 'data:' + req.file.mimetype + ';base64,' + req.file.buffer.toString('base64');
  req.account.coverAt = Date.now();
  saveUsers();
  res.json({ success: true, coverAt: req.account.coverAt });
});

app.post('/api/profile/cover/remove', requireUser, (req, res) => { req.account.cover = ''; req.account.coverAt = 0; saveUsers(); res.json({ success: true }); });

app.delete('/api/profile/cover', requireUser, (req, res) => {
  req.account.cover = ''; req.account.coverAt = 0;
  saveUsers();
  res.json({ success: true });
});

// ===== USERS =====
app.get('/api/users/search', (req, res) => {
  const q = String(req.query.q || '').toLowerCase();
  const found = users.filter(u => u.username.toLowerCase().includes(q) || (u.name || '').toLowerCase().includes(q)).slice(0, 25).map(publicUser);
  res.json({ success: true, users: found });
});

app.get('/api/users/:username/cover', (req, res) => {
  const target = findUsername(req.params.username);
  if (!target || !target.cover || !/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(target.cover)) return res.status(404).end();
  const match = target.cover.match(/^data:(image\/[a-z0-9.+-]+);base64,(.*)$/i);
  if (!match) return res.status(404).end();
  res.set('Cache-Control', 'public, max-age=300');
  res.type(match[1]); res.send(Buffer.from(match[2], 'base64'));
});

app.get('/api/users/:username', (req, res) => {
  const u = findUsername(req.params.username);
  if (!u) return res.status(404).json({ success: false, error: 'User not found' });
  res.json({ success: true, user: publicUser(u) });
});

app.post('/api/users/:username/follow', requireUser, (req, res) => {
  const target = findUsername(req.params.username);
  const me = req.account;
  if (!target || target.id === me.id) return res.status(404).json({ success: false, error: 'User not found.' });
  target.followers = Array.isArray(target.followers) ? target.followers : [];
  me.following = Array.isArray(me.following) ? me.following : [];
  const following = me.following.includes(target.id);
  if (following) {
    target.followers = target.followers.filter(id => id !== me.id);
    me.following = me.following.filter(id => id !== target.id);
  } else {
    if (!target.followers.includes(me.id)) target.followers.push(me.id);
    if (!me.following.includes(target.id)) me.following.push(target.id);
    addUserNotification(target, 'follower', 'New follower', '@' + me.username + ' started following you.', { username: me.username });
  }
  saveUsers();
  res.json({ success: true, following: !following, followersCount: target.followers.length, followingCount: me.following.length });
});

app.get('/api/users/:username/followers', (req, res) => {
  const target = findUsername(req.params.username);
  if (!target) return res.status(404).json({ success: false, error: 'User not found.' });
  const list = (target.followers || []).map(id => users.find(u => u.id === id)).filter(Boolean);
  res.json({ success: true, users: list.map(publicUser) });
});

app.get('/api/users/:username/following', (req, res) => {
  const target = findUsername(req.params.username);
  if (!target) return res.status(404).json({ success: false, error: 'User not found.' });
  if (target.hideFollowing && (!currentUser(req) || currentUser(req).id !== target.id)) {
    return res.json({ success: true, restricted: true, users: [] });
  }
  const list = (target.following || []).map(id => users.find(u => u.id === id)).filter(Boolean);
  res.json({ success: true, users: list.map(publicUser) });
});

app.post('/api/users/:username/like', requireUser, (req, res) => {
  const target = findUsername(req.params.username);
  if (!target) return res.json({ success: false, error: 'User not found.' });
  target.likes = (target.likes || 0) + 1;
  saveUsers();
  res.json({ success: true });
});

// ===== COMMUNITY =====
const COMMUNITY_SETTINGS_FILE = path.join(DATA_DIR, 'community-settings.json');
const DEFAULT_COMMUNITY_SETTINGS = { enabled: true, locked: false, lockedAdminOnly: false, giftEnabled: true, lockWithGift: false };
let communitySettings = { ...DEFAULT_COMMUNITY_SETTINGS, ...(loadJsonFile(COMMUNITY_SETTINGS_FILE, {}) || {}) };
function saveCommunitySettings() { saveJsonFile(COMMUNITY_SETTINGS_FILE, communitySettings); }
function isCommunityAdmin(account) { return !!(account && (account.isAdmin || isOwner(account.email, account.phone, account.githubUsername))); }
app.get('/api/community/status', (req, res) => res.json({ success: true, ...communitySettings }));
app.post('/api/admin/community/settings', requireUser, (req, res) => {
  if (!isCommunityAdmin(req.account)) return res.status(403).json({ success: false, error: 'Admin only' });
  const map = { communityEnabled: 'enabled', communityLocked: 'locked', lockedAdminOnly: 'lockedAdminOnly', giftEnabled: 'giftEnabled', lockWithGift: 'lockWithGift' };
  const body = req.body || {};
  const key = Object.keys(map).find(k => Object.prototype.hasOwnProperty.call(body, k));
  if (!key || typeof body[key] !== 'boolean') return res.status(400).json({ success: false, error: 'Invalid community setting' });
  communitySettings[map[key]] = body[key];
  saveCommunitySettings();
  res.json({ success: true, settings: {
    communityEnabled: communitySettings.enabled, communityLocked: communitySettings.locked,
    lockedAdminOnly: communitySettings.lockedAdminOnly, giftEnabled: communitySettings.giftEnabled,
    lockWithGift: communitySettings.lockWithGift
  }});
});

app.get('/api/community/messages', (req, res) => {
  const before = Number(req.query.before) || Date.now();
  const limit = Math.min(Number(req.query.limit) || 40, 40);
  let list = communityMessages.filter(m => new Date(m.createdAt).getTime() < before).slice(-limit);
  list = list.map(m => {
    const account = findUsername(m.username);
    if (account) {
      const isAdmin = !!(account.isAdmin || isOwner(account.email, account.phone, account.githubUsername));
      const isPremium = isPremiumUser(account);
      m.isAdmin = isAdmin; m.isPremium = isPremium; m.proPlan = isPremium;
      m.isVerified = isAdmin || isPremium; m.verified = m.isVerified;
    }
    return m;
  });
  res.json({ success: true, messages: list, pinnedCount: communityMessages.filter(m => m.pinned).length, hasMore: false });
});

app.get('/api/community/since', (req, res) => res.json({ success: true, messages: communityMessages.filter(m => new Date(m.createdAt).getTime() > (Number(req.query.after) || 0)) }));
app.get('/api/community/pinned', (req, res) => res.json({ success: true, messages: communityMessages.filter(m => m.pinned) }));

app.get('/api/community/live', (req, res) => {
  const now = Date.now();
  for (let [k, v] of typingUsers) { if (now - v > 5000) typingUsers.delete(k); }
  res.json({ success: true, online: onlineUsers.size || 1, typing: [...typingUsers.keys()] });
});

app.post('/api/community/typing', (req, res) => {
  const u = currentUser(req);
  if (u) typingUsers.set(u.username, Date.now());
  res.json({ success: true });
});

app.post('/api/community/message', requireUser, (req, res) => {
  const isAdmin = isCommunityAdmin(req.account);
  if (!communitySettings.enabled) return res.status(403).json({ success: false, error: 'Community chat is disabled' });
  if (communitySettings.locked && !isAdmin) return res.status(403).json({ success: false, error: 'Community chat is locked' });
  if (communitySettings.lockedAdminOnly && !isAdmin) return res.status(403).json({ success: false, error: 'Only admins can chat right now' });
  const b = req.body || {};
  if (!b.text && !b.image && !b.sticker) return res.json({ success: false, error: 'Empty message' });
  if (b.text && b.text.length > 1000) return res.json({ success: false, error: 'Too long' });
  const mentions = [];
  if (b.text) {
    const mm = b.text.match(/@([A-Za-z0-9_]{3,20})/g);
    if (mm) mm.forEach(x => mentions.push(x.slice(1)));
  }
  let replyObj = null;
  if (b.replyTo) {
    const orig = communityMessages.find(m => m._id === b.replyTo);
    if (orig) replyObj = { username: orig.username, text: orig.text || '[media]' };
  }

  const isPremium = isPremiumUser(req.account);
  const isVerified = isAdmin || isPremium;
  const m = {
    _id: crypto.randomUUID(), username: req.account.username,
    photo: req.account.avatar || req.account.photo || null,
    text: b.text || null, image: b.image || null, sticker: b.sticker || null,
    mentions, replyTo: replyObj, reactions: [], pinned: false, edited: false,
    isAdmin, isPremium, proPlan: isPremium, isVerified, verified: isVerified,
    createdAt: new Date().toISOString()
  };
  communityMessages.push(m);
  if (communityMessages.length > 500) communityMessages.splice(0, communityMessages.length - 500);
  onlineUsers.set(req.account.username, Date.now());
  res.json({ success: true, message: m });
});

app.post('/api/community/react', requireUser, (req, res) => {
  const m = communityMessages.find(x => x._id === (req.body || {}).id);
  if (!m) return res.json({ success: false });
  m.reactions = (m.reactions || []).filter(x => x.n !== req.account.username);
  m.reactions.push({ e: req.body.emoji, n: req.account.username, u: req.account.username });
  res.json({ success: true, reactions: m.reactions });
});

app.put('/api/community/message/:id', requireUser, (req, res) => {
  const m = communityMessages.find(x => x._id === req.params.id);
  if (!m) return res.json({ success: false });
  if (m.username !== req.account.username) return res.json({ success: false, error: 'Not yours' });
  m.text = req.body.text;
  m.edited = true;
  res.json({ success: true, text: m.text, edited: true });
});

app.delete('/api/community/message/:id', requireUser, (req, res) => {
  const idx = communityMessages.findIndex(m => m._id === req.params.id);
  if (idx === -1) return res.json({ success: false });
  const isAdmin = !!(req.account.isAdmin || isOwner(req.account.email, req.account.phone, req.account.githubUsername));
  if (communityMessages[idx].username !== req.account.username && !isAdmin) return res.json({ success: false, error: 'Not allowed' });
  communityMessages.splice(idx, 1);
  res.json({ success: true });
});

app.post('/api/community/read', (req, res) => res.json({ success: true }));

app.get('/api/community/stickers', (req, res) => res.json({ success: true, stickers: publicStickers() }));

app.post('/api/admin/community/pin/:id', requireUser, (req, res) => {
  const isAdmin = !!(req.account.isAdmin || isOwner(req.account.email, req.account.phone, req.account.githubUsername));
  if (!isAdmin) return res.json({ success: false, error: 'Admin only' });
  const m = communityMessages.find(x => x._id === req.params.id);
  if (!m) return res.json({ success: false });
  m.pinned = !m.pinned;
  res.json({ success: true, pinned: m.pinned });
});

app.delete('/api/admin/community/message/:id', requireUser, (req, res) => {
  const isAdmin = !!(req.account.isAdmin || isOwner(req.account.email, req.account.phone, req.account.githubUsername));
  if (!isAdmin) return res.json({ success: false, error: 'Admin only' });
  const idx = communityMessages.findIndex(m => m._id === req.params.id);
  if (idx !== -1) communityMessages.splice(idx, 1);
  res.json({ success: true });
});

app.get('/api/avatar/:user', (req, res) => {
  res.redirect('https://ui-avatars.com/api/?name=' + encodeURIComponent(req.params.user) + '&background=ec4899&color=fff');
});

app.post('/api/ai/chat', (req, res) => {
  const q = String((req.body || {}).message || (req.body || {}).prompt || '').toLowerCase();
  let reply = 'I am KING MD V4 AI. Ask me how to pair your bot, deploy it, or fix an error!';
  if (q.includes('pair') || q.includes('link')) reply = 'To pair: Go to Deploy a Bot > Enter WhatsApp number > Get Pairing Code > WhatsApp > Linked Devices > Link with code.';
  else if (q.includes('deploy')) reply = 'To deploy: Go to Deploy a Bot, choose plan, enter number, tap Deploy.';
  else if (q.includes('hello') || q.includes('hi')) reply = 'Hello King! 👑 Welcome to KING MD V4. How can I help?';
  res.json({ success: true, reply, response: reply });
});

app.post('/api/chat', (req, res) => res.redirect(307, '/api/ai/chat'));

// ===== MY BOTS =====
app.get('/api/my-bots', requireUser, async (req, res) => {
  await syncBotRecordsWithEngine();
  dedupeBotRecords();
  const mine = uniqueBots(botRecords.filter(b => b.ownerId === req.account.id));
  const states = mine.length ? await fetchBotStatuses(mine.map(b => b.number), mine) : {};
  let changed = false;
  const bots = mine.map(b => {
    const statusResult = states[normalizePhone(b.number)] || { info: null, available: false };
    const info = statusResult.info;
    const liveState = !statusResult.available ? 'checking' : (info ? normalizeBotState(info.state, info) : 'offline');
    const oldState = normalizeBotState(typeof b.state === 'object' ? b.state.state : b.state);
    if (liveState !== 'checking' && liveState !== oldState) {
      if (liveState === 'online' || liveState === 'offline') {
        addUserNotification(req.account, 'bot_status',
          liveState === 'online' ? 'WhatsApp bot connected' : 'WhatsApp bot disconnected',
          '+' + b.number + (liveState === 'online' ? ' is now active.' : ' is offline.'),
          { number: b.number, state: liveState });
      }
      const rec = botRecords.find(x => normalizePhone(x.number) === normalizePhone(b.number));
      if (rec) { rec.state = liveState; rec.updatedAt = new Date().toISOString(); }
      changed = true;
    }
    return {
      number: normalizePhone(b.number), state: liveState, connected: liveState === 'online',
      createdAt: b.createdAt, updatedAt: b.updatedAt,
      botPassword: b.botPassword || botPasswords[normalizePhone(b.number)] || ''
    };
  });
  if (changed) { saveJsonFile(BOTS_FILE, botRecords); saveUsers(); }
  res.json({ success: true, bots, total: bots.length, count: bots.length });
});

app.post('/api/bots/status', async (req, res) => {
  const nums = Array.isArray(req.body && req.body.numbers)
    ? [...new Set(req.body.numbers.map(normalizePhone).filter(n => /^\d{8,15}$/.test(n)))].slice(0, 30)
    : [];
  if (!nums.length) return res.json({ success: true, bots: {} });
  const statuses = await fetchBotStatuses(nums, botRecords);
  const account = currentUser(req);
  const normalized = {};
  for (const n of nums) {
    const result = statuses[n] || { info: null, available: false };
    const info = result.info;
    const st = !result.available ? 'checking' : (info ? normalizeBotState(info.state, info) : 'offline');
    normalized[n] = { state: st, connected: st === 'online', updatedAt: (info && info.updatedAt) || null };
  }
  if (account) {
    botRecords.filter(b => nums.includes(normalizePhone(b.number))).forEach(b => {
      const nextState = normalized[normalizePhone(b.number)].state;
      if (nextState === 'checking') return;
      const oldState = normalizeBotState(typeof b.state === 'object' ? b.state.state : b.state);
      if (oldState !== nextState && (nextState === 'online' || nextState === 'offline')) {
        addUserNotification(account, 'bot_status',
          nextState === 'online' ? 'WhatsApp bot connected' : 'WhatsApp bot disconnected',
          '+' + b.number + (nextState === 'online' ? ' is now active.' : ' is offline.'),
          { number: b.number, state: nextState });
      }
      b.state = nextState;
      b.updatedAt = new Date().toISOString();
    });
    saveJsonFile(BOTS_FILE, botRecords);
    saveUsers();
  }
  res.json({ success: true, bots: normalized });
});

app.delete('/session/:phone', requireUser, async (req, res) => {
  const number = normalizePhone(req.params.phone);
  const record = botRecords.find(b => b.ownerId === req.account.id && normalizePhone(b.number) === number);
  if (!record) return res.status(404).json({ success: false, error: 'This bot is not linked to your account.' });
  try {
    await engineFetchAll('/api/session/' + encodeURIComponent(number), { method: 'DELETE' });
    botRecords = botRecords.filter(b => !(b.ownerId === req.account.id && normalizePhone(b.number) === number));
    delete botPasswords[number];
    saveBotPass();
    saveJsonFile(BOTS_FILE, botRecords);
    res.json({ success: true, serversDeleted: ENGINE_URLS });
  } catch (e) {
    res.status(502).json({ success: false, error: e.message || 'Could not delete the WhatsApp session.' });
  }
});

// ===== FLEET / STATS =====
async function readFleetStatus() {
  await syncBotRecordsWithEngine();
  const numbers = [...new Set(uniqueBots().map(b => normalizePhone(b.number)).filter(n => /^\d{8,15}$/.test(n)))];
  if (!numbers.length) {
    const real = await getRealEngineNumbers().catch(() => null);
    if (real && real.length) {
      const all = await engineFetchAll('/api/status?numbers=' + encodeURIComponent(real.join(',')));
      const merged = {};
      for (const d of all) {
        for (const [number, info] of Object.entries(d.bots || {})) {
          const previous = merged[number];
          const isOnline = info && (info.connected === true || normalizeBotState(info.state, info) === 'online');
          const previousOnline = previous && (previous.connected === true || normalizeBotState(previous.state, previous) === 'online');
          if (!previous || isOnline || !previousOnline) merged[number] = info;
        }
      }
      const bots = {};
      real.forEach(n => {
        const info = merged[n];
        const state = normalizeBotState(info && typeof info === 'object' ? info.state : info, info);
        bots[n] = { state, connected: state === 'online', updatedAt: info && info.updatedAt || null };
      });
      return { numbers: real, bots, ok: true, ms: 0 };
    }
    return { numbers, bots: {}, ok: true, ms: 0 };
  }
  const started = Date.now();
  const all = await engineFetchAll('/api/status?numbers=' + encodeURIComponent(numbers.join(',')));
  const merged = {};
  for (const d of all) {
    for (const [number, info] of Object.entries(d.bots || {})) {
      const previous = merged[number];
      const isOnline = info && (info.connected === true || normalizeBotState(info.state, info) === 'online');
      const previousOnline = previous && (previous.connected === true || normalizeBotState(previous.state, previous) === 'online');
      if (!previous || isOnline || !previousOnline) merged[number] = info;
    }
  }
  const bots = {};
  numbers.forEach(n => {
    const info = merged[n];
    const state = normalizeBotState(info && typeof info === 'object' ? info.state : info, info);
    bots[n] = { state, connected: state === 'online', updatedAt: info && info.updatedAt || null };
  });
  return { numbers, bots, ok: true, ms: Date.now() - started };
}

function adminOnly(req, res, next) {
  const account=req.account;
  if (!(account && (account.isAdmin || isOwner(account.email, account.phone, account.githubUsername)))) {
    return res.status(403).json({ success: false, error: 'Admin only' });
  }
  // The owner always has full access. Delegated admins receive only the areas
  // explicitly selected by the owner; older admins without a permissions list
  // keep their existing access so deployments are not unexpectedly locked out.
  if (!account.isOwner && !isOwner(account.email, account.phone, account.githubUsername) && Array.isArray(account.adminPermissions)) {
    const p=String(req.path||'');
    let area='settings';
    if (/\/users?(\/|$)/.test(p)) area='users';
    else if (/monitoring|fleet|engine|server|bot-record|bots/.test(p)) area='servers';
    else if (/mpesa|payments?|premium|redeemcodes/.test(p)) area='payments';
    else if (/announcements|broadcast|notifications/.test(p)) area='announcements';
    else if (/reports|ratings|private-support|admin-chat|support/.test(p)) area='support';
    else if (/community/.test(p)) area='community';
    if (!account.adminPermissions.includes(area)) return res.status(403).json({success:false,error:`Your admin role does not include ${area} access. Ask the owner to update your permissions.`});
  }
  next();
}


// ===== ADMIN PREMIUM NUMBER LEDGER =====
// Number-based Premium is stored separately from account Premium. This keeps
// grants/revokes auditable and persistent without requiring an external DB.
const PREMIUM_NUMBERS_FILE = path.join(DATA_DIR, 'premium_numbers.json');
let premiumNumberData = loadJsonFile(PREMIUM_NUMBERS_FILE, { numbers: [], history: [], userLogs: {} });
if (!premiumNumberData || typeof premiumNumberData !== 'object') premiumNumberData = { numbers: [], history: [], userLogs: {} };
if (!Array.isArray(premiumNumberData.numbers)) premiumNumberData.numbers = [];
if (!Array.isArray(premiumNumberData.history)) premiumNumberData.history = [];
if (!premiumNumberData.userLogs || typeof premiumNumberData.userLogs !== 'object') premiumNumberData.userLogs = {};
function savePremiumNumbers() { saveJsonFile(PREMIUM_NUMBERS_FILE, premiumNumberData); }
function premiumNumberDigits(v) { return String(v || '').replace(/\D/g, '').slice(0, 20); }
function premiumNumberLog(action, number, extra) {
  const row = { id: crypto.randomUUID(), action, number, at: new Date().toISOString(), ...(extra || {}) };
  premiumNumberData.history.unshift(row);
  premiumNumberData.history = premiumNumberData.history.slice(0, 2000);
  return row;
}
function premiumNumberOwner(number) {
  const u = users.find(x => premiumNumberDigits(x.phone) === number || premiumNumberDigits(x.boundNumber) === number);
  return u ? (u.username || u.name || '') : '';
}

// ===== ADMIN DATABASE STATUS API =====
// This deployment stores the site's primary records in DATA_DIR JSON files.
// These endpoints expose real local-store metrics and report optional MongoDB
// stores as unconfigured/unavailable rather than returning misleading 404s.
function adminDbFileStats() {
  let totalBytes = 0, latest = 0, files = 0;
  try {
    for (const entry of fs.readdirSync(DATA_DIR, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
      const full = path.join(DATA_DIR, entry.name);
      try { const st = fs.statSync(full); totalBytes += st.size; latest = Math.max(latest, st.mtimeMs); files++; } catch (_) {}
    }
  } catch (_) {}
  return { totalBytes, files, lastSaveAt: latest ? new Date(latest).toISOString() : null };
}
function adminDbConfiguredUri(store) {
  // Legacy MongoDB cluster management is disabled. Supabase is the sole app database.
  return '';
}
app.get('/api/admin/db/all', requireUser, adminOnly, (req, res) => {
  const st = adminDbFileStats();
  const savedBots = Array.isArray(botRecords) ? botRecords.length : 0;
  const rows = [{
    key: 'old', kind: 'main', n: 0, label: SUPABASE_CONFIGURED ? 'Supabase PostgreSQL (persistent)' : 'Supabase not configured',
    state: SUPABASE_CONFIGURED ? 'ok' : 'warning', connected: SUPABASE_CONFIGURED, bots: savedBots, usedBytes: st.totalBytes,
    dataBytes: st.totalBytes, percent: Math.min(100, Math.round(st.totalBytes / (512 * 1048576) * 100)),
    lastSaveAt: st.lastSaveAt, files: st.files, storage: SUPABASE_CONFIGURED ? 'Supabase PostgreSQL + local cache' : 'Local JSON cache only',
    persistent: SUPABASE_CONFIGURED,
    notice: SUPABASE_CONFIGURED ? '' : 'Configure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel, then create database/app_state.sql.'
  }];
  let configuredSessions = 0;
  for (let n = 1; n <= 100; n++) {
    const key = n === 1 ? 'new' : 'new' + n;
    if (!adminDbConfiguredUri(key)) continue;
    configuredSessions++;
    rows.push({ key, kind: 'sessions', n, label: 'Sessions database ' + n,
      state: 'down', connected: false, bots: null, usedBytes: 0, dataBytes: 0,
      percent: 0, error: 'Legacy MongoDB stores are disabled. Configure Supabase for persistent application data.' });
  }
  res.json({ success: true, rows, maxBots: 500, max: 8, nextKey: null,
    chosen: null, allFull: false, usingMain: true, addHint: 'Supabase configuration',
    configuredSessions, storageMode: SUPABASE_CONFIGURED ? 'supabase+json-cache' : 'local-json', supabaseConfigured: SUPABASE_CONFIGURED });
});
app.get('/api/admin/db/overview', requireUser, adminOnly, async (req, res) => {
  const store = String(req.query.store || 'old').toLowerCase();
  if (store === 'old') {
    const st = adminDbFileStats();
    const capBytes = 512 * 1048576;
    return res.json({ success: true, configured: SUPABASE_CONFIGURED, connected: SUPABASE_CONFIGURED, name: 'KING MD V4 Supabase store',
      pingMs: 0, disk: { usedBytes: st.totalBytes, dataBytes: st.totalBytes, capBytes,
        percent: Math.min(100, Math.round(st.totalBytes / capBytes * 100)) },
      bots: { count: Array.isArray(botRecords) ? botRecords.length : 0, lastSaveAt: st.lastSaveAt },
      databases: [], storage: SUPABASE_CONFIGURED ? 'supabase+json-cache' : 'local-json',
      supabaseConfigured: SUPABASE_CONFIGURED, files: st.files });
  }
  if (!/^new(?:[2-9]|[1-9][0-9]{1,2})?$/.test(store)) return res.status(400).json({ success: false, error: 'Unknown database store.' });
  const uri = adminDbConfiguredUri(store);
  if (!uri) return res.json({ success: true, configured: false, connected: false, name: store,
    error: 'This sessions database has no connection string configured.' });
  try {
    const { MongoClient } = require('mongodb');
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000, connectTimeoutMS: 8000 });
    await client.connect();
    const db = client.db();
    const stats = await db.stats();
    const names = await db.listCollections({}, { nameOnly: true }).toArray();
    const collections = [];
    for (const item of names) {
      try {
        const st = await db.collection(item.name).stats();
        collections.push({ name: item.name, db: db.databaseName, count: st.count || 0, sizeBytes: st.size || 0 });
      } catch (_) { collections.push({ name: item.name, db: db.databaseName, count: 0, sizeBytes: 0 }); }
    }
    await client.close();
    const usedBytes = Number(stats.storageSize || stats.dataSize || 0);
    return res.json({ success: true, configured: true, connected: true, name: db.databaseName || store,
      pingMs: null, disk: { usedBytes, dataBytes: Number(stats.dataSize || 0), capBytes: 512 * 1048576,
        percent: Math.min(100, Math.round(usedBytes / (512 * 1048576) * 100)) },
      bots: { count: collections.filter(x => /bot.?sessions/i.test(x.name)).reduce((n,x) => n + x.count, 0) },
      databases: [], collections, storage: 'MongoDB' });
  } catch (e) {
    return res.json({ success: true, configured: true, connected: false, name: store,
      error: 'Could not connect to this sessions database: ' + String(e.message || e).slice(0, 240) });
  }
});
app.get('/api/admin/db/chat', requireUser, adminOnly, (req, res) => {
  const uri = adminDbConfiguredUri('chat');
  if (!uri) return res.json({ success: true, configured: false, connected: false, keepDays: 1 });
  return res.json({ success: true, configured: true, connected: false, name: 'Chat database', keepDays: 2,
    error: 'Separate chat databases are disabled. Community chat uses Supabase.' });
});
app.get('/api/admin/db/sessions-servers', requireUser, adminOnly, (req, res) => {
  const uri = adminDbConfiguredUri('new');
  return res.json({ success: true, configured: !!uri, total: SERVER_LIST.length, using: 0,
    unreachable: uri ? SERVER_LIST.length : 0, needUpdate: [], problems: uri ? [{ serverNumber: 1, error: 'MongoDB driver is not installed in this project.' }] : [] });
});
app.get('/api/admin/db/backup-audit', requireUser, adminOnly, (req, res) => {
  res.json({ success: true, job: { state: 'unsupported', notice: 'The current bot-engine API does not expose a backup-audit endpoint. No bot or database data was changed.' } });
});
app.post('/api/admin/db/backup-audit', requireUser, adminOnly, (req, res) => {
  res.json({ success: true, job: { state: 'unsupported', notice: 'Backup audit cannot run until the bot engines expose a verified backup-audit API. No bot was stopped, moved, or deleted.' } });
});


// Database tools shown in Admin → Databases. Persist only settings the site can actually apply.
function databaseTools() {
  if (!adminControls.databaseTools || typeof adminControls.databaseTools !== 'object') adminControls.databaseTools = { smallerBackups: false, fullNotifications: false, keepBotsOffMain: false };
  return adminControls.databaseTools;
}
app.get('/api/admin/db/slim-backups', requireUser, adminOnly, (req, res) => res.json({ success: true, on: !!databaseTools().smallerBackups, job: { state: 'idle' }, supported: false }));
app.post('/api/admin/db/slim-backups', requireUser, adminOnly, (req, res) => res.status(501).json({ success: false, supported: false, error: 'The connected bot engines do not expose a smaller-backup operation. No servers or backups were changed.' }));
app.get('/api/admin/db/notify', requireUser, adminOnly, (req, res) => res.json({ success: true, on: !!databaseTools().fullNotifications }));
app.post('/api/admin/db/notify', requireUser, adminOnly, (req, res) => { databaseTools().fullNotifications = !!(req.body && req.body.on); saveAdminControls(); res.json({ success: true, on: databaseTools().fullNotifications }); });
app.get('/api/admin/db/bots-off-main', requireUser, adminOnly, (req, res) => res.json({ success: true, on: false, hasSessionsDb: false, mainBots: Array.isArray(botRecords) ? botRecords.length : 0, note: 'This deployment uses the configured persistent Supabase store; separate MongoDB sessions databases are not configured.' }));
app.post('/api/admin/db/bots-off-main', requireUser, adminOnly, (req, res) => res.status(409).json({ success: false, error: 'A separate sessions database is not configured. No bot data was moved.' }));
app.get('/api/admin/db/unused', requireUser, adminOnly, (req, res) => res.json({ success: true, docs: 0, bytes: 0, stores: [], supported: true }));
app.post('/api/admin/db/unused/delete', requireUser, adminOnly, (req, res) => res.json({ success: true, deletedCount: 0, bytes: 0, message: 'No unused backups were found.' }));

// Read-only database detail APIs used by the admin Database page.
app.get('/api/admin/db-collections', requireUser, adminOnly, async (req, res) => {
  const store = String(req.query.store || 'old').toLowerCase();
  if (store === 'old') {
    const rows = [];
    try {
      for (const entry of fs.readdirSync(DATA_DIR, { withFileTypes: true })) {
        if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
        const full = path.join(DATA_DIR, entry.name);
        let count = 0;
        try { const v = JSON.parse(fs.readFileSync(full, 'utf8')); count = Array.isArray(v) ? v.length : (v && typeof v === 'object' ? Object.keys(v).length : 1); } catch (_) {}
        rows.push({ name: entry.name, db: 'DATA_DIR', count, sizeBytes: fs.statSync(full).size });
      }
    } catch (_) {}
    return res.json({ success: true, collections: rows });
  }
  if (!/^new(?:[2-9]|[1-9][0-9]{1,2})?$/.test(store)) return res.status(400).json({ success: false, error: 'Unknown database store.' });
  const uri = adminDbConfiguredUri(store);
  if (!uri) return res.json({ success: true, collections: [], configured: false });
  try {
    const { MongoClient } = require('mongodb'); const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
    await client.connect(); const db = client.db(); const names = await db.listCollections({}, { nameOnly: true }).toArray();
    const collections = [];
    for (const item of names) {
      const c = db.collection(item.name);
      const count = await c.countDocuments({});
      let sizeBytes = 0; try { sizeBytes = (await c.stats()).size || 0; } catch (_) {}
      collections.push({ name: item.name, db: db.databaseName, count, sizeBytes });
    }
    await client.close(); return res.json({ success: true, configured: true, collections });
  } catch (e) { return res.status(502).json({ success: false, error: 'Could not read database collections: ' + String(e.message || e).slice(0, 220) }); }
});
app.get('/api/admin/db/sessions-breakdown', requireUser, adminOnly, async (req, res) => {
  const store = String(req.query.store || '').toLowerCase();
  if (!/^new(?:[2-9]|[1-9][0-9]{1,2})?$/.test(store)) return res.status(400).json({ success: false, error: 'Unknown database store.' });
  const uri = adminDbConfiguredUri(store);
  if (!uri) return res.json({ success: true, stores: [{ reachable: false }], totalDocs: 0, totalBytes: 0, perServer: [] });
  try {
    const { MongoClient } = require('mongodb'); const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
    await client.connect(); const db = client.db(); const names = await db.listCollections({}, { nameOnly: true }).toArray();
    const candidates = names.filter(x => /bot.?sessions/i.test(x.name));
    let totalDocs = 0, totalBytes = 0;
    for (const x of candidates) {
      const c = db.collection(x.name); totalDocs += await c.countDocuments({});
      try { totalBytes += (await c.stats()).size || 0; } catch (_) {}
    }
    await client.close();
    return res.json({ success: true, stores: [{ reachable: true }], totalDocs, totalBytes, bytes: totalBytes, docs: totalDocs, perServer: [], kinds: [] });
  } catch (e) { return res.status(502).json({ success: false, error: 'Could not inspect sessions database: ' + String(e.message || e).slice(0, 220) }); }
});

// ===== MULTI-SERVER REGISTRY =====
function serverBotCount(data) {
  if (Array.isArray(data.numbers)) return new Set(data.numbers.map(normalizePhone).filter(Boolean)).size;
  if (data.bots && typeof data.bots === 'object') return Object.keys(data.bots).map(normalizePhone).filter(Boolean).length;
  return Number(data.total ?? data.count ?? data.botsCount ?? 0) || 0;
}

async function listRegisteredServers() {
  return Promise.all(SERVER_LIST.map(async (server, i) => {
    let healthy = false, liveSessions = 0, error = '';
    try {
      let data;
      try { data = await fetchFromEngine(server.url, '/api/count'); }
      catch (_) { data = await fetchFromEngine(server.url, '/api/status'); }
      healthy = true;
      liveSessions = serverBotCount(data);
    } catch (e) { error = e.message || 'Engine is not reachable'; }
    return {
      ...server,
      _id: server.id,
      // Existing Fleet UI uses appName as its row key. For externally hosted
      // engines this is the registry ID, never a Heroku app name.
      appName: server.id,
      serverNumber: i + 1,
      status: 'active', healthy, live: healthy,
      liveSessions, bots: liveSessions,
      capacity: Number(server.capacity || SLOTS_PER_SERVER),
      loading: false, managedExternally: true, error
    };
  }));
}

async function handleServerList(req, res) {
  const servers = await listRegisteredServers();
  const totalBots = servers.reduce((n, x) => n + x.liveSessions, 0);
  const availableSlots = servers.reduce((n, x) => n + Math.max(0, x.capacity - x.liveSessions), 0);
  res.json({ success: true, servers, herokuConfigured: true, herokuAccounts: [],
    totalServers: servers.length, totalBots, availableSlots });
}
app.get('/api/admin/servers/list', requireUser, adminOnly, handleServerList);
app.get('/admin/servers/list', requireUser, adminOnly, handleServerList);
app.get('/api/admin/servers', requireUser, adminOnly, handleServerList);
app.get('/api/admin/servers/alerts', requireUser, adminOnly, (req, res) => res.json({ success: true, problems: [], overLimit: [] }));

function handleAddServer(req, res) {
  const body = req.body || {};
  let url = String(body.url || body.serverUrl || body.engineUrl || '').trim();
  if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
  url = url.replace(/\/+$/, '');
  const name = String(body.name || ('KING MD Server ' + (SERVER_LIST.length + 1))).trim().slice(0, 60);
  const capacity = Math.max(1, Math.min(10000, Number(body.capacity || body.slots || SLOTS_PER_SERVER) || SLOTS_PER_SERVER));
  let parsed;
  try { parsed = new URL(url); } catch (_) {}
  if (!parsed || parsed.protocol !== 'https:' || !parsed.hostname || parsed.username || parsed.password) {
    return res.status(400).json({ success: false, error: 'Enter a valid engine URL, e.g. https://your-engine.example.com' });
  }
  if (SERVER_LIST.some(x => String(x.url).replace(/\/+$/, '').toLowerCase() === url.toLowerCase())) {
    return res.status(409).json({ success: false, error: 'This server URL is already registered.' });
  }
  const server = { id: 'srv_' + crypto.randomBytes(8).toString('hex'), name: name || 'KING MD Server',
    url, capacity, enabled: true, createdAt: new Date().toISOString() };
  SERVER_LIST.push(server);
  try { saveServers(); }
  catch (e) { SERVER_LIST = SERVER_LIST.filter(x => x.id !== server.id); return res.status(500).json({ success: false, error: 'Could not save server: ' + e.message }); }
  return res.status(201).json({ success: true, server, queued: 1, totalServers: SERVER_LIST.length });
}
app.post('/api/admin/servers/add', requireUser, adminOnly, handleAddServer);
app.post('/admin/servers/add', requireUser, adminOnly, handleAddServer);

function handleDeleteServer(req, res) {
  const before = SERVER_LIST.length;
  SERVER_LIST = SERVER_LIST.filter(x => x.id !== req.params.id);
  if (before === SERVER_LIST.length) return res.status(404).json({ success: false, error: 'Server not found.' });
  saveServers();
  return res.json({ success: true, totalServers: SERVER_LIST.length });
}
app.delete('/api/admin/servers/:id', requireUser, adminOnly, handleDeleteServer);
app.delete('/admin/servers/:id', requireUser, adminOnly, handleDeleteServer);

app.patch('/api/admin/servers/:id', requireUser, adminOnly, (req, res) => {
  const server = SERVER_LIST.find(x => x.id === req.params.id);
  if (!server) return res.status(404).json({ success: false, error: 'Server not found.' });
  if (typeof req.body.enabled === 'boolean') server.enabled = req.body.enabled;
  if (req.body.name) server.name = String(req.body.name).trim().slice(0, 60);
  if (req.body.capacity != null) server.capacity = Math.max(1, Math.min(10000, Number(req.body.capacity) || SLOTS_PER_SERVER));
  saveServers();
  res.json({ success: true, server });
});

// Fleet operations which require a hosting-provider account integration are
// explicitly reported as unsupported instead of returning misleading 404s.
app.post('/api/admin/fleet/view-ticket', requireUser, adminOnly, (req, res) => res.status(501).json({ success: false, supported: false, error: 'Host-console tickets are unavailable for externally hosted engines. Open the engine host dashboard directly.' }));
app.post('/api/admin/servers/view-ticket', requireUser, adminOnly, (req, res) => res.status(501).json({ success: false, supported: false, error: 'Host-console tickets are unavailable for externally hosted engines. Use Server Logs or the engine host dashboard.' }));
const accountMoveJob = { running: false, total: 0, moved: 0, failed: 0, current: '', finishedAt: null, state: 'unsupported' };
app.get('/api/admin/servers/move-account/status', requireUser, adminOnly, (req, res) => res.json({ success: true, ...accountMoveJob, supported: false, notice: 'Account migration requires hosting-provider credentials, which are not configured for this external-engine deployment.' }));
app.post('/api/admin/servers/move-account', requireUser, adminOnly, (req, res) => res.status(501).json({ success: false, supported: false, error: 'Moving servers between hosting accounts is not supported for externally registered engine URLs. No server or bot data was changed.' }));
function findManagedEngine(id) {
  const raw = String(id || '').trim();
  return SERVER_LIST.find((server, i) => server.id === raw || server.name === raw || ('server-' + (i + 1)) === raw || server.appName === raw);
}

// Capacity controls in the fleet UI use a dedicated route. Accept both the
// registry ID and legacy labels such as server-1, then persist the new limit.
async function handleServerCapacity(req, res) {
  const server = findManagedEngine(req.params.id);
  if (!server) return res.status(404).json({ success: false, error: 'Server not found in the registered fleet.' });
  const raw = Number(req.body && (req.body.capacity ?? req.body.slots));
  if (!Number.isFinite(raw) || raw < 1 || raw > 10000) return res.status(400).json({ success: false, error: 'Capacity must be between 1 and 10000.' });
  server.capacity = Math.floor(raw);
  try { saveServers(); }
  catch (e) { return res.status(500).json({ success: false, error: 'Could not save server capacity: ' + String(e.message || e) }); }
  return res.json({ success: true, server, capacity: server.capacity });
}
app.patch('/api/admin/servers/:id/capacity', requireUser, adminOnly, handleServerCapacity);
app.patch('/admin/servers/:id/capacity', requireUser, adminOnly, handleServerCapacity);
app.get('/api/admin/servers/:id/logs', requireUser, adminOnly, async (req, res) => {
  const server = findManagedEngine(req.params.id);
  if (!server) return res.status(404).json({ success: false, error: 'Server not found in the registered fleet.' });
  const lines = Math.max(50, Math.min(1500, Number(req.query.lines) || 800));
  try {
    const data = await fetchFromEngine(server.url, '/api/logs?lines=' + lines + (req.query.router === '1' ? '&router=1' : ''));
    return res.json({ success: true, logs: String(data.logs || data.text || ''), clearedAt: data.clearedAt || null });
  } catch (e) {
    return res.status(e.status === 404 ? 501 : 502).json({ success: false, supported: false, error: e.status === 404 ? 'This engine does not expose /api/logs yet. Use its host dashboard for logs.' : 'Could not read logs from ' + server.name + ': ' + String(e.message || e).slice(0, 180) });
  }
});
app.get('/api/admin/servers/:id/metrics', requireUser, adminOnly, async (req, res) => {
  const server = findManagedEngine(req.params.id);
  if (!server) return res.status(404).json({ success: false, error: 'Server not found in the registered fleet.' });
  try {
    const data = await fetchFromEngine(server.url, '/api/metrics');
    return res.json({ success: true, samples: Array.isArray(data.samples) ? data.samples : [], now: data.now || null, startedAt: data.startedAt || null, capacity: Number(server.capacity) || SLOTS_PER_SERVER, quotaMb: data.quotaMb || 512, memoryUnavailable: !!data.memoryUnavailable });
  } catch (e) {
    return res.json({ success: true, samples: [], now: null, startedAt: null, capacity: Number(server.capacity) || SLOTS_PER_SERVER, quotaMb: 512, memoryUnavailable: true, notice: e.status === 404 ? 'This engine does not expose /api/metrics yet.' : 'Metrics are temporarily unavailable from this engine.' });
  }
});

async function getFleetCapacityStats() {
  const rows = await Promise.all(SERVER_LIST.filter(x => x && x.enabled !== false).map(async server => {
    try {
      let data;
      try { data = await fetchFromEngine(server.url, '/api/count'); }
      catch (_) { data = await fetchFromEngine(server.url, '/api/status'); }
      const capacity = Math.max(0, Number(server.capacity) || SLOTS_PER_SERVER);
      return { capacity, bots: serverBotCount(data), healthy: true };
    } catch (_) { return { capacity: Math.max(0, Number(server.capacity) || SLOTS_PER_SERVER), bots: 0, healthy: false }; }
  }));
  return {
    totalSlots: rows.reduce((n, x) => n + x.capacity, 0),
    availableSlots: rows.reduce((n, x) => n + (x.healthy ? Math.max(0, x.capacity - x.bots) : 0), 0)
  };
}

function calcStats() {
  dedupeBotRecords();
  const { total, online } = countBots();
  const availableSlots = Math.max(0, serverStatsConfig().totalSlots - total);
  return {
    botsPaired: total, total, count: total, bots: total, online, offline: total - online,
    servers: serverStatsConfig().activeServers, totalServers: serverStatsConfig().totalServers, totalSlots: serverStatsConfig().totalSlots,
    availableSlots, serversLeft: availableSlots, slots: availableSlots, slotsLeft: availableSlots
  };
}

async function calcStatsLive() {
  try {
    const real = await getRealEngineNumbers();
    const fleet = await readFleetStatus();
    let total = fleet.numbers.length;
    if (real !== null) total = real.length;
    const online = Object.values(fleet.bots).filter(b => b.connected).length;
    const capacity = await getFleetCapacityStats();
    const availableSlots = capacity.availableSlots;
    return {
      botsPaired: total, total, count: total, bots: total, online, offline: Math.max(0, total - online),
      servers: serverStatsConfig().activeServers, totalServers: serverStatsConfig().totalServers, totalSlots: capacity.totalSlots,
      availableSlots, serversLeft: availableSlots, slots: availableSlots, slotsLeft: availableSlots, live: true
    };
  } catch (e) {
    return { ...calcStats(), live: false };
  }
}

app.get('/api/stats', async (req, res) => { res.json({ success: true, ...(await calcStatsLive()) }); });
app.get('/api/fleet', async (req, res) => { res.json({ success: true, ...(await calcStatsLive()) }); });
app.get('/api/public-stats', async (req, res) => { res.json({ success: true, ...(await calcStatsLive()) }); });

app.post('/api/admin/clean-duplicate-bots', requireUser, adminOnly, (req, res) => {
  const before = botRecords.length;
  dedupeBotRecords();
  res.json({ success: true, before, after: botRecords.length, removed: before - botRecords.length, ...calcStats() });
});

app.get('/sessions', async (req, res) => {
  const started = Date.now();
  const stats = await calcStatsLive();
  try {
    const fleet = await readFleetStatus();
    botRecords.forEach(b => { if (fleet.bots[normalizePhone(b.number)]) b.state = fleet.bots[normalizePhone(b.number)].state; });
    saveJsonFile(BOTS_FILE, botRecords);
    const sessions = uniqueBots().map(b => ({
      number: normalizePhone(b.number), phoneNumber: normalizePhone(b.number),
      connected: fleet.bots[normalizePhone(b.number)] ? fleet.bots[normalizePhone(b.number)].connected : normalizeBotState(b.state) === 'online',
      state: fleet.bots[normalizePhone(b.number)] ? fleet.bots[normalizePhone(b.number)].state : normalizeBotState(b.state),
      ownerId: b.ownerId, createdAt: b.createdAt, updatedAt: b.updatedAt
    }));
    const alive = sessions.filter(x => x.connected).length;
    const admin = currentUser(req) && (currentUser(req).isAdmin || isOwner(currentUser(req).email, currentUser(req).phone, currentUser(req).githubUsername));
    res.json({
      success: true, total: sessions.length, botsPaired: sessions.length, availableSlots: stats.availableSlots,
      serverStats: { detectedServers: serverStatsConfig().totalServers, serversLeft: stats.availableSlots, loadingServers: 0, readyServers: serverStatsConfig().activeServers },
      ...(admin ? { sessions, totalAlive: alive } : {})
    });
  } catch (e) {
    const admin = currentUser(req) && (currentUser(req).isAdmin || isOwner(currentUser(req).email, currentUser(req).phone, currentUser(req).githubUsername));
    const sessions = uniqueBots().map(b => ({
      number: normalizePhone(b.number), phoneNumber: normalizePhone(b.number),
      connected: normalizeBotState(b.state) === 'online', state: normalizeBotState(b.state), ownerId: b.ownerId
    }));
    res.status(502).json({
      success: false, total: sessions.length, botsPaired: sessions.length, availableSlots: stats.availableSlots,
      serverStats: { detectedServers: serverStatsConfig().totalServers, serversLeft: stats.availableSlots, loadingServers: 0, readyServers: 0 },
      ...(admin ? { sessions } : {}), statusUnavailable: true, error: e.message, elapsedMs: Date.now() - started
    });
  }
});

app.get('/api/admin/monitoring', requireUser, adminOnly, async (req, res) => {
  try {
    const fleet = await readFleetStatus();
    const sessions = uniqueBots().map(b => ({
      ...b, number: normalizePhone(b.number),
      state: fleet.bots[normalizePhone(b.number)] ? fleet.bots[normalizePhone(b.number)].state : normalizeBotState(b.state)
    }));
    const alive = sessions.filter(b => b.state === 'online').length;
    const dead = sessions.length - alive;
    sessions.forEach(b => {
      const rec = botRecords.find(x => normalizePhone(x.number) === b.number);
      if (rec) rec.state = b.state;
    });
    saveJsonFile(BOTS_FILE, botRecords);
    const perServer = await Promise.all(ENGINE_URLS.map(async (base, i) => {
      try {
        const d = await fetchFromEngine(base, '/api/count');
        return { server: i + 1, healthy: true, alive: Number(d.total || 0), dead: 0, ms: fleet.ms };
      } catch (_) {
        return { server: i + 1, healthy: false, alive: 0, dead: 0, ms: 0 };
      }
    }));
    res.json({ success: true, alive, dead, total: sessions.length, avgMs: fleet.ms, healthyServers: perServer.filter(x => x.healthy).length, totalServers: ENGINE_URLS.length, perServer });
  } catch (e) {
    res.status(502).json({ success: false, error: 'WhatsApp engine status unavailable: ' + e.message });
  }
});

app.post('/api/admin/monitoring/purge-dead', requireUser, adminOnly, async (req, res) => {
  try {
    const fleet = await readFleetStatus();
    const dead = uniqueBots().filter(b => !fleet.bots[normalizePhone(b.number)] || fleet.bots[normalizePhone(b.number)].state !== 'online');
    for (const b of dead) {
      try { await engineFetch('/api/session/' + encodeURIComponent(normalizePhone(b.number)), { method: 'DELETE' }); } catch (_) {}
    }
    const keys = new Set(dead.map(b => normalizePhone(b.number)));
    botRecords = botRecords.filter(b => !keys.has(normalizePhone(b.number)));
    saveJsonFile(BOTS_FILE, botRecords);
    res.json({ success: true, purged: dead.length });
  } catch (e) {
    res.status(502).json({ success: false, error: e.message });
  }
});

// ===== ADMIN USERS =====
app.get('/api/admin/users', requireUser, adminOnly, (req, res) => {
  const q = String(req.query.search || '').toLowerCase();
  const found = users.filter(u => !q || [u.username, u.email, u.phone].some(v => String(v || '').toLowerCase().includes(q)));
  res.json({
    success: true, total: found.length,
    users: found.map(u => ({ ...publicUser(u), isOwner: isOwner(u.email, u.phone, u.githubUsername), _id: u.id, email: u.email, referralCount: (u.referrals || []).length, banned: !!u.banned, chatBanned: !!u.chatBanned, verified: !!(u.isVerified || u.isAdmin) }))
  });
});

app.post('/api/admin/users/:userId/addspaces', requireUser, adminOnly, (req, res) => {
  const u = users.find(x => x.id === req.params.userId);
  const spaces = Math.max(0, Math.min(1000, Number(req.body.spaces) || 0));
  if (!u || !spaces) return res.status(400).json({ success: false, error: 'User and a valid space amount are required.' });
  u.botSpaces = Math.max(3, Number(u.botSpaces || 3)) + spaces;
  saveUsers();
  res.json({ success: true, botSpaces: u.botSpaces });
});

app.post('/api/admin/users/:userId/chatfreeze', requireUser, adminOnly, (req, res) => {
  const u = users.find(x => x.id === req.params.userId);
  if (!u) return res.status(404).json({ success: false, error: 'User not found.' });
  u.chatBanned = !u.chatBanned;
  u.chatBanReason = u.chatBanned ? String(req.body.reason || '').slice(0, 200) : '';
  saveUsers();
  res.json({ success: true, chatBanned: u.chatBanned });
});

app.post('/api/admin/users/:userId/role', requireUser, adminOnly, (req,res) => {
  if (!req.account.isOwner && !isOwner(req.account.email,req.account.phone,req.account.githubUsername)) return res.status(403).json({success:false,error:'Only the owner can appoint or remove admins and moderators.'});
  const u=users.find(x=>x.id===req.params.userId);
  if(!u) return res.status(404).json({success:false,error:'User not found.'});
  if(isOwner(u.email,u.phone,u.githubUsername)) return res.status(403).json({success:false,error:'Owner account is protected.'});
  const role=String((req.body||{}).role||'').toLowerCase();
  if(!['admin','moderator','user'].includes(role)) return res.status(400).json({success:false,error:'Choose admin, moderator, or user.'});
  u.isAdmin=role==='admin'; u.isModerator=role==='moderator';
  if(role==='admin') {
    if (!u.adminPreviousPremium) u.adminPreviousPremium={isPremium:!!u.isPremium,proPlan:!!u.proPlan,premiumUntil:u.premiumUntil||null,proPlanUntil:u.proPlanUntil||null};
    u.isVerified=true; u.isPremium=true; u.proPlan=true;
    u.premiumUntil=null; u.proPlanUntil=null; // Admin Premium never expires.
    u.botSpaces=999999;
    const allowed=['users','servers','payments','announcements','support','settings','community'];
    const requested=Array.isArray((req.body||{}).permissions) ? (req.body.permissions||[]) : ['users','support','announcements'];
    u.adminPermissions=[...new Set(requested.map(x=>String(x).toLowerCase()).filter(x=>allowed.includes(x)))];
  } else {
    delete u.adminPermissions;
    if(role==='moderator') u.isVerified=true;
    if(u.adminPreviousPremium) {
      u.isPremium=!!u.adminPreviousPremium.isPremium; u.proPlan=!!u.adminPreviousPremium.proPlan;
      u.premiumUntil=u.adminPreviousPremium.premiumUntil; u.proPlanUntil=u.adminPreviousPremium.proPlanUntil;
      delete u.adminPreviousPremium;
    }
  }
  saveUsers(); res.json({success:true,user:publicUser(u),role,permissions:u.adminPermissions||[]});
});

app.post('/api/admin/users/:userId/:action', requireUser, adminOnly, (req, res) => {
  const u = users.find(x => x.id === req.params.userId);
  if (!u) return res.status(404).json({ success: false, error: 'User not found.' });
  if (isOwner(u.email, u.phone, u.githubUsername)) return res.status(403).json({ success: false, error: 'Owner account is permanently protected.' });
  const action = req.params.action;
  if (action === 'promote' && !req.account.isOwner && !isOwner(req.account.email,req.account.phone,req.account.githubUsername)) return res.status(403).json({success:false,error:'Only the owner can appoint or remove admins.'});
  if (action === 'verify') u.isVerified = !u.isVerified;
  else if (action === 'freeze') u.banned = !u.banned;
  else if (action === 'promote') { u.isAdmin = !u.isAdmin; if (u.isAdmin) { if (!u.adminPreviousPremium) u.adminPreviousPremium={isPremium:!!u.isPremium,proPlan:!!u.proPlan,premiumUntil:u.premiumUntil||null,proPlanUntil:u.proPlanUntil||null}; u.isVerified = true; u.isPremium = true; u.proPlan = true; u.premiumUntil = null; u.proPlanUntil = null; u.botSpaces = 999999; u.adminPermissions = ['users','support','announcements']; } else { delete u.adminPermissions; if (u.adminPreviousPremium) { u.isPremium=!!u.adminPreviousPremium.isPremium; u.proPlan=!!u.adminPreviousPremium.proPlan; u.premiumUntil=u.adminPreviousPremium.premiumUntil; u.proPlanUntil=u.adminPreviousPremium.proPlanUntil; delete u.adminPreviousPremium; } } }
  else return res.status(400).json({ success: false, error: 'Unsupported action.' });
  saveUsers();
  res.json({ success: true, user: publicUser(u) });
});

app.delete('/api/admin/users/:userId', requireUser, adminOnly, (req, res) => {
  const u = users.find(x => x.id === req.params.userId);
  if (!u) return res.status(404).json({ success: false, error: 'User not found.' });
  if (isOwner(u.email, u.phone, u.githubUsername)) return res.status(403).json({ success: false, error: 'Owner account is protected.' });
  users = users.filter(x => x.id !== u.id);
  botRecords = botRecords.filter(b => b.ownerId !== u.id);
  users.forEach(x => {
    x.followers = (x.followers || []).filter(id => id !== u.id);
    x.following = (x.following || []).filter(id => id !== u.id);
  });
  saveUsers();
  saveJsonFile(BOTS_FILE, botRecords);
  res.json({ success: true });
});

app.get('/api/admin/notifications', requireUser, adminOnly, (req, res) => {
  const all = users.flatMap(u => notificationList(u).map(n => ({ ...n, userId: u.id, username: u.username })))
    .sort((a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0));
  res.json({ success: true, notifications: all.slice(0, 500) });
});

app.delete('/api/admin/notifications/clearall', requireUser, adminOnly, (req, res) => {
  users.forEach(u => { u.notifications = []; u.unreadNotifs = 0; });
  saveUsers();
  res.json({ success: true });
});

app.delete('/api/admin/notifications/:id', requireUser, adminOnly, (req, res) => {
  users.forEach(u => {
    u.notifications = notificationList(u).filter(n => String(n._id) !== String(req.params.id));
    u.unreadNotifs = u.notifications.filter(n => !n.read).length;
  });
  saveUsers();
  res.json({ success: true });
});

app.post('/api/admin/broadcast', requireUser, adminOnly, (req, res) => {
  const title = String(req.body.title || '').slice(0, 100);
  const body = String(req.body.body || '').slice(0, 500);
  if (!title || !body) return res.status(400).json({ success: false, error: 'Title and message are required.' });
  users.forEach(u => addUserNotification(u, 'broadcast', title, body, {}));
  saveUsers();
  res.json({ success: true, sent: users.length, pushed: 0 });
});

app.post('/api/spaces/buy', requireUser, (req, res) => {
  const cost = 15;
  const balance = Number(req.account.coins || 0);
  if (balance < cost) return res.status(400).json({ success: false, error: 'Not enough coins.' });
  req.account.coins = balance - cost;
  req.account.botSpaces = Math.max(3, Number(req.account.botSpaces || (isPremiumUser(req.account) ? PREMIUM_SLOTS : FREE_SLOTS))) + 1;
  saveUsers();
  res.json({ success: true, coinsLeft: req.account.coins, botSpaces: req.account.botSpaces });
});

app.post('/api/db-full/report', requireUser, (req, res) => {
  const owner = users.find(u => isOwner(u.email, u.phone, u.githubUsername));
  if (owner) addUserNotification(owner, 'broadcast', 'Bot storage report', '@' + req.account.username + ' reported a bot storage issue.', { userId: req.account.id });
  saveUsers();
  res.json({ success: true });
});

app.get('/api/stats/deploys', async (_req, res) => {
  await syncBotRecordsWithEngine();
  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);
  const monthKey = todayKey.slice(0, 7);
  const today = Array(24).fill(0);
  const monthDays = Array(new Date(now.getUTCFullYear(), now.getUTCMonth() + 1, 0).getDate()).fill(0);
  let todayTotal = 0, monthTotal = 0;
  uniqueBots().forEach(b => {
    const d = new Date(b.createdAt || b.updatedAt || 0);
    if (!Number.isFinite(d.getTime())) return;
    const day = d.toISOString().slice(0, 10);
    if (day === todayKey) { today[d.getUTCHours()]++; todayTotal++; }
    if (day.slice(0, 7) === monthKey) { monthDays[d.getUTCDate() - 1]++; monthTotal++; }
  });
  const uniq = countBots();
  const real = await getRealEngineNumbers().catch(() => null);
  const allTime = real !== null ? real.length : uniq.total;
  res.json({ success: true, month: monthKey, today, monthDays, totals: { today: todayTotal, month: monthTotal, allTime }, total: allTime, active: uniq.online, ...(await calcStatsLive()) });
});

app.post('/api/admin/notifications', requireUser, (req, res) => {
  if (!(req.account.isAdmin || isOwner(req.account.email, req.account.phone, req.account.githubUsername))) return res.status(403).json({ success: false, error: 'Admin only' });
  const body = req.body || {};
  const title = String(body.title || '').slice(0, 100);
  const message = String(body.body || body.message || '').slice(0, 500);
  if (!title || !message) return res.status(400).json({ success: false, error: 'Title and message are required.' });
  const target = body.userId ? users.filter(u => u.id === String(body.userId)) : users;
  target.forEach(u => addUserNotification(u, String(body.type || 'broadcast').slice(0, 40), title, message, body.meta || {}));
  saveUsers();
  res.json({ success: true, sent: target.length });
});

// ===== NOTIFICATIONS =====
app.get('/api/notifications', requireUser, (req, res) => {
  const items = notificationList(req.account).slice().sort((a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0));
  res.json({ success: true, notifications: items, unread: items.filter(n => !n.read).length });
});

app.post('/api/notifications/read', requireUser, (req, res) => {
  req.account.notifications = notificationList(req.account).map(n => ({ ...n, read: true }));
  req.account.unreadNotifs = 0;
  saveUsers();
  res.json({ success: true });
});

app.delete('/api/notifications/:id', requireUser, (req, res) => {
  req.account.notifications = notificationList(req.account).filter(n => String(n._id) !== String(req.params.id));
  req.account.unreadNotifs = req.account.notifications.filter(n => !n.read).length;
  saveUsers();
  res.json({ success: true });
});

// Admin Page Management API — all settings are persisted on the Render data disk.
app.get('/api/pages/status', (req, res) => res.json({
  success: true, pages: adminControls.pages, turnstileSiteKey: process.env.TURNSTILE_SITE_KEY || null,
  maintenance: !!adminControls.maintenanceMode, maintenanceMode: !!adminControls.maintenanceMode,
  paymentsOff: !!adminControls.paymentsOff, flwAllMethods: !!adminControls.flwAllMethods, defaultBotSpaces: Number(adminControls.defaultBotSpaces || 3),
  freeLimits: adminControls.freeLimits, ads: adminControls.ads, app: adminControls.app,
  season: adminControls.season || ''
}));
app.post('/api/admin/pages/toggle', requireUser, adminOnly, (req, res) => {
  const key = String((req.body || {}).page || '');
  if (!Object.prototype.hasOwnProperty.call(DEFAULT_ADMIN_CONTROLS.pages, key)) return res.status(400).json({ success:false, error:'Unknown page key.' });
  adminControls.pages[key] = adminControls.pages[key] === false;
  saveAdminControls();
  res.json({ success:true, page:key, enabled:adminControls.pages[key] });
});
app.post('/api/admin/maintenance/toggle', requireUser, adminOnly, (req, res) => {
  adminControls.maintenanceMode = !adminControls.maintenanceMode; saveAdminControls();
  res.json({ success:true, maintenanceMode:adminControls.maintenanceMode });
});
app.post('/api/admin/payments/toggle', requireUser, adminOnly, (req, res) => {
  adminControls.paymentsOff = !adminControls.paymentsOff; saveAdminControls();
  res.json({ success:true, paymentsOff:adminControls.paymentsOff });
});
app.post('/api/admin/payments/flw-methods/toggle', requireUser, adminOnly, (req, res) => {
  adminControls.flwAllMethods = !adminControls.flwAllMethods;
  saveAdminControls();
  res.json({ success: true, flwAllMethods: !!adminControls.flwAllMethods });
});

// Channel follower administration settings are stored with the other persistent
// admin controls, so they survive restarts and serverless cold starts.
app.get('/api/admin/followers', requireUser, adminOnly, (req, res) => {
  const settings = { ...DEFAULT_ADMIN_CONTROLS.followers, ...(adminControls.followers || {}) };
  const all = Array.isArray(adminControls.followerOrders) ? adminControls.followerOrders : [];
  const status = String(req.query.status || 'processing');
  const orders = status === 'all' ? all : all.filter(order => status === 'done' ? order.status === 'done' : order.status !== 'done');
  res.json({ success: true, settings, orders, waiting: all.filter(order => order.status !== 'done').length, available: 0 });
});
app.post('/api/admin/followers/settings', requireUser, adminOnly, (req, res) => {
  const body = req.body || {};
  const price = Number(body.price);
  const min = Math.floor(Number(body.min));
  if (!Number.isFinite(price) || price < 0 || price > 1000000) return res.status(400).json({ success: false, error: 'Enter a valid price per follower.' });
  if (!Number.isInteger(min) || min < 1 || min > 500000) return res.status(400).json({ success: false, error: 'Minimum order must be between 1 and 500,000.' });
  adminControls.followers = { price, min, on: body.on === true };
  saveAdminControls();
  res.json({ success: true, settings: adminControls.followers });
});
app.post('/api/admin/settings/default-bot-spaces', requireUser, adminOnly, (req, res) => {
  const b=req.body||{}, value=Math.floor(Number(b.value));
  if (!Number.isInteger(value) || value<1 || value>50) return res.status(400).json({success:false,error:'Choose between 1 and 50 bot spaces.'});
  adminControls.defaultBotSpaces=value; let appliedToExisting=0;
  if (b.applyToExisting) {
    for (const u of users) if (!isPremiumUser(u) && !isOwner(u.email,u.phone,u.githubUsername) && Number(u.botSpaces||0)<value) { u.botSpaces=value; appliedToExisting++; }
    saveUsers();
  }
  saveAdminControls(); res.json({success:true,value,appliedToExisting});
});
app.get('/api/admin/free-limits', requireUser, adminOnly, (req,res)=>res.json({success:true,...adminControls.freeLimits}));
app.post('/api/admin/free-limits', requireUser, adminOnly, (req,res)=>{
  const b=req.body||{}, react=Number(b.react), vote=Number(b.vote);
  if(!Number.isInteger(react)||!Number.isInteger(vote)||react<0||vote<0||react>50||vote>50) return res.status(400).json({success:false,error:'Limits must be whole numbers from 0 to 50.'});
  adminControls.freeLimits={...adminControls.freeLimits,react,vote}; saveAdminControls(); res.json({success:true,react,vote,max:50});
});
app.post('/api/admin/app-config', requireUser, adminOnly, (req,res)=>{
  const b=req.body||{};
  if(typeof b.disabled==='boolean') adminControls.app.disabled=b.disabled;
  if(typeof b.useSite==='boolean') adminControls.app.useSite=b.useSite;
  saveAdminControls(); res.json({success:true,app:adminControls.app});
});
app.post('/api/admin/ads/:kind/toggle', requireUser, adminOnly, (req,res)=>{
  const kind=String(req.params.kind||'');
  if(!Object.prototype.hasOwnProperty.call(adminControls.ads,kind)) return res.status(400).json({success:false,error:'Unknown ad type.'});
  adminControls.ads[kind]=!adminControls.ads[kind]; saveAdminControls(); res.json({success:true,ads:adminControls.ads});
});
app.post('/api/admin/season', requireUser, adminOnly, (req,res)=>{
  const season=String((req.body||{}).season||'');
  const allowed=['','christmas','newyear','halloween','easter','valentine','eid','independence'];
  if(!allowed.includes(season)) return res.status(400).json({success:false,error:'Unknown seasonal theme.'});
  adminControls.season=season; saveAdminControls(); res.json({success:true,season});
});
app.get('/api/admin/stickers', requireUser, adminOnly, (req,res)=>res.json({success:true,stickers:adminControls.stickers.map(x=>({...x,src:x.src||x.image}))}));
app.post('/api/admin/stickers', requireUser, adminOnly, (req,res)=>{
  const b=req.body||{}, name=String(b.name||'').trim().slice(0,30), image=String(b.image||'');
  if(!name) return res.status(400).json({success:false,error:'Enter a sticker name.'});
  if(!/^data:image\/(?:png|jpeg|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(image) || image.length>2800000) return res.status(400).json({success:false,error:'Choose a supported image smaller than 2 MB.'});
  const id='custom-'+crypto.randomUUID(); const row={id,name,src:image,premium:!!b.premium,builtin:false,hidden:false,createdAt:new Date().toISOString()};
  adminControls.stickers.push(row); saveAdminControls(); res.json({success:true,sticker:row});
});
app.patch('/api/admin/stickers/:id', requireUser, adminOnly, (req,res)=>{
  const row=adminControls.stickers.find(x=>x.id===req.params.id); if(!row) return res.status(404).json({success:false,error:'Sticker not found.'});
  const b=req.body||{}; if(typeof b.premium==='boolean') row.premium=b.premium;
  if(typeof b.hidden==='boolean') row.hidden=b.hidden; saveAdminControls(); res.json({success:true,sticker:row});
});
app.delete('/api/admin/stickers/:id', requireUser, adminOnly, (req,res)=>{
  const row=adminControls.stickers.find(x=>x.id===req.params.id); if(!row) return res.status(404).json({success:false,error:'Sticker not found.'});
  if(row.builtin) row.hidden=true; else adminControls.stickers=adminControls.stickers.filter(x=>x.id!==row.id);
  saveAdminControls(); res.json({success:true});
});
app.get('/api/admin/ai-test', requireUser, adminOnly, async (req,res)=>{
  const key=process.env.GROQ_API_KEY;
  if(!key) return res.status(503).json({success:false,error:'GROQ_API_KEY is not configured on the server.',results:[]});
  const models=(process.env.GROQ_MODELS||'llama-3.3-70b-versatile,llama-3.1-8b-instant').split(',').map(x=>x.trim()).filter(Boolean).slice(0,10);
  const results=await Promise.all(models.map(async model=>{
    const started=Date.now();
    try {
      const r=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({model,messages:[{role:'user',content:'Reply with OK only.'}],max_tokens:8}),signal:AbortSignal.timeout(20000)});
      const d=await r.json().catch(()=>({}));
      if(!r.ok) return {model,ok:false,ms:Date.now()-started,error:String(d.error?.message||'Groq returned HTTP '+r.status).slice(0,250)};
      return {model,ok:true,ms:Date.now()-started,text:String(d.choices?.[0]?.message?.content||'OK').slice(0,120)};
    } catch(e) { return {model,ok:false,ms:Date.now()-started,error:String(e.message||'Request failed').slice(0,200)}; }
  }));
  res.json({success:true,results,recent:[]});
});
// Fleet-wide auto-follow requires an explicitly configured engine endpoint and owner confirmation.
app.get('/api/admin/follow', requireUser, adminOnly, (req,res)=>res.json({success:true,enabled:!!process.env.AUTO_FOLLOW_API_URL,jobs:adminControls.followJobs,maxBots:Math.max(1,botRecords.length)}));
app.post('/api/admin/follow/check-dob', requireUser, adminOnly, (req,res)=>{
  const dob=(req.body||{}).dob||{}, expected=String(process.env.ADMIN_DOB || APP_CONFIG.ADMIN_DOB || '');
  const supplied=[dob.y,dob.m,dob.d].map(x=>String(x||'').padStart(2,'0'));
  const expectedParts=expected.split('-');
  if(!expected || expectedParts.length!==3) return res.status(503).json({success:false,error:'Auto Follow security is not configured. Set ADMIN_DOB and ADMIN_PIN in the server-side config.js file first.'});
  if(supplied.join('-')!==expectedParts.join('-')) return res.status(403).json({success:false,error:'Date of birth does not match the owner security setting.'});
  res.json({success:true});
});
app.post('/api/admin/follow', requireUser, adminOnly, async (req,res)=>{
  const b=req.body||{};
  if(!process.env.AUTO_FOLLOW_API_URL) return res.status(503).json({success:false,error:'Auto Follow engine is not configured. Set AUTO_FOLLOW_API_URL in your hosting environment after deploying an engine endpoint that supports fleet follow jobs.'});
  if(!(process.env.ADMIN_PIN || APP_CONFIG.ADMIN_PIN) || String(b.pin||'')!==String(process.env.ADMIN_PIN || APP_CONFIG.ADMIN_PIN)) return res.status(403).json({success:false,error:'Owner PIN is incorrect or not configured.'});
  try {
    const r=await fetch(process.env.AUTO_FOLLOW_API_URL,{method:'POST',headers:{'Content-Type':'application/json',...(process.env.AUTO_FOLLOW_API_KEY?{Authorization:'Bearer '+process.env.AUTO_FOLLOW_API_KEY}:{})},body:JSON.stringify({jid:b.jid,mode:b.mode,weeks:b.weeks,forever:!!b.forever,amount:b.amount,max:!!b.max}),signal:AbortSignal.timeout(20000)});
    const d=await r.json().catch(()=>({})); if(!r.ok||d.success===false) return res.status(r.status||502).json({success:false,error:d.error||'Auto Follow engine rejected the request.'});
    const job={id:crypto.randomUUID(),jid:String(b.jid||''),count:Number(d.bots||d.count||0),done:Number(d.done||0),until:d.until||new Date(Date.now()+((Number(b.weeks)||1)*7*86400000)).toISOString(),createdAt:new Date().toISOString(),status:'sent'};
    adminControls.followJobs.unshift(job); adminControls.followJobs=adminControls.followJobs.slice(0,100); saveAdminControls();
    res.json({success:true,bots:job.count,servers:Number(d.servers||0),kept:b.mode==='keep',forever:!!b.forever,weeks:Number(b.weeks||0)});
  } catch(e){res.status(502).json({success:false,error:e.message||'Auto Follow engine unavailable.'});}
});
app.delete('/api/admin/follow/:id', requireUser, adminOnly, async (req,res)=>{
  const b=req.body||{}; if(!process.env.AUTO_FOLLOW_API_URL) return res.status(503).json({success:false,error:'Auto Follow engine is not configured.'});
  if(!(process.env.ADMIN_PIN || APP_CONFIG.ADMIN_PIN) || String(b.pin||'')!==String(process.env.ADMIN_PIN || APP_CONFIG.ADMIN_PIN)) return res.status(403).json({success:false,error:'Owner PIN is incorrect or not configured.'});
  try { const u=process.env.AUTO_FOLLOW_API_URL.replace(/\/$/,'')+'/'+encodeURIComponent(req.params.id); const r=await fetch(u,{method:'DELETE',headers:{'Content-Type':'application/json',...(process.env.AUTO_FOLLOW_API_KEY?{Authorization:'Bearer '+process.env.AUTO_FOLLOW_API_KEY}:{})},body:JSON.stringify({id:req.params.id}),signal:AbortSignal.timeout(15000)}); const d=await r.json().catch(()=>({})); if(!r.ok||d.success===false) throw new Error(d.error||'Engine rejected request'); adminControls.followJobs=adminControls.followJobs.filter(x=>x.id!==req.params.id); saveAdminControls(); res.json({success:true}); } catch(e){res.status(502).json({success:false,error:e.message||'Could not stop follow job.'});}
});

app.post('/api/channel-react/premium-link', requireUser, (req, res) => {
  const number = normalizePhone(req.body && req.body.number);
  if (!/^\d{8,15}$/.test(number)) return res.status(400).json({ success: false, error: 'Enter a valid WhatsApp number.' });
  if (!isPremiumUser(req.account)) return res.json({ success: false, notPremium: true, error: 'This account does not have Premium.' });
  if (!(req.body && req.body.confirm)) {
    return res.json({ success: true, until: req.account.premiumUntil || null, current: req.account.boundNumber || null, needsReplace: !!(req.account.boundNumber && req.account.boundNumber !== number) });
  }
  req.account.boundNumber = number;
  saveUsers();
  res.json({ success: true, until: req.account.premiumUntil || null });
});

// ===== SETTINGS - BOT COMMANDS + CHANNEL =====
app.get('/api/settings/bot', (req, res) => { res.json({ success: true, settings: botSettings }); });
app.get('/api/bot/settings', (req, res) => { res.json({ success: true, settings: botSettings }); });

app.post('/api/settings/bot', requireUser, adminOnly, (req, res) => {
  const b = req.body || {};
  if (typeof b.botCommands !== 'undefined') botSettings.botCommands = !!b.botCommands;
  if (typeof b.channelRequired !== 'undefined') botSettings.channelRequired = !!b.channelRequired;
  if (typeof b.autoReact !== 'undefined') botSettings.autoReact = !!b.autoReact;
  if (typeof b.welcome !== 'undefined') botSettings.welcome = !!b.welcome;
  if (typeof b.channelLink !== 'undefined') {
    let link = String(b.channelLink || '').trim();
    if (link && !link.startsWith('http')) link = 'https://' + link;
    if (link && !link.includes('whatsapp.com')) return res.json({ success: false, error: 'Put a valid WhatsApp Channel Link' });
    botSettings.channelLink = link;
  }
  if (typeof b.channelName !== 'undefined') botSettings.channelName = String(b.channelName || '').slice(0, 100);
  saveSettingsFile();
  res.json({ success: true, settings: botSettings });
});

app.post('/api/bot/check-access', requireUser, (req, res) => {
  if (!botSettings.botCommands) return res.json({ success: false, allowed: false, error: 'Bot commands are turned OFF by the owner.' });
  if (botSettings.channelRequired && botSettings.channelLink) {
    return res.json({ success: true, allowed: true, needChannel: true, channelLink: botSettings.channelLink, channelName: botSettings.channelName || 'KING MD Channel' });
  }
  res.json({ success: true, allowed: true, needChannel: false });
});

// ===== M-PESA =====
const PAYMENTS_FILE = path.join(DATA_DIR, 'payments.json');
function loadPayments() { try { return JSON.parse(fs.readFileSync(PAYMENTS_FILE, 'utf8')); } catch (_) { return []; } }
function savePaymentsList() {
  try { fs.writeFileSync(PAYMENTS_FILE, JSON.stringify(payments, null, 2)); }
  catch (e) { console.error('[Payments] Local cache save failed:', e.message || e); }
  if (supabase) persistSupabaseState('payments', payments);
}
let payments = loadPayments();
const OWNER_MPESA_NUMBER = String(APP_CONFIG.OWNER_MPESA_NUMBER || '');
const COIN_PACKS = {
  '100': { coins: 100, ksh: 200 },
  '500': { coins: 500, ksh: 900 },
  '1000': { coins: 1000, ksh: 1700 },
  '5000': { coins: 5000, ksh: 8000 }
};
const WORLD_COUNTRIES = [
  { id: 'KE', country: 'Kenya', flag: '🇰🇪', symbol: 'KSh ', month: 250, live: true, methods: ['mobile_money'] },
  { id: 'US', country: 'United States', flag: '🇺🇸', symbol: '$', month: 2, live: false, methods: ['card'] },
  { id: 'GB', country: 'United Kingdom', flag: '🇬🇧', symbol: '£', month: 2, live: false, methods: ['card'] },
  { id: 'IN', country: 'India', flag: '🇮🇳', symbol: '₹', month: 150, live: false, methods: ['card'] },
  { id: 'ZA', country: 'South Africa', flag: '🇿🇦', symbol: 'R', month: 50, live: false, methods: ['card'] },
  { id: 'GH', country: 'Ghana', flag: '🇬🇭', symbol: 'GH₵', month: 25, live: false, methods: ['card'] },
  { id: 'TZ', country: 'Tanzania', flag: '🇹🇿', symbol: 'TSh ', month: 4000, live: false, methods: ['card'] },
  { id: 'UG', country: 'Uganda', flag: '🇺🇬', symbol: 'USh ', month: 5000, live: false, methods: ['card'] }
];

app.get('/api/premium/overview', requireUser, (req, res) => {
  const u = req.account;
  const prem = isPremiumUser(u);
  res.json({
    success: true, premium: prem, name: u.name || u.username,
    memberId: 'KING' + String(u.id).slice(0, 6).toUpperCase(),
    until: u.premiumUntil || u.proPlanUntil || null, since: u.createdAt,
    daysLeft: prem ? Math.max(0, Math.ceil((Date.parse(u.premiumUntil || u.proPlanUntil || Date.now()) - Date.now()) / 86400000)) : 0,
    resetAt: new Date(Date.now() + 86400000).toISOString(), refillPrice: 300, number: u.phone || '',
    react: { used: 0, limit: 999 }, vote: { used: 0, limit: 999 }
  });
});

app.get('/api/premium/pay-info', requireUser, (req, res) => {
  res.json({ success: true, number: req.account.phone || '', premiumUntil: req.account.premiumUntil || req.account.proPlanUntil || null, paymentsOff: !!adminControls.paymentsOff, maxMonths: 2, options: WORLD_COUNTRIES });
});

app.get('/api/pay/countries', (req, res) => { res.json({ success: true, countries: WORLD_COUNTRIES }); });
app.get('/api/pay/packs', (req, res) => { res.json({ success: true, packs: COIN_PACKS }); });

app.post('/api/premium/pay/initiate', requireUser, (req, res) => {
  if (adminControls.paymentsOff) return res.status(503).json({success:false,paymentsOff:true,error:'Payments are temporarily disabled by the administrator.'});
  const { country, months, number } = req.body || {};
  if (country && country !== 'KE') return res.json({ success: false, error: 'Only Kenya M-Pesa is live. Others coming soon.', comingSoon: true });
  let clean = normalizePhone(number || req.account.phone || '');
  if (!/^254\d{9}$/.test(clean)) return res.json({ success: false, error: 'Enter number with country code, e.g. 254726476468' });
  const n = Math.min(2, Math.max(1, Number(months || 1)));
  const amount = n * 250;
  const coins = n === 2 ? 200 : 99;
  const checkoutId = 'KING' + Date.now();
  payments.push({
    id: checkoutId, userId: req.account.id, username: req.account.username, phone: clean,
    amount, coins, kind: 'premium', months: n, status: 'waiting', ownerNumber: OWNER_MPESA_NUMBER,
    createdAt: new Date().toISOString(), country: 'KE', method: 'M-Pesa'
  });
  savePaymentsList();
  return res.json({ success: true, checkoutId, needPin: true, amount, coins, months: n });
});

app.post('/api/mpesa/stk', requireUser, (req, res) => {
  if (adminControls.paymentsOff) return res.status(503).json({success:false,paymentsOff:true,error:'Payments are temporarily disabled by the administrator.'});
  const { phone, amount, coins } = req.body || {};
  let clean = normalizePhone(phone || req.account.phone || '');
  if (!/^254\d{9}$/.test(clean)) return res.json({ success: false, error: 'Wrong number! Use 254726476468' });
  const checkoutId = 'KING' + Date.now();
  payments.push({
    id: checkoutId, userId: req.account.id, username: req.account.username, phone: clean,
    amount: Number(amount) || 200, coins: Number(coins) || 100, kind: 'coins', status: 'waiting',
    ownerNumber: OWNER_MPESA_NUMBER, createdAt: new Date().toISOString(), country: 'KE', method: 'M-Pesa'
  });
  savePaymentsList();
  return res.json({ success: true, checkoutId, ownerNumber: OWNER_MPESA_NUMBER, amount: Number(amount) || 200, coins: Number(coins) || 100 });
});

app.post('/api/mpesa/pay-with-pin', requireUser, (req, res) => {
  const { checkoutId } = req.body || {};
  const p = payments.find(x => x.id === checkoutId);
  if (!p) return res.json({ success: false, error: 'Payment not found. Try again.' });
  if (p.userId !== req.account.id && !isAdminAccount(req.account)) return res.status(403).json({ success:false, error:'This payment belongs to another account.' });
  if (p.status === 'completed') return res.json({ success: true, status: 'completed' });
  // A PIN typed into this website is NOT proof of an M-Pesa payment.
  // Keep the request pending until the owner verifies the actual M-Pesa receipt.
  p.status = 'waiting';
  p.verificationRequestedAt = new Date().toISOString();
  savePaymentsList();
  return res.json({ success: true, status: 'waiting', message: 'Payment request sent. Premium or coins will be added after the M-Pesa payment is verified.' });
});

app.get('/api/mpesa/status/:id', requireUser, (req, res) => {
  const p = payments.find(x => x.id === req.params.id);
  if (!p) return res.json({ success: false, error: 'Not found' });
  if (p.userId !== req.account.id && !isAdminAccount(req.account)) return res.status(403).json({ success:false, error:'This payment belongs to another account.' });
  res.json({ success: true, status: p.status, coins: p.coins, amount: p.amount });
});

app.post('/api/premium/refill/initiate', requireUser, (req, res) => {
  res.json({ success: false, error: 'Refill coming soon', comingSoon: true });
});

app.get('/api/payments/receipt/:ref', requireUser, (req, res) => {
  const p = payments.find(x => x.id === req.params.ref);
  if (!p) return res.json({ success: false, error: 'Receipt not found' });
  res.json({
    success: true,
    receipt: {
      reference: p.id, paidAt: p.completedAt || p.createdAt, method: 'mobile_money', symbol: 'KSh ',
      amount: p.amount, item: 'Premium / Coins', kind: p.kind, coins: p.coins,
      account: req.account.username, status: 'Paid'
    }
  });
});

app.post('/api/admin/mpesa/approve', requireUser, adminOnly, (req, res) => {
  const p = payments.find(x => x.id === (req.body || {}).checkoutId);
  if (!p) return res.json({ success: false, error: 'Not found' });
  if (p.status === 'completed') return res.json({ success: true, alreadyApproved: true });
  p.status = 'completed';
  p.completedAt = new Date().toISOString();
  savePaymentsList();
  const u = users.find(x => x.id === p.userId);
  if (u) {
    u.coins = Number(u.coins || 0) + Number(p.coins || 0);
    if (p.kind === 'premium') {
      u.isPremium = true;
      u.premiumUntil = new Date(Date.now() + (p.months || 1) * 30 * 86400000).toISOString();
    }
    saveUsers();
  }
  res.json({ success: true });
});

app.post('/api/admin/mpesa/reject', requireUser, adminOnly, (req, res) => {
  const p = payments.find(x => x.id === (req.body || {}).checkoutId);
  if (p) { p.status = 'rejected'; savePaymentsList(); }
  res.json({ success: true });
});

app.get('/api/admin/mpesa/pending', requireUser, adminOnly, (req, res) => {
  res.json({ success: true, payments: payments.filter(p => p.status === 'waiting' || p.status === 'processing') });
});

// ===== CHANNEL REACTS =====
const REACTS_FILE = path.join(DATA_DIR, 'reacts.json');
function loadReacts() { try { return JSON.parse(fs.readFileSync(REACTS_FILE, 'utf8')); } catch (_) { return []; } }
function saveReactsList() {
  try { fs.writeFileSync(REACTS_FILE, JSON.stringify(channelReacts, null, 2)); }
  catch (e) { console.error('[Reacts] Local cache save failed:', e.message || e); }
  if (supabase) persistSupabaseState('reacts', channelReacts);
}
let channelReacts = loadReacts();

function parseChannelLink(link) {
  let s = String(link || '').trim();
  if (!s) return null;
  if (!s.startsWith('http')) s = 'https://' + s;
  if (s.includes('whatsapp.com/channel/') || s.includes('chat.whatsapp.com/') || s.includes('whatsapp.com/')) return s;
  return null;
}


async function handleChannelReact(req, res) {
  try {
    const b = req.body || {};
    const link = parseChannelLink(b.link || b.channelLink || b.postLink || b.url || '');
    const post = link && link.match(/^https?:\/\/(?:www\.)?whatsapp\.com\/channel\/([A-Za-z0-9]+)\/([A-Za-z0-9_-]+)/i);
    if (!post) return res.json({ success: false, error: 'Paste a WhatsApp Channel post link, not just the channel invite link.' });

    const ownedBots = uniqueBots(botRecords.filter(x => x.ownerId === req.account.id && (x.createdVia === 'king-md-app' || !!x.ownerId)));
    if (!ownedBots.length) return res.json({ success: false, error: 'Deploy a bot from this app and connect it to WhatsApp first.' });
    const phoneNumbers = ownedBots.map(x => normalizePhone(x.number)).filter(n => /^\d{8,15}$/.test(n));
    if (!phoneNumbers.length) return res.json({ success: false, error: 'No deployed bot number is linked to this account.' });

    let emojis = [];
    if (Array.isArray(b.emojis)) emojis = b.emojis;
    else if (typeof b.emoji === 'string') emojis = b.emoji.split(',');
    if (b.random || !emojis.length) emojis = ['❤️', '👍', '😮', '🙏', '😂'];
    emojis = emojis.map(x => String(x).trim()).filter(Boolean).slice(0, 5);
    if (!emojis.length) emojis = ['❤️'];
    const count = Math.min(1000, Math.max(1, Number(b.amount || b.count || 1000)));
    const isPremium = isPremiumUser(req.account);
    const daily = dailyActionAllowed(req.account, 'react');
    if (!daily.ok) return res.status(429).json({ success:false, error: daily.limit === 0 ? 'Free Channel Reacts are disabled. Premium is required.' : `You have used your ${daily.limit} free Channel Reacts for today.` });
    const coinCost = isPremium ? 0 : 1;
    if (coinCost && Number(req.account.coins || 0) < coinCost) {
      return res.json({ success: false, error: 'Not enough EH coins. You need 1 EH coin.' });
    }

    const engineResult = await engineFetch('/api/channel-react', {
      method: 'POST',
      body: JSON.stringify({ link, phoneNumbers, emojis, count, userId: req.account.id })
    });
    const reactionsSent = Number(engineResult.reactionsSent || engineResult.sent || 0);
    if (!engineResult.success || reactionsSent < 1) {
      return res.json({ success: false, error: engineResult.message || engineResult.error || 'No connected bot could send a channel reaction.' });
    }

    if (!isPremium) recordDailyAction(req.account, 'react');
    if (coinCost) {
      req.account.coins = Number(req.account.coins || 0) - coinCost;
      saveUsers();
    }
    const job = {
      id: 'REACT' + Date.now(), userId: req.account.id, username: req.account.username,
      link, emojis, count, reactionsSent, status: 'sent', createdAt: new Date().toISOString()
    };
    channelReacts.push(job);
    saveReactsList();
    return res.json({
      success: true, id: job.id, status: 'sent', reactionsSent,
      emojisUsed: engineResult.emojisUsed || emojis,
      coinsLeft: Number(req.account.coins || 0), premium: isPremium,
      message: 'Channel reactions sent.'
    });
  } catch (e) {
    return res.json({ success: false, error: e.message || 'The bot engine could not send channel reactions.' });
  }
}

// ===== CHANNEL AUTO-REACT SETTINGS API =====
// Stores each user's channel configuration on the site. Actual post monitoring/reaction delivery
// is performed by a connected bot engine that supports this feature.
const AUTO_REACT_FILE = path.join(DATA_DIR, 'auto-react.json');
function loadAutoReact() {
  const value = loadJsonFile(AUTO_REACT_FILE, {});
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}
let autoReactData = loadAutoReact();
function saveAutoReact() { saveJsonFile(AUTO_REACT_FILE, autoReactData); }
function autoReactFor(userId) {
  const id = String(userId);
  if (!Array.isArray(autoReactData[id])) autoReactData[id] = [];
  return autoReactData[id];
}
function autoReactUsage() {
  const now = new Date();
  const reset = new Date(now); reset.setHours(24, 0, 0, 0);
  return { used: 0, limit: 999, resetAt: reset.toISOString() };
}
app.get('/api/autoreact', requireUser, (req, res) => {
  const channels = autoReactFor(req.account.id);
  res.json({ success: true, premium: isPremiumUser(req.account), channels, max: 3, usage: autoReactUsage(), log: [] });
});
app.post('/api/autoreact/save', requireUser, (req, res) => {
  if (!isPremiumUser(req.account)) return res.status(403).json({ success: false, error: 'Premium is required for Channel Auto React.' });
  const b = req.body || {};
  const link = parseChannelLink(b.link || '');
  if (!link) return res.status(400).json({ success: false, error: 'Enter a valid WhatsApp channel link.' });
  const emojis = Array.isArray(b.emojis) ? b.emojis.map(x => String(x || '').trim()).filter(Boolean).slice(0, 5) : [];
  if (!emojis.length) return res.status(400).json({ success: false, error: 'Choose at least one reaction emoji.' });
  const channels = autoReactFor(req.account.id);
  const id = String(b.id || '').slice(0, 80);
  let current = id ? channels.find(x => x.id === id) : null;
  if (!current && channels.length >= 3) return res.status(400).json({ success: false, error: 'You can add up to 3 channels.' });
  if (current) {
    Object.assign(current, { link, emojis, name: String(b.name || current.name || 'WhatsApp channel').slice(0, 100), enabled: b.enabled !== false, updatedAt: new Date().toISOString() });
  } else {
    current = { id: crypto.randomUUID(), link, emojis, name: String(b.name || 'WhatsApp channel').slice(0, 100), enabled: b.enabled !== false, createdAt: new Date().toISOString() };
    channels.push(current);
  }
  saveAutoReact();
  res.json({ success: true, channel: current, channels });
});
app.post('/api/autoreact/toggle', requireUser, (req, res) => {
  if (!isPremiumUser(req.account)) return res.status(403).json({ success: false, error: 'Premium is required for Channel Auto React.' });
  const b = req.body || {}, channels = autoReactFor(req.account.id);
  const channel = channels.find(x => x.id === String(b.id || ''));
  if (!channel) return res.status(404).json({ success: false, error: 'Channel not found.' });
  channel.enabled = !!b.enabled; channel.updatedAt = new Date().toISOString(); saveAutoReact();
  res.json({ success: true, channel });
});
app.post('/api/autoreact/delete', requireUser, (req, res) => {
  if (!isPremiumUser(req.account)) return res.status(403).json({ success: false, error: 'Premium is required for Channel Auto React.' });
  const id = String((req.body || {}).id || ''), channels = autoReactFor(req.account.id);
  const next = channels.filter(x => x.id !== id);
  if (next.length === channels.length) return res.status(404).json({ success: false, error: 'Channel not found.' });
  autoReactData[String(req.account.id)] = next; saveAutoReact();
  res.json({ success: true, channels: next });
});

app.post('/api/channel-react', requireUser, handleChannelReact);
app.post('/api/channel-react/send', requireUser, handleChannelReact);

app.post('/api/channel-react/send', requireUser, async (req, res) => {
  try {
    const b = req.body || {};
    const link = parseChannelLink(b.link || b.channelLink || b.postLink || b.url || '');
    if (!link) return res.json({ success: false, error: 'Put a valid WhatsApp Channel Post Link.' });
    let emojis = b.emojis || b.reactions || [];
    if (typeof emojis === 'string') emojis = emojis.split(',').map(x => x.trim()).filter(Boolean);
    if (!Array.isArray(emojis) || !emojis.length) emojis = ['❤️', '👍', '😮', '🙏', '😂'];
    emojis = emojis.slice(0, 5);
    const count = Math.min(1000, Math.max(1, Number(b.count || b.amount || 1000)));
    const isPremium = isPremiumUser(req.account);
    if (!isPremium) {
      if (Number(req.account.coins || 0) < 1) return res.json({ success: false, error: 'Not enough EH coins. You need 1 EH coin.' });
      req.account.coins = Number(req.account.coins || 0) - 1;
      saveUsers();
    }
    const id = 'REACT' + Date.now();
    const job = { id, userId: req.account.id, username: req.account.username, link, emojis, count, status: 'queued', createdAt: new Date().toISOString() };
    channelReacts.push(job);
    saveReactsList();
    try {
      await engineFetch('/api/channel-react', { method: 'POST', body: JSON.stringify({ link, emojis, count, userId: req.account.id }) });
      job.status = 'sent';
    } catch (e) {
      job.status = 'queued';
      job.note = 'Engine will process when online';
    }
    saveReactsList();
    return res.json({ success: true, id, status: job.status, message: 'Reactions queued! ✅', coinsLeft: Number(req.account.coins || 0) });
  } catch (e) {
    return res.json({ success: false, error: 'Network error - try again.' });
  }
});

app.post('/api/channel/follow', requireUser, async (req, res) => {
  try {
    const number = normalizePhone(req.body?.number || req.body?.botNumber || '');
    let link = String(req.body?.link || req.body?.channelLink || '').trim();
    if (!/^\d{8,15}$/.test(number)) return res.status(400).json({ success: false, error: 'Enter the WhatsApp number of a bot you created in this app.' });
    if (!/^https?:\/\/(?:www\.)?whatsapp\.com\/channel\/[A-Za-z0-9]+(?:\?.*)?$/i.test(link)) {
      return res.status(400).json({ success: false, error: 'Enter a valid WhatsApp Channel invite link (not a group link or post link).' });
    }
    const bot = botRecords.find(x => normalizePhone(x.number) === number && (x.createdVia === 'king-md-app' || !!x.ownerId) && x.ownerId === req.account.id);
    if (!bot) return res.status(403).json({ success: false, error: 'This bot is not linked to your account. Create it from Deploy a Bot first.' });
    const result = await engineFetch('/api/channel-follow', {
      method: 'POST',
      body: JSON.stringify({ phoneNumbers: [number], link })
    });
    return res.json({ success: true, message: 'Channel link added to your bot. Your bot has been asked to follow this WhatsApp Channel so it can react to posts or vote in polls.', result });
  } catch (e) {
    return res.status(e.status || 502).json({ success: false, error: e.message || 'Could not send the channel link to your bot engine.' });
  }
});

app.get('/api/channel-react/history', requireUser, (req, res) => {
  res.json({ success: true, items: channelReacts.filter(x => x.userId === req.account.id).slice(-20) });
});

app.post('/api/poll-vote/send', requireUser, async (req, res) => {
  try {
    const b = req.body || {};
    const link = parseChannelLink(b.link || b.pollLink || b.url || '');
    if (!link) return res.json({ success: false, error: 'Put valid Poll Link.' });
    const isPremium = isPremiumUser(req.account);
    const daily = dailyActionAllowed(req.account, 'vote');
    if (!daily.ok) return res.status(429).json({ success:false, error: daily.limit === 0 ? 'Free Poll Voting is disabled. Premium is required.' : `You have used your ${daily.limit} free poll votes for today.` });
    if (!isPremium) {
      if (Number(req.account.coins || 0) < 1) return res.json({ success: false, error: 'Need 1 EH coin.' });
    }
    try {
      await engineFetch('/api/poll-vote', { method: 'POST', body: JSON.stringify({ link, option: b.option || b.choice || 0, count: Number(b.count || 100) }) });
    } catch (e) { return res.status(502).json({success:false,error:e.message||'The bot engine could not queue this poll vote.'}); }
    if (!isPremium) { recordDailyAction(req.account, 'vote'); req.account.coins -= 1; saveUsers(); }
    return res.json({ success: true, message: 'Vote queued! ✅', coinsLeft: Number(req.account.coins || 0) });
  } catch (_) {
    return res.json({ success: false, error: 'Network error' });
  }
});

app.post('/api/tasks/claim', requireUser, (req, res) => {
  const t = String((req.body || {}).task || '');
  const rewards = { daily: 5, spin: 3, ads: 2 };
  const r = rewards[t] || 0;
  if (!r) return res.json({ success: false, error: 'Invalid task' });
  req.account.coins = Number(req.account.coins || 0) + r;
  saveUsers();
  res.json({ success: true, coins: req.account.coins, earned: r });
});

app.get('/api/leaderboard', (req, res) => {
  res.json({ success: true, users: users.map(publicUser).sort((a, b) => b.coins - a.coins).slice(0, 20) });
});

app.post('/api/referral/claim', requireUser, (req, res) => {
  req.account.coins = Number(req.account.coins || 0) + 10;
  saveUsers();
  res.json({ success: true, coins: req.account.coins });
});

app.get('/api/api-keys', requireUser, (req, res) => res.json({ success: true, keys: req.account.apiKeys || [] }));

app.post('/api/api-keys/create', requireUser, (req, res) => {
  if (!isPremiumUser(req.account)) return res.json({ success: false, error: 'Premium only' });
  const key = 'KING-' + crypto.randomBytes(16).toString('hex').toUpperCase();
  if (!Array.isArray(req.account.apiKeys)) req.account.apiKeys = [];
  req.account.apiKeys.push({ key, createdAt: new Date().toISOString(), service: req.body.service || 'react' });
  saveUsers();
  res.json({ success: true, key });
});

app.delete('/api/api-keys/:key', requireUser, (req, res) => {
  req.account.apiKeys = (req.account.apiKeys || []).filter(k => k.key !== req.params.key);
  saveUsers();
  res.json({ success: true });
});

app.post('/api/v1/react', async (req, res) => {
  const key = req.headers['x-api-key'] || req.body.apiKey;
  const u = users.find(x => (x.apiKeys || []).some(k => k.key === key));
  if (!u) return res.status(401).json({ success: false, error: 'Invalid API key' });
  const link = parseChannelLink(req.body.link || '');
  if (!link) return res.json({ success: false, error: 'Invalid link' });
  try {
    const phoneNumbers = uniqueBots(botRecords.filter(b => b.ownerId === u.id)).map(b => normalizePhone(b.number)).filter(n => /^\d{8,15}$/.test(n));
    const result = await engineFetch('/api/channel-react', { method: 'POST', body: JSON.stringify({ link, phoneNumbers, emojis: req.body.emojis || ['❤️'], count: req.body.count || 100 }) });
    return res.json({ success: true, message: 'Sent', reactionsSent: Number(result.reactionsSent || 0), emojisUsed: result.emojisUsed || [] });
  } catch (e) {
    return res.status(e.status || 502).json({ success: false, error: e.message || 'Channel reaction failed.' });
  }
});

app.post('/api/v1/poll', async (req, res) => {
  const key = req.headers['x-api-key'] || req.body.apiKey;
  const u = users.find(x => (x.apiKeys || []).some(k => k.key === key));
  if (!u) return res.status(401).json({ success: false, error: 'Invalid API key' });
  res.json({ success: true, message: 'Queued' });
});

// Persistent per-bot Manage Bot settings. The bot number is always taken from
// the authenticated password token, never trusted from an arbitrary request.
const MANAGEBOT_SETTINGS_FILE = path.join(DATA_DIR, 'managebot-settings.json');
let manageBotSettings = loadJsonFile(MANAGEBOT_SETTINGS_FILE, {});
if (!manageBotSettings || typeof manageBotSettings !== 'object' || Array.isArray(manageBotSettings)) manageBotSettings = {};
function saveManageBotSettings() { saveJsonFile(MANAGEBOT_SETTINGS_FILE, manageBotSettings); }
function defaultManageBotSettings() {
  return { mode: 'public', prefix: ['.'], features: {}, owner: {}, premium: {}, channelReact: false, pollVote: false };
}
function getManageBotSettings(number) {
  const n = normalizePhone(number);
  const saved = manageBotSettings[n] && typeof manageBotSettings[n] === 'object' ? manageBotSettings[n] : {};
  return { ...defaultManageBotSettings(), ...saved,
    features: { ...(saved.features || {}) }, owner: { ...(saved.owner || {}) },
    premium: { ...(saved.premium || {}) } };
}
function manageBotRequestIdentity(req) {
  const b = req.body || {};
  const headerToken = String(req.headers['x-managebot-token'] || req.headers['x-bot-token'] || '').replace(/^Bearer\s+/i, '');
  const token = String(b.token || req.query.token || headerToken || '').trim();
  if (!token) return null;
  try {
    // A signed bot JWT is the authority. Do not invalidate it just because an
    // engine health sync temporarily omitted an offline bot from botRecords.
    const claims = jwt.verify(token, SECRET);
    const tokenNumber = normalizePhone(claims.botNumber || claims.number || '');
    const suppliedNumber = normalizePhone(b.phoneNumber || b.number || req.query.number || '');
    const number = suppliedNumber || tokenNumber;
    if (!claims.isBot || !/^\d{8,15}$/.test(tokenNumber) || tokenNumber !== number) return null;
    let record = botRecords.find(x => normalizePhone(x.number) === number);
    if (!record) {
      record = { ownerId: claims.id || 'bot-' + number, username: '', number, state: 'checking', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), restoredFromManageBotToken: true };
      botRecords.push(record);
      saveJsonFile(BOTS_FILE, botRecords);
    }
    return { number, claims, record };
  } catch (_) { return null; }
}
function isBotNumberPremium(number) {
  const n = premiumNumberDigits(number);
  const row = premiumNumberData.numbers.find(x => premiumNumberDigits(x.number) === n && !x.revoked);
  if (row && (Date.parse(row.until || '') || 0) > Date.now()) return true;
  // Also recognize Premium purchased on an account whose verified/linked phone
  // is this bot number; the admin-granted number ledger remains authoritative too.
  const linked = users.find(u =>
    (premiumNumberDigits(u.boundNumber) === n || premiumNumberDigits(u.phone) === n) &&
    isPremiumUser(u));
  return !!linked;
}

// ===== MANAGE BOT LOGIN - BOT PASSWORD IS THE LOGIN =====
// NO requireUser here. Bot password alone is enough.
// This works for ALL already-deployed bots.
async function kingBotLoginHandler(req, res) {
  try {
    const b = req.body || {};
    let number = normalizePhone(b.number || b.botNumber || b.phoneNumber || b.phone || '');
    const password = cleanBotPassword(b.password || b.pass || '');
    if (!/^\d{8,15}$/.test(number)) return res.json({ success: false, error: 'Enter a valid bot number, e.g. 254726476468' });
    if (!/^[A-HJKMNP-Z2-9]{8}$/.test(password)) return res.json({ success: false, error: 'Enter the 8-character bot password (A-Z and 2-9, no spaces).' });

    const anyBot = botRecords.find(x => normalizePhone(x.number || x.phoneNumber || x.phone) === number);
    if (!anyBot) return res.json({ success: false, error: 'This bot was not created through this app. Deploy it first from Deploy a Bot.' });

    // Older deployments can have two saved copies (the password file and the
    // bot record). Check both: preferring only one stale copy caused valid
    // deployment passwords to be rejected after an update/reconnect.
    const passwordEntry = Object.keys(botPasswords || {}).find(k => normalizePhone(k) === number);
    const savedMapPassword = cleanBotPassword(passwordEntry ? botPasswords[passwordEntry] : '');
    const savedRecordPassword = cleanBotPassword(anyBot.botPassword || '');
    const candidates = [...new Set([savedMapPassword, savedRecordPassword].filter(p => /^[A-HJKMNP-Z2-9]{8}$/.test(p)))];
    if (!candidates.length) return res.json({ success: false, error: 'Your bot password is not ready yet. Wait for its deployment password, then try again.' });
    if (!candidates.includes(password)) {
      return res.json({ success: false, error: 'Wrong bot password. Enter the exact 8-character password shown when your bot was successfully deployed.' });
    }

    // Keep both persisted copies aligned with the password that actually matched.
    botPasswords[number] = password;
    anyBot.botPassword = password;
    saveBotPass();
    saveJsonFile(BOTS_FILE, botRecords);

    // A correct password can open the panel even while WhatsApp is offline;
    // connection state is displayed inside the panel and is not authentication.

    if (req.user && req.user.id && !anyBot.ownerId) {
      anyBot.ownerId = req.user.id;
      anyBot.username = req.user.username || '';
      saveJsonFile(BOTS_FILE, botRecords);
    }

    const ownerId = anyBot.ownerId || (req.user ? req.user.id : 'bot-' + number);
    const token = jwt.sign({ id: ownerId, botNumber: number, isBot: true }, SECRET, { expiresIn: '30d' });
    return res.json({
      success: true, token, botNumber: number, number,
      server: ENGINE_URLS[0] || '',
      settings: getManageBotSettings(number),
      message: 'Welcome back!', bot: { number, state: anyBot.state || 'offline' }
    });
  } catch (e) {
    return res.json({ success: false, error: 'Server error: ' + e.message });
  }
}

app.post('/api/bot/login', kingBotLoginHandler);
app.post('/api/bot/signin', kingBotLoginHandler);
app.post('/api/managebot/login', kingBotLoginHandler);
app.post('/api/manage-bot/login', kingBotLoginHandler);
app.post('/api/managebot/signin', kingBotLoginHandler);
app.post('/api/botpanel/login', kingBotLoginHandler);
app.post('/managebot/login', kingBotLoginHandler);
app.post('/bot/login', kingBotLoginHandler);

// Bot itself sends its password -> server saves it
app.post('/api/bot/set-password-from-bot', async (req, res) => {
  const b = req.body || {};
  if (b.key !== PAIR_BRIDGE_KEY && b.bridgeKey !== PAIR_BRIDGE_KEY) return res.json({ success: false, error: 'Wrong key' });
  const number = normalizePhone(b.number || b.botNumber || '');
  const candidate = cleanBotPassword(b.password || b.botPassword || '');
  if (!/^\d{8,15}$/.test(number) || !/^[A-HJKMNP-Z2-9]{8}$/.test(candidate)) return res.json({ success: false, error: 'Need number + valid 8-character password' });
  // First write wins. Reconnects and retries can never rotate a bot's password.
  let saved = cleanBotPassword(botPasswords[number] || '');
  const rec = botRecords.find(x => normalizePhone(x.number) === number);
  if (!/^[A-HJKMNP-Z2-9]{8}$/.test(saved) && rec && rec.botPassword) saved = cleanBotPassword(rec.botPassword);
  if (!/^[A-HJKMNP-Z2-9]{8}$/.test(saved)) saved = candidate;
  botPasswords[number] = saved;
  saveBotPass();
  if (rec && rec.botPassword !== saved) { rec.botPassword = saved; rec.updatedAt = new Date().toISOString(); saveJsonFile(BOTS_FILE, botRecords); }
  return res.json({ success: true, password: saved, created: saved === candidate });
});

async function returnSavedBotPassword(req, res) {
  const b = req.body || {};
  const number = normalizePhone(b.number || b.botNumber || b.phoneNumber || '');
  if (!/^\d{8,15}$/.test(number)) return res.json({ success: false, error: 'Enter your bot number first' });
  const rec = botRecords.find(x => normalizePhone(x.number) === number);
  const saved = cleanBotPassword(botPasswords[number] || rec?.botPassword || '');
  if (!/^[A-HJKMNP-Z2-9]{8}$/.test(saved)) return res.json({ success: false, error: 'No valid saved password exists for this bot yet.' });
  botPasswords[number] = saved;
  saveBotPass();
  if (rec && rec.botPassword !== saved) { rec.botPassword = saved; saveJsonFile(BOTS_FILE, botRecords); }
  return res.json({ success: true, password: saved, newPassword: saved, message: 'Your original saved password.' });
}
app.post('/api/bot/forgot-password', returnSavedBotPassword);
app.post('/api/bot/forgot', returnSavedBotPassword);

app.get('/api/bot/panel', async (req, res) => {
  const number = normalizePhone(req.query.number || req.headers['x-bot-number'] || '');
  if (!/^\d{8,15}$/.test(number)) return res.json({ success: false, error: 'Need bot number' });
  const rec = botRecords.find(x => normalizePhone(x.number) === number);
  let state = 'offline';
  try {
    const all = await engineFetchAll('/api/status?numbers=' + number);
    for (const d of all) {
      if (d.bots && d.bots[number]) state = normalizeBotState(d.bots[number].state || d.bots[number], d.bots[number]);
    }
  } catch (_) {
    if (rec) state = normalizeBotState(rec.state);
  }
  res.json({ success: true, bot: { number, state, connected: state === 'online', ownerId: rec ? rec.ownerId : '' } });
});

app.post('/api/bot/command', async (req, res) => {
  const b = req.body || {};
  const number = normalizePhone(b.number || b.botNumber || '');
  const cmd = String(b.command || b.action || '');
  if (!/^\d{8,15}$/.test(number) || !cmd) return res.json({ success: false, error: 'Need number + command' });
  try {
    await engineFetch('/api/bot/command', { method: 'POST', body: JSON.stringify({ number, command: cmd, payload: b.payload || {} }) });
  } catch (_) {}
  res.json({ success: true, message: 'Command sent' });
});


// ===== KING MD V1.2 SOCIAL ANNOUNCEMENTS, DIRECT ADMIN CHAT & PERSISTENT AI =====
const V12_FILE = path.join(DATA_DIR, 'v12-social.json');
let v12Data = loadJsonFile(V12_FILE, { posts: [], aiChats: {}, adminChats: {}, gifts: [] });
if (!v12Data || typeof v12Data !== 'object' || Array.isArray(v12Data)) v12Data = { posts: [], aiChats: {}, adminChats: {} };
if (!Array.isArray(v12Data.posts)) v12Data.posts = [];
if (!v12Data.aiChats || typeof v12Data.aiChats !== 'object') v12Data.aiChats = {};
if (!v12Data.adminChats || typeof v12Data.adminChats !== 'object') v12Data.adminChats = {};
if (!Array.isArray(v12Data.gifts)) v12Data.gifts = [];
function saveV12() { saveJsonFile(V12_FILE, v12Data); }
function v12User(u) { return { id:u.id, username:u.username || u.name || 'User', name:u.name || u.username || 'User', avatar:u.avatar || u.photo || '', isAdmin:isAdminAccount(u), isModerator:!!u.isModerator, isVerified:!!(u.isVerified || isAdminAccount(u)), isPremium:isPremiumUser(u) }; }

function giftCoinHistory(user, what, amount, detail, id) {
  if (!Array.isArray(user.coinHistory)) user.coinHistory = [];
  user.coinHistory.unshift({ id: id || crypto.randomUUID(), what, amount, detail: String(detail || ''), at: new Date().toISOString() });
  user.coinHistory = user.coinHistory.slice(0, 500);
}
function giftLeaderboard(period) {
  const now = Date.now();
  const nairobiParts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Nairobi', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(now));
  const part = type => Number(nairobiParts.find(x => x.type === type)?.value || 0);
  const nairobiMidnight = Date.UTC(part('year'), part('month') - 1, part('day')) - 3 * 60 * 60 * 1000;
  const start = period === 'weekly' ? now - 7 * 86400000 : nairobiMidnight;
  const totals = new Map();
  (v12Data.gifts || []).filter(g => g.status === 'accepted' && Date.parse(g.createdAt || '') >= start).forEach(g => {
    const sender = users.find(u => u.id === g.fromUserId);
    const row = totals.get(g.fromUserId) || { userId: g.fromUserId, username: g.fromUsername || sender?.username || 'User', name: sender?.name || g.fromUsername || 'User', avatar: sender?.avatar || sender?.photo || '', coins: 0, gifts: 0 };
    row.coins += Number(g.amount || 0); row.gifts += 1; totals.set(g.fromUserId, row);
  });
  return [...totals.values()].sort((a,b) => b.coins-a.coins || b.gifts-a.gifts).slice(0,50).map((r,i) => ({ rank:i+1, ...r }));
}
function hasRedeemedGiftCode(account) {
  if (account?.hasRedeemedGiftCode) return true;
  return (redeemCodes || []).some(code => Array.isArray(code.usedBy) && code.usedBy.includes(account?.id));
}
app.get('/api/gifts/leaderboard', requireUser, (req,res) => {
  if (!hasRedeemedGiftCode(req.account)) return res.status(403).json({ success:false, error:'Redeem a gift code to unlock the Gift leaderboard.' });
  const period = String(req.query.period || 'daily').toLowerCase() === 'weekly' ? 'weekly' : 'daily';
  res.json({ success:true, period, leaderboard:giftLeaderboard(period) });
});
app.get('/api/gifts/leaderboard/status', requireUser, (req,res) => {
  const period = String(req.query.period || 'daily').toLowerCase() === 'weekly' ? 'weekly' : 'daily';
  const eligible = hasRedeemedGiftCode(req.account);
  res.json({ success:true, eligible, period, leaderboard: eligible ? giftLeaderboard(period) : [] });
});
const VIRTUAL_GIFT_CATALOG = [
  {id:'forever-rosa',name:'Forever Rosa',emoji:'🌹',amount:2},
  {id:'lion',name:'Lion',emoji:'🦁',amount:5},
  {id:'toms-love',name:"Tom's Love",emoji:'💐',amount:10},
  {id:'majestic-heart',name:'Majestic Heart',emoji:'💝',amount:15},
  {id:'thunder-falcon',name:'Thunder Falcon',emoji:'🦅',amount:30},
  {id:'fire-phoenix',name:'Fire Phoenix',emoji:'🔥',amount:50},
  {id:'king-leonardo',name:'King Leonardo',emoji:'👑',amount:75},
  {id:'leon-lion',name:'Leon & Lion',emoji:'🦁',amount:100}
];
function gifterProgress(userId) {
  const total=(v12Data.gifts||[]).filter(g=>g.fromUserId===userId && g.status==='accepted').reduce((n,g)=>n+Number(g.amount||0),0);
  let level=1, spent=0, next=3;
  while(total>=spent+next && level<100) { spent+=next; level++; next=level*5+3; }
  return {level,totalSpent:total,levelSpent:Math.max(0,total-spent),nextLevelCost:next,progress:Math.min(1,Math.max(0,total-spent)/next)};
}
app.get('/api/gifts/catalog', (req,res)=>res.json({success:true,gifts:VIRTUAL_GIFT_CATALOG}));
app.get('/api/gifts/summary/:username', (req,res)=>{
  const u=users.find(x=>String(x.username||'').toLowerCase()===String(req.params.username||'').toLowerCase());
  if(!u) return res.status(404).json({success:false,error:'User not found.'});
  const sent=(v12Data.gifts||[]).filter(g=>g.fromUserId===u.id&&g.status==='accepted');
  const received=(v12Data.gifts||[]).filter(g=>g.toUserId===u.id&&g.status==='accepted');
  res.json({success:true,level:gifterProgress(u.id),giftsSent:sent.length,giftsReceived:received.length});
});
app.post('/api/gifts/catalog-send', requireUser, (req,res)=>{
  const b=req.body||{}, giftDef=VIRTUAL_GIFT_CATALOG.find(x=>x.id===String(b.giftId||''));
  const toUsername=String(b.toUsername||'').trim().replace(/^@/,'').toLowerCase();
  const message=String(b.message||'').trim().slice(0,120);
  if(!giftDef || !toUsername) return res.status(400).json({success:false,error:'Choose a gift and recipient.'});
  const recipient=users.find(u=>String(u.username||'').toLowerCase()===toUsername);
  if(!recipient) return res.status(404).json({success:false,error:'That user could not be found.'});
  if(recipient.id===req.account.id) return res.status(400).json({success:false,error:'You cannot gift yourself.'});
  if(Number(req.account.coins||0)<giftDef.amount) return res.status(400).json({success:false,error:'Not enough coins. Your balance is '+Number(req.account.coins||0)+'.'});
  const now=new Date().toISOString(), gift={id:crypto.randomUUID(),giftId:giftDef.id,giftName:giftDef.name,emoji:giftDef.emoji,fromUserId:req.account.id,fromUsername:req.account.username,toUserId:recipient.id,toUsername:recipient.username,amount:giftDef.amount,message,status:'accepted',targetType:'user',createdAt:now,acceptedAt:now};
  req.account.coins-=giftDef.amount; recipient.coins=Number(recipient.coins||0)+Math.max(0,giftDef.amount-1);
  v12Data.gifts.unshift(gift); v12Data.gifts=v12Data.gifts.slice(0,5000);
  giftCoinHistory(req.account,'Gift sent',-giftDef.amount,'🎁 '+giftDef.name+' to @'+recipient.username,gift.id);
  giftCoinHistory(recipient,'Gift received',Math.max(0,giftDef.amount-1),'🎁 '+giftDef.name+' from @'+req.account.username,gift.id);
  addUserNotification(recipient,'gift_received','You received a gift', '@'+req.account.username+' sent you '+giftDef.emoji+' '+giftDef.name+'.',{giftId:gift.id});
  saveUsers();saveV12();res.json({success:true,gift,balance:req.account.coins,level:gifterProgress(req.account.id)});
});
app.get('/api/gifts/leaderboard', (req,res) => {
  const days = Math.max(1, Math.min(30, Number(req.query.days) || 7));
  const cutoff = Date.now() - days * 86400000;
  const items = (Array.isArray(req.account.coinHistory) ? req.account.coinHistory : [])
    .filter(x => Date.parse(x.at || '') >= cutoff).slice(0,200);
  const spent = items.reduce((n,x) => n + (Number(x.amount)<0 ? Math.abs(Number(x.amount)) : 0), 0);
  const returned = items.reduce((n,x) => n + (Number(x.amount)>0 && /returned|refund/i.test(x.what||'') ? Number(x.amount) : 0), 0);
  res.json({ success:true, days, items, spent, returned });
});
app.post('/api/gifts/send', requireUser, (req,res) => {
  const body=req.body||{}, toUsername=String(body.toUsername||'').trim().replace(/^@/,'').toLowerCase();
  const amount=Math.floor(Number(body.amount)||0), message=String(body.message||'').trim().slice(0,120);
  if(!toUsername || !Number.isSafeInteger(amount) || amount<1 || amount>10000) return res.status(400).json({success:false,error:'Choose a recipient and a gift amount between 1 and 10,000 coins.'});
  const recipient=users.find(u=>String(u.username||'').toLowerCase()===toUsername);
  if(!recipient) return res.status(404).json({success:false,error:'That user could not be found.'});
  if(recipient.id===req.account.id) return res.status(400).json({success:false,error:'You cannot send a gift to yourself.'});
  if(Number(req.account.coins||0)<amount) return res.status(400).json({success:false,error:'Not enough coins. Your balance is '+Number(req.account.coins||0)+'.'});
  req.account.coins=Number(req.account.coins||0)-amount;
  const gift={id:crypto.randomUUID(),fromUserId:req.account.id,fromUsername:req.account.username,toUserId:recipient.id,toUsername:recipient.username,amount,message,status:'pending',createdAt:new Date().toISOString(),acceptedAt:null};
  v12Data.gifts.unshift(gift); v12Data.gifts=v12Data.gifts.slice(0,5000);
  giftCoinHistory(req.account,'Gift sent',-amount,'To @'+recipient.username,gift.id);
  addUserNotification(recipient,'gift_received','You received a gift','@'+req.account.username+' sent you '+amount+' coins.',{giftId:gift.id});
  saveUsers(); saveV12();
  res.json({success:true,gift,balance:req.account.coins});
});
app.get('/api/gifts/:giftId', requireUser, (req,res) => {
  const gift=(v12Data.gifts||[]).find(g=>g.id===req.params.giftId);
  if(!gift || (gift.fromUserId!==req.account.id && gift.toUserId!==req.account.id)) return res.status(404).json({success:false,error:'Gift not found.'});
  res.json({success:true,gift,isSender:gift.fromUserId===req.account.id});
});
app.post('/api/gifts/:giftId/:action', requireUser, (req,res) => {
  const gift=(v12Data.gifts||[]).find(g=>g.id===req.params.giftId);
  if(!gift || gift.toUserId!==req.account.id) return res.status(404).json({success:false,error:'Gift not found.'});
  if(gift.status!=='pending') return res.status(400).json({success:false,error:'This gift has already been processed.'});
  const action=String(req.params.action||'').toLowerCase(), sender=users.find(u=>u.id===gift.fromUserId);
  if(action==='accept') {
    const received=Math.max(0,Number(gift.amount||0)-1); // one-coin platform fee per gift
    req.account.coins=Number(req.account.coins||0)+received;
    giftCoinHistory(req.account,'Gift received',received,'From @'+gift.fromUsername,gift.id);
    gift.status='accepted'; gift.acceptedAt=new Date().toISOString(); gift.fee=Number(gift.amount)-received;
    if(sender) addUserNotification(sender,'gift_accepted','Your gift was accepted','@'+req.account.username+' accepted your gift.',{giftId:gift.id});
  } else if(action==='decline') {
    if(sender) { sender.coins=Number(sender.coins||0)+Number(gift.amount||0); giftCoinHistory(sender,'Gift returned',Number(gift.amount||0),'@'+gift.toUsername+' declined the gift',gift.id); }
    gift.status='declined'; gift.declinedAt=new Date().toISOString();
    if(sender) addUserNotification(sender,'gift_declined','Your gift was returned','@'+req.account.username+' declined your gift. Your coins were returned.',{giftId:gift.id});
  } else return res.status(400).json({success:false,error:'Unknown gift action.'});
  saveUsers(); saveV12(); res.json({success:true,gift,balance:req.account.coins});
});
function isV12Staff(u) { return !!(u && (isAdminAccount(u) || u.isModerator === true)); }
function requireV12Staff(req,res,next) { if (!isV12Staff(req.account)) return res.status(403).json({success:false,error:'Admin or moderator only'}); next(); }
function v12FreshMessages(rows) { const cutoff=Date.now()-24*60*60*1000; return (Array.isArray(rows)?rows:[]).filter(m=>Date.parse(m.createdAt||'')>cutoff); }
function pruneV12Chats() { let changed=false; for (const [key,rows] of Object.entries(v12Data.adminChats)) { const fresh=v12FreshMessages(rows); if (fresh.length !== (Array.isArray(rows)?rows.length:0)) { v12Data.adminChats[key]=fresh; changed=true; } } if(changed) saveV12(); }
pruneV12Chats();
const v12ChatPruner=setInterval(pruneV12Chats, 60*60*1000); if(v12ChatPruner.unref) v12ChatPruner.unref();
function v12PostView(p, me) {
  const likes = Array.isArray(p.likes) ? p.likes : [], reposts = Array.isArray(p.reposts) ? p.reposts : [];
  const comments = Array.isArray(p.comments) ? p.comments : [];
  return { id:p.id, text:p.text, photo:p.photo || '', createdAt:p.createdAt, editedAt:p.editedAt || null,
    author:v12User(users.find(u=>u.id===p.authorId) || {username:'Admin',isAdmin:true}),
    likesCount:likes.length, liked:!!(me && likes.includes(me.id)), repostsCount:reposts.length,
    reposted:!!(me && reposts.includes(me.id)), comments:comments.map(c=>({...c, author:v12User(users.find(u=>u.id===c.userId)||{username:c.username})})),
    commentsCount:comments.length, views:Number(p.views||0) };
}
function v12AdminChatKey(userId, adminId) { return String(userId) + ':' + String(adminId); }
app.get('/api/v12/admins', requireUser, (req,res) => {
  const admins=users.filter(isV12Staff).map(v12User);
  res.json({success:true,admins});
});
app.get('/api/v12/ai/history', requireUser, (req,res) => {
  res.json({success:true,messages:v12Data.aiChats[req.account.id] || []});
});
app.post('/api/v12/ai/chat', requireUser, (req,res) => {
  const message=String((req.body||{}).message||'').trim().slice(0,1000);
  if(!message) return res.status(400).json({success:false,error:'Write a message first.'});
  const history=v12Data.aiChats[req.account.id] || [];
  const reply=supportAnswer(message, history.slice(-12).map(m=>({role:m.role==='assistant'?'assistant':'user',content:m.text})));
  const now=new Date().toISOString();
  history.push({id:crypto.randomUUID(),role:'user',text:message,createdAt:now},{id:crypto.randomUUID(),role:'assistant',text:String(reply||'I am KING MD AI. How can I help with your bot?'),createdAt:new Date().toISOString()});
  v12Data.aiChats[req.account.id]=history.slice(-100); saveV12();
  res.json({success:true,messages:v12Data.aiChats[req.account.id]});
});
app.get('/api/v12/admin-chat/:adminId', requireUser, (req,res) => {
  const admin=users.find(u=>u.id===String(req.params.adminId) && isV12Staff(u));
  if(!admin) return res.status(404).json({success:false,error:'Admin not found.'});
  const key=v12AdminChatKey(req.account.id,admin.id);
  pruneV12Chats(); res.json({success:true,admin:v12User(admin),messages:v12FreshMessages(v12Data.adminChats[key])});
});
app.post('/api/v12/admin-chat/:adminId', requireUser, (req,res) => {
  const admin=users.find(u=>u.id===String(req.params.adminId) && isV12Staff(u));
  if(!admin) return res.status(404).json({success:false,error:'Admin not found.'});
  const body=req.body||{}, message=String(body.message||'').trim().slice(0,2000), photo=String(body.photo||'');
  if(!message&&!photo) return res.status(400).json({success:false,error:'Write a message or attach a photo.'});
  if(photo && (photo.length>2_900_000 || !/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(photo))) return res.status(400).json({success:false,error:'Attach a supported image smaller than 2 MB.'});
  const key=v12AdminChatKey(req.account.id,admin.id), rows=v12FreshMessages(v12Data.adminChats[key]);
  const row={id:crypto.randomUUID(),from:req.account.id,fromUser:v12User(req.account),text:message,photo:photo||'',createdAt:new Date().toISOString()};
  rows.push(row);
  if(/^@AI\s+/i.test(message)) {
    const prompt=message.replace(/^@AI\s+/i,'').trim();
    if(prompt) { const reply=supportAnswer(prompt,rows.slice(-12).map(m=>({role:m.from===req.account.id?'user':'assistant',content:m.text}))); rows.push({id:crypto.randomUUID(),from:'ai',fromUser:{id:'ai',name:'KING MD AI',avatar:'',isVerified:true},text:String(reply||'I am KING MD AI. How can I help?'),createdAt:new Date().toISOString()}); }
  }
  v12Data.adminChats[key]=rows.slice(-300); saveV12();
  res.json({success:true,message:row,messages:v12FreshMessages(rows)});
});
app.get('/api/v12/announcements', requireUser, (req,res) => {
  const posts=v12Data.posts.filter(p=>!p.deletedAt).map(p=>v12PostView(p,req.account));
  res.json({success:true,posts});
});
app.post('/api/v12/announcements', requireUser, requireAnnouncementAdmin, (req,res) => {
  const b=req.body||{}, text=String(b.text||'').trim().slice(0,5000), photo=String(b.photo||'');
  if(!text && !photo) return res.status(400).json({success:false,error:'Add announcement text or a photo.'});
  if(photo && (photo.length>4_000_000 || !/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(photo))) return res.status(400).json({success:false,error:'Use an image smaller than 3 MB.'});
  const p={id:crypto.randomUUID(),authorId:req.account.id,text,photo:photo||'',createdAt:new Date().toISOString(),editedAt:null,likes:[],reposts:[],comments:[],views:0};
  v12Data.posts.unshift(p); v12Data.posts=v12Data.posts.slice(0,300); saveV12();
  res.json({success:true,post:v12PostView(p,req.account)});
});
app.put('/api/v12/announcements/:id', requireUser, requireAnnouncementAdmin, (req,res) => {
  const p=v12Data.posts.find(x=>x.id===req.params.id && !x.deletedAt);
  if(!p) return res.status(404).json({success:false,error:'Announcement not found.'});
  const b=req.body||{}, text=String(b.text==null?p.text:b.text).trim().slice(0,5000), photo=String(b.photo==null?p.photo:b.photo);
  if(!text&&!photo) return res.status(400).json({success:false,error:'Add text or a photo.'});
  if(photo && (photo.length>4_000_000 || !/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(photo))) return res.status(400).json({success:false,error:'Use an image smaller than 3 MB.'});
  p.text=text;p.photo=photo;p.editedAt=new Date().toISOString();saveV12();res.json({success:true,post:v12PostView(p,req.account)});
});
app.delete('/api/v12/announcements/:id', requireUser, requireAnnouncementAdmin, (req,res) => {
  const before=v12Data.posts.length;v12Data.posts=v12Data.posts.filter(p=>p.id!==req.params.id);
  if(before===v12Data.posts.length)return res.status(404).json({success:false,error:'Announcement not found.'});
  saveV12();res.json({success:true});
});
app.post('/api/v12/announcements/:id/view', requireUser, (req,res) => {
  const p=v12Data.posts.find(x=>x.id===req.params.id&&!x.deletedAt);if(!p)return res.status(404).json({success:false,error:'Post not found.'});
  p.views=Number(p.views||0)+1;saveV12();res.json({success:true,views:p.views});
});
app.post('/api/v12/announcements/:id/like', requireUser, (req,res) => {
  const p=v12Data.posts.find(x=>x.id===req.params.id&&!x.deletedAt);if(!p)return res.status(404).json({success:false,error:'Post not found.'});
  p.likes=Array.isArray(p.likes)?p.likes:[];const i=p.likes.indexOf(req.account.id);if(i>=0)p.likes.splice(i,1);else p.likes.push(req.account.id);
  saveV12();res.json({success:true,liked:i<0,count:p.likes.length});
});
app.post('/api/v12/announcements/:id/repost', requireUser, (req,res) => {
  const p=v12Data.posts.find(x=>x.id===req.params.id&&!x.deletedAt);if(!p)return res.status(404).json({success:false,error:'Post not found.'});
  p.reposts=Array.isArray(p.reposts)?p.reposts:[];const i=p.reposts.indexOf(req.account.id);if(i>=0)p.reposts.splice(i,1);else p.reposts.push(req.account.id);
  saveV12();res.json({success:true,reposted:i<0,count:p.reposts.length});
});
app.get('/api/v12/announcements/:id/reposts', requireUser, requireReportAdmin, (req,res) => {
  const p=v12Data.posts.find(x=>x.id===req.params.id);if(!p)return res.status(404).json({success:false,error:'Post not found.'});
  res.json({success:true,users:(p.reposts||[]).map(id=>users.find(u=>u.id===id)).filter(Boolean).map(v12User)});
});
app.post('/api/v12/announcements/:id/comments', requireUser, (req,res) => {
  const p=v12Data.posts.find(x=>x.id===req.params.id&&!x.deletedAt);if(!p)return res.status(404).json({success:false,error:'Post not found.'});
  const text=String((req.body||{}).text||'').trim().slice(0,1500),replyTo=String((req.body||{}).replyTo||'');
  if(!text)return res.status(400).json({success:false,error:'Write a comment first.'});
  if(replyTo&&!p.comments.some(c=>c.id===replyTo))return res.status(400).json({success:false,error:'Comment to reply to was not found.'});
  const c={id:crypto.randomUUID(),userId:req.account.id,text,replyTo:replyTo||null,createdAt:new Date().toISOString()};
  p.comments=Array.isArray(p.comments)?p.comments:[];p.comments.push(c);saveV12();
  res.json({success:true,comment:{...c,author:v12User(req.account)}});
});


app.get('/api/v12/admin/inbox', requireUser, requireV12Staff, (req,res) => {
  const rows=Object.entries(v12Data.adminChats).map(([key,msgs])=>{
    const [userId,adminId]=key.split(':'); if(adminId!==req.account.id)return null;
    const fresh=v12FreshMessages(msgs); if(!fresh.length)return null;
    const u=users.find(x=>x.id===userId);const last=fresh.slice(-1)[0];
    return u?{user:v12User(u),lastMessage:last?.text||(last?.photo?'📷 Photo attachment':''),updatedAt:last?.createdAt||''}:null;
  }).filter(Boolean).sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt));
  res.json({success:true,threads:rows});
});
app.get('/api/v12/admin/inbox/:userId', requireUser, requireV12Staff, (req,res) => {
  const u=users.find(x=>x.id===String(req.params.userId));if(!u)return res.status(404).json({success:false,error:'User not found.'});
  res.json({success:true,user:v12User(u),messages:v12FreshMessages(v12Data.adminChats[v12AdminChatKey(u.id,req.account.id)])});
});
app.post('/api/v12/admin/inbox/:userId', requireUser, requireV12Staff, (req,res) => {
  const u=users.find(x=>x.id===String(req.params.userId));if(!u)return res.status(404).json({success:false,error:'User not found.'});
  const body=req.body||{}, text=String(body.message||'').trim().slice(0,2000), photo=String(body.photo||'');
  if(!text&&!photo)return res.status(400).json({success:false,error:'Write a reply or attach a photo.'});
  if(photo && (photo.length>2_900_000 || !/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(photo)))return res.status(400).json({success:false,error:'Attach a supported image smaller than 2 MB.'});
  const key=v12AdminChatKey(u.id,req.account.id),rows=v12FreshMessages(v12Data.adminChats[key]);
  const row={id:crypto.randomUUID(),from:req.account.id,fromUser:v12User(req.account),text,photo:photo||'',createdAt:new Date().toISOString()};
  rows.push(row);v12Data.adminChats[key]=rows.slice(-300);saveV12();res.json({success:true,message:row});
});
app.get('/api/v12/profile/:username/reposts', requireUser, (req,res) => {
  const u=findUsername(req.params.username);if(!u)return res.status(404).json({success:false,error:'User not found.'});
  const items=v12Data.posts.filter(p=>(p.reposts||[]).includes(u.id)&&!p.deletedAt).map(p=>v12PostView(p,req.account));
  res.json({success:true,posts:items});
});


// ===== Compatibility APIs required by the existing KING MD V4 admin and announcement screens =====
const HOLD_NUMBERS_FILE = path.join(DATA_DIR, 'hold-numbers.json');
let holdNumbers = loadJsonFile(HOLD_NUMBERS_FILE, []);
if (!Array.isArray(holdNumbers)) holdNumbers = [];
function saveHoldNumbers() { saveJsonFile(HOLD_NUMBERS_FILE, holdNumbers); }

function requireAnnouncementAdmin(req, res, next) {
  const u = req.account;
  if (!isAdminAccount(u)) return res.status(403).json({ success: false, error: 'Admin only' });
  if (!u.isOwner && !isOwner(u.email, u.phone, u.githubUsername) &&
      Array.isArray(u.adminPermissions) && !u.adminPermissions.includes('announcements')) {
    return res.status(403).json({ success: false, error: 'Your admin role does not include announcements access. Ask the owner to update your permissions.' });
  }
  next();
}

// The statistics screen expects a stable object even when optional payment providers are not configured.
app.get('/api/admin/dashboard', requireUser, adminOnly, (req, res) => {
  try {
    const now = new Date(), day = now.toISOString().slice(0, 10);
    const todayRows = (rows) => (Array.isArray(rows) ? rows : []).filter(x => String(x.createdAt || x.date || '').slice(0, 10) === day);
    const todayPayments = todayRows(payments);
    const todayReports = todayRows(supportReports);
    const todayBots = todayRows(botRecords);
    const todayUsers = todayRows(users);
    const todayRevenue = todayPayments.filter(x => x.status === 'paid' || x.status === 'success' || x.paid === true)
      .reduce((n, x) => n + (Number(x.amount || x.total || x.ksh || 0) || 0), 0);
    const counts = countBots();
    const totalUsers = users.length;
    const premium = users.filter(u => isPremiumUser(u)).length;
    const series = Array.from({ length: 14 }, (_, i) => {
      const d = new Date(now); d.setDate(now.getDate() - (13 - i));
      const key = d.toISOString().slice(0, 10);
      const pick = rows => (Array.isArray(rows) ? rows : []).filter(x => String(x.createdAt || x.date || '').slice(0, 10) === key);
      return { day: key, date: key, revenue: pick(payments).filter(x => x.status === 'paid' || x.status === 'success' || x.paid === true).reduce((n,x)=>n+(Number(x.amount||x.total||x.ksh||0)||0),0),
        signups: pick(users).length, reactions: 0 };
    });
    const onlineNow = counts.online;
    const appToday = todayUsers.filter(u => u.platform === 'app' || u.source === 'app').length;
    res.json({ success: true, day,
      today: { revenue: todayRevenue, payments: todayPayments.length, failedPayments: todayPayments.filter(x => x.status === 'failed').length,
        revenueBy: { korapay: { payments: 0, money: 0 }, flutterwave: { payments: 0, money: 0 } },
        signups: todayUsers.length, reactions: 0, reactReq: 0, votes: 0, voteReq: 0, deployed: todayBots.length, reports: todayReports.length },
      total: { users: totalUsers, premium, premiumSoon: users.filter(u => { const t=Date.parse(u.premiumUntil||u.proPlanUntil||''); return t>Date.now() && t<Date.now()+7*86400000; }).length,
        revenue: payments.filter(x => x.status === 'paid' || x.status === 'success' || x.paid === true).reduce((n,x)=>n+(Number(x.amount||x.total||x.ksh||0)||0),0),
        payments: payments.length, reactions: 0, deployed: botRecords.length, walletCoins: users.reduce((n,u)=>n+(Number(u.coins||u.kmCoins||0)||0),0) },
      online: { site: 0, app: 0, now: onlineNow }, app: { usersToday: appToday, guestsToday: 0, newToday: appToday, today: appToday },
      series, balances: { korapay: 0, flutterwave: 0 }, at: Date.now() });
  } catch (e) {
    console.error('[admin dashboard]', e);
    res.status(500).json({ success: false, error: 'Could not build dashboard statistics.' });
  }
});

// Hold-number list/create/release. This is separate from user-account freezes.
app.get('/api/admin/freezes', requireUser, adminOnly, (req, res) => res.json({ success: true, freezes: holdNumbers }));
app.post('/api/admin/freezes', requireUser, adminOnly, (req, res) => {
  const number = normalizePhone((req.body || {}).number || '');
  const reason = String((req.body || {}).reason || '').trim().slice(0, 200);
  if (!/^\d{8,15}$/.test(number)) return res.status(400).json({ success: false, error: 'Enter a valid phone number with country code.' });
  if (holdNumbers.some(x => normalizePhone(x.number) === number)) return res.status(409).json({ success: false, error: 'That number is already on hold.' });
  const row = { number, reason, frozenAt: new Date().toISOString(), frozenBy: req.account.username || req.account.email || 'Admin' };
  holdNumbers.unshift(row); saveHoldNumbers(); res.status(201).json({ success: true, freeze: row, freezes: holdNumbers });
});
app.delete('/api/admin/freezes/:number', requireUser, adminOnly, (req, res) => {
  const number = normalizePhone(req.params.number || ''), before = holdNumbers.length;
  holdNumbers = holdNumbers.filter(x => normalizePhone(x.number) !== number);
  if (before === holdNumbers.length) return res.status(404).json({ success: false, error: 'Held number not found.' });
  saveHoldNumbers(); res.json({ success: true, freezes: holdNumbers });
});

// The project currently stores external engine URLs, not provider API keys. Return a valid
// empty account list rather than fabricating host-account dates or key health.
app.get('/api/admin/heroku', requireUser, adminOnly, (req, res) => {
  res.json({ success: true, accounts: [], notice: 'This deployment uses registered external bot servers. No provider account keys are stored in the site.' });
});

// Bot-site builder has no persistence/deployment service in this source package yet.
// Return an intentional development state instead of a broken missing-route error.
app.get('/api/botsite/info', (req, res) => {
  const u = currentUser(req);
  res.json({ success: false, dev: true, open: false, mine: [], colours: ['#7c3aed', '#ec4899', '#0ea5e9'],
    error: 'The Bot Site builder is not enabled in this deployment yet.' });
});

// Existing public Announcements UI calls /api/ann/* and /api/admin/ann.
// Reuse the persistent v12 post store so existing posts remain intact.
function annUiView(p, me) {
  const author = users.find(u => u.id === p.authorId) || { username: 'KING MD', avatar: '/logo.png' };
  const likes = Array.isArray(p.likes) ? p.likes : [], reposts = Array.isArray(p.reposts) ? p.reposts : [];
  const comments = Array.isArray(p.comments) ? p.comments : [];
  return { id: p.id, text: p.text || '', image: p.photo || '', imgW: p.imgW || 0, imgH: p.imgH || 0,
    by: { username: author.username || author.name || 'KING MD', photo: author.avatar || author.photo || '/logo.png' },
    createdAt: p.createdAt, editedAt: p.editedAt || null, pinned: !!p.pinned,
    likes: likes.length, liked: !!(me && likes.includes(me.id)), reposts: reposts.length,
    reposted: !!(me && reposts.includes(me.id)), comments: comments.length, commentsOn: p.commentsOn !== false,
    views: Number(p.views || 0),
    giftCoins: (Array.isArray(p.gifts) ? p.gifts : []).reduce((n,g)=>n+Number(g.amount||0),0),
    giftCount: (Array.isArray(p.gifts) ? p.gifts : []).length,
    topGifters: Object.values((Array.isArray(p.gifts)?p.gifts:[]).reduce((a,g)=>{ const k=g.fromUserId; if(!a[k]) a[k]={username:g.fromUsername||'User',coins:0,gifts:0}; a[k].coins+=Number(g.amount||0); a[k].gifts++; return a; },{})).sort((a,b)=>b.coins-a.coins).slice(0,3) };
}
function annCanPost(u) {
  return !!(u && isAdminAccount(u) && (isOwner(u.email, u.phone, u.githubUsername) ||
    !Array.isArray(u.adminPermissions) || u.adminPermissions.includes('announcements')));
}
app.get('/api/ann/unread', (req, res) => {
  const u = currentUser(req); const since = u && Date.parse(u.annSeenAt || '') || 0;
  const count = v12Data.posts.filter(p => !p.deletedAt && Date.parse(p.createdAt || '') > since).length;
  res.json({ success: true, count });
});
app.post('/api/ann/seen', requireUser, (req, res) => {
  req.account.annSeenAt = new Date().toISOString(); saveUsers(); res.json({ success: true });
});
app.get('/api/ann/posts', (req, res) => {
  const me = currentUser(req), before = String(req.query.before || '');
  let rows = v12Data.posts.filter(p => !p.deletedAt);
  if (before) { const at = rows.findIndex(p => p.id === before); if (at >= 0) rows = rows.slice(at + 1); }
  const page = rows.slice(0, 20);
  res.json({ success: true, canPost: annCanPost(me), posts: page.map(p => annUiView(p, me)), more: rows.length > page.length });
});
app.post('/api/admin/ann', requireUser, requireAnnouncementAdmin, (req, res) => {
  const b = req.body || {}, text = String(b.text || '').trim().slice(0, 4000), image = String(b.image || '');
  if (!text && !image) return res.status(400).json({ success: false, error: 'Write an announcement or add a picture.' });
  if (image && (image.length > 4_000_000 || !/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(image)))
    return res.status(400).json({ success: false, error: 'Use an image smaller than 3 MB.' });
  const p = { id: crypto.randomUUID(), authorId: req.account.id, text, photo: image, imgW: Number(b.imgW)||0, imgH: Number(b.imgH)||0,
    commentsOn: b.commentsOn !== false, createdAt: new Date().toISOString(), editedAt: null, likes: [], reposts: [], comments: [], views: 0 };
  v12Data.posts.unshift(p); v12Data.posts = v12Data.posts.slice(0, 300); saveV12();
  res.status(201).json({ success: true, post: annUiView(p, req.account) });
});
app.put('/api/admin/ann/:id', requireUser, requireAnnouncementAdmin, (req, res) => {
  const p = v12Data.posts.find(x => x.id === req.params.id && !x.deletedAt);
  if (!p) return res.status(404).json({ success: false, error: 'Announcement not found.' });
  const b = req.body || {};
  if (b.text != null) p.text = String(b.text).trim().slice(0, 4000);
  if (b.commentsOn != null) p.commentsOn = !!b.commentsOn;
  if (!p.text && !p.photo) return res.status(400).json({ success: false, error: 'An announcement cannot be empty.' });
  p.editedAt = new Date().toISOString(); saveV12(); res.json({ success: true, post: annUiView(p, req.account) });
});
app.delete('/api/admin/ann/:id', requireUser, requireAnnouncementAdmin, (req, res) => {
  const p = v12Data.posts.find(x => x.id === req.params.id);
  if (!p) return res.status(404).json({ success: false, error: 'Announcement not found.' });
  p.deletedAt = new Date().toISOString(); saveV12(); res.json({ success: true });
});
app.post('/api/ann/posts/:id/gift', requireUser, (req,res)=>{
  const p=v12Data.posts.find(x=>x.id===req.params.id&&!x.deletedAt); if(!p) return res.status(404).json({success:false,error:'Post not found.'});
  const def=VIRTUAL_GIFT_CATALOG.find(x=>x.id===String((req.body||{}).giftId||'')); if(!def) return res.status(400).json({success:false,error:'Choose a valid gift.'});
  const author=users.find(u=>u.id===p.authorId); if(!author) return res.status(404).json({success:false,error:'Post author not found.'});
  if(author.id===req.account.id) return res.status(400).json({success:false,error:'You cannot gift your own post.'});
  if(Number(req.account.coins||0)<def.amount) return res.status(400).json({success:false,error:'Not enough coins. Your balance is '+Number(req.account.coins||0)+'.'});
  const now=new Date().toISOString(), gift={id:crypto.randomUUID(),giftId:def.id,giftName:def.name,emoji:def.emoji,fromUserId:req.account.id,fromUsername:req.account.username,toUserId:author.id,toUsername:author.username,postId:p.id,amount:def.amount,message:String((req.body||{}).message||'').trim().slice(0,120),status:'accepted',targetType:'post',createdAt:now,acceptedAt:now};
  req.account.coins-=def.amount; author.coins=Number(author.coins||0)+Math.max(0,def.amount-1);
  p.gifts=Array.isArray(p.gifts)?p.gifts:[];p.gifts.unshift(gift);p.gifts=p.gifts.slice(0,500);
  v12Data.gifts.unshift(gift);v12Data.gifts=v12Data.gifts.slice(0,5000);
  giftCoinHistory(req.account,'Gift sent',-def.amount,'🎁 '+def.name+' to announcement post',gift.id);
  giftCoinHistory(author,'Post gift received',Math.max(0,def.amount-1),'🎁 '+def.name+' on your announcement',gift.id);
  addUserNotification(author,'gift_received','Your announcement received a gift','@'+req.account.username+' sent '+def.emoji+' '+def.name+' to your post.',{giftId:gift.id,postId:p.id});
  saveUsers();saveV12();res.json({success:true,gift,balance:req.account.coins,post:annUiView(p,req.account),level:gifterProgress(req.account.id)});
});
app.post('/api/ann/posts/:id/like', requireUser, (req, res) => {
  const p = v12Data.posts.find(x => x.id === req.params.id && !x.deletedAt); if (!p) return res.status(404).json({ success:false,error:'Post not found.' });
  p.likes = Array.isArray(p.likes) ? p.likes : []; const i = p.likes.indexOf(req.account.id);
  if (i >= 0) p.likes.splice(i,1); else p.likes.push(req.account.id);
  saveV12(); res.json({ success:true, liked:i<0, count:p.likes.length });
});
app.post('/api/ann/posts/:id/repost', requireUser, (req, res) => {
  const p = v12Data.posts.find(x => x.id === req.params.id && !x.deletedAt); if (!p) return res.status(404).json({ success:false,error:'Post not found.' });
  p.reposts = Array.isArray(p.reposts) ? p.reposts : []; const i = p.reposts.indexOf(req.account.id);
  if (i >= 0) p.reposts.splice(i,1); else p.reposts.push(req.account.id);
  saveV12(); res.json({ success:true, reposted:i<0, count:p.reposts.length });
});
app.post('/api/ann/posts/:id/view', (req, res) => {
  const p = v12Data.posts.find(x => x.id === req.params.id && !x.deletedAt); if (!p) return res.status(404).json({ success:false,error:'Post not found.' });
  p.views = Number(p.views||0)+1; saveV12(); res.json({ success:true, views:p.views });
});
app.get('/api/ann/posts/:id/comments', (req, res) => {
  const p = v12Data.posts.find(x => x.id === req.params.id && !x.deletedAt); if (!p) return res.status(404).json({ success:false,error:'Post not found.' });
  res.json({ success:true, comments:(p.comments||[]).map(c=>({ ...c, by: v12User(users.find(u=>u.id===c.userId)||{username:'User'}) })) });
});
app.post('/api/ann/posts/:id/comments', requireUser, (req, res) => {
  const p = v12Data.posts.find(x => x.id === req.params.id && !x.deletedAt); if (!p) return res.status(404).json({ success:false,error:'Post not found.' });
  const text = String((req.body||{}).text||'').trim().slice(0,500); if (!text) return res.status(400).json({success:false,error:'Write a comment first.'});
  const c = { id:crypto.randomUUID(), userId:req.account.id, text, createdAt:new Date().toISOString(), likes:[] };
  p.comments = Array.isArray(p.comments) ? p.comments : []; p.comments.push(c); saveV12();
  res.json({success:true,comment:{...c,by:v12User(req.account)}});
});
app.get('/api/ann/reposts/:username', (req, res) => {
  const u = findUsername(req.params.username); if (!u) return res.status(404).json({success:false,error:'User not found.'});
  const posts = v12Data.posts.filter(p=>(p.reposts||[]).includes(u.id)&&!p.deletedAt).map(p=>annUiView(p,u));
  res.json({success:true,posts});
});


// ===== ADMIN PREMIUM NUMBER APIs (used by the admin dashboard) =====
app.get('/api/admin/premium', requireUser, adminOnly, (req, res) => {
  const now = Date.now();
  const numbers = premiumNumberData.numbers.map(x => {
    const until = Date.parse(x.until || '') || 0;
    const keepUntil = Date.parse(x.keepUntil || '') || 0;
    return { ...x, owner: x.owner || premiumNumberOwner(x.number),
      kind: until > now ? 'active' : (keepUntil > now ? 'recent' : 'history') };
  });
  const history = premiumNumberData.history.map(x => ({ ...x, kind: 'history' }));
  res.json({ success: true, numbers, history, counts: {
    active: numbers.filter(x => x.kind === 'active').length,
    recent: numbers.filter(x => x.kind === 'recent').length,
    history: history.length
  }});
});
app.post('/api/admin/premium/grant', requireUser, adminOnly, (req, res) => {
  const number = premiumNumberDigits(req.body && req.body.number);
  const amount = Math.max(1, Math.min(24, Number(req.body && req.body.amount) || 1));
  const unit = String(req.body && req.body.unit || 'month').toLowerCase();
  if (number.length < 8) return res.status(400).json({ success: false, error: 'Enter the full WhatsApp number with country code.' });
  if (!['month', 'week'].includes(unit)) return res.status(400).json({ success: false, error: 'Choose months or weeks.' });
  let row = premiumNumberData.numbers.find(x => x.number === number);
  const oldUntil = row && Date.parse(row.until || '') > Date.now() ? Date.parse(row.until) : Date.now();
  const until = new Date(oldUntil + amount * (unit === 'week' ? 7 : 30) * 86400000).toISOString();
  if (!row) { row = { number, createdAt: new Date().toISOString() }; premiumNumberData.numbers.push(row); }
  Object.assign(row, { until, keepUntil: null, revoked: false, grantedBy: req.account.username || 'admin', owner: premiumNumberOwner(number) });
  const linked = users.find(u => premiumNumberDigits(u.phone) === number || premiumNumberDigits(u.boundNumber) === number);
  if (linked && !isAdminAccount(linked)) {
    linked.isPremium = true; linked.proPlan = true; linked.premiumUntil = until; linked.proPlanUntil = until;
    linked.boundNumber = number; saveUsers();
  }
  premiumNumberLog('grant', number, { amount, unit, until, by: req.account.username || '' });
  savePremiumNumbers();
  res.json({ success: true, number, until });
});
app.post('/api/admin/premium/revoke', requireUser, adminOnly, (req, res) => {
  const number = premiumNumberDigits(req.body && req.body.number);
  const row = premiumNumberData.numbers.find(x => x.number === number);
  if (!row) return res.status(404).json({ success: false, error: 'Premium number not found.' });
  row.revoked = true; row.keepUntil = new Date(Date.now() + 7 * 86400000).toISOString();
  row.until = new Date(0).toISOString();
  users.forEach(u => { if (premiumNumberDigits(u.boundNumber) === number && !isAdminAccount(u)) {
    u.isPremium = false; u.proPlan = false; u.premiumUntil = null; u.proPlanUntil = null; u.boundNumber = '';
  }});
  saveUsers();
  premiumNumberLog('revoke', number, { by: req.account.username || '' });
  savePremiumNumbers(); res.json({ success: true });
});
app.post('/api/admin/premium/replace', requireUser, adminOnly, (req, res) => {
  const from = premiumNumberDigits(req.body && req.body.from), to = premiumNumberDigits(req.body && req.body.to);
  if (from.length < 8 || to.length < 8 || from === to) return res.status(400).json({ success: false, error: 'Enter two different full phone numbers.' });
  const row = premiumNumberData.numbers.find(x => x.number === from);
  if (!row) return res.status(404).json({ success: false, error: 'Premium number not found.' });
  if (premiumNumberData.numbers.some(x => x.number === to)) return res.status(409).json({ success: false, error: 'The replacement number already has a Premium record.' });
  row.number = to; row.owner = premiumNumberOwner(to);
  users.forEach(u => { if (premiumNumberDigits(u.boundNumber) === from) u.boundNumber = to; });
  saveUsers();
  premiumNumberLog('replace', to, { from, by: req.account.username || '' });
  savePremiumNumbers(); res.json({ success: true, number: to, until: row.until });
});
app.delete('/api/admin/premium/history/:number', requireUser, adminOnly, (req, res) => {
  const number = premiumNumberDigits(req.params.number);
  const before = premiumNumberData.history.length;
  premiumNumberData.history = premiumNumberData.history.filter(x => x.number !== number);
  premiumNumberData.numbers = premiumNumberData.numbers.filter(x => x.number !== number || Date.parse(x.until || '') > Date.now());
  savePremiumNumbers(); res.json({ success: true, removed: before - premiumNumberData.history.length });
});
app.post('/api/admin/number/detach', requireUser, adminOnly, (req, res) => {
  const number = premiumNumberDigits(req.body && req.body.number);
  if (number.length < 8) return res.status(400).json({ success: false, error: 'Enter the full phone number with country code.' });
  let changed = false;
  users.forEach(u => { if (premiumNumberDigits(u.boundNumber) === number) {
    u.boundNumber = ''; changed = true;
  }});
  if (changed) saveUsers();
  res.json({ success: true, message: changed ? 'The number has been detached from its account.' : 'No account was linked to that number.' });
});
app.get('/api/admin/users/:userId/premium-log', requireUser, adminOnly, (req, res) => {
  const u = users.find(x => x.id === req.params.userId);
  if (!u) return res.status(404).json({ success: false, error: 'User not found.' });
  const numbers = premiumNumberData.numbers.filter(x => premiumNumberDigits(x.number) === premiumNumberDigits(u.phone) ||
    premiumNumberDigits(x.number) === premiumNumberDigits(u.boundNumber));
  const log = premiumNumberData.history.filter(x => numbers.some(n => n.number === x.number))
    .map(x => ({ ...x, action: x.action === 'grant' ? 'grant' : 'revoke' }));
  res.json({ success: true, user: publicUser(u), numbers, log });
});


// Compatibility endpoints used by the Messages screen for both ordinary users and staff.
app.get('/api/dm/admins', requireUser, (req, res) => {
  const list = users.filter(u => isV12Staff(u) && u.id !== req.account.id).map(u => ({
    id: u.id, username: u.username || u.name || 'Admin', photo: u.photo || u.avatar || '',
    verified: true, badges: { admin: true, verified: true, premium: isPremiumUser(u) }
  }));
  res.json({ success: true, admins: list });
});
app.get('/api/dm/inbox', requireUser, (req, res) => {
  const staff = isV12Staff(req.account);
  const all = Object.entries(v12Data.adminChats || {}).flatMap(([key, messages]) => {
    const [userId, adminId] = key.split(':');
    if (!staff && userId !== req.account.id) return [];
    const fresh = v12FreshMessages(messages);
    const user = users.find(x => x.id === userId);
    const admin = users.find(x => x.id === adminId);
    if (!user || !admin || !fresh.length) return [];
    const last = fresh[fresh.length - 1];
    return [{ id: staff ? userId : 'me', userId, username: staff ? (user.username || user.name || 'User') : (admin.username || admin.name || 'Admin'),
      photo: staff ? (user.photo || user.avatar || '') : (admin.photo || admin.avatar || ''), adminId, adminName: admin.username || admin.name || 'Admin',
      text: last.text || (last.photo ? '📷 Photo attachment' : ''), at: last.createdAt || '',
      from: last.from === adminId ? 'admin' : 'user', read: !!last.read,
      unread: fresh.filter(m => m.from === (staff ? userId : adminId) && !m.read).length,
      badges: staff ? { verified: !!user.isVerified, premium: isPremiumUser(user), admin: false } : { verified: true, premium: isPremiumUser(admin), admin: true } }];
  });
  all.sort((a,b) => Date.parse(b.at || 0) - Date.parse(a.at || 0));
  res.json({ success: true, admin: staff, threads: all });
});

// Bot-engine lookup for the authoritative Premium number list.
app.get('/api/bot/premium-status', (req, res) => {
  if (String(req.headers['x-pair-bridge-key'] || '') !== PAIR_BRIDGE_KEY) return res.status(401).json({ success: false, error: 'Unauthorized.' });
  const number = premiumNumberDigits(req.query.number || '');
  if (!/^\\d{8,15}$/.test(number)) return res.status(400).json({ success: false, error: 'Invalid bot number.' });
  const row = premiumNumberData.numbers.find(x => premiumNumberDigits(x.number) === number && !x.revoked && (Date.parse(x.until || '') || 0) > Date.now());
  return res.json({ success: true, premium: !!row, number, until: row ? row.until : null });
});

// ===== MANAGE BOT API (the app settings screen calls these routes) =====
app.get('/api/managebot/attempts', (req, res) => res.json({ success: true, attemptsLeft: 5, max: 5 }));
app.post('/api/managebot/logout', (req, res) => res.json({ success: true }));

app.post('/api/managebot/update', (req, res) => {
  const auth = manageBotRequestIdentity(req);
  if (!auth) return res.status(401).json({ success: false, error: 'Manage Bot session expired. Sign in again.' });
  const { number } = auth;
  const feature = String(req.body.feature || '').trim();
  const value = req.body.value;
  const allowed = new Set(['mode','prefix','statusReactEmoji','autotyping','autorecording','anticall','antidelete','autostatusview','autostatusreact','autoreact','menutag','infotip',
    'antilink','antibot','antitaggroup','antichfwd','antibadword','antispam','welcome','goodbye','ghostMode','useOwnName','hideWatermark','hideHeader','groupPrivate','groupAllow','botName','ownerName','channelLink']);
  const s = getManageBotSettings(number);
  if (!feature || !allowed.has(feature) && !feature.startsWith('g:')) return res.status(400).json({ success: false, error: 'Unsupported setting.' });
  if (feature.startsWith('g:')) {
    const key = feature.slice(2);
    if (!['antilink','antibot','antitaggroup','antichfwd','antibadword','antispam'].includes(key)) return res.status(400).json({ success: false, error: 'Unsupported group setting.' });
    s.features[key] = !!value;
  } else if (feature === 'mode') {
    if (!['public','private'].includes(String(value))) return res.status(400).json({ success: false, error: 'Invalid bot mode.' });
    s.mode = String(value);
  } else if (feature === 'prefix') {
    const list = (Array.isArray(value) ? value : [value]).map(x => String(x || '')).filter(x => /^[^A-Za-z0-9\s"'`]{1}$/.test(x));
    s.prefix = ['.'].concat([...new Set(list.filter(x => x !== '.'))]);
  } else if (['botName','ownerName','channelLink'].includes(feature)) {
    s.owner[feature] = String(value || '').slice(0, 500);
  } else if (['autotyping','autorecording','anticall','antidelete','autostatusview','autostatusreact','autoreact','menutag','infotip'].includes(feature)) {
    s.features[feature] = !!value;
  } else {
    s[feature] = value;
  }
  manageBotSettings[number] = s; saveManageBotSettings();
  return res.json({ success: true, settings: s });
});

app.get('/api/managebot/premium', (req, res) => {
  const auth = manageBotRequestIdentity(req);
  if (!auth) return res.status(401).json({ success: false, error: 'Manage Bot session expired. Sign in again.' });
  const n = auth.number, s = getManageBotSettings(n), premium = isBotNumberPremium(n);
  return res.json({ success: true, premium, outdated: false, whatsappName: '', botName: s.owner.botName || '',
    ownerName: s.owner.ownerName || '', channelLink: s.owner.channelLink || '', useOwnName: !!s.useOwnName,
    hideWatermark: !!s.hideWatermark, hideHeader: !!s.hideHeader, groupPrivate: !!s.groupPrivate,
    groupAllow: Array.isArray(s.groupAllow) ? s.groupAllow : [], ghostMode: !!s.ghostMode,
    channelReact: !!s.channelReact, pollVote: !!s.pollVote, welcomeMessage: s.premium.welcomeMessage || '',
    goodbyeMessage: s.premium.goodbyeMessage || '', anticallMessage: s.premium.anticallMessage || '',
    hasPicture: false });
});
app.post('/api/managebot/premium', (req, res) => {
  const auth = manageBotRequestIdentity(req);
  if (!auth) return res.status(401).json({ success: false, error: 'Manage Bot session expired. Sign in again.' });
  if (!isBotNumberPremium(auth.number)) return res.status(403).json({ success: false, error: 'Premium is not active for this bot number.' });
  const s = getManageBotSettings(auth.number), b = req.body || {};
  for (const k of ['useOwnName','hideWatermark','hideHeader','groupPrivate','ghostMode','channelReact','pollVote']) if (b[k] !== undefined) s[k] = !!b[k];
  for (const k of ['botName','ownerName','channelLink']) if (b[k] !== undefined) s.owner[k] = String(b[k] || '').slice(0, 500);
  for (const k of ['welcomeMessage','goodbyeMessage','anticallMessage']) if (b[k] !== undefined) s.premium[k] = String(b[k] || '').slice(0, 2000);
  if (Array.isArray(b.groupAllow)) s.groupAllow = b.groupAllow.map(x => String(x).slice(0, 100)).slice(0, 100);
  manageBotSettings[auth.number] = s; saveManageBotSettings();
  return res.json({ success: true });
});
app.get('/api/managebot/usage', async (req, res) => {
  const auth = manageBotRequestIdentity(req);
  if (!auth) return res.status(401).json({ success: false, error: 'Manage Bot session expired. Sign in again.' });
  const premium = isBotNumberPremium(auth.number);
  const status = (await fetchBotStatuses([auth.number], [auth.record]))[auth.number] || { info: null, available: false };
  const state = !status.available ? 'checking' : (status.info ? normalizeBotState(status.info.state, status.info) : 'offline');
  const online = state === 'online';
  return res.json({ success: true, locked: !premium, outdated: false, online, state, uptimeSec: 0, total: 0, top: [], entries: [] });
});
app.post('/api/managebot/bot-service', (req, res) => {
  const auth = manageBotRequestIdentity(req);
  if (!auth) return res.status(401).json({ success: false, error: 'Manage Bot session expired. Sign in again.' });
  if (!isBotNumberPremium(auth.number)) return res.status(403).json({ success: false, error: 'Premium is not active for this bot number.' });
  const kind = String(req.body.kind || '');
  if (!['react','vote'].includes(kind)) return res.status(400).json({ success: false, error: 'Unknown service.' });
  const s = getManageBotSettings(auth.number);
  if (kind === 'react') s.channelReact = !!req.body.on; else s.pollVote = !!req.body.on;
  manageBotSettings[auth.number] = s; saveManageBotSettings();
  return res.json({ success: true, react: !!s.channelReact, vote: !!s.pollVote });
});

// ===== 404 FOR API =====
app.use('/api', (req, res) => res.status(404).json({ success: false, error: 'API not found: ' + req.path }));

// ===== FIX Cannot GET /settings / /sett =====
// These are NOT real files, they are pages inside app.html
app.get(['/sett', '/settings', '/setting', '/app', '/bot-panel', '/botpanel', '/manage-bot', '/managebot', '/deploy', '/premium', '/channel', '/services', '/profile', '/community'], (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'app.html'));
});

app.get(['/', '/index', '/index.html'], (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

// SPA fallback - any other page that is NOT /api and NOT a file -> send app.html
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  if (req.path.includes('.')) return next();
  res.sendFile(path.join(PUBLIC_DIR, 'app.html'));
});

// ===== START =====
// Vercel imports this Express app as a serverless handler; only traditional
// Node hosts should open a listening socket.
if (require.main === module) {
  app.listen(PORT, () => console.log('KING MD V4 running on ' + PORT + ' - Engine: ' + ENGINE_URL));
}
module.exports = app;
// ===== KING MD V4 - FULL server.js - END =====
