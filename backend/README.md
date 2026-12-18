# Ektu Pori Collaboration API

Private beta backend for student accounts, invite-only Study Rooms, persistent chat, and room-only file sharing.

## Cloudflare resources
- D1 database: ektupori-collab-db
- R2 bucket: ektupori-study-files
- Durable Object binding: ROOMS -> StudyRoom
- Worker name: ektupori-collab-api

## Deploy
1. Create a D1 database and replace REPLACE_WITH_D1_DATABASE_ID in wrangler.jsonc.
2. Create the R2 bucket ektupori-study-files.
3. Create a second Cloudflare Worker Build connected to this GitHub repository, root directory backend, build command blank, deploy command: npx wrangler deploy.
4. Apply migration: npx wrangler d1 migrations apply ektupori-collab-db --remote.
5. Deploy. The Worker URL should be ektupori-collab-api.<your-workers-subdomain>.workers.dev.
6. In Ektu Pori > Study Rooms, enter that HTTPS API URL.
7. APP_ORIGIN must exactly match the front-end website origin.

## MVP
- Student registration/sign-in. Passwords are PBKDF2-SHA256 hashed; only hashes of random session tokens are stored in D1.
- Private rooms with invite codes and server-side membership checks.
- Persistent D1 messages and Durable Objects WebSocket broadcasting.
- Room-only R2 file sharing (15 MB per file; PDF/Office/TXT/CSV/images).

## Not ready for public launch
Email verification, password reset, login rate limiting/anti-abuse, malware scanning, file quotas, moderation controls, reporting, account deletion/export and independent security review are still required. Keep this a small private beta until those items are completed. Do not commit secrets or student documents.

Google Classroom is a separate future integration requiring a Google Cloud project, OAuth consent, Classroom API enablement and user consent.
