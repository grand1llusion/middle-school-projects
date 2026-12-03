---
visibility: private
type: handoff
status: ready
created: 2026-12-03
updated: 2026-12-03
---

# Meow Math: animal-name + PIN sign-in, and a finished offline-first leaderboard

> **STATUS (Dec 3): built and tested, NOT deployed, NOT published.** Sections 2 to 5 and 8 are implemented in this repo
> (backend, admin scripts, app screens, tests). What is left is the runbook at the bottom: `cdk diff`, `cdk deploy`,
> smoke test, migration, publish. The app on GitHub Pages still has the old email sign-in until then.
>
> **Where this differs from the plan below**
> - Admin and migration scripts are TypeScript run with `npx tsx` (so they reuse the Lambda code), not `.mjs`. `add-names` also updates both copies of `animal-names.json`.
> - Cognito: a **new** pool `meow-math-kids` (usernames, no email). The old email pool cannot be changed in place, so it stays as `Parents` (self sign-up off) only for the migration, and is no longer used by the API. The PIN secret is a Secrets Manager secret `meow-math/pin-pepper` created by the stack.
> - The server returns the new Cognito `clientId` at sign-in and the app stores it, so `config.json` does not need a new client id. Only `apiUrl` is required.
> - `POST /v1/players` and `DELETE /v1/players/{id}` are removed (one kid account = one player).
> - Also fixed: the leaderboard update was a fire-and-forget promise that Lambda could drop; and the app re-synced every 3 s forever because `grant()` re-saved after each sync.
> - Club join still uses the 6-letter code typed on screen (existing behavior). Sign-in itself has no typing.
> - Opening the app signed out of an old email account keeps that kid's local save; after migration she signs in with her new name and PIN and the same save returns (migration keeps `playerId`).


Hand this file to Claude Code (the CLI) in a clone of `grand1llusion/middle-school-projects`. It replaces parent-email sign-in with preset animal names and a 4-digit PIN, and finishes the Club leaderboard. It builds on `_src/math-grade2/AWS-HANDOFF.md` (the backend already deployed from `infra/meow-math`).

## Kickoff prompt (paste this into the CLI)

> Read `_src/math-grade2/USERNAME-HANDOFF.md` and `_src/math-grade2/AWS-HANDOFF.md`, then implement the handoff exactly as written. The users are 2nd graders: big buttons, almost no typing, very few words. Ask me with the multiple-choice question tool before anything not covered, or anything that deletes data. Work in the order of section 9, run every test, and stop for my OK before you `cdk deploy` or run the migration script for real.

## 0. Decisions already made by Bradley

| Question | Decision |
|---|---|
| Names | 50 preset animal names in `animal-names.json`. A name is **taken by one kid** once chosen. The sign-up screen shows **5 random free names** with a **randomize button** to show 5 more. |
| PIN | The kid makes a **4-digit PIN** when they pick a name, and the screen says to **write it down**. |
| Forgot PIN | **No self-service recovery and no email.** Bradley resets PINs by hand with an admin script (section 6). |
| Leaderboard | **Keep clubs with invite codes** (friends only). No global board. |
| Old accounts | **Replace parent-email accounts and migrate progress** to animal names (section 7). |
| Scores offline | Scores are saved on the device first and **sync when the internet is back** (section 5). |

Scope rule from Bradley: **add only what is asked.** Do not add chat, avatars, free-text names or anything else.

## 1. What changes for privacy (keep it true)

After this work, the app stores **no email address and no real name**. Only a preset animal name, a salted PIN credential held by Amazon Cognito, and game progress. Keep it that way: never log names, PINs, tokens or request bodies. The teacher summary doc ("Meow Math: Teacher Safety & Compliance Summary") will need updating after launch; list the changes in your final message.

## 2. The name list

`_src/math-grade2/animal-names.json` holds the 50 names (already checked unique, kid-safe, CamelCase, max 16 characters). Rules:

- The server holds the authoritative list (bundle the JSON into the Lambda). The client only ever shows names the server returns.
- Match names **case-insensitively**, store them in their canonical CamelCase form.
- Never rename or remove a claimed name. More names can be appended later; the cap is 50 players until then. **Tell Bradley** in the final message that 50 names means 50 players, and how to add more.
- For display, show the name as written (`FluffyKitten`) with an emoji for its animal word, for example a lookup of the last word to an emoji (Kitten to 🐱, Dog to 🐶, Duck to 🦆). Fall back to 🐾.

## 3. Backend: keep Cognito, hide it behind two new routes

Keep the Cognito user pool, the JWT authorizer, DynamoDB, the player/progress/club routes and the app's token refresh. Only the front door changes, so the rest of the API stays as is.

**Why not let the PIN be the Cognito password:** Cognito needs 8+ characters and a 4-digit PIN is guessable. The server turns `name + PIN` into a long derived password that only the Lambda can compute:

```
derived = base64url(HMAC_SHA256(pepper, "v1:" + canonicalName + ":" + pin)) + "Aa1!"
```

`pepper` is a random 32-byte secret in SSM Parameter Store (SecureString) or Secrets Manager. Cognito stores a hash of `derived`. Nobody, including us, stores the PIN.

### New unauthenticated routes (rate-limited)

| Route | Body or query | Behavior |
|---|---|---|
| `GET /v1/names/available` | `?count=5&exclude=A,B,C,D,E` | Returns up to `count` random **unclaimed** names, avoiding `exclude` while enough remain. If fewer than 5 remain, return what exists. If none, return `{ names: [], full: true }`. |
| `GET /v1/names/claimed` | none | Returns the claimed names (for the sign-in grid). |
| `POST /v1/auth/claim` | `{ name, pin }` | Validates `name` is in the list and `pin` matches `^\d{4}$`. **Claims the name atomically** with a DynamoDB conditional put on `NAME#<name>` (fails if taken, return `409 name_taken`). Creates the Cognito user (username = lowercase name, no email, `MessageAction: SUPPRESS`), sets the permanent derived password, creates the player item (`displayName` = the name, random `coat`), then signs in and returns tokens. If any step fails after the claim, **roll the claim back** so the name is not lost. |
| `POST /v1/auth/login` | `{ name, pin }` | Applies the lockout (below), then `AdminInitiateAuth` with `ADMIN_USER_PASSWORD_AUTH` using the derived password. Returns `{ idToken, accessToken, refreshToken, expiresIn, playerId, displayName }`. Wrong name or PIN returns the **same** `401 bad_login`. |

Use the same JSON error shape as the existing handlers (`shared/response.ts`).

### Lockout and abuse limits (a 4-digit PIN has only 10,000 combinations)

- Count failed logins per name in DynamoDB (`NAME#<name>` / `FAILS`, with a TTL). After **5 wrong PINs, lock that name for 15 minutes** and return `429 locked` with `retryAfterSec`. A correct login clears the counter.
- Also throttle per IP on the API Gateway stage for the two auth routes and the names routes (a low rate such as 5 requests per second, burst 10).
- Cognito's own lockout is a second layer; do not rely on it alone.
- Turn **off** `selfSignUpEnabled`, email sign-in aliases and `ALLOW_USER_PASSWORD_AUTH`. Keep `ALLOW_REFRESH_TOKEN_AUTH` so the existing client refresh keeps working. Add `ALLOW_ADMIN_USER_PASSWORD_AUTH` for the Lambda.

### Existing routes

- One kid account = one Cognito user = one player. `GET /v1/players` returns that one player, so the old "who is playing" picker is removed.
- `DELETE /v1/account` stays and now deletes that kid's player, progress, club memberships, score rows and Cognito user, **then releases the name** (delete the `NAME#` item) so it can be claimed again. Keep it behind the parent check in the UI.
- Club create, join, leave and remove-member stay as they are. Clubs are created behind the parent check (a grown-up types the club name). Do not let a child type a free-text club name.

## 4. The app: sign-in screens (second-grader friendly)

Edit `_src/math-grade2/app.html`. Reuse the existing `.keypad` component and `parentGate` styling. **No on-screen typing at all**: names are tapped and the PIN uses the big number pad. Replace the email sign-in, create-account, confirm-code and forgot-password screens and remove the dead code.

**Club tab, signed out:** two big buttons, "🌟 I'm new" and "🐾 I have a name".

**I'm new:**
1. **Pick your name.** 5 big buttons, each with the animal emoji. A **🔀 "Show me more names"** button at the bottom shows 5 different free names. If the server says a name was just taken, say "Oops, someone else got that one! Pick another." and refresh the list. If all are taken, say "All the names are taken. Ask a grown-up!"
2. **Make a secret number.** 4 dots fill in as they tap the keypad.
3. **Type it again.** If it does not match, "Oops, try again!" and go back to step 2.
4. **✏️ Write this down!!** A card shows the name and the 4 digits in very large type, with: **"Make sure to write this down!! You need it to get back in."** and a hint "A grown-up can take a screenshot." Include a **"I wrote it down ✓"** button, enabled after a 3-second pause. Only then call `POST /v1/auth/claim`. Do not show the card as a success until the claim has succeeded; if it fails, go back to step 1.
5. Land on the Club tab with "Welcome, <Name>!".

**I have a name:** show a grid of the **claimed** names (from `/v1/names/claimed`) with emoji, tap yours, then the keypad ("Your secret number"). On a wrong PIN: "That's not it. Try again!" After the lockout: "Too many tries! Ask a grown-up to help." Never reveal whether the name or the PIN was wrong.

**Returning on the same device:** remember the last name in `localStorage` (never the PIN) and open straight to "Welcome back, <Name>! Your secret number:" with a small "That's not me" link to the name grid. Keep the session tokens in storage the way the app already does, so a kid stays signed in until they sign out.

Rules: big tap targets (48 px or more), emoji plus 3 to 6 words per screen, theme tokens and dark mode as the rest of the page, all `localStorage` in try/catch, no `alert`, `confirm` or `prompt`. Per-player local storage keys stay as they are (`kitty-math-g2-v1:<playerId>`). Do **not** change the progress data format.

## 5. Offline-first scores and the finished leaderboard

The game already saves locally first and calls `syncSoon()`. Finish it:

**Sync**
- Keep the local save as the source of truth. A signed-in kid should never wait on the network.
- Sync when: the app opens, each save (debounced 3 seconds, as now), the `online` event fires, the page becomes visible again, and on a retry timer while `syncDirty` is true and the device is online (exponential backoff 5 s, 15 s, 60 s, 5 min).
- Syncing is safe to repeat: the server's merge and rate limit already make it idempotent. Keep `clientMerge` (progress only goes up).
- Show a small status next to the sync dot: ✓ saved, ⏳ waiting to save, 📴 offline. Never show an error dialog for being offline.
- If a kid plays offline for days and then reconnects, one sync catches the server up. Confirm this with a test.

**Weekly score is wrong today and must be fixed.** `updateWeeklyScores` writes the player's **lifetime** `leaderboardStars` into the weekly board, so "this week" is really total stars, and a kid who did not sync this week has no row. Change it so the weekly score is **stars earned this week**:
- Store a per-player week baseline (`WEEKBASE` item with `weekId` and `baseStars`). On the first sync of a new week (America/Denver, Monday start, as `shared/week.ts` already does), set `baseStars` to the player's lifetime stars **before** this sync's gain.
- Weekly score = `leaderboardStars - baseStars` (the rate-limited number, so cheating is capped). Keep the zero-padded sort key.
- Club members who have not played this week should still appear with 0 (insert a 0 row when the leaderboard is read, or on join). Do this in a way that costs at most a few DynamoDB reads per request.
- Ties break by who reached the score first (earlier `updatedAt` ranks higher).

**Leaderboard reads**
- `ownRow` must be correct even when the player is outside the top 30 (today it is `null` there). Compute the rank from the full week partition (clubs are small).
- Keep `period=week` and `period=all`. `all` stays lifetime stars.

**Leaderboard UI**
- Show rank medals for the top 3, the made-up name with emoji, the kitten look, stars, and streak. Highlight the kid's own row and always show it, even if they are not in the top 10 ("You are #14").
- Empty club: "Invite a friend with your club code!" with the 6-letter code in large type.
- Fetch when the Club tab opens and every 60 seconds while it is visible and online. Add a 🔄 button.
- **Offline:** cache the last good response per club and period in `localStorage` (`meow-lb-cache-v1`, with a timestamp). When offline or the request fails, show the cached board with "📴 Offline. Scores from <time ago>." and fill the kid's own row from their **local** stars so they still see their own progress.
- Never show raw errors. Use short friendly text ("Can't reach the Club right now.").

## 6. Admin scripts for Bradley (no email recovery, so these matter)

Create `infra/meow-math/scripts/` (Node, ESM, uses the AWS SDK already in the project, reads the table name, pool id and pepper parameter name from the CDK stack outputs or env vars, and uses Bradley's normal AWS profile). Every script prints what it will do and needs `--yes` to change anything.

| Script | Purpose |
|---|---|
| `reset-pin.mjs <Name> [--pin 1234]` | Sets a new PIN for a kid (random 4 digits if omitted), clears the lockout, and prints the name and PIN to write down. |
| `list-names.mjs` | Lists all 50 names as free or claimed, with the join date, last sync and total stars. No PINs exist to show. |
| `release-name.mjs <Name>` | Deletes a kid's account and data and frees the name (same code path as `DELETE /v1/account`). Requires `--yes` and prints a count of rows removed. |
| `add-names.mjs <file.json>` | Appends new names to the list after validating them (unique, CamelCase, 3 to 20 characters, letters only), then tells Bradley to redeploy. |

Put a short "Reset a forgotten PIN" how-to at the top of `infra/meow-math/README.md`.

## 7. Migrating the existing parent accounts

Write `infra/meow-math/scripts/migrate-to-animal-names.mjs`:

1. **Dry run by default.** List every existing parent account with its players, stars and clubs. Show which animal name each player would get (assign free names; let `--map file.json` override with `{ "<playerId>": "FluffyKitten" }`).
2. With `--yes`: for each player, create the Cognito user for the new name with a random PIN, move the player item, progress, club memberships and score rows under the new account (keep `playerId` so the club rows still match), set `displayName` to the animal name, and refresh the club member rows.
3. Write `migration-pins.csv` (name, PIN, old email, current stars) to a **local, gitignored** file, and print its path. Bradley hands these out and then deletes the file.
4. Only after every player is verified (progress readable under the new account) delete the old parent Cognito users. Make the whole script **idempotent** and able to resume. **Do not run it with `--yes` without asking Bradley first.**
5. Each device that was signed in with email needs a one-time sign-out. The app should treat an old-style token as signed out and show the new sign-in, **keeping the local progress** (never wipe `localStorage` progress).

## 8. Tests

Add or extend tests alongside the existing ones (`infra/meow-math/lambda/tests`, `test/`, and `_src/math-grade2/tests/`):

- **Backend unit:** name validation and canonicalization; PIN validation; the derived-password function (deterministic, differs by name and PIN); claim atomicity (two simultaneous claims of one name: one wins, one gets `409`); rollback when a later step fails; lockout after 5 failures, expiry after 15 minutes, reset on success; identical `401` for a wrong name and a wrong PIN; weekly baseline (a new week resets to 0, stars earned this week only, rate limit still applies); ties; `ownRow` outside the top 30; unplayed members listed at 0.
- **Client (jsdom, `click-through.js` and a new `signin.js`):** the full new-name flow including the randomize button, the mismatch retry, the "wrote it down" gate and a "name just taken" response; returning-user flow; lockout message; no email, password or typing fields anywhere; offline play followed by a sync on the `online` event; the cached leaderboard shown offline.
- **Phone screenshots:** the sign-in screens and the leaderboard at 375×667 light and 390×844 dark with `phone-shots.js`; look at them and fix cramped layouts.
- Run the whole existing suite. Nothing that passed before may fail.

## 9. Order of work

1. Read both handoffs and the existing code. List anything here that conflicts with the code, and ask Bradley before deviating.
2. Backend: name data, claim and login routes, lockout, stack changes (Cognito flags, SSM pepper, throttles). Unit tests.
3. Weekly score fix, `ownRow` fix, unplayed members. Tests.
4. Admin scripts and the migration script (dry run only).
5. Client: sign-in screens, then sync and the leaderboard UI. Tests and screenshots.
6. `cdk diff`, show Bradley the summary, **wait for his OK**, then `cdk deploy`.
7. Smoke test against the real API with a throwaway name (claim, login, wrong PIN five times, lockout, reset with the admin script, delete, confirm the name is free).
8. Run the migration dry run, show the plan, **wait for his OK**, run it for real, then verify.
9. Build and publish: `./build.sh`, then `publish_lab.py` with the same `--dest math/grade2`. Commit with the session attribution lines, `git fetch origin main`, rebase, push.

## 10. Final message to Bradley should include

- What changed and what was deployed.
- The 50-player cap and how to add names (`add-names.mjs`).
- How to reset a PIN, with the exact command.
- The migration results and where `migration-pins.csv` is.
- Anything you chose differently from this file, and why.
- The list of statements in the teacher summary doc that are now out of date (it no longer collects a parent email).

## 11. Acceptance checklist

- [ ] A new kid can pick one of 5 random free names, press 🔀 to get 5 others, make a 4-digit PIN, see the "Write this down!!" card, and land signed in.
- [ ] Two kids cannot hold the same name, even at the same moment.
- [ ] A wrong PIN five times locks that name for 15 minutes; Bradley's `reset-pin.mjs` fixes a forgotten PIN.
- [ ] No email, password or free-text entry remains anywhere in the app or the pool.
- [ ] Playing offline keeps all progress; it syncs on reconnect without a duplicate or a lost star.
- [ ] The weekly board shows **stars earned this week**, resets Monday (Denver), lists quiet members at 0, and always shows the kid's own rank.
- [ ] The leaderboard works offline from the cache and says so.
- [ ] Existing players were migrated with their progress intact and the old parent accounts are gone.
- [ ] Existing tests still pass; the new tests pass; screenshots look right at both phone sizes.

## 12. Runbook for the remaining steps (needs your AWS profile)

```bash
cd infra/meow-math && npm ci && npm run typecheck && npx vitest run lambda/tests
npx cdk diff            # expect: new Kids pool + client, new secret, new routes, Parents pool self sign-up off
npx cdk deploy          # old parent sign-in stops working here, so do step 2 right after
npm run kid:migrate                          # dry run: shows which animal name each current player gets
npm run kid:migrate -- --yes                 # for real; writes migration-pins.csv (gitignored). Hand out PINs, then delete it
cd ../../_src/math-grade2 && ./build.sh      # config.json needs only apiUrl
python3 ../../_tools/publish_lab.py --html build/index.html --dest math/grade2 --class Math --app-name "Meow Math" --subtitle "2nd grade" --description "Meow Math" --color "#F48FB1" --label MM   # same args as the last publish
```
Smoke test after deploy with a throwaway name: claim, sign in, 5 wrong PINs (locked), `npm run kid:reset-pin -- <Name> --yes`, `npm run kid:release -- <Name> --yes`.
