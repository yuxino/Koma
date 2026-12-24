# Private evidence search and review

## Decision

The library has distinct browse and moment-search views. Moment search matches literal words in the original subtitles, chapters, frame captions, tags, title, and summary of up to the latest 200 completed account analyses. Results are grouped by video and include up to four snippets and source timestamps. They are not semantic or image-vector search. No provider request, search index, data migration, or new storage is required.

`POST /api/my/jobs/search` is a read-only, account-authenticated endpoint using the existing same-origin client-header check, a 2 KiB body limit, 120-character query limit, no-store response, one outstanding search per account, 20-row batches, and 50 result videos maximum. It searches only explicit evidence fields and never returns internal storage, credentials, or arbitrary extraction data. Private job access rules are unchanged. Search words are not part of a URL or persisted. A replay position is an optional bounded millisecond `?t=` query; opening a matching source is paused, not autoplayed.

The existing account history API retains its response fields, uses MySQL/SQLite JSON projection for title, summary, and duration, and hydrates only failed jobs when checking retained-source retryability. Completed jobs no longer populate the complete result cache merely because the library opens. Active jobs still refresh every 8 seconds; idle libraries refresh every 60 seconds, and hidden library views skip timed refreshes and resync on focus. Moment search runs only on submit.

The player, transcript and chapter/visual evidence come before generated files. Original subtitles load first; the preferred translation target remains selected but no model request is made until the user presses Translate. Local file preview is a browser object URL, not an upload. Server-side input limits remain authoritative.

## Validation and rollback

- Full npm check, Windows and Linux CI, local headless Chrome desktop English and mobile Chinese against an isolated SQLite server and mock providers.
- Authenticated tests include cross-account and legacy job exclusion, 401/403, malformed query, exact evidence timestamp, source preview/validation, real upload to isolated analysis, paused replay, actual SRT download, explicit translation and no automatic provider calls. The original silent sample is the only video fixture.
- Existing production MySQL, OSS, GitHub authentication, public sample and private-route indexing boundaries are preserved. No schema/ownership/configuration changes and no data migration.
- Deploy only via the existing Koma workflow after passing CI. Validate health, the public home and sample, private endpoint rejection without a session, and the deployed artifact version. Authenticated paid-provider analysis is not part of production smoke tests.
- If the release regresses, revert its merge commit and redeploy the previous source through the same workflow. No database restore is necessary for this read-only change; do not delete or reset user data.
