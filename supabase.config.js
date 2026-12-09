'use strict';
// Server-side Supabase client. Public URL may come from config.js; private key must
// be supplied as a runtime secret and must never be committed to source control.
const { createClient } = require('@supabase/supabase-js');
const publicConfig = require('./config');
const SUPABASE_URL = String(process.env.SUPABASE_URL || publicConfig.SUPABASE_URL || '').trim();
const SUPABASE_SERVICE_ROLE_KEY = String(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || publicConfig.SUPABASE_SECRET_KEY || '').trim();
const hasProjectUrl = /^https:\/\/[^/]+\.supabase\.co\/?$/.test(SUPABASE_URL);
const SUPABASE_CONFIGURED = Boolean(hasProjectUrl && SUPABASE_SERVICE_ROLE_KEY);
function createSupabaseClient() {
  if (!SUPABASE_CONFIGURED) return null;
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { 'x-application-name': 'KING-MD-V4' } }
  });
}
module.exports = { createSupabaseClient, SUPABASE_CONFIGURED };
