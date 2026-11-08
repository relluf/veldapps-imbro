"use js, veldapps-xml/index, vcl/Factory!veldapps-imsikb/Tabs<Document.sikb>";

const Xml = require("veldapps-xml/index");
require("vcl/Factory!veldapps-imsikb/Tabs<Document.sikb>");
const localNameOf = Xml.localNameOf;
function objectValueOf(value) {
	if(value instanceof Array) {
		return value.map(objectValueOf).filter(Boolean)[0] || null;
	}
	return value && typeof value === "object" ? value : null;
}
function childByLocalName(obj, localName) {
	obj = objectValueOf(obj);
	if(!obj) return null;
	const key = Object.keys(obj).filter(key => localNameOf(key) === localName)[0];
	return key ? objectValueOf(obj[key]) || obj[key] : null;
}
function wrapperByLocalName(obj, localName, seen) {
	if(obj instanceof Array) {
		for(const item of obj) {
			const found = wrapperByLocalName(item, localName, seen);
			if(found) return found;
		}
		return null;
	}
	obj = objectValueOf(obj);
	seen = seen || [];
	if(!obj || seen.indexOf(obj) !== -1) return null;
	seen.push(obj);

	const key = Object.keys(obj).filter(key => localNameOf(key) === localName)[0];
	if(key) {
		const wrapper = {};
		wrapper[key] = obj[key];
		return wrapper;
	}

	const keys = Object.keys(obj);
	for(let i = 0; i < keys.length; ++i) {
		const found = wrapperByLocalName(obj[keys[i]], localName, seen);
		if(found) return found;
	}
	return null;
}
function contentKeysOf(obj) {
	return obj && typeof obj === "object" ? Object.keys(obj).filter(key => key.indexOf("@") !== 0 && key !== "#text") : [];
}
function addViewCollection(view, name, value) {
	const items = Array.as(value).filter(item => item !== undefined && item !== null);
	const existing = view[name];

	if(!items.length) return view;
	if(existing === undefined) {
		view[name] = items;
		return view;
	}
	view[name] = Array.as(existing).concat(items.filter(item => Array.as(existing).indexOf(item) === -1));
	return view;
}
function addViewObject(view, name, value) {
	if(value instanceof Array) {
		return addViewCollection(view, name, value);
	}
	const obj = objectValueOf(value) || value;
	return addViewCollection(view, name, obj);
}
function mixView(view, source) {
	Object.keys(source || {}).forEach(key => addViewCollection(view, key, source[key]));
	return view;
}
function mixRootObjects(view, obj, prefix, maxDepth, depth, seen) {
	obj = objectValueOf(obj);
	depth = depth || 0;
	seen = seen || [];
	if(!obj || seen.indexOf(obj) !== -1 || depth > maxDepth) return view;
	seen.push(obj);
	contentKeysOf(obj).forEach(key => {
		const value = obj[key];
		const objectValue = objectValueOf(value);
		const name = prefix ? js.sf("%s %s", prefix, localNameOf(key)) : localNameOf(key);

		if(value instanceof Array || depth === 0) {
			addViewObject(view, name, value);
		}
		if(objectValue) {
			mixRootObjects(view, objectValue, prefix, maxDepth, depth + 1, seen);
		}
	});
	return view;
}
function collectByLocalName(obj, localName, collected, seen) {
	collected = collected || [];
	seen = seen || [];
	if(obj instanceof Array) {
		obj.forEach(item => collectByLocalName(item, localName, collected, seen));
		return collected;
	}
	obj = objectValueOf(obj);
	if(!obj || seen.indexOf(obj) !== -1) return collected;
	seen.push(obj);
	contentKeysOf(obj).forEach(key => {
		const value = obj[key];
		if(localNameOf(key) === localName) {
			Array.as(value).forEach(item => collected.push(item));
		}
		collectByLocalName(value, localName, collected, seen);
	});
	return collected;
}
function mixFeatureMembers(view, sikb) {
	collectByLocalName(sikb, "featureMember").forEach(member => {
		member = objectValueOf(member);
		if(!member) return;
		contentKeysOf(member)
			.filter(key => localNameOf(key) !== "boundedBy")
			.forEach(key => addViewObject(view, localNameOf(key), member[key]));
	});
	return view;
}
function firstByLocalName(obj, localName, seen) {
	if(obj instanceof Array) {
		for(const item of obj) {
			const found = firstByLocalName(item, localName, seen);
			if(found) return found;
		}
		return null;
	}
	obj = objectValueOf(obj);
	seen = seen || [];
	if(!obj || seen.indexOf(obj) !== -1) return null;
	seen.push(obj);
	if(childByLocalName(obj, localName)) {
		return childByLocalName(obj, localName);
	}
	const keys = Object.keys(obj);
	for(let i = 0; i < keys.length; ++i) {
		const found = firstByLocalName(obj[keys[i]], localName, seen);
		if(found) return found;
	}
	return null;
}
function registrationRequestOf(xml) {
	return childByLocalName(xml, "registrationRequest") || firstByLocalName(xml, "registrationRequest") || xml;
}
function broSadSourceDocumentOf(xml) {
	return childByLocalName(registrationRequestOf(xml), "sourceDocument");
}
function broSadReportOf(xml) {
	const sourceDocument = broSadSourceDocumentOf(xml);
	return childByLocalName(sourceDocument, "SAD_CompleteReport") ||
		childByLocalName(sourceDocument, "SAD_CompleteReport_V1") ||
		sourceDocument;
}
function embeddedSikbRootOf(xml) {
	const report = broSadReportOf(xml);
	const featureCollection = childByLocalName(report, "featureCollection");
	return childByLocalName(featureCollection, "FeatureCollectionIMSIKB0101") ||
		firstByLocalName(xml, "FeatureCollectionIMSIKB0101");
}
function embeddedSikbWrapperOf(xml) {
	const report = broSadReportOf(xml);
	const featureCollection = childByLocalName(report, "featureCollection");
	return wrapperByLocalName(featureCollection, "FeatureCollectionIMSIKB0101") ||
		wrapperByLocalName(xml, "FeatureCollectionIMSIKB0101");
}
function sikbVersionOf(sikb) {
	const version = childByLocalName(childByLocalName(sikb, "metaData"), "version");
	const value = scalarValueOf(version) || childByLocalName(version, "href") ||
		childByLocalName(sikb, "schemaLocation");
	const match = String(value || "").match(/(?:^|[\/_\s-]v?)(\d+(?:\.\d+){0,2})(?=\.xsd|\/|\s|$)/i);
	return match ? match[1] : value;
}
function embeddedSikbViewOf(sikb, sikbWrapper) {
	try {
		const view = Xml.gml(sikbWrapper || sikb);
		if(view && typeof view === "object") {
			return view;
		}
	} catch(e) {
		console.warn("[Document.bro.sad] Xml.gml failed", e);
	}
	return sikb || {};
}
function broSadViewOf(envelope, sikb, sikbWrapper) {
	const sikbView = embeddedSikbViewOf(sikb, sikbWrapper);
	const view = {};

	mixView(view, sikbView);
	mixFeatureMembers(view, sikb);
	mixRootObjects(view, envelope, "BRO-SAD", 1);
	mixRootObjects(view, sikb, "SIKB", 0);
	view["BRO-SAD"] = Array.as(envelope);
	view["BRO-SAD brondocument"] = Array.as(broSadReportOf(envelope));
	view["SIKB FeatureCollection"] = Array.as(sikb);
	return view;
}
function broSadEnvelopeViewOf(envelope) {
	const view = {};
	const document = firstByLocalName(envelope, "SAD_O") ||
		firstByLocalName(envelope, "SAD_C") ||
		firstByLocalName(envelope, "dispatchDocument") || envelope;

	mixRootObjects(view, envelope, "BRO-SAD", 2);
	view["BRO-SAD"] = Array.as(document);
	view["BRO-SAD envelop"] = Array.as(envelope);
	return view;
}
function normalizeBroSadResult(root) {
	const result = root.vars(["parser-document-result"]) || {};
	const envelope = result.xml || result.broSadEnvelope || result.broSad || result.root;
	const sikbWrapper = embeddedSikbWrapperOf(envelope);
	const sikb = (sikbWrapper && childByLocalName(sikbWrapper, "FeatureCollectionIMSIKB0101")) ||
		embeddedSikbRootOf(envelope);

	if(!envelope) {
		return result;
	}

	const view = sikb ? broSadViewOf(envelope, sikb, sikbWrapper) : broSadEnvelopeViewOf(envelope);
	const sikbVersion = sikb ? sikbVersionOf(sikb) : null;
	const normalized = Object.assign({}, result, {
		broSad: envelope,
		broSadEnvelope: envelope,
		broSadType: result.type,
		broSadVersion: result.version,
		capabilities: Object.assign({}, result.capabilities || {}, { broSad: true, sikb: !!sikb, xml: true, view: true }),
		root: view,
		sikbRoot: sikb || undefined,
		sikbType: sikbVersion ? js.sf("sikb/%s", sikbVersion) : undefined,
		sikbVersion: sikbVersion,
		sikbXml: sikb,
		view: view,
		xml: envelope
	});
	root.vars("parser-document-result", normalized);
	root.vars("parser-document-xml", envelope);
	const setDataView = root.vars(["document.setDataView"]);
	let reflected;
	if(setDataView instanceof Function) {
		reflected = setDataView(view);
	} else {
		const alphaview = root.qs("#alphaview");
		root.vars("parser-document-root", view);
		if(alphaview) {
			alphaview.vars("sel", [view]);
			const reflect = alphaview.qs("#reflect");
			reflected = reflect && reflect.execute([view]);
		}
	}
	root.vars("document.bro.sad.reflectReady", Promise.resolve(reflected));
	return normalized;
}
function scalarValueOf(value) {
	if(value instanceof Array) return scalarValueOf(value[0]);
	if(value && typeof value === "object") {
		if(value["#text"] !== undefined) return scalarValueOf(value["#text"]);
		const keys = contentKeysOf(value);
		return keys.length === 1 ? scalarValueOf(value[keys[0]]) : "";
	}
	return value === undefined || value === null ? "" : String(value);
}
function firstScalarByLocalName(obj, localName) {
	return scalarValueOf(firstByLocalName(obj, localName));
}
function escapeHtml(value) {
	return String(value || "").replace(/[&<>"']/g, character => ({
		"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
	})[character]);
}
function renderBroSadEnvelopePreview(root, result) {
	const preview = root.qs("#sikb_preview_html");
	const filters = root.qs("#sikb_preview_filter_panel");
	filters && filters.hide();
	const envelope = result.broSadEnvelope || result.broSad || result.xml || result.root;
	const fields = [
		["BRO-ID", "broId"], ["Naam", "name"], ["Rapportdatum", "reportDate"],
		["Projecttype", "projectType"], ["Aanleiding", "investigationReason"],
		["Kwaliteitsregime", "qualityRegime"], ["Registratiestatus", "registrationStatus"]
	].map(field => [field[0], firstScalarByLocalName(envelope, field[1])]).filter(field => field[1]);
	const broId = firstScalarByLocalName(envelope, "broId") || "BRO-SAD-document";

	if(preview) preview.setContent(
		"<div class='bro-sad-preview'><h2>" + escapeHtml(broId) + "</h2>" +
		(fields.length ? "<dl>" + fields.map(field =>
			"<dt>" + escapeHtml(field[0]) + "</dt><dd>" + escapeHtml(field[1]) + "</dd>"
		).join("") + "</dl>" : "<p>Geen samenvattende SAD-velden gevonden.</p>") +
		"<p>Dit BRO-SAD-document bevat geen ingesloten SIKB-collectie.</p></div>");
	return result;
}
function renderBroSadPreview(root, refresh) {
	const result = root.vars(["parser-document-result"]) || {};
	// SIKB's UI callbacks take a child control; keep their scope in this document.
	const preview = root.qs("#preview");
	if(result.sikbXml) {
		const render = root.vars([refresh === true ?
			"document.sikb.refreshPreview" : "document.sikb.renderPreview"]);
		return render(preview);
	}
	const cancel = root.vars(["document.sikb.cancelPreview"]);
	cancel && cancel(preview);
	return renderBroSadEnvelopePreview(root, result);
}
function refreshBroSadPreview(root) {
	normalizeBroSadResult(root);
	const reflected = root.vars(["document.bro.sad.reflectReady"]);
	return Promise.all([reflected, renderBroSadPreview(root, true)]).then(values => values[1]);
}
function setVisible(root, selector, visible) {
	const components = root.qsa(selector);
	components.forEach(component => component.setVisible(visible));
	return components;
}
function setSikbBroSadActionsVisible(root) {
	setVisible(root, "#tab-preview", true);
	setVisible(root, "#toetsen-sikb", true);
	setVisible(root, "#show-sikb-document-on-map", true);
	setVisible(root, "#show-sikb-project-on-map", true);
	setVisible(root, "#show-sikb-borehole-on-map", true);
	setVisible(root, "#show-sikb-soillocation-on-map", true);
	setVisible(root, "#show-sikb-trench-on-map", true);
	setVisible(root, "#show-sikb-sample-on-map", true);
	setVisible(root, "#show-sikb-testing-on-map", true);
	setVisible(root, "#show-sikb-location-on-map", false);
	setVisible(root, "#show-sikb-onderzoek-on-map", false);
	setVisible(root, "#show-sikb-meetpunt-on-map", false);
}
function isPopupComponent(component) {
	return !!(component && component._popup !== undefined);
}
function updateBroSadDocumentUi(root) {
	["#document-actions", "#tabs-sections"].forEach(selector => {
		const component = root.down(selector);
		if(!component) return;
		component.render instanceof Function && component.render();
		component.update instanceof Function && component.update();
	});
}
function activateBroSadFacet(root) {
	const normalized = normalizeBroSadResult(root);
	const activateSikbUi = root.vars(["document.sikb.activateUi"]);
	const validateBro = root.qs("#validate-document");
	const validateSikb = root.down("#validate-sikb-xml");
	const hasSikbFacet = !!(root.down("#tab-preview") && root.down("#show-sikb-document-on-map"));
	if(normalized && normalized.sikbXml && activateSikbUi instanceof Function) {
		activateSikbUi(root.qs("#activate-document-facet"), {
			facet: false,
			validateDocumentVisible: true,
			validateSikbVisible: false
		});
	}
	root.vars("document.facet", "bro.sad");
	root.vars("document.refreshOwnsData", true);
	root.vars("document.activateParsed", activateParsedBroSadFacet);
	root.vars("document.refreshPreview", refreshBroSadPreview);
	root.vars("document.previewOnSelect", () => renderBroSadPreview(root));
	root.vars("document.bro.sad.refreshPreview", refreshBroSadPreview);
	root.vars("document.bro.sad.renderPreview", renderBroSadPreview);
	root.vars("document.getSpecificFacet", null);
	root.vars("document.applySpecificFacet", null);

	if(validateBro) {
		validateBro.setEnabled(true);
		validateBro.setVisible(true);
	}
	if(validateSikb) {
		validateSikb.setVisible(false);
	}
	root.vars("document.validation.actions", [
		{ action: "validate-document", menu: "document-validation-menu" }
	]);
	root.vars(["document.validation.sync"])(root);
	const showOnMap = root.qsa("#show-on-map");
	const sikbPopups = showOnMap.filter(isPopupComponent);
	showOnMap.forEach(component => component.setVisible(sikbPopups.length ? sikbPopups.indexOf(component) !== -1 : true));
	if(normalized && normalized.sikbXml) setSikbBroSadActionsVisible(root);
	else setVisible(root, "#tab-preview", true);
	updateBroSadDocumentUi(root);
	const ready = Promise.all([root.vars(["document.bro.sad.reflectReady"]), renderBroSadPreview(root)]);
	if(typeof console !== "undefined" && console.info) {
		console.info("[Document.bro.sad] activated", {
			hasSikbFacet: hasSikbFacet,
			hasPreviewTab: !!root.down("#tab-preview"),
			hasSikbValidate: !!validateSikb,
			showOnMap: showOnMap.length,
			sikbPopupButtons: sikbPopups.length
		});
	}
	return ready;
}
function activateParsedBroSadFacet(root, parsed) {
	if(parsed) root.vars("parser-document-result", parsed);
	return activateBroSadFacet(root);
}
function validateBroSadXml(action, evt) {
	const root = action.up("Tabs<Document>:root") || action.up();
	const node = action.up("vcl/ui/Node-closeable");
	const ace = action.ud("#ace");
	const console = action.ud("#console");
	const text = ace.getValue();
	const type = root.vars(["parser-document-type"]) || Parser.determineType(text) || "";

	if(!type.startsWith("bro-")) {
		action.app().print(action, {name: "type unknown (" + type + ")", text: text, ace: ace });
		return;
	}

	const endpoint = "/bro-validatie";
	const token = "3dd5f1d4b4c0|50556649|1213:591c601d04bc0751e2585de53e8a76ee8084f9dd1052bd7cd1c46b813d8e071a";
	const headers = {
		"Content-Type": "application/xml",
		"Authorization": "Basic " + btoa(token)
	};
	const loading = action.ud("#loading");
	const base = action.revertPropertyValue("content").match(/.*>/)[0];

	loading.show();
	setBroValidationStatus(root);
	setBroValidationStatus(node);

	const request = root.vars(["document.validation.track"])(action, signal =>
			fetch(endpoint, {
				method: "POST",
				cache: "no-cache",
				headers: headers,
				body: text,
				signal: signal
			})
			.then(res => !res.ok ? res.text().then(message => { throw new Error(message || res.statusText); }) : res.json().then(res => {
				setBroValidationStatus(root, res.status);
				setBroValidationStatus(node, res.status);

				action.set("content", js.sf("%s %s", base, res.status));
				if(res.errors && res.errors.length) {
					res.errors = res.errors.filter(Array.fn.nonNull);
				}
				openBroValidationResult(action, res);
				if(res.errors && res.errors.length) {
					throw res;
				}

				return res;
			}))
			.finally(() => loading.setTimeout("hide", 250)));
	return console.print("Validatieresultaat", request);
}

[["veldapps-imsikb/Tabs<Document.sikb>", "./Tabs<Document.bro>"],{
	vars: {
		document: {
			"activate-facet": action => activateBroSadFacet(action.up("Tabs<Document>:root")),
			facet: "bro.sad",
			activateParsed: activateParsedBroSadFacet,
			previewOnSelect: component => renderBroSadPreview(component.up("Tabs<Document>:root")),
			bro: {
				sad: {
					refreshPreview: refreshBroSadPreview,
					renderPreview: renderBroSadPreview
				}
			}
		}
	}
}, [
	[("#activate-document-facet"), {
		on() {
			// Compose the SIKB controls first, then make BRO-SAD the final owner of
			// the parser result, Data projection and preview callback. Doing this in
			// the opposite order lets inherited SIKB activation render the whole BRO
			// envelope as a standalone SIKB document (usually as 0 profiles).
			const result = this.inherited(arguments);
			return Promise.all([result, activateBroSadFacet(this.up("Tabs<Document>:root"))]);
		}
	}],
	[("#validate-document"), {
		on(evt) {
			return validateBroSadXml(this, evt);
		}
	}]
]];
