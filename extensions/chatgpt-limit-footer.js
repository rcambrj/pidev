import { truncateToWidth } from "@earendil-works/pi-tui";
import chatgptLimit from "../git/github.com/patlux/pi-chatgpt-limit/index.js";

// Keep the Codex usage footer, but also render the statuses it replaces.
export default function (pi) {
	chatgptLimit({
		...pi,
		on(event, handler) {
			if (event !== "session_start") return pi.on(event, handler);
			return pi.on(event, (data, ctx) => {
				const ui = {
					...ctx.ui,
					setFooter(factory) {
						if (!factory) return ctx.ui.setFooter(undefined);
						ctx.ui.setFooter((tui, theme, footerData) => {
							const footer = factory(tui, theme, footerData);
							return {
								...footer,
								render(width) {
									const lines = footer.render(width);
									const statuses = [...footerData.getExtensionStatuses().values()].join(" ");
									return statuses ? [...lines, truncateToWidth(statuses, width)] : lines;
								},
							};
						});
					},
				};
				// Preserve live context getters such as ctx.model.
				return handler(data, Object.create(ctx, { ui: { value: ui } }));
			});
		},
	});
}
