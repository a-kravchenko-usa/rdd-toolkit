# Security policy

## Report a vulnerability

Do not report a vulnerability in a public issue, discussion or pull request.

Report it privately on GitHub: open the repository's **Security** tab and choose **Report a vulnerability**, or [open the form directly](../../security/advisories/new). Only you and the maintainer can see the report.

Please include:

- what an attacker can do, and what they need for it
- the steps to reproduce it, with a small invented project if one is needed
- the output of `rdd --version`, your operating system and your Node.js version
- your browser, if the problem is in Studio

Do not include real credentials, tokens or private project data.

The maintainer reads every report and answers in it. Please keep the problem private until a fix is released or you have agreed on a date together.

## Supported versions

Security fixes are made for the latest released version only.

## What counts as a vulnerability

RDD Toolkit runs on your computer with your own permissions. Examples of problems to report privately:

- a web page, another computer or another user reaches a running Studio, its terminals or its documents
- Studio reads or writes a file outside the project, apart from the exceptions its documentation names
- a document shown in Studio runs code or loads something from the network
- a command overwrites or deletes files that it says it leaves alone
- the published package contains something it should not

These are known limits, not vulnerabilities:

- **Studio's terminals are not a sandbox.** What you or an agent run there has all of your account's permissions.
- **Programs of your own account** and privileged programs can reach what Studio can reach.
- **The methodology's rules are written instructions.** An AI agent can fail to follow them.

[Platforms and limitations](https://rddtoolkit.com/docs/reference/platforms/) describes the verified platforms and known limits. Report a vulnerability in Claude Code or OpenAI Codex to its own maker.
