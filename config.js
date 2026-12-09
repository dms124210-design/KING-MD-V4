'use strict';
// SERVER-ONLY configuration. Never move this file into public/ or import it in browser code.
// Keep real credentials private. Values here are server-side and must not be committed publicly.
module.exports = Object.freeze({
  APP_NAME: 'KING MD V4',

  // Supabase project URL is public; the service-role key is PRIVATE.
  SUPABASE_URL: 'https://hqtufpkvikwobhqxdcfo.supabase.co',
  SUPABASE_SECRET_KEY: 'sb_secret_8CHFOlVcNIoLcSe-u6wUXg_7xcfdM5E', // Paste a newly rotated Supabase service-role/secret key here.

  // Owner verification for Auto Follow. Replace both placeholders with your own values.
  // ADMIN_DOB format: YYYY-MM-DD. ADMIN_PIN: private numeric PIN (not shown to users).
  ADMIN_DOB: '',
  ADMIN_PIN: '',

  // M-Pesa receiving number for manual payment instructions.
  OWNER_MPESA_NUMBER: '254726476468'
});
