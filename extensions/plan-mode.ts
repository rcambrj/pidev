import { join } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default async function (pi: ExtensionAPI) {
	// The Nix Pi launcher points this at its installed package, including examples.
	const packageDir = process.env.PI_PACKAGE_DIR;
	if (!packageDir) return;
	const example = join(packageDir, "examples/extensions/plan-mode/index.ts");
	const { default: planMode } = await import(example);

	let interactive = false;
	let planning = false;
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
				if (typeof enabled === "boolean") planning = enabled;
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
}
