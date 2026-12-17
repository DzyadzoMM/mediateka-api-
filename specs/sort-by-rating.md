# Sort the list by rating

`PRD.md` holds the rules for ratings and statuses. This spec covers only the order of the list.

**Newest first** means by the date the item was added, latest first. An **unrated** item is any item without a rating: every `planned` and `in_progress` item, and a `completed` item that the user did not rate.

## Goal

A user can see their best-rated or worst-rated items first.

## Parameter

`GET /media` has one optional parameter, `sort`:

- `rating` or `rating_desc`: highest first.
- `rating_asc`: lowest first.

There is no separate parameter for the direction. Without `sort`, the user gets the normal list, even when the request has an unknown parameter such as `order=asc`.

## Done when

- The user can ask for the list sorted by rating, highest first or lowest first.
- When the user asks for this sort without a direction, the highest ratings come first.
- Unrated items stay in the list, after all rated items, in both directions.
- Items with the same rating are newest first, in both directions. Unrated items are also newest first among themselves.
- The order applies to the whole list, and pages are cut from it: an unrated item never comes on an earlier page than a rated one.
- The sort changes only the order. The same items are in the list, and the totals are the same as without it.
- The sort works together with every status filter.
- Without the sort, the list stays newest first.

## Edge cases

- **Sort with the `planned` or `in_progress` filter:** not an error. All these items are unrated, so the list is newest first.
- **No rated items:** the list is newest first.
- **Unknown sort value**, such as a sort by title or a direction that does not exist: a 400 error that names the wrong parameter.

## Out of scope

- The filter by type, which is a separate task in `ROADMAP.md`.
- A filter by rating, such as "4 and higher" or "only rated".
- Sorting by any other field.
- Remembering the chosen sort between requests.
- Rejecting unknown list parameters, which is an open question in `PRD.md`.
- Changes to the rating rules or to the default order of the list.

## Open questions

None.
