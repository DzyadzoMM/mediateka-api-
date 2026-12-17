# Filter the list by type

`PRD.md` holds the item types, the statuses and the order of the list. This spec covers only which items the filter keeps.

## Goal

A user can see only their books, movies, series or games.

## Parameter

`GET /media` has one optional parameter, `type`: `book`, `movie`, `series` or `game`. A request has one type at most.

## Done when

- With `type`, the list has only the user's items of that type.
- Without `type`, the list is the same as before this feature.
- The filter works together with every status filter: an item must match both the type and the status.
- The filter works together with the sort by rating, in both directions. Without the sort, the filtered list is newest first.
- Pages are cut from the filtered list, and the totals count only the filtered items.

## Edge cases

- **No matching items:** a 200 response with an empty list, not an error.
- **Unknown type**, such as `podcast`: a 400 error that names the `type` parameter.
- **Another letter case**, such as `Book`: the same 400 error.
- **Empty value**, `?type=`: the same 400 error.
- **More than one `type` in a request**, different or the same, such as `?type=book&type=book`: a 400 error.

## Out of scope

- Several types in one request.
- A filter that excludes a type.
- The number of items of each type.
- New item types.
- Remembering the chosen filter between requests.
- Rejecting unknown list parameters, which stays an open question in `PRD.md`. Only its example changes: `?type=book` is now a known parameter.

## Open questions

None.
