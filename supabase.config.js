'use strict';
// Server-side Supabase client. All configuration is read from config.js only.
// Keep this file server-only; never import it from browser code.
const { createClient } = require('@supabase/supabase-js');
const publicConfig = require('./config');
const SUPABASE_URL = String(publicConfig.SUPABASE_URL || '').trim();
const SUPABASE_SERVICE_ROLE_KEY = String(publicConfig.SUPABASE_SECRET_KEY || '').trim();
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
