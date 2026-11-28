@AGENTS.md

# Working rules

- **Plan first.** Before changing anything, state the folder, branch, files to touch and approach, then wait for "go".
- **Branch.** Work only on branch `marketing/weddings-page`. Never touch the `experiences-platform` repo from this one.
- **Small commits.** One logical change per commit.
- **Separate wording from refactors.** Copy/text changes and code refactors never share a commit.
- **Copy comes from `docs/copy/*.md`.** Text is never improvised in code.
- **No testimonials, no invented claims, no fake scarcity.**
- **No new dependencies without asking.** This includes dev dependencies and CDN scripts.
- **Verify after each task.** Run lint, typecheck and build, and report the results.
- **Never kill all node processes.** No `taskkill /IM node.exe`, `killall node` or similar. Stop only a specific process by PID if needed.
- **Never print secret values.** Refer to env vars by name only.
- **Stop if git is dirty** at the start of a task and report it before doing anything.
