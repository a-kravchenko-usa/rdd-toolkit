Migration brings the knowledge an existing project has built up, such as documentation, decisions and plans, into RDD. The agent treats that material as evidence to check against the project, not as truth, and you decide what becomes Fundamental knowledge and what happens to each old source. It does not change your application.

## In five steps {#steps}

1. [Save a copy of your project, or commit it](#before).
2. [Let the agent prepare the project](#prepare).
3. [Run `rdd init --agent claude-code`](#initialize).
4. [Register a version](#version).
5. [Run `/rdd-migrate`](#start) and [answer its questions](#decisions).

A larger project takes several sessions. This is normal: the migration [continues where it stopped](#resume).

## When you need it {#when}

- **You need a migration** when your project has knowledge that you want to keep as RDD knowledge. The project may never have used RDD, or may already follow it.
- **You do not need one** for [a new, empty project](/docs/getting-started/new-project/), or when you only want the Toolkit to manage a project that already follows RDD: see [Adoption](/docs/getting-started/existing-project/#adopt).

A project is migrated once. A closed migration is never reopened.

## Before you begin {#before}

- **Commit your project, or copy its folder.** The migration and its preparation can move files with your approval, and neither makes a backup or runs version control for you.
- **RDD Toolkit is [installed](/docs/getting-started/installation/)**, and Claude Code is installed and logged in. These steps use Claude Code; `/rdd-migrate` has not been tested with OpenAI Codex.
- **You know which files hold secrets**, such as keys, passwords and tokens. The agent asks you to name them.
- **You have time to answer.** The agent stops for your decisions throughout.

## Prepare the project {#prepare}

The migration needs the four governing documents, the `knowledge/` folder and a version that is `In Development`. What gets you there depends on the project:

| Your project | What to do |
|---|---|
| The Toolkit did not initialize it: it has no Toolkit manifest, `.rdd/manifest.json` | Follow the preparation procedure below |
| The Toolkit initialized it with the Claude Code integration | No preparation. If its methodology is earlier than your Toolkit's, run [`rdd update`](/docs/reference/cli/#update) first |
| The Toolkit initialized it without that integration | In the project folder, run `rdd init --agent claude-code` |

### The preparation procedure {#procedure}

The procedure is a document that comes with the Toolkit, and your agent follows it while you decide. Start Claude Code in your project folder and give the agent this sentence:

```text
Run npm root -g, then read rdd-toolkit/docs/preparing-an-existing-project.md inside the folder it prints, and follow it to prepare this project.
```

- The agent checks your project and lists what has to be moved aside, such as files that would block initialization. Nothing moves until you approve it by name, nothing is deleted, and each move is recorded in `rdd-preparation/RECORD.md`.
- Before moving anything, it asks you to confirm that nothing else is changing the project.
- A moved `AGENTS.md`, `CLAUDE.md` or other instruction file no longer instructs your agent until its knowledge has been migrated.
- If your `DEVELOPMENT_METHODOLOGY.md` or `TEST_METHODOLOGY.md` is identical to the bundled one, nothing is moved, even if you customized the other one: the agent points you to [adoption](/docs/getting-started/existing-project/#adopt) instead. Before you confirm it, the agent lists the governing documents you customized: they stay your own, and `rdd update` will not update them.
- When it has finished, it gives you the commands to run yourself. Until you run `rdd init`, the moves can be undone.

### Initialize the project {#initialize}

After the procedure, or adoption, initialize the project with the Claude Code integration. In the project folder, run:

```terminal
rdd init --agent claude-code
```

### Register a version {#version}

If the project has no version that is `In Development`, start a new Claude Code session in the project folder. In the agent, enter the following, replacing `<version-name>` with a name such as `v1`:

```agent
/rdd-register-version <version-name>
```

## Start the migration {#start}

In a Claude Code session in the project folder, enter:

```agent
/rdd-migrate
```

You can add guidance in words after the command. The agent first checks what the migration needs. If something is missing, it names it and changes nothing.

## Answer what it asks {#decisions}

The agent works in stages and asks for your decisions in batches:

1. **The Charter,** the terms of the migration: what is in scope and what is left out, where the old knowledge is, which files hold secrets, whether it may run any project command, where to archive, the language to write in, and your confirmation that the project can be recovered without the migration. **When it asks about secrets, name the files** by their paths, never their contents. If `knowledge/fundamental/` already has entries, the agent sorts them into verified and unverified ones; you approve that, and each one it moves aside, by name.
2. **The structure** of Fundamental knowledge, for your approval.
3. **One area at a time:** what it established, what it found, open questions and drafts. Where the code and the documents disagree, or a purpose or rule is unclear, you say what was intended. Nothing is written into Fundamental knowledge until you approve the area and confirm that no other session is writing there.
4. **Each old source:** keep it where it is, which is the default, archive it or remove it. Nothing is removed unless you say that removal is intended.
5. **What could not be covered,** and the closing of the migration.

Contradictions and defects are recorded as findings, and one that needs your decision becomes an Issue. The agent is instructed not to change your code, tests, configuration or build files, even if you ask during the migration, and not to commit or push. It is also instructed never to open or search files that hold secrets. An agent follows these as written rules; the Toolkit does not enforce them. Check the changes before you commit.

## Continue after a break {#resume}

Progress is kept in files, not in the conversation. Start a new session and enter `/rdd-migrate` again: the agent reports where the migration stands and continues.

- **If the earlier session was cut off,** for example because its terminal was closed while it was working, the new one reports that the migration is still held and changes nothing. Make sure that the earlier session has really ended, then authorize the takeover, naming the details that the agent shows. Do not delete the lock folder yourself.
- **If the version was released in the meantime,** the migration stays in that version and continues there. New Issues go to the version that is `In Development`; the agent asks if there are several or none.
- **If the preparation was cut off,** give the agent the same instruction in a new session. It continues from `rdd-preparation/RECORD.md`.

## How it ends {#end}

The agent writes a completion assessment in `knowledge/ongoing/<version>/stories/000-migration/`: what was covered, what was not, open questions and limits. It does not say that the project is correct or ready for release. You accept each gap and approve closure. The migration is then closed for good.

Your next work is [a Story](/docs/getting-started/first-story/) for a new feature or a [Bug Fix](/docs/guides/fix-a-bug/) for a defect.
