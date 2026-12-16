import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const THRESHOLD = 128_000;

export default function (pi: ExtensionAPI) {
	let timer: ReturnType<typeof setTimeout> | undefined;
	let attemptedResponse: string | undefined;

	pi.on("session_shutdown", () => clearTimeout(timer));
	pi.on("agent_settled", (event, ctx) => {
		clearTimeout(timer);
		if (event.aborted || ctx.mode !== "tui") return;

		const leaf = ctx.sessionManager.getLeafId();
		// Give queued work a chance to start before checking that Pi is still idle.
		timer = setTimeout(() => {
			if (!ctx.isIdle() || ctx.hasPendingMessages() || ctx.sessionManager.getLeafId() !== leaf) return;
			if (pi.getSettings().compaction?.enabled === false) return;

			const usage = ctx.getContextUsage();
			if (usage?.tokens == null || usage.tokens < THRESHOLD || usage.contextWindow <= THRESHOLD) return;

			// Ignore bookkeeping entries, but don't reuse usage from before a summary or new message.
			const latest = ctx.sessionManager.getBranch().findLast((entry) =>
				entry.type === "message" || entry.type === "custom_message" ||
				entry.type === "compaction" || entry.type === "branch_summary",
			);
			if (latest?.type !== "message" || latest.message.role !== "assistant" ||
				latest.message.stopReason !== "stop" || latest.id === attemptedResponse) return;

			attemptedResponse = latest.id;
			ctx.compact({
				onError: (error) => ctx.ui.notify(`128k compaction: ${error.message}`, "warning"),
			});
		}, 0);
	});
}
