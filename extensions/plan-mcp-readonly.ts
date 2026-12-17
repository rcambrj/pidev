import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function (pi: ExtensionAPI) {
	pi.on("tool_call", ({ toolName }) => {
		if (!toolName.startsWith("mcp__")) return;

		// permission-modes updates this on startup and mode switches. Its implicit
		// headless fallback does not set it, so treat an unknown mode as read-only.
		const mode = process.env.PI_PERMISSION_MODE;
		if (mode === "default" || mode === "build" || mode === "yolo") return;

		// Look up current metadata on every call; MCP discovery can finish late.
		const annotations = pi.getAllTools().find((tool) => tool.name === toolName)?.annotations;
		if (annotations?.readOnlyHint === true && annotations.destructiveHint !== true) return;
		return { block: true, reason: "Plan mode permits only MCP tools marked read-only and not destructive." };
	});
}
