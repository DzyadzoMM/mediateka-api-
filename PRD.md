# Mediateka: product requirements

## Product

A REST API to keep a personal list of books, movies, series and games: what to start, what is in progress, what is finished and how good it was. There is no frontend.

## Users

Each user is one person who keeps their own list. Users do not see each other's items. There is one kind of account, with no roles.

## Main functions

- Register, log in, log out and get the current user.
- Add, view, change and delete media items.
- List items in pages, newest first, with optional filters by status and by type.

## Business rules

Rules marked _(code)_ describe what the code does now. The product owner has not confirmed them. All other rules are confirmed.

### Items

- The type is `book`, `movie`, `series` or `game`.
- The status is `planned`, `in_progress` or `completed`. Any change of status is allowed.
- A new item is `planned` if the user does not give a status. _(code)_
- A title has 1 to 100 characters, without spaces at the start and end. _(code)_
- The user can change the type of an item after creation. _(code)_
- Duplicates are allowed: a user can have several items with the same title and type.
- Another user's item looks like an item that does not exist (404). _(code)_
- Deletion is permanent. _(code)_

### Rating and completion date

- A rating is an integer from 1 to 5. Only completed items have one.
- The rating is optional for a completed item. _(code)_
- A rating sent for an item that is not completed is an error. _(code)_
- The user can replace a rating but cannot remove it while the item stays completed.
- The server sets the completion date when an item becomes completed. The user cannot set it.
- The date does not change while the item stays completed. _(code)_
- When an item stops being completed, its rating and completion date are erased.

### List

- A page has 20 items by default and 100 at most. _(code)_
- The list is newest first by default.
- The user can sort the list by rating, highest first or lowest first. Highest first is the default direction.
- In a list sorted by rating, items without a rating stay in the list, after all rated items, in both directions.
- Items with the same rating, and items without one, are newest first in both directions.
- The sort by rating works with every status filter.
- An unknown sort value is an error.
- The user can filter the list by one type at a time.
- The filter by type works with every status filter and with the sort by rating. An item must match both the type and the status.
- The page totals count only the items that match the filter by type.
- If no items match the filter by type, the list is empty. This is not an error.
- An unknown type, a type in another letter case, an empty type, or more than one type in a request is an error.

### Accounts

- An email belongs to one account. Upper and lower case are the same. _(code)_
- A password has at least 8 characters. _(code)_
- Registration also logs the user in. _(code)_
- A session lasts 7 days from login, and use does not extend it. A user can have several sessions. _(code)_
- Login gives the same error for an unknown email and a wrong password. _(code)_

## Not planned now

No new features are planned except the tasks in `ROADMAP.md`. The product owner confirmed that the current statuses are enough, and that the list needs no search and no choice of sorting other than by rating.

## Open questions

- Is this only a learning project, a tool for a few people, or a public service? The answer decides how much protection, such as login limits, it needs.
- Do users need account functions: change the password or email, reset the password, or delete the account? None exist now.
- Must the list reject unknown query parameters? Now it ignores them, so `?order=asc` returns the normal list.
