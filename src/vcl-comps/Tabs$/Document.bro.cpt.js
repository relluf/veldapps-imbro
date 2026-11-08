"use veldapps-imbro/Cpt, veldapps-imbro/BroPreview";

const Cpt = require("veldapps-imbro/Cpt");
const BroPreview = require("veldapps-imbro/BroPreview");

function rootFor(component) {
	return component.up("Tabs<Document>:root") || component.up(":root") || component;
}
function isCptResult(result) {
	const type = String(result && result.type || "");
	return type === "bro-cpt" || type.startsWith("bro-cpt/");
}
function applyCptView(root, model) {
	const result = root.vars("parser-document-result") || {};
	let reflected;

	root.vars("document.bro.cpt.model", model);
	result.view = model.view;
	root.vars("parser-document-result", result);
	const setDataView = root.vars(["document.setDataView"]);
	if(setDataView instanceof Function) {
		reflected = setDataView(model.view);
	} else {
		const alphaview = root.qs("#alphaview");
		const reflect = alphaview && alphaview.qs("#reflect");
		root.vars("parser-document-root", model.view);
		if(alphaview) {
			alphaview.vars("sel", [model.view]);
			reflected = reflect && reflect.execute([model.view]);
		}
	}
	root.vars("document.bro.cpt.reflectReady", Promise.resolve(reflected));
	return model;
}
function openCptDocuments(root) {
	const app = root.app();
	let documents = app.vars("document.bro.cpt.openDocuments");
	if(!documents) {
		documents = new Map();
		app.vars("document.bro.cpt.openDocuments", documents);
	}
	return documents;
}
function compareDocument(root) {
	const id = root.vars("document.bro.cpt.compareTarget");
	const entry = openCptDocuments(root).get(id);
	return entry && entry.root !== root ? entry : null;
}
function compareLabel(entry, id) {
	const resource = entry.root.vars(["resource"]) || {};
	const source = String(resource.name || resource.uri || "");
	return source.split(/[\\/]/).pop() || entry.model.broId || "CPT-document " + id;
}
function registerCptDocument(root, model, result) {
	const documents = openCptDocuments(root);
	let id = root.vars("document.bro.cpt.registrationId");
	if(!id) {
		const app = root.app();
		id = String((app.vars("document.bro.cpt.nextId") || 0) + 1);
		app.vars("document.bro.cpt.nextId", Number(id));
		root.vars("document.bro.cpt.registrationId", id);
		root.on("destroy", () => {
			documents.delete(id);
			documents.forEach(entry => {
				if(entry.root.vars("document.bro.cpt.compareTarget") === id) {
					entry.root.vars("document.bro.cpt.compareTarget", null);
					scheduleCptPreview(entry.root, 0);
				}
				syncCptOptions(entry.root);
			});
		});
	}
	const previous = documents.get(id);
	documents.set(id, { root: root, model: model, result: result });
	documents.forEach(entry => {
		if(entry.root !== root) {
			syncCptCompareTargets(entry.root);
			if(previous && previous.result !== result &&
				entry.root.vars("document.bro.cpt.compareTarget") === id) {
				scheduleCptPreview(entry.root, 0);
			}
		}
	});
}
function syncCptCompareTargets(root) {
	const control = root.qs("#cpt-compare-targets");
	const node = control && control.getNode && control.getNode();
	if(!node) return;
	const selected = root.vars("document.bro.cpt.compareTarget") || "";
	const documents = Array.from(openCptDocuments(root).entries())
		.filter(entry => entry[1].root !== root);
	const button = (id, label) => "<button type='button' class='cpt-compare-target" +
		(selected === id ? " selected" : "") + "' data-cpt-target='" + id + "'>" +
		Cpt.escapeHtml(label) + "</button>";
	node.innerHTML = "<div class='cpt-options-label'>Vergelijk met</div>" +
		button("", "Geen") + documents.map(entry =>
			button(entry[0], compareLabel(entry[1], entry[0]))).join("") +
		(documents.length ? "" : "<div class='cpt-options-hint'>Open een tweede CPT-document om te vergelijken.</div>");
}
function renderCptPreview(root) {
	const result = root.vars("parser-document-result") || {};
	if(!isCptResult(result)) return null;
	const preview = root.qs("#preview");
	const node = preview && preview.getNode && preview.getNode();
	const model = Cpt.model(result);
	const registry = BroPreview.createRegistry();
	const layout = root.vars(["document.bro.cpt.layout"]) || "combined";
	registerCptDocument(root, model, result);
	const compared = compareDocument(root);
	if(root.vars("document.bro.cpt.reference") === "nap" &&
		(Cpt.napOffset(model) === null || compared && Cpt.napOffset(compared.model) === null)) {
		root.vars("document.bro.cpt.reference", "ground");
	}

	syncCptOptions(root, model);
	applyCptView(root, model);
	preview && preview.vars("bro.preview.instances", registry.items);
	if(node) node.innerHTML = Cpt.render(model, {
		layout: layout,
		reference: root.vars("document.bro.cpt.reference") || "ground",
		scale: root.vars("document.bro.cpt.scale") || "fixed",
		seriesKeys: root.vars("document.bro.cpt.seriesKeys"),
		compareModel: compared && compared.model,
		compareMode: root.vars("document.bro.cpt.compareMode") || "side",
		instanceAttrs: (instance, label, meta) =>
			BroPreview.instanceAttrs(registry, instance, label, meta)
	});
	return Promise.resolve(root.vars("document.bro.cpt.reflectReady")).then(() => model);
}
function syncCptLayoutOptions(root) {
	const layout = root.vars(["document.bro.cpt.layout"]) || "combined";
	const combined = root.qs("#select-cpt-layout-combined");
	const single = root.qs("#select-cpt-layout-single");
	combined && combined.setState(layout === "combined");
	single && single.setState(layout === "single");
	return layout;
}
function syncCptOptions(root, model) {
	syncCptLayoutOptions(root);
	model = model || root.vars("document.bro.cpt.model");
	const compared = compareDocument(root);
	const reference = root.vars("document.bro.cpt.reference") || "ground";
	const scale = root.vars("document.bro.cpt.scale") || "fixed";
	const compareMode = root.vars("document.bro.cpt.compareMode") || "side";
	const selected = root.vars("document.bro.cpt.seriesKeys");
	[
		["reference-ground", reference === "ground"],
		["reference-nap", reference === "nap"],
		["scale-fixed", scale === "fixed"],
		["scale-auto", scale === "auto"],
		["compare-side", compareMode === "side"],
		["compare-overlay", compareMode === "overlay"]
	].forEach(choice => {
		const action = root.qs("#select-cpt-" + choice[0]);
		action && action.setState(choice[1]);
	});
	const nap = root.qs("#select-cpt-reference-nap");
	nap && nap.setEnabled(Boolean(model && Cpt.napOffset(model) !== null &&
		(!compared || Cpt.napOffset(compared.model) !== null)));
	Cpt.SERIES.forEach(series => {
		const available = model && model.series.some(item => item.id === series.id);
		const action = root.qs("#select-cpt-series-" + series.id);
		const button = root.qs("#cpt-series-" + series.id + "-option");
		action && action.setState(!selected || selected.indexOf(series.id) !== -1);
		button && button.setVisible(Boolean(available));
	});
	syncCptCompareTargets(root);
}
function setCptLayout(action, layout) {
	const root = rootFor(action);
	root.vars("document.bro.cpt.layout", layout);
	syncCptLayoutOptions(root);
	renderCptPreview(root);
	return layout;
}
function setCptOption(action, key, value) {
	const root = rootFor(action);
	root.vars("document.bro.cpt." + key, value);
	renderCptPreview(root);
	return value;
}
function toggleCptSeries(action, id) {
	const root = rootFor(action);
	const model = root.vars("document.bro.cpt.model");
	const available = model.series.map(series => series.id);
	const selected = root.vars("document.bro.cpt.seriesKeys") || available;
	const next = selected.indexOf(id) === -1 ? selected.concat([id]) : selected.filter(key => key !== id);
	if(next.length === 0) return selected;
	root.vars("document.bro.cpt.seriesKeys", next);
	renderCptPreview(root);
	return next;
}
function selectCptCompareTarget(control, evt) {
	const button = evt.target.closest("button[data-cpt-target]");
	if(!button) return;
	const root = rootFor(control);
	const id = button.getAttribute("data-cpt-target");
	root.vars("document.bro.cpt.compareTarget", id || null);
	renderCptPreview(root);
}
function scheduleCptPreview(root, delay) {
	if(!isCptResult(root.vars("parser-document-result") || {})) return null;
	const render = () => {
		try {
			return renderCptPreview(root);
		} catch(error) {
			root.app().print("bro-cpt.preview", error);
		}
	};
	if(root.setTimeout instanceof Function) {
		root.setTimeout("render-bro-cpt-preview", render, delay || 0);
	} else {
		setTimeout(render, delay || 0);
	}
}
function activateCptFacet(action) {
	const root = rootFor(action);
	const result = root.vars("parser-document-result") || {};
	if(!isCptResult(result)) return null;
	const model = Cpt.model(result);

	root.vars("document.facet", "bro.cpt");
	root.vars("document.refreshOwnsData", true);
	root.vars("document.getSpecificFacet", null);
	root.vars("document.applySpecificFacet", null);
	root.vars("document.refreshPreview", renderCptPreview);
	root.vars("document.bro.cpt.refreshPreview", renderCptPreview);
	root.vars("document.bro.cpt.renderPreview", renderCptPreview);
	root.vars("document.options.forceVisible", true);
	applyCptView(root, model);
	syncCptOptions(root, model);
	root.qs("#document-options-menu").show();
	root.qs("#tab-preview").show();
	scheduleCptPreview(root, 50);
}

[["./Tabs<Document.bro>"], {
	vars: {
		document: {
			"activate-facet": activateCptFacet,
			defaultTab: "tab-preview",
			facet: "bro.cpt",
			bro: {
				cpt: {
					layout: "combined",
					reference: "ground",
					scale: "fixed",
					compareMode: "side",
					refreshPreview: renderCptPreview,
					renderPreview: renderCptPreview
				}
			}
		}
	}
}, [
	["vcl/Action", ("select-cpt-layout-combined"), {
		content: "Gecombineerd",
		selected: "state",
		state: true,
		on() { return setCptLayout(this, "combined"); }
	}],
	["vcl/Action", ("select-cpt-layout-single"), {
		content: "Enkelvoudig",
		selected: "state",
		state: false,
		on() { return setCptLayout(this, "single"); }
	}],
	["vcl/Action", ("select-cpt-reference-ground"), {
		content: "Maaiveld", selected: "state", state: true,
		on() { return setCptOption(this, "reference", "ground"); }
	}],
	["vcl/Action", ("select-cpt-reference-nap"), {
		content: "NAP", selected: "state", state: false,
		on() { return setCptOption(this, "reference", "nap"); }
	}],
	["vcl/Action", ("select-cpt-scale-fixed"), {
		content: "Vast", selected: "state", state: true,
		on() { return setCptOption(this, "scale", "fixed"); }
	}],
	["vcl/Action", ("select-cpt-scale-auto"), {
		content: "Auto", selected: "state", state: false,
		on() { return setCptOption(this, "scale", "auto"); }
	}],
	["vcl/Action", ("select-cpt-series-qc"), {
		content: "qc", selected: "state", state: true,
		on() { return toggleCptSeries(this, "qc"); }
	}],
	["vcl/Action", ("select-cpt-series-fs"), {
		content: "fs", selected: "state", state: true,
		on() { return toggleCptSeries(this, "fs"); }
	}],
	["vcl/Action", ("select-cpt-series-rf"), {
		content: "Rf", selected: "state", state: true,
		on() { return toggleCptSeries(this, "rf"); }
	}],
	["vcl/Action", ("select-cpt-series-inclination"), {
		content: "Helling", selected: "state", state: true,
		on() { return toggleCptSeries(this, "inclination"); }
	}],
	["vcl/Action", ("select-cpt-series-porePressure"), {
		content: "u", selected: "state", state: true,
		on() { return toggleCptSeries(this, "porePressure"); }
	}],
	["vcl/Action", ("select-cpt-compare-side"), {
		content: "Naast elkaar", selected: "state", state: true,
		on() { return setCptOption(this, "compareMode", "side"); }
	}],
	["vcl/Action", ("select-cpt-compare-overlay"), {
		content: "Over elkaar", selected: "state", state: false,
		on() { return setCptOption(this, "compareMode", "overlay"); }
	}],
	[("#popup-document-options"), {
		autoClose: false,
		css: {
			"& .cpt-layout-options-separator": "border-top:1px solid #c8cdd2;margin:8px 2px 6px;",
			"& .cpt-options-label": "padding:7px 4px 3px;color:#59636d;font-size:10px;font-weight:600;",
			"& .cpt-options-row": "display:flex;gap:6px;padding:0 2px 2px;",
			"& .cpt-options-row .{Button}, & .cpt-compare-target": "display:inline-block;box-sizing:border-box;flex:1 1 0;width:auto;min-width:0;margin:0;padding:5px 7px;border:0;border-left:4px solid transparent;border-radius:4px;background:#f0f0f0;color:#252a2e;font-size:11px;line-height:16px;text-align:center;box-shadow:0 1px 2px rgba(0,0,0,.14);cursor:pointer;",
			"& .cpt-options-row .{Button}:hover, & .cpt-compare-target:hover": "background:#e5edf7;color:#18202a;",
			"& .cpt-options-row .{Button}.selected, & .cpt-compare-target.selected": "border-left-color:#3b78d8;background:rgba(56,121,217,.23);color:#17202a;font-weight:600;box-shadow:none;",
			"& .cpt-compare-targets": "display:flex;flex-direction:column;gap:4px;padding:0 2px 4px;max-height:180px;overflow:auto;",
			"& .cpt-compare-target": "flex:none;width:100%;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;",
			"& .cpt-options-hint": "padding:3px 4px;color:#7a858e;font-size:10px;line-height:14px;"
		}
	}, [
		["vcl/ui/Element", ("cpt-layout-options-separator"), { classes: "cpt-layout-options-separator" }],
		["vcl/ui/Group", ("cpt-layout-options-row"), { classes: "cpt-options-row cpt-layout-options-row" }, [
			["vcl/ui/Button", ("cpt-layout-combined-option"), { action: "select-cpt-layout-combined" }],
			["vcl/ui/Button", ("cpt-layout-single-option"), { action: "select-cpt-layout-single" }]
		]],
		["vcl/ui/Element", { classes: "cpt-options-label", content: "Dieptereferentie" }],
		["vcl/ui/Group", { classes: "cpt-options-row" }, [
			["vcl/ui/Button", { action: "select-cpt-reference-ground" }],
			["vcl/ui/Button", { action: "select-cpt-reference-nap" }]
		]],
		["vcl/ui/Element", { classes: "cpt-options-label", content: "Horizontale schaal" }],
		["vcl/ui/Group", { classes: "cpt-options-row" }, [
			["vcl/ui/Button", { action: "select-cpt-scale-fixed" }],
			["vcl/ui/Button", { action: "select-cpt-scale-auto" }]
		]],
		["vcl/ui/Element", { classes: "cpt-options-label", content: "Meetcurven" }],
		["vcl/ui/Group", { classes: "cpt-options-row" }, [
			["vcl/ui/Button", ("cpt-series-qc-option"), { action: "select-cpt-series-qc" }],
			["vcl/ui/Button", ("cpt-series-fs-option"), { action: "select-cpt-series-fs" }],
			["vcl/ui/Button", ("cpt-series-rf-option"), { action: "select-cpt-series-rf" }],
			["vcl/ui/Button", ("cpt-series-inclination-option"), { action: "select-cpt-series-inclination" }],
			["vcl/ui/Button", ("cpt-series-porePressure-option"), { action: "select-cpt-series-porePressure" }]
		]],
		["vcl/ui/Element", { classes: "cpt-options-label", content: "Vergelijking" }],
		["vcl/ui/Group", { classes: "cpt-options-row" }, [
			["vcl/ui/Button", { action: "select-cpt-compare-side" }],
			["vcl/ui/Button", { action: "select-cpt-compare-overlay" }]
		]],
		["vcl/ui/Element", ("cpt-compare-targets"), {
			classes: "cpt-compare-targets",
			onRender() { syncCptCompareTargets(rootFor(this)); },
			onClick(evt) { return selectCptCompareTarget(this, evt); }
		}]
	]],
	["#preview", {
		css: {
			'': "overflow:hidden;background:#f7f8fa;color:#26323c;",
			"& .cpt-preview-header": "box-sizing:border-box;height:44px;padding:12px 18px;background:white;border-bottom:1px solid #dfe3e7;font-size:14px;",
			"& .bro-id-link": "color:#1d4ed8;text-decoration:none;cursor:pointer;",
			"& .bro-id-link:hover": "text-decoration:underline;",
			"& svg .bro-id-link text": "fill:#1d4ed8;text-decoration:none;",
			"& svg .bro-id-link:hover text": "text-decoration:underline;",
			"& .cpt-preview-header .bro-id-link": "color:inherit;",
			"& .cpt-preview-header [data-bro-ref]": "cursor:pointer;",
			"& .cpt-preview-header [data-bro-ref]:hover": "text-decoration:underline;",
			"& .cpt-separator": "display:inline-block;margin:0 9px;color:#a0a7ad;",
			"& .cpt-preview-scroll": "position:absolute;left:0;right:0;top:44px;bottom:39px;overflow:auto;padding:12px 16px;box-sizing:border-box;",
			"& .cpt-compare-panels": "display:flex;align-items:flex-start;gap:12px;",
			"& .cpt-compare-panel": "flex:none;",
			"& .cpt-compare-title": "padding:5px 3px 8px;color:#26323c;font-size:12px;font-weight:600;",
			"& .cpt-chart": "display:block;background:white;border:1px solid #dfe3e7;border-radius:4px;box-shadow:0 1px 2px rgba(0,0,0,.05);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;",
			"& .cpt-chart [data-bro-ref]": "cursor:pointer;",
			"& .cpt-chart [data-bro-ref]:hover > text, & .cpt-chart text[data-bro-ref]:hover": "color:#1d4ed8;fill:#1d4ed8;text-decoration:underline;",
			"& .cpt-chart .depth-grid": "stroke:#e3e7ea;stroke-width:1;shape-rendering:crispEdges;",
			"& .cpt-chart .depth-label": "fill:#68747d;font-size:11px;text-anchor:end;",
			"& .cpt-chart .depth-axis-title": "fill:#68747d;font-size:11px;text-anchor:middle;",
			"& .cpt-chart .track-title": "fill:#26323c;font-size:13px;font-weight:600;",
			"& .cpt-chart .track-scale": "fill:#7a858e;font-size:10px;",
			"& .cpt-chart .track-background": "fill:#fbfcfd;stroke:#cfd5da;stroke-width:1;shape-rendering:crispEdges;",
			"& .cpt-chart .track-zero": "stroke:#aab3ba;stroke-width:1;stroke-dasharray:3 3;",
			"& .cpt-chart .series-line": "fill:none;stroke-width:1.5;stroke-linejoin:round;stroke-linecap:round;vector-effect:non-scaling-stroke;",
			"& .cpt-chart .cpt-series:hover .series-line": "stroke-width:2.5;filter:drop-shadow(0 0 2px rgba(29,78,216,.4));",
			"& .cpt-chart .removed-layer rect": "fill:rgba(172,128,73,.12);stroke:rgba(132,93,48,.45);stroke-width:1;",
			"& .cpt-chart .removed-layer:hover rect": "fill:rgba(172,128,73,.25);stroke:#1d4ed8;stroke-width:2;",
			"& .cpt-chart .predrilled-line": "stroke:#a66b2d;stroke-width:1.5;stroke-dasharray:7 4;",
			"& .cpt-chart .predrilled-label": "fill:#855420;font-size:10px;font-weight:600;paint-order:stroke;stroke:white;stroke-width:3px;",
			"& .cpt-chart .dissipation-marker line": "stroke:#db8d19;stroke-width:1.5;stroke-dasharray:4 3;",
			"& .cpt-chart .dissipation-marker circle": "fill:#db8d19;stroke:white;stroke-width:2;",
			"& .cpt-chart .dissipation-marker:hover line": "stroke:#1d4ed8;stroke-width:2.5;",
			"& .cpt-chart .metadata-divider": "stroke:#e1e6ea;stroke-width:1;shape-rendering:crispEdges;",
			"& .cpt-chart .metadata-title": "fill:#26323c;font-size:14px;font-weight:600;",
			"& .cpt-chart .metadata-label": "fill:#4b5862;font-size:11px;font-weight:600;",
			"& .cpt-chart .metadata-value": "fill:#26323c;font-size:11px;",
			"& .cpt-legend": "position:absolute;left:0;right:0;bottom:0;box-sizing:border-box;height:39px;padding:9px 18px;overflow:auto;white-space:nowrap;background:white;border-top:1px solid #dfe3e7;font-size:11px;color:#57636c;",
			"& .cpt-legend span": "margin-right:18px;",
			"& .cpt-legend i": "display:inline-block;width:16px;height:3px;margin-right:5px;vertical-align:3px;",
			"& .cpt-legend .dissipation i": "width:9px;height:9px;border-radius:50%;background:#db8d19;vertical-align:-1px;",
			"& .cpt-empty": "margin:40px;padding:32px;text-align:center;color:#6f7981;background:white;border:1px solid #dfe3e7;border-radius:4px;font-size:15px;"
		},
		onClick(evt) {
			return BroPreview.open(this, evt) || this.inherited(arguments);
		},
		onRender() {
			if(this.isVisible && this.isVisible()) scheduleCptPreview(rootFor(this), 25);
		}
	}],
	["#tabs-sections", {
		onChange(newTab) {
			const result = this.inherited(arguments);
			if(result !== false && newTab === this.ud("#tab-preview")) {
				scheduleCptPreview(rootFor(this), 25);
			}
			return result;
		}
	}]
]];
