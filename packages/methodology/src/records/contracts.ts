/**
 * The machine-readable record contracts, as pure literal data: no import, function, template or
 * computed value. Each set names exactly one methodology version and holds the anchors, labels,
 * columns, row labels, closed term sets and identifier prefixes that a reader needs. It holds
 * folder and document segments only, never paths. It is not a methodology resource: it is not
 * installed into a project and is not part of any resource-set identity.
 */
export const RECORD_CONTRACT_SETS = [
  {
    methodologyVersion: "2.2.0",
    places: {
      versions: ["knowledge", "ongoing"],
      stories: "stories",
      migrationStory: "000-migration",
    },
    documents: {
      versionHub: "{member}.md",
      issues: "ISSUES.md",
      releaseBlockers: "RELEASE-BLOCKERS.md",
      storyHub: "{member}.md",
      tasks: "03-tasks.md",
    },
    storyStages: {
      heading: { level: 2, text: "Stages" },
      keyColumn: "Stage",
      stateColumn: "Status",
      rows: ["1. Specify", "2. Plan", "3. Sandbox", "4. Tasks", "5. Implement", "6. Reconcile"],
      terms: ["Not Started", "In Progress", "Awaiting Approval", "Completed"],
      extraTerms: { row: "3. Sandbox", terms: ["Skipped"] },
      closedRow: "6. Reconcile",
      closedTerm: "Completed",
    },
    storyName: { label: "Name" },
    version: {
      statusLabel: "Status",
      statusTerms: ["In Development", "Released"],
      releasedTerm: "Released",
      baseVersionLabel: "Base Version",
      createdLabel: "Created",
      releasedLabel: "Released",
      noneMark: "—",
    },
    versionStories: {
      heading: { level: 2, text: "Stories" },
      keyColumn: "Story",
      stateColumn: "Status",
      terms: ["Completed", "Not Completed"],
    },
    issues: {
      idColumn: "ID",
      statusColumn: "Status",
      idPrefix: "Q-",
      terms: ["Open", "Resolved", "Known Behavior"],
    },
    releaseBlockers: {
      idColumn: "ID",
      statusColumn: "Status",
      idPrefix: "RB-",
      terms: ["Open", "Resolved", "Withdrawn"],
    },
    tasks: {
      heading: { level: 2, text: "Slice List" },
    },
    migration: {
      closureLabel: "Closure",
      notClosed: "Not Closed",
      closedPrefix: "Closed",
      decisionPrefix: "D-",
      stages: {
        heading: { level: 2, text: "Stages" },
        keyColumn: "Stage",
        stateColumn: "Status",
        rows: ["M0 Preflight and registration", "M1 Charter", "M2 Discovery", "M3 Knowledge architecture", "M4 to M6 Units", "M7 Completion"],
        terms: ["Not Started", "In Progress", "Awaiting Approval", "Completed"],
      },
    },
  },
  {
    methodologyVersion: "2.3.0",
    places: {
      versions: ["knowledge", "ongoing"],
      stories: "stories",
      migrationStory: "000-migration",
    },
    documents: {
      versionHub: "{member}.md",
      issues: "ISSUES.md",
      releaseBlockers: "RELEASE-BLOCKERS.md",
      storyHub: "{member}.md",
      tasks: "03-tasks.md",
    },
    storyStages: {
      heading: { level: 2, text: "Stages" },
      keyColumn: "Stage",
      stateColumn: "Status",
      rows: ["1. Specify", "2. Plan", "3. Sandbox", "4. Tasks", "5. Implement", "6. Reconcile"],
      terms: ["Not Started", "In Progress", "Awaiting Approval", "Completed"],
      extraTerms: { row: "3. Sandbox", terms: ["Skipped"] },
      closedRow: "6. Reconcile",
      closedTerm: "Completed",
    },
    storyName: { label: "Name" },
    version: {
      statusLabel: "Status",
      statusTerms: ["In Development", "Released"],
      releasedTerm: "Released",
      baseVersionLabel: "Base Version",
      createdLabel: "Created",
      releasedLabel: "Released",
      noneMark: "—",
    },
    versionStories: {
      heading: { level: 2, text: "Stories" },
      keyColumn: "Story",
      stateColumn: "Status",
      terms: ["Completed", "Not Completed"],
    },
    issues: {
      idColumn: "ID",
      statusColumn: "Status",
      idPrefix: "Q-",
      terms: ["Open", "Resolved", "Known Behavior"],
    },
    releaseBlockers: {
      idColumn: "ID",
      statusColumn: "Status",
      idPrefix: "RB-",
      terms: ["Open", "Resolved", "Withdrawn"],
    },
    tasks: {
      heading: { level: 2, text: "Slice List" },
    },
    migration: {
      closureLabel: "Closure",
      notClosed: "Not Closed",
      closedPrefix: "Closed",
      decisionPrefix: "D-",
      stages: {
        heading: { level: 2, text: "Stages" },
        keyColumn: "Stage",
        stateColumn: "Status",
        rows: ["M0 Preflight and registration", "M1 Charter", "M2 Discovery", "M3 Knowledge architecture", "M4 to M6 Units", "M7 Completion"],
        terms: ["Not Started", "In Progress", "Awaiting Approval", "Completed"],
      },
    },
  },
] as const;
