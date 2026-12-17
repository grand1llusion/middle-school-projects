# Meow Math backend

## Reset a forgotten PIN (do this by hand, there is no email recovery)

```bash
cd infra/meow-math
npx tsx scripts/reset-pin.ts FluffyKitten --yes        # prints a new random 4-digit PIN
npx tsx scripts/reset-pin.ts FluffyKitten --pin 2468 --yes
```

Uses your normal AWS profile and reads the table, pool and secret names from the deployed `MeowMathStack` outputs.
Other admin commands: `list-names.ts` (who has which name), `release-name.ts <Name> --yes` (delete a kid and free the name),
`add-names.ts <file.json> --yes` (more than 50 players, then `npx cdk deploy`), `migrate-to-animal-names.ts` (one-time, dry run by default).

The PIN secret (`meow-math/pin-pepper` in Secrets Manager) must never be deleted or rotated: every PIN depends on it.

---

## Writing coach (Flock Quest Writing Studio)

`POST /v1/players/{playerId}/coach` (signed in, own player only) sends one paragraph to a small Claude model on Amazon Bedrock and returns `{praise, tips[], marks, care, left}`. Body: `{text (40-1800 chars), kind: opinion|explain|story, prompt}`.

- The paragraph is never stored or logged. Each kid gets 8 checks a day (UTC), counted in `PL#<pid>` / `COACH#<date>` rows that expire after 3 days. A failed model call gives the check back.
- The model must output JSON in a fixed shape; anything else is rejected (502), text is stripped of markup and capped, and the system prompt tells the model to coach only and ignore instructions inside the paragraph. If the paragraph suggests the kid is hurt or in danger the model sets `care`, and the app shows a gentle "show a grown-up" note.
- **Before it works:** in the AWS console open Amazon Bedrock, Model access, and enable the Claude Haiku model (Anthropic may ask for a one-time use-case form). The default is `us.anthropic.claude-haiku-4-5-20251001-v1:0`; use a different model with `cdk deploy -c coachModelId=<id>` and match the IAM policy in `lib/meow-math-stack.ts` if it is not a Haiku model.
- Cost: about 700 input and 150 output tokens a check, roughly a fifth of a cent at Haiku prices. Four kids at the daily limit for a month is about $1 at most, and normal use is pennies. Check current Bedrock pricing before relying on this.
- Tests: `npx vitest run lambda/tests/coach.test.ts` (the model is faked).

## App save slots (Flock Quest)

`GET` / `PUT /v1/players/{playerId}/apps/{appId}` keep one opaque JSON save per kid per app (max 300,000 characters, checked against the revision so an old phone cannot silently overwrite a newer save; a stale write gets `409` with the current copy). Allowed app ids are listed in `APP_IDS` in `lambda/handlers/apps.ts`. Deleting a kid (`eraseKid`) removes these slots too.

---

# Welcome to your CDK TypeScript project

This is a blank project for CDK development with TypeScript.

The `cdk.json` file tells the CDK Toolkit how to execute your app.

## Useful commands

* `npm run build`   type-check the project
* `npm run watch`   watch for changes and type-check
* `npm run test`    perform the jest unit tests
* `npx cdk deploy`  deploy this stack to your default AWS account/region
* `npx cdk diff`    compare deployed stack with current state
* `npx cdk synth`   emits the synthesized CloudFormation template
