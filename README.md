# Pi config

Symlink `~/.pi/agent` to this directory. Pi writes credentials, sessions, and package caches here too; `.gitignore` allows only the known config files.

## Extensions

Pin extensions with a commit hash like `git:github.com/foo/bar@abc123`
Do not create or copy extension code locally unless necessary.

`extensions/chatgpt-limit-footer.js` loads the pinned Codex usage extension and restores Pi’s extension statuses in its custom footer. Keep the package’s direct extension loading disabled in `settings.json` to avoid loading it twice.

## Permission modes

Use `/perm plan` for planning, `/perm build` for edits, and `/sandbox` to check whether Bash is sandboxed. Fresh sessions start in Plan mode unless overridden, and `Alt+M` cycles between Plan and Build. Plan mode blocks file edits and presents plans directly in the session. Switch to Build and ask Pi to implement the plan when you’re ready. Plan mode can still ask for approval to run outside the sandbox.

In Plan mode, direct MCP tools run without approval only if their server marks them read-only and not destructive. `permission-mode/permission-mode.json` lets MCP calls through the package's approval layer; `extensions/plan-mcp-readonly.ts` enforces the annotation check. Keep these files together: disabling the companion without removing the wildcard rule leaves MCP calls unrestricted in Plan mode.

`read_current_session` reads the active Pi transcript without approval, even when it is outside the working directory. It does not open other sessions or grant access to the session directory.

## Compaction

In the TUI, `extensions/context-threshold.ts` requests compaction after a successful response settles at or above 128,000 context tokens. Pi’s native compaction still runs normally, including for smaller models. The extension respects Pi’s auto-compaction setting and does not change model limits.

## Notifications

`extensions/subagent-notifications.ts` silences `pi-notify` banners for turns started by a background subagent or workflow completion. Results still reach the main session, and turns with user input still notify as usual.

In iTerm2, open **Settings → Profiles → Terminal** and enable **Notification Center alerts**. Under **Filter Alerts**, enable terminal-generated alerts and **Suppress alerts from active session**. This silences the focused Pi session but still allows banners from background tabs. For silent banners, select **Banners** and disable sounds for iTerm2 in **System Settings → Notifications**.
