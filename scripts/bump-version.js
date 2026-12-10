'use strict';

const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');
const config = require('../config');

const versionFile = path.join(__dirname, '..', 'version.json');

// Vercel environment variables take precedence, while config.js remains a
// supported fallback for local/other deployments.
const supabaseUrl = String(
  process.env.SUPABASE_URL ||
  config.SUPABASE_URL ||
  ''
).trim();

const supabaseKey = String(
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  config.SUPABASE_SECRET_KEY ||
  ''
).trim();

function readLocalVersion() {
  try {
    const value = JSON.parse(fs.readFileSync(versionFile, 'utf8'));
    return String(value.version || 'v3.0.7');
  } catch {
    return 'v3.0.7';
  }
}

function incrementVersion(version) {
  const match = /^v(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (match) {
    const parts = match.slice(1).map(Number);
    parts[2] += 1;
    if (parts[2] >= 100) {
      parts[2] = 0;
      parts[1] += 1;
    }
    if (parts[1] >= 100) {
      parts[1] = 0;
      parts[0] += 1;
    }
    return `v${parts.join('.')}`;
  }

  const legacy = /^v(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (legacy) {
    const parts = legacy.slice(1).map(Number);
    parts[3] += 1;
    if (parts[3] >= 10) {
      parts[3] = 0;
      parts[2] += 1;
    }
    if (parts[2] >= 10) {
      parts[2] = 0;
      parts[1] += 1;
    }
    if (parts[1] >= 10) {
      parts[1] = 0;
      parts[0] += 1;
    }
    return `v${parts.join('.')}`;
  }

  return 'v3.0.8';
}

function saveVersion(version, source) {
  const output = {
    name: config.APP_NAME || 'KING MD V4',
    version,
    updatedAt: new Date().toISOString(),
    versionSource: source
  };
  const temporaryFile = `${versionFile}.tmp`;
  fs.writeFileSync(temporaryFile, `${JSON.stringify(output, null, 2)}\n`, { mode: 0o644 });
  fs.renameSync(temporaryFile, versionFile);
  return output;
}

async function main() {
  const hasValidUrl = /^https:\/\/[^/]+\.supabase\.co\/?$/.test(supabaseUrl);

  if (hasValidUrl && supabaseKey) {
    try {
      const supabase = createClient(supabaseUrl, supabaseKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false
        }
      });

      const { data, error } = await supabase.rpc('bump_king_md_version');
      if (error) throw error;

      const result = Array.isArray(data) ? data[0] : data;
      const version = String(result && result.version || '');
      if (!/^v\d+\.\d+\.\d+$/.test(version)) {
        throw new Error('Supabase returned an invalid KING MD version.');
      }

      const output = saveVersion(version, 'supabase');
      process.stdout.write(`[KING MD version] Persistent version is now ${output.version}\n`);
      return;
    } catch (error) {
      // Do not block a Vercel deployment because the optional persistent
      // counter is temporarily unavailable. The warning makes the fallback
      // explicit; a valid service-role key and SQL function restore persistence.
      process.stderr.write(
        `[KING MD version] Supabase counter unavailable: ${error.message || error}\n` +
        '[KING MD version] Using local version fallback for this build. Check SUPABASE_URL, ' +
        'SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY), and database/app_state.sql.\n'
      );
    }
  } else {
    process.stderr.write(
      '[KING MD version] Supabase credentials are missing or the URL is invalid. ' +
      'Using local version fallback for this build.\n'
    );
  }

  const nextVersion = incrementVersion(readLocalVersion());
  const output = saveVersion(nextVersion, 'local-fallback');
  process.stdout.write(`[KING MD version] Build continues with ${output.version} (local fallback)\n`);
}

main().catch(error => {
  console.error('[KING MD version] Build failed:', error.message || error);
  process.exitCode = 1;
});
