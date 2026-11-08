"use veldapps-imbro/GldSr";

const GldSr = require("veldapps-imbro/GldSr");

function rootFor(component) {
	return component.up("Tabs<Document>:root") || component.up(":root") || component;
}
function isGldSrResult(result) {
	const type = String(result && result.type || "");
	return type === "bro-gld/sr" || type.startsWith("bro-gld/sr/");
}
function applyGldSrView(root, model) {
	const result = root.vars("parser-document-result") || {};
	result.view = model.view;
	root.vars("parser-document-result", result);
	root.vars("document.bro.gld.sr.model", model);
	const setDataView = root.vars(["document.setDataView"]);
	let reflected;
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
	root.vars("document.bro.gld.sr.reflectReady", Promise.resolve(reflected));
	return model;
}
function renderGldSrPreview(root) {
	const result = root.vars("parser-document-result") || {};
	if(!isGldSrResult(result)) return null;
	const model = GldSr.model(result);
	if(!model) return null;
	applyGldSrView(root, model);
	const preview = root.qs("#preview");
	const node = preview && preview.getNode && preview.getNode();
	if(node) node.innerHTML = GldSr.render(model);
	return Promise.resolve(root.vars("document.bro.gld.sr.reflectReady")).then(() => model);
}
function scheduleGldSrPreview(root, delay) {
	if(!isGldSrResult(root.vars("parser-document-result") || {})) return null;
	const render = () => {
		try {
			return renderGldSrPreview(root);
		} catch(error) {
			root.app().print("bro-gld-sr.preview", error);
		}
	};
	if(root.setTimeout instanceof Function) {
		root.setTimeout("render-bro-gld-sr-preview", render, delay || 0);
	} else {
		setTimeout(render, delay || 0);
	}
}
function activateGldSrFacet(action) {
	const root = rootFor(action);
	const result = root.vars("parser-document-result") || {};
	if(!isGldSrResult(result)) return null;
	const model = GldSr.model(result);
	if(!model) return null;
	root.vars("document.facet", "bro.gld.sr");
	root.vars("document.refreshOwnsData", true);
	root.vars("document.getSpecificFacet", null);
	root.vars("document.applySpecificFacet", null);
	root.vars("document.refreshPreview", renderGldSrPreview);
	applyGldSrView(root, model);
	root.qs("#tab-preview").show();
	scheduleGldSrPreview(root, 50);
}

[["./Tabs<Document.bro>"], {
	vars: {
		document: {
			"activate-facet": activateGldSrFacet,
			defaultTab: "tab-data",
			facet: "bro.gld.sr",
			bro: {
				gld: {
					sr: { refreshPreview: renderGldSrPreview }
				}
			}
		}
	}
}, [
	["#preview", {
		css: {
			'': "overflow:auto;background:#f7f8fa;color:#26323c;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;",
			"& .gld-sr-preview": "max-width:700px;margin:24px;padding:24px;background:white;border:1px solid #dfe3e7;border-radius:4px;",
			"& .gld-sr-preview h2": "margin:0 0 16px;font-size:18px;",
			"& .gld-sr-preview table": "width:100%;border-collapse:collapse;",
			"& .gld-sr-preview th": "width:45%;text-align:left;font-weight:600;",
			"& .gld-sr-preview th, & .gld-sr-preview td": "padding:9px;border-bottom:1px solid #e7ebee;"
		},
		onRender() {
			if(this.isVisible && this.isVisible()) scheduleGldSrPreview(rootFor(this), 25);
		}
	}],
	["#tabs-sections", {
		onChange(newTab) {
			const result = this.inherited(arguments);
			if(result !== false && newTab === this.ud("#tab-preview")) {
				scheduleGldSrPreview(rootFor(this), 25);
			}
			return result;
		}
	}]
]];
