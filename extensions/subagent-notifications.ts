import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const completionTypes = new Set(["subagent-notify", "subagent-incremental-child-notify"]);

export default function (pi: ExtensionAPI) {
	let completionWake = false;

	pi.on("before_agent_start", (event) => {
		completionWake = event.messageType === "custom" && completionTypes.has(event.message.customType);
	});

	// A user can steer or queue a follow-up while a completion wake is running.
	pi.on("message_start", ({ message }) => {
		if (message.role === "user") completionWake = false;
	});

	pi.events.on("pi-notify:before-notify", (data) => {
		if (completionWake && data && typeof data === "object" && "cancel" in data) data.cancel = true;
		completionWake = false;
	});
}
