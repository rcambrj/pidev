import { join } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

function isMcpTool(name: string): boolean {
	return name.startsWith("mcp__");
}

function isReadOnly(tool: ReturnType<ExtensionAPI["getAllTools"]>[number]): boolean {
	return tool.annotations?.readOnlyHint === true && tool.annotations?.destructiveHint !== true;
}

export default async function (pi: ExtensionAPI) {
	// The Nix Pi launcher points this at its installed package, including examples.
	const packageDir = process.env.PI_PACKAGE_DIR;
	if (!packageDir) return;
	const example = join(packageDir, "examples/extensions/plan-mode/index.ts");
	const { default: planMode } = await import(example);

	let interactive = false;
	let planning = false;

	function syncMcpTools(): void {
		// MCP discovery can finish after the bundled plan mode captures its tool snapshot.
		const allowed = pi.getAllTools().filter((tool) =>
			isMcpTool(tool.name) && tool.exposure === "direct" && (!planning || isReadOnly(tool)));
		const active = pi.getActiveTools();
		const next = [...active.filter((name) => !isMcpTool(name)), ...allowed.map((tool) => tool.name)];
		if (next.length !== active.length || next.some((name) => !active.includes(name))) {
			pi.setActiveTools(next);
		}
	}

	pi.on("session_start", (_event, ctx) => {
		interactive = ctx.mode === "tui";
		const saved = ctx.sessionManager.getEntries().findLast(
			(entry) => entry.type === "custom" && entry.customType === "plan-mode",
		);
		planning = (saved?.data as { enabled?: boolean } | undefined)?.enabled ??
			(interactive || pi.getFlag("plan") === true);
	});

	planMode({
		...pi,
		getFlag: (name) => (name === "plan" && interactive ? true : pi.getFlag(name)),
		appendEntry: (type, data) => {
			// Also follows mode changes made by the shortcut.
			if (type === "plan-mode") {
				const enabled = (data as { enabled?: boolean } | undefined)?.enabled;
				if (typeof enabled === "boolean" && enabled !== planning) {
					planning = enabled;
					syncMcpTools();
				}
			}
			return pi.appendEntry(type, data);
		},
		on: (event, handler) => {
			if (event !== "agent_end") return pi.on(event, handler);
			return pi.on(event, (event, ctx) => handler(event, {
				...ctx,
				ui: {
					...ctx.ui,
					// Let the bundled handler save its todos without showing the menu.
					select: async (title, ...args) => title === "Plan mode - what next?"
						? undefined
						: ctx.ui.select(title, ...args),
				},
			}));
		},
		registerCommand: (name, options) => {
			if (name !== "plan") return pi.registerCommand(name, options);
			for (const [command, enabled] of [["plan", true], ["build", false]] as const) {
				pi.registerCommand(command, {
					description: enabled ? "Enter Plan mode" : "Enter Build mode",
					handler: async (args, ctx) => {
						if (planning !== enabled) await options.handler(args, ctx);
						else ctx.ui.notify(`Already in ${enabled ? "Plan" : "Build"} mode`);
					},
				});
			}
		},
	});

	// Run after the bundled plan-mode handler applies its initial tool selection.
	pi.on("session_start", () => { syncMcpTools(); });
	pi.on("before_agent_start", (event) => {
		syncMcpTools();
		event.systemPromptOptions.sections.mcp_mode = planning
			? "Plan mode: MCP tools must be marked read-only. Do not bypass this restriction through the shell or other tools."
			: "Build mode: MCP tools may perform requested edits, subject to project instructions. Use the configured native MCP tools for their domains.";
	});
	pi.on("tool_call", (event) => {
		if (!planning || !isMcpTool(event.toolName)) return;
		if (pi.getAllTools().some((tool) => tool.name === event.toolName && isReadOnly(tool))) return;
		return { block: true, reason: "This MCP tool is not marked read-only. Use /build to make edits." };
	});
}
