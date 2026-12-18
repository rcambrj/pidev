import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";

const MAX_PAGE_CHARS = 16_000;

export default function (pi: ExtensionAPI) {
	pi.registerTool({
		name: "read_current_session",
		label: "Read Current Session",
		description: "Read a page of entries from the active Pi session transcript. Follow next to continue. Cannot open other sessions or files.",
		annotations: { readOnlyHint: true, destructiveHint: false },
		parameters: Type.Object({
			offset: Type.Optional(Type.Integer({ minimum: 0, description: "Zero-based entry index (default 0)." })),
			limit: Type.Optional(Type.Integer({ minimum: 1, maximum: 20, description: "Maximum entries to return (default 10)." })),
			characterOffset: Type.Optional(Type.Integer({ minimum: 0, description: "Use the value from next to continue a split entry." })),
		}, { additionalProperties: false }),
		async execute(_id, { offset = 0, limit = 10, characterOffset = 0 }, _signal, _update, ctx) {
			const session = ctx.sessionManager;
			if (!session.getSessionFile()) {
				return { content: [{ type: "text", text: "This session is ephemeral and has no saved transcript." }], details: undefined };
			}

			const entries = session.getEntries();
			const fragments: string[] = [];
			let remaining = MAX_PAGE_CHARS;
			let index = offset;
			let position = characterOffset;
			for (; index < entries.length && fragments.length < limit && remaining > 1; index++) {
				const line = JSON.stringify(entries[index]) + "\n";
				if (position >= line.length) throw new Error("characterOffset lies outside the entry.");
				let end = Math.min(line.length, position + remaining);
				// Don't split a UTF-16 surrogate pair across pages.
				if (end < line.length && /[\uDC00-\uDFFF]/.test(line[end])) end--;
				fragments.push(line.slice(position, end));
				remaining -= end - position;
				if (end < line.length) {
					position = end;
					break;
				}
				position = 0;
			}

			const next = index < entries.length ? { offset: index, characterOffset: position } : null;
			const text = `${JSON.stringify({ offset, characterOffset, totalEntries: entries.length, next })}\n${fragments.join("")}`;
			return { content: [{ type: "text", text }], details: undefined };
		},
	});
}
