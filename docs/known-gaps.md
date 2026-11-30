# Known gaps

Every capability the Go API exposes has an interface. Previous reviews closed
the remaining gaps: collections return real
totals, responses carry the display names and photos screens show, agreements
can be recorded after completion, follow-ups can be rescheduled and cancelled,
notifications link to their case and follow the conversation read cursor,
discovery filters by species, administrators triage moderation reports at
`/admin/reports`, and applicants see the file name and size of the documents in
their verification history.

When a new limitation is found, list it here as `Area`, `Limitation` and
`Possible follow-up`. There are no open limitations right now.

Some limitations are deliberate product decisions (2026-11-30). Keep them unless
the decision changes; they are not planned work.

| Area       | Decided behavior                                                                                                                                                                             |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Animals    | Publishing makes an NGO animal available at once; there is no draft state. The form says so ("Publicar animal") and confirms the save.                                                       |
| Live state | Changes made by someone else (an admin approving an NGO, the NGO deciding a request) appear after navigation or reload; only the chat is real time.                                          |
| Sign-up    | A taken e-mail gets a neutral message; Go still answers 409, so the status code shows the account exists. E-mail-confirmed sign-up was considered and not adopted.                           |
| Messages   | Chat messages create no notifications; the unread badge is the signal.                                                                                                                       |
| Access     | Only animal (`/pets/{id}`) and NGO (`/organizations/{id}`) pages are public; actions on them (adopt, favorite, follow, like, report) lead to login and back. Everything else requires login. |

## Adding a backend capability

1. Register new operations and request/response validation in the Go route
   registry; generate OpenAPI from the same definitions.
2. Enforce authentication, membership permissions, ownership, and workflow
   transitions in Go; persist changes in PostgreSQL transactions as needed.
3. Add isolated backend integration coverage, including access denial and state
   conflicts; do not seed frontend data or test against production accounts.
4. Regenerate frontend contracts with `pnpm api:generate`; add query/mutation
   keys, request/response validation, invalidation, and user-facing error states.
5. Update or remove the corresponding entry in this file.
