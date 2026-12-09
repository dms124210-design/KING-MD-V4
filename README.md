.


## KING MD V4 server configuration and persistent storage

Server-only settings are read from the root `config.js` file. Set `ADMIN_DOB` in
`YYYY-MM-DD` format and set a private `ADMIN_PIN` there for Auto Follow owner
verification. Do not move `config.js` into `public/`.

For persistent Vercel data, create the Supabase `public.app_state` table using
`database/app_state.sql`, then set a newly rotated Supabase service-role/secret
key in `config.js` (`SUPABASE_SECRET_KEY`). The old secret previously present in
the project configuration must be rotated because it was included in an uploaded
source archive. Never put the service-role key in browser code or commit it to a
public repository.

Payment records and the other app-state collections are synchronized to
Supabase when it is configured. M-Pesa payments remain pending until an admin
verifies the actual transaction. Automatic STK push/callback confirmation is
not enabled until valid Safaricom Daraja credentials and a public callback
endpoint are configured.
