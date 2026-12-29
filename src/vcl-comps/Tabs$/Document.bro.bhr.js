"use veldapps-imbro/Bhr, veldapps-imbro/BroPreview";

const Bhr = require("veldapps-imbro/Bhr");
const BroPreview = require("veldapps-imbro/BroPreview");

function rootFor(component) {
	return component.up("Tabs<Document>:root") || component.up(":root") || component;
}
function isBhrResult(result) {
	const type = String(result && result.type || "");
	return type === "bro-bhr" || type.startsWith("bro-bhr/");
}
function renderBhrPreview(root) {
	const result = root.vars("parser-document-result") || {};
	if(!isBhrResult(result)) return null;
	const preview = root.qs("#preview");
	const node = preview && preview.getNode && preview.getNode();
	const model = Bhr.model(result);
	const registry = BroPreview.createRegistry(model.xml);

	root.vars("document.bro.bhr.model", model);
	preview && preview.vars("bro.preview.instances", registry.items);
	if(node) {
		BroPreview.detachProfileZoom(node);
		node.innerHTML = Bhr.render(model, {
			instanceAttrs: (instance, label, meta) =>
				BroPreview.instanceAttrs(registry, instance, label, meta)
		});
		BroPreview.attachProfileZoom(root, node, "bhr");
		BroPreview.trackSource(root, registry, result, ".bhr-preview-scroll");
	}
	return model;
}
function scheduleBhrPreview(root, delay) {
	if(!isBhrResult(root.vars("parser-document-result") || {})) return null;
	const render = () => {
		try {
			return renderBhrPreview(root);
		} catch(error) {
			root.app().print("bro-bhr.preview", error);
		}
	};
	if(root.setTimeout instanceof Function) {
		root.setTimeout("render-bro-bhr-preview", render, delay || 0);
	} else {
		setTimeout(render, delay || 0);
	}
}
function refreshBhrPreview(root) {
	const applyBroView = root.vars(["document.bro.applyView"]);
	const reflected = applyBroView instanceof Function ? applyBroView(root) : null;
	const model = renderBhrPreview(root);

	return Promise.resolve(reflected).then(() => model);
}
function activateBhrFacet(action) {
	const root = rootFor(action);
	if(!isBhrResult(root.vars("parser-document-result") || {})) return null;
	const applyBroView = root.vars(["document.bro.applyView"]);

	root.vars("document.facet", "bro.bhr");
	root.vars("document.refreshOwnsData", true);
	root.vars("document.getSpecificFacet", null);
	root.vars("document.applySpecificFacet", null);
	root.vars("document.refreshPreview", refreshBhrPreview);
	root.vars("document.bro.bhr.refreshPreview", refreshBhrPreview);
	root.vars("document.bro.bhr.renderPreview", renderBhrPreview);
	if(typeof applyBroView === "function") applyBroView(root);
	root.qs("#tab-preview").show();
	BroPreview.installCursorToast(root, root.qs("#ace"), isBhrResult);
	scheduleBhrPreview(root, 50);
}

[["./Tabs<Document.bro>"], {
	vars: {
		document: {
			"activate-facet": activateBhrFacet,
			defaultTab: "tab-preview",
			facet: "bro.bhr",
			bro: {
				cursorLocationFields: {
					soilLayer: ["upperBoundary", "lowerBoundary"],
					litterLayer: ["upperBoundary", "lowerBoundary"],
					consolidatedRockLayer: ["upperBoundary", "lowerBoundary"],
					removedLayer: ["upperBoundary", "lowerBoundary"]
				},
				bhr: {
					refreshPreview: refreshBhrPreview,
					renderPreview: renderBhrPreview
				}
			}
		}
	}
}, [
	...BroPreview.profileZoomComponents(rootFor),
	["#preview", {
		css: {
			'': "overflow:hidden;background:#f7f8fa;color:#26323c;",
			"& .bhr-preview-header": "box-sizing:border-box;height:44px;padding:12px 18px;background:white;border-bottom:1px solid #dfe3e7;font-size:14px;",
			"& .bro-id-link": "color:#1d4ed8;text-decoration:none;cursor:pointer;",
			"& .bro-id-link:hover": "text-decoration:underline;",
			"& svg .bro-id-link text": "fill:#1d4ed8;text-decoration:none;",
			"& svg .bro-id-link:hover text": "text-decoration:underline;",
			"& .bhr-preview-header .bro-id-link": "color:inherit;",
			"& .bhr-preview-header [data-bro-ref]": "cursor:pointer;",
			"& .bhr-preview-header [data-bro-ref]:hover": "text-decoration:underline;",
			"& .bhr-separator": "display:inline-block;margin:0 9px;color:#a0a7ad;",
			"& .bhr-preview-scroll": "position:absolute;left:0;right:0;top:44px;bottom:39px;overflow:auto;padding:12px 16px;box-sizing:border-box;",
			"& .bhr-log": "display:block;background:white;border:1px solid #dfe3e7;border-radius:4px;box-shadow:0 1px 2px rgba(0,0,0,.05);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;",
			"& .bhr-log [data-bro-ref]": "cursor:pointer;",
			"& .bhr-log .depth-marker.document-source-focus-selected > line": "stroke:#1d4ed8;stroke-width:3;",
			"& .bhr-log .document-source-focus-selected": "outline:none;",
			"& .bhr-log .document-source-focus-selected > text": "fill:#1d4ed8;",
			"& .bhr-log .profile-layer:hover .layer-outline,& .bhr-log .profile-layer.document-source-focus-selected .layer-outline": "stroke:#1d4ed8;stroke-width:2;filter:drop-shadow(0 0 2px rgba(29,78,216,.45));",
			"& .bhr-log .interval:hover > rect,& .bhr-log .interval.document-source-focus-selected > rect": "stroke:#1d4ed8;stroke-width:2;filter:drop-shadow(0 0 2px rgba(29,78,216,.45));",
			"& .bhr-log .component-band:hover,& .bhr-log .component-band.document-source-focus-selected": "stroke:#1d4ed8;stroke-width:2;filter:drop-shadow(0 0 2px rgba(29,78,216,.45));",
			"& .bhr-log [data-bro-ref]:hover > text,& .bhr-log text[data-bro-ref]:hover": "color:#1d4ed8;fill:#1d4ed8;text-decoration:underline;",
			"& .bhr-log .depth-grid": "stroke:#e3e7ea;stroke-width:1;shape-rendering:crispEdges;",
			"& .bhr-log .depth-label": "fill:#68747d;font-size:11px;text-anchor:end;",
			"& .bhr-log .depth-axis-title": "fill:#68747d;font-size:11px;text-anchor:middle;",
			"& .bhr-log .track-title": "fill:#26323c;font-size:14px;font-weight:600;",
			"& .bhr-log .track-detail": "fill:#7a858e;font-size:10px;",
			"& .bhr-log .track-background": "fill:#fbfcfd;stroke:#cfd5da;stroke-width:1;shape-rendering:crispEdges;",
			"& .bhr-log .profile-background": "fill:#fbfcfd;stroke:#aab2b9;stroke-width:1;shape-rendering:crispEdges;",
			"& .bhr-log .profile-layer rect": "shape-rendering:crispEdges;",
			"& .bhr-log .profile-layer .component-band": "stroke:rgba(39,52,62,.45);stroke-width:.5;",
			"& .bhr-log .profile-layer .layer-outline": "fill:none;stroke:#27343e;stroke-width:1;shape-rendering:crispEdges;",
			"& .bhr-log .layer-thickness": "fill:#53616b;font-size:10px;font-weight:600;pointer-events:none;",
			"& .bhr-log .layer-name": "fill:#26323c;font-size:10px;pointer-events:none;",
			"& .bhr-log .interval rect": "stroke:rgba(36,48,58,.55);stroke-width:1;shape-rendering:crispEdges;",
			"& .bhr-log .item-title": "fill:#17212a;font-size:11px;font-weight:600;pointer-events:none;",
			"& .bhr-log .item-detail": "fill:#26323c;font-size:9px;pointer-events:none;",
			"& .bhr-log .depth-marker line": "stroke-width:2;stroke-dasharray:6 3;",
			"& .bhr-log .depth-marker text": "font-size:10px;font-weight:600;paint-order:stroke;stroke:white;stroke-width:3px;",
			"& .bhr-log .depth-marker:hover line": "stroke-width:3;",
			"& .bhr-log .metadata-title": "fill:#26323c;font-size:14px;font-weight:600;",
			"& .bhr-log .metadata-label": "fill:#4b5862;font-size:11px;font-weight:600;",
			"& .bhr-log .metadata-value": "fill:#26323c;font-size:11px;",
			"& .bhr-legend": "position:absolute;left:0;right:0;bottom:0;box-sizing:border-box;height:39px;padding:9px 18px;overflow:auto;white-space:nowrap;background:white;border-top:1px solid #dfe3e7;font-size:11px;color:#57636c;",
			"& .bhr-legend-item": "margin-right:16px;",
			"& .bhr-legend-item i": "display:inline-block;width:10px;height:10px;margin-right:5px;border:1px solid rgba(0,0,0,.25);vertical-align:-1px;",
			"& .bhr-empty": "margin:40px;padding:32px;text-align:center;color:#6f7981;background:white;border:1px solid #dfe3e7;border-radius:4px;font-size:15px;"
		},
		onClick(evt) {
			return BroPreview.open(this, evt) || this.inherited(arguments);
		},
		onDestroy() {
			BroPreview.detachProfileZoom(this.getNode());
			return this.inherited(arguments);
		},
		onRender() {
			if(this.isVisible && this.isVisible()) scheduleBhrPreview(rootFor(this), 25);
		}
	}],
	["#ace", {
		onRender() {
			const result = this.inherited(arguments);
			BroPreview.installCursorToast(rootFor(this), this, isBhrResult);
			return result;
		},
		onDestroy() {
			BroPreview.detachCursorToast(this, isBhrResult);
			return this.inherited(arguments);
		}
	}],
	["#tabs-sections", {
		onChange(newTab) {
			const result = this.inherited(arguments);
			if(result !== false && newTab === this.ud("#tab-preview")) scheduleBhrPreview(rootFor(this), 25);
			return result;
		}
	}]
]];
