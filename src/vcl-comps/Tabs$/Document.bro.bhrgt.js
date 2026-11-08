"use veldapps-imbro/BhrGt, veldapps-imbro/BroPreview";

const BhrGt = require("veldapps-imbro/BhrGt");
const BroPreview = require("veldapps-imbro/BroPreview");

function rootFor(component) {
	return component.up("Tabs<Document>:root") || component.up(":root") || component;
}
function isBhrGtResult(result) {
	const type = String(result && result.type || "");
	return type === "bro-bhr-gt" || type.startsWith("bro-bhr-gt/");
}
function renderBhrGtPreview(root) {
	const result = root.vars("parser-document-result") || {};
	if(!isBhrGtResult(result)) return null;
	const preview = root.qs("#preview");
	const node = preview && preview.getNode && preview.getNode();
	const model = BhrGt.model(result);
	const registry = BroPreview.createRegistry();

	root.vars("document.bro.bhrgt.model", model);
	preview && preview.vars("bro.preview.instances", registry.items);
	if(node) node.innerHTML = BhrGt.render(model, {
		instanceAttrs: (instance, label, meta) =>
			BroPreview.instanceAttrs(registry, instance, label, meta)
	});
	return model;
}
function scheduleBhrGtPreview(root, delay) {
	if(!isBhrGtResult(root.vars("parser-document-result") || {})) return null;
	const render = () => {
		try {
			return renderBhrGtPreview(root);
		} catch(error) {
			root.app().print("bro-bhr-gt.preview", error);
		}
	};
	if(root.setTimeout instanceof Function) {
		root.setTimeout("render-bro-bhr-gt-preview", render, delay || 0);
	} else {
		setTimeout(render, delay || 0);
	}
}
function refreshBhrGtPreview(root) {
	const applyBroView = root.vars(["document.bro.applyView"]);
	const reflected = applyBroView instanceof Function ? applyBroView(root) : null;
	const model = renderBhrGtPreview(root);

	return Promise.resolve(reflected).then(() => model);
}
function activateBhrGtFacet(action) {
	const root = rootFor(action);
	if(!isBhrGtResult(root.vars("parser-document-result") || {})) return null;
	const applyBroView = root.vars(["document.bro.applyView"]);

	root.vars("document.facet", "bro.bhrgt");
	root.vars("document.refreshOwnsData", true);
	root.vars("document.getSpecificFacet", null);
	root.vars("document.applySpecificFacet", null);
	root.vars("document.refreshPreview", refreshBhrGtPreview);
	root.vars("document.bro.bhrgt.refreshPreview", refreshBhrGtPreview);
	root.vars("document.bro.bhrgt.renderPreview", renderBhrGtPreview);
	if(typeof applyBroView === "function") applyBroView(root);
	root.qs("#tab-preview").show();
	scheduleBhrGtPreview(root, 50);
}

[["./Tabs<Document.bro>"], {
	vars: {
		document: {
			"activate-facet": activateBhrGtFacet,
			defaultTab: "tab-preview",
			facet: "bro.bhrgt",
			bro: {
				bhrgt: {
					refreshPreview: refreshBhrGtPreview,
					renderPreview: renderBhrGtPreview
				}
			}
		}
	}
}, [
	["#preview", {
		css: {
			'': "overflow:hidden;background:#f7f8fa;color:#26323c;",
			"& .bhrgt-preview-header": "box-sizing:border-box;height:44px;padding:12px 18px;background:white;border-bottom:1px solid #dfe3e7;font-size:14px;",
			"& .bro-id-link": "color:#1d4ed8;text-decoration:none;cursor:pointer;",
			"& .bro-id-link:hover": "text-decoration:underline;",
			"& svg .bro-id-link text": "fill:#1d4ed8;text-decoration:none;",
			"& svg .bro-id-link:hover text": "text-decoration:underline;",
			"& .bhrgt-preview-header .bro-id-link": "color:inherit;",
			"& .bhrgt-preview-header [data-bro-ref]": "cursor:pointer;",
			"& .bhrgt-preview-header [data-bro-ref]:hover": "text-decoration:underline;",
			"& .bhrgt-separator": "display:inline-block;margin:0 9px;color:#a0a7ad;",
			"& .bhrgt-preview-scroll": "position:absolute;left:0;right:0;top:44px;bottom:39px;overflow:auto;padding:12px 16px;box-sizing:border-box;",
			"& .bhrgt-log": "display:block;background:white;border:1px solid #dfe3e7;border-radius:4px;box-shadow:0 1px 2px rgba(0,0,0,.05);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;",
			"& .bhrgt-log [data-bro-ref]": "cursor:pointer;",
			"& .bhrgt-log [data-bro-ref]:hover > text, & .bhrgt-log text[data-bro-ref]:hover": "color:#1d4ed8;fill:#1d4ed8;text-decoration:underline;",
			"& .bhrgt-log .depth-grid": "stroke:#e3e7ea;stroke-width:1;shape-rendering:crispEdges;",
			"& .bhrgt-log .depth-label": "fill:#68747d;font-size:11px;text-anchor:end;",
			"& .bhrgt-log .depth-axis-title": "fill:#68747d;font-size:11px;text-anchor:middle;",
			"& .bhrgt-log .track-title": "fill:#26323c;font-size:14px;font-weight:600;",
			"& .bhrgt-log .track-detail": "fill:#7a858e;font-size:10px;",
			"& .bhrgt-log .track-background": "fill:#fbfcfd;stroke:#cfd5da;stroke-width:1;shape-rendering:crispEdges;",
			"& .bhrgt-log .profile-background": "fill:#fbfcfd;stroke:#aab2b9;stroke-width:1;shape-rendering:crispEdges;",
			"& .bhrgt-log .profile-layer rect": "shape-rendering:crispEdges;",
			"& .bhrgt-log .profile-layer .layer-outline": "fill:none;stroke:#27343e;stroke-width:1;shape-rendering:crispEdges;",
			"& .bhrgt-log .profile-layer:hover .layer-outline": "stroke:#1d4ed8;stroke-width:2;filter:drop-shadow(0 0 2px rgba(29,78,216,.45));",
			"& .bhrgt-log .layer-thickness": "fill:#53616b;font-size:10px;font-weight:600;pointer-events:none;",
			"& .bhrgt-log .layer-name": "fill:#26323c;font-size:10px;pointer-events:none;",
			"& .bhrgt-log .interval rect": "stroke:rgba(36,48,58,.55);stroke-width:1;shape-rendering:crispEdges;",
			"& .bhrgt-log .interval:hover rect": "stroke:#1d4ed8;stroke-width:2;filter:drop-shadow(0 0 2px rgba(29,78,216,.45));",
			"& .bhrgt-log .item-title": "fill:#17212a;font-size:11px;font-weight:600;pointer-events:none;",
			"& .bhrgt-log .item-detail": "fill:#26323c;font-size:9px;pointer-events:none;",
			"& .bhrgt-log .metadata-title": "fill:#26323c;font-size:14px;font-weight:600;",
			"& .bhrgt-log .metadata-label": "fill:#4b5862;font-size:11px;font-weight:600;",
			"& .bhrgt-log .metadata-value": "fill:#26323c;font-size:11px;",
			"& .bhrgt-legend": "position:absolute;left:0;right:0;bottom:0;box-sizing:border-box;height:39px;padding:9px 18px;overflow:auto;white-space:nowrap;background:white;border-top:1px solid #dfe3e7;font-size:11px;color:#57636c;",
			"& .bhrgt-legend-item": "margin-right:16px;",
			"& .bhrgt-legend-item i": "display:inline-block;width:10px;height:10px;margin-right:5px;border:1px solid rgba(0,0,0,.25);vertical-align:-1px;",
			"& .bhrgt-empty": "margin:40px;padding:32px;text-align:center;color:#6f7981;background:white;border:1px solid #dfe3e7;border-radius:4px;font-size:15px;"
		},
		onClick(evt) {
			return BroPreview.open(this, evt) || this.inherited(arguments);
		},
		onRender() {
			if(this.isVisible && this.isVisible()) scheduleBhrGtPreview(rootFor(this), 25);
		}
	}],
	["#tabs-sections", {
		onChange(newTab) {
			const result = this.inherited(arguments);
			if(result !== false && newTab === this.ud("#tab-preview")) {
				scheduleBhrGtPreview(rootFor(this), 25);
			}
			return result;
		}
	}]
]];
