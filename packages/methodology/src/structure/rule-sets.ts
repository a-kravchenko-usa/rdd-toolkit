/**
 * The structural rule sets, as pure literal data: no import, function, template or computed value.
 * Each set names exactly one methodology version and describes the file and directory contract of
 * that version. A set is validated by `parseStructureRuleCatalog` on every use. Changing an
 * accepted set needs Product Owner approval (the development-time anchor pins its identity).
 */
export const STRUCTURE_RULE_SETS = [
  {
    format: 1,
    methodologyVersion: "2.0.0",
    entries: [
      {
        name: "knowledge",
        type: "directory",
        entries: [
          { name: "fundamental", type: "directory" },
          {
            name: "ongoing",
            type: "directory",
            members: {
              entries: [
                { name: "{member}.md", type: "file" },
                { name: "ISSUES.md", type: "file" },
                { name: "RELEASE-BLOCKERS.md", type: "file" },
                {
                  name: "stories",
                  type: "directory",
                  members: { entries: [{ name: "{member}.md", type: "file" }] },
                },
                { name: "fixes", type: "directory", optional: true },
              ],
            },
          },
        ],
      },
    ],
  },
  {
    format: 1,
    methodologyVersion: "2.1.0",
    entries: [
      {
        name: "knowledge",
        type: "directory",
        entries: [
          { name: "fundamental", type: "directory" },
          {
            name: "ongoing",
            type: "directory",
            members: {
              entries: [
                { name: "{member}.md", type: "file" },
                { name: "ISSUES.md", type: "file" },
                { name: "RELEASE-BLOCKERS.md", type: "file" },
                {
                  name: "stories",
                  type: "directory",
                  members: { entries: [{ name: "{member}.md", type: "file" }] },
                },
                { name: "fixes", type: "directory", optional: true },
              ],
            },
          },
        ],
      },
    ],
  },
  {
    format: 1,
    methodologyVersion: "2.2.0",
    entries: [
      {
        name: "knowledge",
        type: "directory",
        entries: [
          { name: "fundamental", type: "directory" },
          {
            name: "ongoing",
            type: "directory",
            members: {
              entries: [
                { name: "{member}.md", type: "file" },
                { name: "ISSUES.md", type: "file" },
                { name: "RELEASE-BLOCKERS.md", type: "file" },
                {
                  name: "stories",
                  type: "directory",
                  members: { entries: [{ name: "{member}.md", type: "file" }] },
                },
                { name: "fixes", type: "directory", optional: true },
              ],
            },
          },
        ],
      },
    ],
  },
  {
    format: 1,
    methodologyVersion: "2.3.0",
    entries: [
      {
        name: "knowledge",
        type: "directory",
        entries: [
          { name: "fundamental", type: "directory" },
          {
            name: "ongoing",
            type: "directory",
            members: {
              entries: [
                { name: "{member}.md", type: "file" },
                { name: "ISSUES.md", type: "file" },
                { name: "RELEASE-BLOCKERS.md", type: "file" },
                {
                  name: "stories",
                  type: "directory",
                  members: { entries: [{ name: "{member}.md", type: "file" }] },
                },
                { name: "fixes", type: "directory", optional: true },
              ],
            },
          },
        ],
      },
    ],
  },
  {
    format: 1,
    methodologyVersion: "2.4.0",
    entries: [
      {
        name: "knowledge",
        type: "directory",
        entries: [
          { name: "fundamental", type: "directory" },
          {
            name: "ongoing",
            type: "directory",
            members: {
              entries: [
                { name: "{member}.md", type: "file" },
                { name: "ISSUES.md", type: "file" },
                { name: "RELEASE-BLOCKERS.md", type: "file" },
                {
                  name: "stories",
                  type: "directory",
                  members: { entries: [{ name: "{member}.md", type: "file" }] },
                },
                { name: "fixes", type: "directory", optional: true },
              ],
            },
          },
        ],
      },
    ],
  },
  {
    format: 1,
    methodologyVersion: "3.0.0",
    entries: [
      {
        name: "knowledge",
        type: "directory",
        entries: [
          { name: "fundamental", type: "directory" },
          {
            name: "ongoing",
            type: "directory",
            members: {
              entries: [
                { name: "{member}.md", type: "file" },
                { name: "ISSUES.md", type: "file" },
                { name: "RELEASE-BLOCKERS.md", type: "file" },
                {
                  name: "stories",
                  type: "directory",
                  members: { entries: [{ name: "{member}.md", type: "file" }] },
                },
                { name: "fixes", type: "directory", optional: true },
              ],
            },
          },
        ],
      },
    ],
  },
  {
    format: 1,
    methodologyVersion: "3.1.0",
    entries: [
      {
        name: "knowledge",
        type: "directory",
        entries: [
          { name: "fundamental", type: "directory" },
          {
            name: "ongoing",
            type: "directory",
            members: {
              entries: [
                { name: "{member}.md", type: "file" },
                { name: "ISSUES.md", type: "file" },
                { name: "RELEASE-BLOCKERS.md", type: "file" },
                {
                  name: "stories",
                  type: "directory",
                  members: { entries: [{ name: "{member}.md", type: "file" }] },
                },
                { name: "fixes", type: "directory", optional: true },
              ],
            },
          },
        ],
      },
    ],
  },
  {
    format: 1,
    methodologyVersion: "3.1.1",
    entries: [
      {
        name: "knowledge",
        type: "directory",
        entries: [
          { name: "fundamental", type: "directory" },
          {
            name: "ongoing",
            type: "directory",
            members: {
              entries: [
                { name: "{member}.md", type: "file" },
                { name: "ISSUES.md", type: "file" },
                { name: "RELEASE-BLOCKERS.md", type: "file" },
                {
                  name: "stories",
                  type: "directory",
                  members: { entries: [{ name: "{member}.md", type: "file" }] },
                },
                { name: "fixes", type: "directory", optional: true },
              ],
            },
          },
        ],
      },
    ],
  },
] as const;
