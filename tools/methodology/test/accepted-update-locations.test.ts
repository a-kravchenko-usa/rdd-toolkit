import { describe, expect, it } from "vitest";
import { ACCEPTED_UPDATE_LOCATION_SETS } from "@rdd-toolkit/methodology";

// The development-time anchor of the accepted update location sets (Story 007, plan PD-1).
// It is a repository gate only: it is not shipped and the installed Toolkit never checks it.
// Changing the accepted list fails this test. Adding an identity needs explicit Product Owner
// approval of its inventory, shown by `locations` (added, removed and kind-changed locations),
// recorded in the Story or fix that makes the change, and made in one change with the record
// entry and this pin. Identities are never removed from the record.

const ACCEPTED: readonly string[] = [
  // The location set of methodology 2.0.0 (16 locations: twelve skills, two governing documents,
  // two templates), approved with the plan of Story 007 on 2026-12-06.
  "13582c6c70682572ad0f20834a86bc3dd8f5c6f2acf5446b3b44c6b7327f2257",
  // The location set of methodology 2.1.0 (17 locations: the 16 of 2.0.0 and the skill
  // `.claude/skills/rdd-migrate/SKILL.md`), approved by the Product Owner as PA-2 of Story 009 on 2026-12-07.
  "b01c5dbe14bb2130804a362f2001c2b9ae0ed27623a2a1837e8502bc2099f496",
  // The location set of methodology 2.3.0 (18 locations: the 17 of 2.1.0 and 2.2.0 and the skill
  // `.claude/skills/rdd-rename-version/SKILL.md`), approved by the Product Owner with the 2.3.0 candidate of Story v3/010 on 2026-12-19.
  "f224ae73fd540c3ff6b0fb46cee3584f8d730674c1e44f404ec367fae45cef05",
  // The location set of methodology 3.1.0 (20 locations: the 18 of 2.3.0 to 3.0.0 and the skills
  // `.claude/skills/rdd-superstory/SKILL.md` and `.claude/skills/rdd-sync-superstory/SKILL.md`), approved by the Product Owner with the
  // 3.1.0 candidate of Story v3.1/004 on 2026-12-23.
  "cb3ab98af854fed7fd59e399561ea0e90d26f145fe3640bc2f3a6ad629669350",
];

describe("the accepted update location sets (permanent anchor, development-time only)", () => {
  it("keeps exactly the approved identities, in order", () => {
    expect([...ACCEPTED_UPDATE_LOCATION_SETS]).toEqual(ACCEPTED);
  });
});
