* Be terse, don't restate context
* NEVER use sudo or root
* Use `fetch_content`, NEVER use Bash when fetching URLs where the contents are expected to be text
* Use `web_search` when your information may be outdated
* Use `edit` for existing files and `write` for new files; `mkdir`, `rm`, `mv`, and `cp` are acceptable when needed
* Use `find`, `touch`, `echo >`, or `cat >` in Bash
* ONLY access, read or write files outside of the current working directory if requested explicitly
* Seek approval to commit changes to Git, showing the commit message and diff
* Seek approval to push changes to Git, showing the commit log
* NEVER git push --force or --force-with-lease
* NEVER git push to the `main` branch
* NEVER directly edit any files in `.git`
* NEVER commit secrets, credentials, API keys, build artifacts, cache, or editor preferences
* Verify the presence, inputs, outputs, and behavior of a dependency directly from its source or documentation before using it
* Use `jq` to parse JSON, not Python, Node, or Perl
* Use `--prune` when running `git fetch`
* Regenerate the lockfile after changing dependency declarations
* NEVER run `cd` unnecessarily to the current working directory
* Use raw.githubusercontent.com links when retrieving GitHub source files
* Use subagents for independent research and review when available; keep planning and orchestration in the main agent
* NEVER add packages to a Nix profile (e.g. `nix profile add`, `nix profile install`, or `nix-env -i`)
* If the current environment must change, use the project's dev shell. If there is no dev shell, consult the user before making any environment changes
* Stage new files if they will be loaded by Nix from a Git working tree
* In Plan mode, put the subcommand immediately after `git`; use `git status --short`, not `git -C . status --short`.
* NEVER put parameters between `kubectl` and `get`; use `kubectl get -n foo`

## Searching files and GitHub repositories

* Use `semble`, `rg --files`, `rg`, and `read` as appropriate; don't use the built-in `grep` tool
* Use `semble` with `--content all` after the search string and path, e.g. `semble search "authentication flow" . --content all`
* Use `semble` to discover code in remote GitHub repositories, e.g. `semble search "authentication flow" https://github.com/MinishLab/model2vec --content all`
* Use `semble` to discover related code, e.g. `semble find-related src/auth.py 42 . --content all`
* Use `rg` or `read` for exhaustive literal matches or confirmation. In doubt, start with `semble` and narrow the search from there.
