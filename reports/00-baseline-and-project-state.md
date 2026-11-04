# 00 — Baseline & Project State

**Mission:** TOTAL EXPERIENCE REBUILD (owner brief, 2026-11-05).
**Baseline:** v1.1.0 tag (`62445ff`), tree clean at mission start.

## Verified baseline (source-inspected + browser captures, this session)

- Boot sequence, 5 arcade sims, 4 sentinel variants × 4 themes with sync, achievements,
  GRID COMMAND menu, custom cursor, crack easter egg, contact shadow, draggable cards —
  all shipped in rounds 1–7 (see legacy reports 1–6 and reports/5–6).
- Known gaps at mission start (owner brief + prior audits): the character reads as
  primitives-with-armor; environments lacked "place" geometry beyond color swaps;
  ambience audio didn't exist; mission/progression systems didn't exist; the terminal
  was scripted-only; the hero CTA shipped visitors to the final section; hidden
  CHANGE VIEW content was right-click-only; DecodeText could stick scrambled under
  frame throttling.

## Reports reconciliation (owner-requested)

The owner previously kept `reports/` gitignored. This mission's brief explicitly requests
committed markdown reports — the gitignore was reconciled: `reports/*.md` tracked,
`reports/evidence/` and subdirectories stay local. Legacy round reports (1–6) remain in
place as history; this 00–09 series is the canonical record for the rebuild mission.
