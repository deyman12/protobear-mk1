# 01 — Visitor Experience Audit (rebuild mission)

Evidence: browser captures + interaction passes this session (boot, hero, mission deck,
arcade, archive, menu/cursor).

## Verified strengths (keep)
- Cold boot → ENTER gate → hero: strong opening beat; the living radar backdrop works.
- Sentinel/theme sync: picking a sentinel re-colors scene + UI coherently (violet shadow
  and gold titan captures verified).
- The mascot, cursor reticle, GRID COMMAND, and crack egg all read as intentional life.

## Verified weaknesses (this session)
1. DecodeText headlines freeze mid-scramble when the renderer's frame budget stalls
   (occluded pane). On real devices this is rarer but possible on slow hardware —
   the text must ALWAYS resolve. → fixed this round (safety bail + timeout).
2. Mission Control still presented fictional counters (14,832 threats) as live
   telemetry — the brief calls this misleading. → replaced with the Command Deck.
3. No mission purpose: games launched without objectives or rewards. → mission system.
4. The terminal was scripted-only. → real commands.
5. Hero CTA sent visitors to the final section instead of anywhere meaningful. → fixed
   (#arcade — the playable core).
6. The cyber-grid backdrop was a floating void. → hangar platform, server towers,
   arch gate, contact shadow (the "place" upgrade).
