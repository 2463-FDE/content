# Rewrite notes

One note per lesson day rewritten for the new design, named after the day (`w01d2.md`). A day with a note here must
pass `node next/tools/content-check.cjs <day>` with no errors (`tests/next-content.test.cjs` enforces it).

Each note lists, for the reviewer: what each required chapter became, which deep dives were merged, moved, promoted
to the required path or cut, which facts or wording changed and why, and anything the rewrite left for later.

A day with a note is also built one click deep (`oneClick` in `lesson-lib.cjs`): each chapter ends with a single Go
deeper that opens in place and holds every optional topic, practice and code sample for that chapter, with nothing
collapsing again inside it. Days without a note keep their current layout until they are rewritten.
