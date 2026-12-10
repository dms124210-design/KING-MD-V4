'use strict';
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');
const config = require('../config');
const file = path.join(__dirname, '..', 'version.json');

async function main() {
  const url = String(config.SUPABASE_URL || '').trim();
  const key = String(config.SUPABASE_SECRET_KEY || '').trim();
  if (!/^https:\/\/[^/]+\.supabase\.co\/?$/.test(url) || !key) {
    throw new Error('Supabase version storage is not configured. Check the server-only config.js file.');
  }
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await supabase.rpc('bump_king_md_version');
  if (error) {
    throw new Error('Could not increment the persistent version. Run database/app_state.sql in Supabase SQL Editor first. ' + error.message);
  }
  const result = Array.isArray(data) ? data[0] : data;
  if (!result || !/^v\d+\.\d+\.\d+$/.test(String(result.version || ''))) {
    throw new Error('Supabase returned an invalid KING MD version.');
  }
  const output = { name: result.name || 'KING MD V4', version: result.version, updatedAt: result.updatedAt || result.updated_at || new Date().toISOString() };
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(output, null, 2) + '\n', { mode: 0o644 });
  fs.renameSync(tmp, file);
  process.stdout.write('[KING MD] Persistent version is now ' + output.version + '\n');
}

main().catch(error => { console.error('[KING MD version]', error.message || error); process.exitCode = 1; });
