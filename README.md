# Porchlight

Client check-ins and plan-change data for Texas Medicare agencies. Built with Next.js and Postgres.

## Run it on your computer

Needs Node 22 or newer.

    npm install
    SIGNUP_CODE=try-it npm run dev

Open http://localhost:3000, choose "Agency sign in", then "I have an invite code" and enter `try-it`. Local data is saved in `.data`.

## Put it online

1. Create a Postgres database.
2. Run `npm run keys` and save both values somewhere safe.
3. Add the settings in `.env.example` to your host.
4. On Vercel, tables are created at each deploy. Elsewhere, run `DATABASE_URL="..." npm run setup` once.
5. Deploy, then create the `ADMIN_EMAIL` account yourself before sharing the invite code. Email addresses are not verified yet.

## What is where

| Folder | What it does |
| --- | --- |
| `app/page.tsx` | Public page, county lookup and request form |
| `app/app` | Agency side: clients, prep sheets, settings, export |
| `app/i/[token]` | Client check-in, English and Spanish |
| `lib/intake.ts`, `lib/words.ts` | Conversation rules and every word clients see |
| `lib/county-data.ts` | 2027 plan changes for all 254 counties |
| `lib/schema.ts` | Database tables |

## How client information is protected

- Answers are encrypted before they are saved. Names, birth years, contact details and signed scopes are not, so use a database that encrypts its storage.
- Links are random, expire in 30 days, need the client's birth year and lock after six wrong tries.
- Every record is limited to its own agency. Views, exports and changes are logged.
- Plan questions are saved for the agent. The check-in never answers them.

## Before using real client information

- [ ] Signed privacy agreements with agencies, the web host and the database company
- [ ] Counsel approval of the consent text, scope of appointment form (marked `draft-2026-12`), Spanish wording and record retention
- [ ] Outside security review
- [ ] Two-step sign-in, email verification and password reset
- [ ] County data rebuilt from CMS files, including the plan crosswalk

## Checks

    npm test
    npm run typecheck
    npm run build
