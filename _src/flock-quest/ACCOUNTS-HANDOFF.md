---
visibility: private
type: handoff
status: ready
created: 2026-12-13
updated: 2026-12-13
---

# Flock Quest accounts: deploy handoff for Claude CLI

> **Launch Claude CLI in the root of your clone of `grand1llusion/middle-school-projects`** (the folder that contains `README.md`, `_src/`, `infra/` and `math/`). Run `git pull` first. The deploy commands run from `infra/meow-math/` inside it.

## 0. Where things stand (Dec 13, 2026)

| Piece | State |
|---|---|
| Flock Quest app with sign-in and cloud sync (`_src/flock-quest/s-acct.js`) | Built and tested. The published build has **no API address**, so the Cloud save card is hidden and it is phone-only with backup codes until step 6 below. |
| Backend save slot `GET/PUT /v1/players/{playerId}/apps/{appId}` (`infra/meow-math/lambda/handlers/apps.ts`) | Built and tested (52 backend tests). **Not deployed.** |
| Animal-name + 4-digit PIN sign-in for Meow Math (`infra/meow-math`) | Built earlier, **not deployed**. The live stack is still the old parent-email version. |
| Meow Math app on GitHub Pages | Still the old email sign-in. |

**Possible earlier attempt:** Bradley's PC has a loose copy at `C:\dev\meow-math` (not a git clone) with a `cdk.out` from Dec 4, so a synth or deploy of the animal-name stack may already have happened. `cdk diff` will show what AWS actually has. That copy is identical to this repo except the throttle-key fix, which is now in the repo (commit after `1224227`). Use the repo copy from here on.

Flock Quest needs the animal-name backend, so deploying it is the same job as the pending Meow Math deploy. **The deploy ends email sign-in on the live Meow Math app until that app is republished, so do steps 4 to 6 straight after step 3.**

## 1. Rules for this job

- Do only the deploy runbook below. No new features.
- Run `cdk diff` and show Bradley the summary. **Wait for his OK before `cdk deploy`.** Wait again before `kid:migrate -- --yes`.
- Ask questions with the multiple-choice question tool, not plain text.
- Never put credentials in the repo. The PIN secret `meow-math/pin-pepper` must never be deleted or rotated.
- Region `us-west-2`, in the account Bradley's normal AWS profile points to (confirm with `aws sts get-caller-identity` before any deploy).

## 2. Read first

1. `README.md` (repo root): "Meow Math cloud" and "Flock Quest accounts" sections.
2. `_src/math-grade2/USERNAME-HANDOFF.md`: section 12 is the runbook this file repeats; the top explains the design.
3. `infra/meow-math/lib/meow-math-stack.ts` and `infra/meow-math/lambda/handlers/apps.ts`.

## 3. Runbook

```bash
cd infra/meow-math
npm ci
npm run typecheck && npx vitest run lambda/tests     # expect 52 tests passing
npx cdk diff      # expect: new Kids pool + client, PIN secret, new routes (incl. /apps/{appId}), Parents pool sign-up off
# STOP: show Bradley the diff summary, wait for OK
npx cdk deploy
```

Notes from the README: on Bradley's PC the CDK needs `tsx` and `esbuild` installed globally and `NODE_PATH="C:/Users/bradl/AppData/Local/Temp/meow-deps/node_modules"` set (`npm install -g tsx esbuild`). If `npm ci` is not possible there, follow the README's redeploy line.

Then, immediately:

4. **Existing Meow Math players:** `npm run kid:migrate` (dry run), show the plan, wait for OK, then `npm run kid:migrate -- --yes`. It writes `migration-pins.csv` (gitignored). Hand the PINs to Bradley, then delete the file.
5. **Republish Meow Math** (builds the new sign-in; `config.json` needs only `apiUrl`):
   ```bash
   cd ../../_src/math-grade2 && ./build.sh
   cd ../.. && python3 _tools/publish_lab.py --html _src/math-grade2/build/index.html --dest math/grade2 --class Math --app-name "Meow Math" --subtitle "2nd grade" --description "Meow Math" --color "#F48FB1" --label MM
   ```
   Reuse the exact values in `labs.json` / the manifest if they differ. Commit with attribution lines, `git fetch origin main`, rebase, `git push origin main`.
6. **Republish Flock Quest with the API address.** The public build has no address (Cloud save card hidden). Put `{"apiUrl":"<stack output>","region":"us-west-2","clientId":"<app client id>"}` in `_src/flock-quest/config.json` (gitignored), then `cd _src/flock-quest && ./build.sh` and publish with the command in the root README. The server also returns the current client id at sign-in. Do not commit `config.json`.

7. **Writing coach (new, same deploy).** The Writing Studio's optional coach calls `POST /v1/players/{playerId}/coach`, which uses Amazon Bedrock. Before testing it: in the AWS console, Bedrock, Model access, enable the Claude Haiku model (submit the use-case form if asked). `cdk diff` will show the new route and an IAM `bedrock:InvokeModel` statement; read them to Bradley. Smoke test: sign in with a throwaway name, open the Write tab, write a paragraph, tap Ask the coach. Cost is roughly $1 a month at most (see `infra/meow-math/README.md`, "Writing coach").

## 4. Smoke test (with a throwaway name)

1. `GET /v1/names/available` returns 5 names.
2. Open `https://grand1llusion.github.io/middle-school-projects/math/flock-quest/` in a browser, Progress tab, **Make my account**, pick a name, PIN twice. The card shows "Saved to your account".
3. Check the DynamoDB table `MeowMath` has a row `pk = PL#<playerId>`, `sk = APP#flock-quest`.
4. Open the same page in a private window, **I have an account**, sign in. Progress loads.
5. Five wrong PINs lock the name for 15 minutes. `npm run kid:reset-pin -- <Name> --yes` clears it.
6. Clean up: `npm run kid:release -- <Name> --yes`.

Report: what changed, what was deployed, the smoke-test results, and anything skipped.

## 5. Admin commands

`npm run kid:list`, `kid:reset-pin -- <Name> --yes` (forgotten PIN), `kid:release -- <Name> --yes` (delete a kid and free the name), `kid:add-names -- <file.json> --yes` (more than 50 players, then `npx cdk deploy`). To let another app use a save slot, add its id to `APP_IDS` in `apps.ts` and redeploy.

## 6. Expected AWS cost

Estimate for 4 kids plus a few friends, using published us-west-2 pricing as I know it (prices can change; check the AWS pricing pages):

| Service | Usage per week | Cost per week |
|---|---|---|
| Secrets Manager (PIN secret) | 1 secret | about **$0.09** ($0.40 a month; the only fixed cost) |
| API Gateway HTTP API | under 20,000 requests | under $0.01 |
| Lambda | under 20,000 runs, 256 MB, short | $0 (inside free tier) |
| DynamoDB on-demand | tiny; a save is about 20 KB | under $0.01 (point-in-time recovery adds cents a month) |
| Cognito | under 10 active users | $0 (first 10,000 users free) |
| CloudWatch logs, budget alarm | 2-week retention; first 2 budgets free | about $0 |

**Likely total: about $0.10 a week (roughly $0.40 to $0.50 a month).** Even with ten times the traffic it stays under $0.25 a week. The stack already has a budget alarm that emails bradley.papke@gmail.com at 80% of $5 a month, so a runaway bill would show up fast.

## 7. Kickoff prompt (paste into the CLI)

> Read `_src/flock-quest/ACCOUNTS-HANDOFF.md` and `_src/math-grade2/USERNAME-HANDOFF.md`, then run the deploy runbook in section 3 of the first file. Show me the `cdk diff` summary and wait for my OK before every deploy or migration step. Ask me questions with the multiple-choice tool.
