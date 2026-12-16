"use veldapps-imbro/Gmw, veldapps-imbro/BroPreview, veldapps-xml/index";

const Gmw = require("veldapps-imbro/Gmw");
const BroPreview = require("veldapps-imbro/BroPreview");
const Xml = require("veldapps-xml/index");

const GMW_ZOOM_PRESETS = [0.25, 0.5, 1, 1.25, 1.5];
const GMW_BRO_OBJECT_URL = "https://veldoffice.nl/broservices/gm/gmw/v1/objects/";

function rootFor(component) {
	return component.up("Tabs<Document>:root") || component.up(":root") || component;
}
function isGmwResult(result) {
	const type = String(result && result.type || "");
	return type === "bro-gmw" || type.startsWith("bro-gmw/");
}
function selectedTreeNode(component) {
	const portal = rootFor(component).up("Portal<>");
	const tree = portal && portal.qs("#tree");

	return tree && tree.getSelection()[0];
}
function openRegisteredGmw(component, evt) {
	const target = evt && evt.target;
	const link = target && target.closest &&
		target.closest(".gmw-preview-header .bro-id-link");
	const model = link && rootFor(component).vars("document.bro.gmw.model");
	const broId = model && String(model.broId || "").trim();
	const parent = selectedTreeNode(component);

	if(!Gmw.isBroId(broId)) return false;
	evt.preventDefault && evt.preventDefault();
	evt.stopPropagation && evt.stopPropagation();
	return fetch.text(GMW_BRO_OBJECT_URL + broId)
		.then(text => O(`/${broId}.xml`, { text: text, parent: parent }));
}
function openComparisonReport(action, report) {
	const name = "vergelijking-" + report.broId + "-BRO.md";
	const id = "pouchdb://veldoffice/" + name;
	const text = Gmw.markdownReport(report, {
		broUrl: GMW_BRO_OBJECT_URL + report.broId
	});
	const parent = action.up("vcl/ui/Node-closeable") || selectedTreeNode(action);

	action.bubble("openform", {
		uri: "Tabs<Document>",
		title: name,
		parent: parent,
		params: {
			instance: {
				id: id,
				naam: name,
				omschrijving: "Vergelijking lokaal GMW-document met de BRO"
			},
			resource: {
				uri: id,
				text: text,
				generated: Date.now()
			}
		}
	});
	return report;
}
function compareWithBro(action) {
	const root = rootFor(action);
	const model = root.vars("document.bro.gmw.model") ||
		Gmw.model(root.vars("parser-document-result") || {});
	const broId = model.registeredBroId;

	if(!Gmw.isBroId(broId)) return null;
	const comparison = fetch.text(GMW_BRO_OBJECT_URL + broId)
		.then(text => Xml.parse(text))
		.then(xml => Gmw.compare(model, xml))
		.then(report => openComparisonReport(action, report));
	const console = action.ud("#console");
	return console && console.print instanceof Function ?
		console.print("Vergelijken met de BRO", comparison) : comparison;
}
function syncGmwActions(root, model) {
	const compare = root.down("#compare-gmw-with-bro");
	const available = Gmw.isBroId(model && model.registeredBroId);

	compare && compare.setEnabled(available);
}
function applyGmwView(root, model) {
	const result = root.vars("parser-document-result") || {};
	let reflected;

	root.vars("document.bro.gmw.model", model);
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
	root.vars("document.bro.gmw.reflectReady", Promise.resolve(reflected));
	return model;
}
function syncGmwZoomOptions(root) {
	const state = root.vars("document.bro.gmw.zoom") || { scale: 1 };
	["fit"].concat(GMW_ZOOM_PRESETS).forEach(choice => {
		const button = root.qs("#gmw-zoom-" + choice);
		button && button.setSelected(choice === "fit" ? state.fit === true :
			!state.fit && Math.abs(state.scale - choice) < 0.00001);
	});
}
function attachGmwProfileZoom(root, node) {
	const viewport = node.querySelector && node.querySelector(".gmw-preview-scroll");
	const svg = viewport && viewport.querySelector && viewport.querySelector("svg.gmw-profile");
	if(!svg) return;
	const width = Number(svg.getAttribute("width"));
	const height = Number(svg.getAttribute("height"));
	if(!(width > 0 && height > 0)) return;
	const state = root.vars("document.bro.gmw.zoom") || { scale: 1, fit: false };
	root.vars("document.bro.gmw.zoom", state);
	let scale = 1;
	const zoomAt = (next, point) => {
		next = Math.max(0.1, Math.min(5, next));
		const rect = svg.getBoundingClientRect();
		const x = (point.x - rect.left) / scale;
		const y = (point.y - rect.top) / scale;
		svg.style.width = width * next + "px";
		svg.style.height = height * next + "px";
		viewport.scrollLeft += x * (next - scale);
		viewport.scrollTop += y * (next - scale);
		scale = state.scale = next;
		syncGmwZoomOptions(root);
	};
	const center = () => {
		const rect = viewport.getBoundingClientRect();
		return { x: rect.left + viewport.clientWidth / 2,
			y: rect.top + viewport.clientHeight / 2 };
	};
	const set = choice => {
		state.fit = choice === "fit";
		if(state.fit && (!viewport.clientWidth || !viewport.clientHeight)) return;
		const next = state.fit ? Math.min((viewport.clientWidth - 34) / width,
			(viewport.clientHeight - 26) / height) : Number(choice);
		zoomAt(next, center());
		if(state.fit) viewport.scrollLeft = viewport.scrollTop = 0;
	};
	const onWheel = evt => {
		if(evt.defaultPrevented || !(evt.shiftKey || evt.ctrlKey)) return;
		const multiplier = evt.deltaMode === 1 ? 16 :
			(evt.deltaMode === 2 ? viewport.clientHeight : 1);
		const amount = (evt.deltaY || evt.deltaX) * multiplier;
		if(!amount) return;
		evt.preventDefault();
		state.fit = false;
		zoomAt(scale * Math.exp(-amount * 0.0024), { x: evt.clientX, y: evt.clientY });
	};
	viewport.addEventListener("wheel", onWheel, { passive: false });
	const view = node.ownerDocument && node.ownerDocument.defaultView;
	const observer = view && view.ResizeObserver ? new view.ResizeObserver(() => {
		if(state.fit) set("fit");
	}) : null;
	observer && observer.observe(viewport);
	node._gmwProfileZoom = {
		set: set,
		destroy() {
			state.scrollLeft = viewport.scrollLeft;
			state.scrollTop = viewport.scrollTop;
			viewport.removeEventListener("wheel", onWheel);
			observer && observer.disconnect();
			delete node._gmwProfileZoom;
		}
	};
	set(state.fit ? "fit" : state.scale);
	if(!state.fit) {
		viewport.scrollLeft = state.scrollLeft || 0;
		viewport.scrollTop = state.scrollTop || 0;
	}
}
function setGmwZoom(root, choice) {
	const preview = root.qs("#preview");
	const node = preview && preview.getNode && preview.getNode();
	const zoom = node && node._gmwProfileZoom;
	if(!zoom) return false;
	zoom.set(choice);
	return true;
}
function setGmwZoomFromHotkey(root, evt) {
	const tab = root && root.qs("#tab-preview");
	const choice = evt && GMW_ZOOM_PRESETS[evt.keyCode - 49];
	if(!root || !root.isShowing() || !tab || !tab.isVisible() || !tab.isSelected() ||
		!choice || !setGmwZoom(root, choice)) return false;
	evt.preventDefault();
	return true;
}
function renderGmwPreview(root) {
	const result = root.vars("parser-document-result") || {};
	if(!isGmwResult(result)) return null;
	const preview = root.qs("#preview");
	const node = preview && preview.getNode && preview.getNode();
	// A source edit replaces parser-document-result. Never reuse the previous
	// model here: doing so leaves Weergave visually unchanged after reparsing.
	const model = Gmw.model(result);
	const registry = BroPreview.createRegistry();

	applyGmwView(root, model);
	syncGmwActions(root, model);
	preview && preview.vars("bro.preview.instances", registry.items);
	if(node) {
		node._gmwProfileZoom && node._gmwProfileZoom.destroy();
		node.innerHTML = Gmw.render(model, {
			instanceAttrs: (instance, label, meta) =>
				BroPreview.instanceAttrs(registry, instance, label, meta)
		});
		attachGmwProfileZoom(root, node);
	}
	return Promise.resolve(root.vars("document.bro.gmw.reflectReady")).then(() => model);
}
function scheduleGmwPreview(root, delay) {
	if(!isGmwResult(root.vars("parser-document-result") || {})) return null;
	const render = () => {
		try {
			return renderGmwPreview(root);
		} catch(error) {
			root.app().print("bro-gmw.preview", error);
		}
	};
	if(root.setTimeout instanceof Function) {
		root.setTimeout("render-bro-gmw-preview", render, delay || 0);
	} else {
		setTimeout(render, delay || 0);
	}
}
function activateGmwFacet(action) {
	const root = rootFor(action);
	const result = root.vars("parser-document-result") || {};
	if(!isGmwResult(result)) return null;
	const model = Gmw.model(result);

	root.vars("document.facet", "bro.gmw");
	root.vars("document.refreshOwnsData", true);
	root.vars("document.getSpecificFacet", null);
	root.vars("document.applySpecificFacet", null);
	root.vars("document.refreshPreview", renderGmwPreview);
	root.vars("document.bro.gmw.refreshPreview", renderGmwPreview);
	root.vars("document.bro.gmw.renderPreview", renderGmwPreview);
	applyGmwView(root, model);
	syncGmwActions(root, model);
	root.qs("#tab-preview").show();
	scheduleGmwPreview(root, 50);
}

[["./Tabs<Document.bro>"], {
	vars: {
		document: {
			"activate-facet": activateGmwFacet,
			defaultTab: "tab-preview",
			facet: "bro.gmw",
			bro: {
				gmw: {
					refreshPreview: renderGmwPreview,
					renderPreview: renderGmwPreview
				}
			}
		}
	}
}, [
	["vcl/Action", ("compare-gmw-with-bro"), {
		content: "<i class='fa fa-exchange'></i> Vergelijken met de BRO...",
		enabled: false,
		vars: {
			document: { action: { batch: false } }
		},
		on() {
			return compareWithBro(this);
		}
	}],
	["vcl/Action", ("gmw-zoom-hotkeys"), {
		hotkey: GMW_ZOOM_PRESETS.map((scale, index) => "Alt+Cmd+" + (49 + index)),
		hotkeyPreventsDefault: false,
		on(evt) { return setGmwZoomFromHotkey(rootFor(this), evt); }
	}],
	[("#popup-document-options"), {
		classes: "gmw-zoom-menu",
		css: {
			"&.gmw-zoom-menu": {
				"": "min-width:360px;",
				".gmw-zoom-label": "display:block;padding:8px 8px 2px;font-size:12px;font-weight:600;color:#475569;",
				".{Button}.gmw-zoom-option": "box-sizing:border-box;display:inline-block;width:16.6667%;margin:2px 0 0;padding:6px 4px;font-size:11px;line-height:16px;white-space:nowrap;text-align:center;border-width:1px;",
				".gmw-zoom-option.selected.selected:not(:hover)": "background-color:rgba(56,121,217,0.18);border-color:transparent;box-shadow:inset 3px 0 rgb(56,121,217);color:inherit;font-weight:600;",
				".gmw-zoom-option:focus-visible": "outline:2px solid rgb(56,121,217);outline-offset:1px;"
			}
		},
		onPopup() {
			this.inherited(arguments);
			syncGmwZoomOptions(rootFor(this));
		}
	}, [
		["vcl/ui/Element", { classes: "gmw-zoom-label", content: "Zoom" }]
	].concat(["fit"].concat(GMW_ZOOM_PRESETS).map((choice, index) =>
		["vcl/ui/Button", ("gmw-zoom-" + choice), {
			content: choice === "fit" ? "•" : Math.round(choice * 100) + "%",
			classes: "gmw-zoom-option",
			attributes: {
				title: choice === "fit" ? "Volledig profiel passend in beeld" :
					"Zoom " + Math.round(choice * 100) + "% (Option+Command+" + index + ")",
				"aria-label": choice === "fit" ? "Volledig profiel passend in beeld" :
					"Zoom " + Math.round(choice * 100) + "%"
			},
			onTap() { return setGmwZoom(rootFor(this), choice); }
		}]
	))],
	[("#popup-document-actions"), [
		["vcl/ui/Button", { action: "compare-gmw-with-bro" }]
	]],
	["#preview", {
		css: {
			'': "overflow:hidden;background:#f7f8fa;color:#26323c;",
			"& .gmw-preview-header": "box-sizing:border-box;height:44px;padding:12px 132px 12px 18px;background:white;border-bottom:1px solid #dfe3e7;font-size:14px;position:relative;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;",
			"& .bro-id-link": "color:#1d4ed8;text-decoration:none;cursor:pointer;",
			"& .bro-id-link:hover": "text-decoration:underline;",
			"& svg .bro-id-link text": "fill:#1d4ed8;text-decoration:none;",
			"& svg .bro-id-link:hover text": "text-decoration:underline;",
			"& .gmw-preview-header .bro-id-link": "color:inherit;",
			"& .gmw-preview-header [data-bro-ref]": "cursor:pointer;",
			"& .gmw-preview-header [data-bro-ref]:hover": "text-decoration:underline;",
			"& .gmw-separator": "display:inline-block;margin:0 9px;color:#a0a7ad;",
			"& .gmw-preview-scroll": "position:absolute;left:0;right:0;top:44px;bottom:39px;overflow:auto;padding:12px 16px;box-sizing:border-box;",
			"& .gmw-profile": "display:block;background:white;border:1px solid #dfe3e7;border-radius:4px;box-shadow:0 1px 2px rgba(0,0,0,.05);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;",
			"& .gmw-profile [data-bro-ref]": "cursor:pointer;",
			"& .gmw-profile [data-bro-ref]:hover > text, & .gmw-profile text[data-bro-ref]:hover": "color:#1d4ed8;fill:#1d4ed8;text-decoration:underline;",
			"& .gmw-profile rect[data-bro-ref]:hover, & .gmw-profile circle[data-bro-ref]:hover": "stroke:#1d4ed8;stroke-width:2;filter:drop-shadow(0 0 2px rgba(29,78,216,.45));",
			"& .gmw-profile .gmw-soil": "fill:#f2eee4;",
			"& .gmw-profile .depth-grid": "stroke:#dfe4e8;stroke-width:1;shape-rendering:crispEdges;",
			"& .gmw-profile .depth-label": "fill:#68747d;font-size:11px;text-anchor:end;",
			"& .gmw-profile .depth-axis-title": "fill:#68747d;font-size:11px;text-anchor:middle;",
			"& .gmw-profile .ground-line": "stroke:#6d8c54;stroke-width:3;shape-rendering:crispEdges;",
			"& .gmw-profile .ground-label": "fill:#526b40;font-size:11px;font-weight:600;",
			"& .gmw-profile .tube-title": "fill:#26323c;font-size:14px;font-weight:600;text-anchor:middle;",
			"& .gmw-profile .tube-detail": "fill:#68747d;font-size:10px;text-anchor:middle;",
			"& .gmw-profile .plain-tube": "fill:#f8fbfd;stroke:#566773;stroke-width:2;shape-rendering:crispEdges;",
			"& .gmw-profile .screen": "stroke:#2f659d;stroke-width:2;shape-rendering:crispEdges;",
			"& .gmw-profile .sump": "fill:#d8c7a5;stroke:#566773;stroke-width:2;shape-rendering:crispEdges;",
			"& .gmw-profile .tube-cap": "stroke:#26323c;stroke-width:4;",
			"& .gmw-profile .position-label": "fill:#53616b;font-size:10px;text-anchor:end;",
			"& .gmw-profile .electrode": "fill:white;stroke:#929aa3;stroke-width:3;",
			"& .gmw-profile .electrode-gebruiksklaar": "stroke:#35a853;",
			"& .gmw-profile .electrode-nietGebruiksklaar": "stroke:#377bd1;",
			"& .gmw-profile .electrode-onbruikbaar": "stroke:#d94b45;",
			"& .gmw-profile .metadata-title": "fill:#26323c;font-size:14px;font-weight:600;",
			"& .gmw-profile .metadata-divider": "stroke:#e1e6ea;stroke-width:1;shape-rendering:crispEdges;",
			"& .gmw-profile .metadata-label": "fill:#4b5862;font-size:11px;font-weight:600;",
			"& .gmw-profile .metadata-value": "fill:#26323c;font-size:11px;",
			"& .gmw-profile .event-dot": "fill:#377bd1;",
			"& .gmw-profile .event-title": "fill:#26323c;font-size:11px;font-weight:600;",
			"& .gmw-profile .event-date": "fill:#7a858e;font-size:10px;",
			"& .gmw-legend": "position:absolute;left:0;right:0;bottom:0;box-sizing:border-box;height:39px;padding:9px 18px;overflow:auto;white-space:nowrap;background:white;border-top:1px solid #dfe3e7;font-size:11px;color:#57636c;",
			"& .gmw-legend span": "margin-right:18px;",
			"& .gmw-legend i": "display:inline-block;width:11px;height:11px;margin-right:5px;border:1px solid #68747d;vertical-align:-2px;",
			"& .gmw-legend .legend-plain": "background:#f8fbfd;",
			"& .gmw-legend .legend-screen": "background:repeating-linear-gradient(45deg,#dceaf7,#dceaf7 3px,#377bd1 3px,#377bd1 4px);",
			"& .gmw-legend .legend-ground": "height:3px;border:0;background:#6d8c54;vertical-align:2px;",
			"& .gmw-legend em": "color:#7a858e;font-style:normal;",
			"& .gmw-empty": "margin:40px;padding:32px;text-align:center;color:#6f7981;background:white;border:1px solid #dfe3e7;border-radius:4px;font-size:15px;"
		},
		onClick(evt) {
			return BroPreview.open(this, evt) || openRegisteredGmw(this, evt) || this.inherited(arguments);
		},
		onDestroy() {
			const node = this.getNode && this.getNode();
			node && node._gmwProfileZoom && node._gmwProfileZoom.destroy();
			return this.inherited(arguments);
		},
		onRender() {
			if(this.isVisible && this.isVisible()) scheduleGmwPreview(rootFor(this), 25);
		}
	}],
	["#tabs-sections", {
		onChange(newTab) {
			const result = this.inherited(arguments);
			if(result !== false && newTab === this.ud("#tab-preview")) {
				scheduleGmwPreview(rootFor(this), 25);
			}
			return result;
		}
	}]
]];
