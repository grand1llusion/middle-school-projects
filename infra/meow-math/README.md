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
