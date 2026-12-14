# Middle School Projects

Phone-first study labs for middle school tests, hosted with GitHub Pages at
https://grand1llusion.github.io/middle-school-projects/

| Lab | Class | Path |
| --- | --- | --- |
| Flock Quest · 6th grade Adv Math 7, rescue the flock (source `_src/flock-quest/`) | Math | [`math/flock-quest/`](math/flock-quest/) |
| Meow Math · 2nd grade math app with kittens to earn — cloud save, friend clubs, weekly leaderboard (source `_src/math-grade2/`) | Math | [`math/grade2/`](math/grade2/) |

## How it is organized

- `<class>/<unit>/` holds one published lab: `index.html`, `manifest.webmanifest`, and home-screen icons.
  Never rename a published lab's folder, because a home-screen icon is tied to its URL.
- `labs.json` lists every lab. `index.html` at the root is generated from it, grouped by class.
- `_src/<lab>/` holds each lab's source parts, build script, and tests. Folders starting with `_` are not published by GitHub Pages.
- `_tools/publish_lab.py` wraps a built lab for full-screen iPhone use, writes its icons and manifest, updates `labs.json`, and rebuilds the landing page.

## Add a lab

```bash
python3 _tools/publish_lab.py --html _src/<lab>/build/index.html --dest <class>/<unit> \
  --class "<Class>" --app-name "<Home screen name>" --subtitle "<grade> · <unit>" --color "#0A8273" --label "Abc"
```

Optional: `--bg`, `--light-theme` and `--dark-theme` set the splash and browser-bar colors (match them to the page background). To update a lab, re-run with the same `--dest`; its icon is kept unless you pass `--new-icon`.

Then commit and push to `main`. Pages redeploys in about a minute.

## Meow Math cloud (AWS backend)

The backend lives in `infra/meow-math/` and is deployed with AWS CDK to your own AWS account. It creates an HTTP API, a Cognito user pool and a DynamoDB table (`MeowMath`, pay per request, point-in-time recovery, TTL `expiresAt`) and a small budget alarm. After `cdk deploy`, the stack outputs give the API URL, user pool id and app client id. Keep those in the private `config.json` files described under "Run your own" and do not commit them.

**To redeploy after changes:**
```bash
cd infra/meow-math
npm ci && npm run typecheck && npx vitest run lambda/tests
npx cdk diff      # read it first
npx cdk deploy
```

**Cloud is opt-in.** The app works fully offline without an account. Parents sign up, choose a display name for each child, then invite friends with a 6-character code. All data syncs on the next PUT; merge rules are in `lambda/shared/merge.ts`.

**To invite a friend:** From the Club tab → create a club → share the 6-character invite code. The friend opens the app → Club tab → Join with Code.

## Flock Quest accounts (shares the Meow Math backend)

Flock Quest signs in with the same animal name + 4-digit PIN as Meow Math and keeps one private save slot per kid in the same table (`PL#<playerId>` / `APP#flock-quest`). The phone still saves first; the cloud copy catches up (4 s after a change, on reopening the app, and when the phone comes back online). If two devices disagree, the copy with more XP wins, and the copy that was replaced can be brought back once from the Progress tab.

- Code: `_src/flock-quest/s-acct.js` (sign-in screens and sync), `infra/meow-math/lambda/handlers/apps.ts` (the save slot), tests in `_src/flock-quest/tests/account.js` and `infra/meow-math/lambda/tests/apps.test.ts`.
- The Cloud save card only appears in builds that have an API address (see "Run your own"). The version published here has none, so it is phone-only and uses backup codes. Once a backend is deployed (runbook: `_src/math-grade2/USERNAME-HANDOFF.md` section 12), build with the address to switch accounts on.
- To let another app use a save slot, add its id to `APP_IDS` in `apps.ts` and redeploy.
- A forgotten PIN is reset with `npm run kid:reset-pin -- <Name> --yes` (see `infra/meow-math/README.md`).

## Run your own

Everything here works with no server. The labs on GitHub Pages save progress on the phone and offer backup codes, so you can copy a lab, change the content and publish it with nothing else.

**Offline only (default):** `cd _src/flock-quest && ./build.sh`, then publish with `_tools/publish_lab.py` as above. The Cloud save card is hidden because no API address is set.

**With accounts (optional):** deploy `infra/meow-math` to your own AWS account (see above), then give the build your stack's values, either as `_src/flock-quest/config.json` (gitignored; copy `config.example.json`) or as environment variables:

```bash
cd _src/flock-quest
FQ_API=https://<your-api-id>.execute-api.<region>.amazonaws.com FQ_CLIENT=<app-client-id> ./build.sh
```

`config.json` and anything with your account details stay out of git. Meow Math reads its own `_src/math-grade2/config.json` the same way.

**Adding a weekly module:** copy an existing module's files (for example `s-mpuz.js`, `s-wk.js`), add them to `PARTS` in `build.sh`, rebuild, run `tests/`, then publish. Worksheets and homework you build from belong in a private place, not in this repo.

## Use it on an iPhone

Open the lab link in **Safari** (Chrome and the Google app can't add it to the Home Screen), tap **Share**, then **Add to Home Screen**.
Progress is saved on the phone, separately for the home-screen icon and for Safari.
