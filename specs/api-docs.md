# API documentation

`PRD.md` holds the business rules. This spec covers only how the API is documented.

## Goal

A person with no access to the repository can read how every endpoint works and try it in the browser. The description stays in step with the code.

## Done when

### Access

- `/docs` shows a Swagger UI page with the description.
- `/docs/openapi.yaml` returns the same description as a file, ready to import into other tools.
- Both addresses open without login in every environment, including production.

### Description

- `docs/openapi.yaml` is a valid OpenAPI 3.1 document, written in English.
- It covers all nine existing endpoints under `/auth` and `/media`, with examples and error responses.
- It states what the code does now, including behavior that the product owner has not confirmed.
- Every product rule that `PRD.md` does not confirm is **provisional**. This covers rules marked _(code)_, current behavior listed there as an open question, and behavior that `PRD.md` does not mention, such as rejecting unknown fields in a request body. Technical behavior that is not a product rule, such as the 404 for an unknown address, has no mark.
- A provisional rule starts with the plain text `Provisional:`. The introduction explains the mark: the rule applies now but may change.
- The introduction explains that the user logs in with `POST /auth/login` on the page, because the "Authorize" button cannot set the session cookie.
- The delete endpoint says that deletion is permanent.

### Page

- The page works without internet access: this server provides all its files, and the page sends nothing to other sites, including online validators of the description.
- "Try it out" sends real requests for every endpoint.
- After `POST /auth/login` on the page, the next requests use that session.

### Staying in step

- `npm test` fails when a method and path exist in the code but not in the description, or the reverse.
- `npm test` fails when `docs/openapi.yaml` is missing or broken.
- `CLAUDE.md` has a rule: a change to an endpoint updates the description in the same change. This includes fields, limits and response codes, which the test does not compare.
- The same rule says to remove a provisional mark when `PRD.md` confirms the rule.
- `README.md` has a short section with the address of the page.

### Packages

- The approved new packages are `swagger-ui-express`, and for development only `@types/swagger-ui-express` and `yaml`.
- The install statistics of `@scarf/scarf`, which comes with Swagger UI, are turned off for this project.

## Edge cases

- **`docs/openapi.yaml` is missing or broken:** the server starts and the API works. Only the documentation fails.
- **No session:** the page still opens, and a `/media` request from it returns 401.
- **Unknown list parameters:** the description says that the list ignores them, so `?type=book` returns all types. This is provisional.
- **The documentation addresses:** `/docs` and `/docs/openapi.yaml` are absent from the description, and the test skips them.
- **The stock page of Swagger UI:** the package has its own `index.html`, which shows a demo API from another site. `/docs/index.html` redirects to `/docs/`, and `/docs/swagger-initializer.js` returns 404.
- **An unknown address under `/docs`, or another method on a documentation address:** the same JSON 404 as for any unknown address, not the page.
- **A bug found while writing the description:** report it to the product owner and describe the current behavior.

## Out of scope

- Changes to the behavior of existing endpoints.
- Sorting by rating and the filter by type. Those tasks add their own parts of the description.
- Rejecting unknown list parameters.
- API versioning (`/v1`), CORS and rate limits.
- A custom page design and a Ukrainian translation.

## Open questions

None.
