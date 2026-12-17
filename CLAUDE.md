# mediateka-api

## Docs

- `PRD.md`: product scope, business rules and open questions. Read it before you add or change a feature, a validation rule, or anything about statuses, ratings, completion dates or who can see an item.
- `ROADMAP.md`: read it when you choose the next task.
- `specs/`: one specification per feature. Read the file of a feature before you plan, build, change or review it.

## Checks

Run all three after a change. They only read files.

- `npm run lint`
- `npm run typecheck`
- `npm run format:check`

## API description

`docs/openapi.yaml` describes every endpoint. When you change an endpoint, update it in the same change.

- `npm test` compares only methods and paths. Compare fields, limits and response codes yourself.
- Start a rule with `Provisional:` when `PRD.md` does not confirm it. Remove the mark when `PRD.md` confirms the rule.

## Reuse these

Extend these before you write a new helper or schema.

### Requests and auth

- `validate({ body, query, params })` in `src/middleware/validate.ts`: all request validation, in the router.
- `authenticate` in `src/middleware/authenticate.ts`: protects a route. `mediaRouter` already applies it to every `/media` route.
- `getAuthUser(res)` in the same file: the current user, in controllers.
- `readSessionToken`, `setSessionCookie`, `clearSessionCookie` in the same file: all access to the session cookie.
- `hashToken` in `src/helpers/hash-token.ts`: the database stores only hashes of session tokens.

### Errors

- Throw, and let `errorHandler` in `src/middleware/error-handler.ts` build the response. Express 5 forwards errors from async handlers.
- Use `createError(status, message)` from `http-errors` for 401, 404 and 409. Use a `ZodError` with a `path` for a 400 about one field, as `src/media/completion-rule.ts` does.
- Map Prisma error codes in the service: `P2002` to 409, `P2025` to 404.

### Media

- `applyCompletionRule(current, changes, now)` in `src/media/completion-rule.ts`: the only source of `status`, `rating` and `completedAt` for a create or an update.
- `mediaSelect` in `src/media/media.service.ts`: the fields of an item in a response. It leaves out `userId`.

### Schemas

- `src/auth/auth.schema.ts`: `registerSchema`, `loginSchema`.
- `src/media/media.schema.ts`: `createMediaSchema`, `updateMediaSchema`, `listMediaQuerySchema`, `mediaIdParamsSchema`, and the field schemas `mediaTypeSchema`, `mediaStatusSchema`, `mediaSortSchema`, `ratingSchema`.
- Input types come from the schemas with `z.infer`, in the same files.

## Pitfalls

- **Validated query and params are in `res.locals`.** `validate` writes the parsed values to `res.locals.query` and `res.locals.params`, because `req.query` is a getter in Express 5. `req.query` and `req.params` still hold raw strings. Only `req.body` is replaced.
- **Unknown query parameters are ignored without an error.** Body schemas are strict, but `listMediaQuerySchema` is not. A new list parameter needs a change in the schema, the `list` controller and the `list` service.
- **Every media query needs `userId` in `where`.** Another user's item must give the same 404 as a missing one.
- **The database does not enforce title length, the rating range or the completion rule.** Direct Prisma writes, such as `prisma/seed.ts`, must follow them.
- **`createError(400, message)` reports the problem under `errors.body`.** For a field, throw a `ZodError`.
- **Enums come from the generated client.** `generated/` is gitignored: edit `prisma/schema.prisma` and regenerate.
- **`npm run db:reset` deletes all data in `dev.db`.** Ask the user before you run it.
- **The Vitest global setup deletes `test.db` and applies the migrations to a new one.** All test files share this database, so they run one at a time and clear the users in `beforeEach`. Tests do not use `dev.db`.
