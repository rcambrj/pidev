import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const MACOS_PROBE = /^\s*[^\r\n]+\(\d+\) deny\(1\) (?:sysctl-read kern\.iossupportversion|system-info vfs\.disk-space)\s*$/;
const VIOLATION_BLOCK = /(^|\r?\n(?:\r?\n)?)<sandbox_violations>\r?\n([\s\S]*?)\r?\n<\/sandbox_violations>(?=\r?\n|$)(?:\r?\n$)?/g;

export default function (pi: ExtensionAPI) {
	pi.on("tool_result", (event) => {
		if (event.toolName !== "bash" || event.isError) return;

		let changed = false;
		const content = event.content.map((block) => {
			if (block.type !== "text") return block;
			const text = block.text.replace(VIOLATION_BLOCK, (original, separator: string, lines: string) => {
				const entries = lines.split(/\r?\n/);
				const kept = entries.filter((line) => !MACOS_PROBE.test(line));
				if (kept.length === entries.length) return original;
				changed = true;
				if (!kept.some((line) => line.trim())) return "";
				const newline = original.includes("\r\n") ? "\r\n" : "\n";
				const suffix = original.endsWith("\n") ? newline : "";
				return `${separator}<sandbox_violations>${newline}${kept.join(newline)}${newline}</sandbox_violations>${suffix}`;
			});
			return text === block.text ? block : { ...block, text };
		});

		if (changed) return { content, structuredContent: event.structuredContent };
	});
}
