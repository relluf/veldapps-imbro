define(function() {
	"use strict";

	const INSPECTION_TAB_LABELS = {
		soil: "Grondsoort",
		rock: "Gesteente",
		sampler: "Apparaat"
	};
	let registrySequence = 0;

	function escapeHtml(value) {
		return String(value === undefined || value === null ? "" : value)
			.replace(/&/g, "&amp;")
			.replace(/</g, "&lt;")
			.replace(/>/g, "&gt;")
			.replace(/"/g, "&quot;")
			.replace(/'/g, "&#39;");
	}
	function createRegistry() {
		return {
			id: ++registrySequence,
			sequence: 0,
			items: {}
		};
	}
	function sourceIdentityValues(instance, seen, depth) {
		if(!instance || typeof instance !== "object" || depth > 4) return [];
		seen = seen || [];
		if(seen.indexOf(instance) !== -1) return [];
		seen.push(instance);
		const values = [];
		Object.keys(instance).forEach(key => {
			const value = instance[key];
			const name = key.split(":").pop().replace(/^@_/, "");
			if((name === "id" || name === "href" || name === "broId" ||
				name === "objectIdAccountableParty") && (typeof value === "string" || typeof value === "number")) {
				values.push(String(value).replace(/^#?[_-]?/, ""));
			}
			if(value && typeof value === "object") {
				sourceIdentityValues(value, seen, depth + 1).forEach(item => values.push(item));
			}
		});
		return values.filter((value, index, all) => value && all.indexOf(value) === index);
	}
	function instanceAttrs(registry, instance, label, meta) {
		if(!registry || !instance || typeof instance !== "object") return "";
		const key = "bro-" + registry.id + "-" + (++registry.sequence);
		registry.items[key] = {
			instance: instance,
			meta: meta || {}
		};
		const identities = sourceIdentityValues(instance, [], 0);
		return " data-bro-ref='" + key + "'" + (identities.length ?
			" data-source-id='" + escapeHtml(identities.join(" ")) + "'" : "") +
			" data-source-focus-target='bro-instance'" +
			" role='button' tabindex='0' aria-label='" +
			escapeHtml(label || "Open BRO XML-element") + "'";
	}
	function refNode(target) {
		let node = target;
		while(node && node.nodeType === 1) {
			if(node.getAttribute && node.getAttribute("data-bro-ref")) return node;
			node = node.parentNode;
		}
		return null;
	}
	function isNestedXmlObject(value) {
		return value && typeof value === "object" && !Array.isArray(value) &&
			Object.keys(value).some(key => key !== "#text" && key.charAt(0) !== "@");
	}
	function inspectionTabLabel(key) {
		const name = key.split(":").pop();
		return INSPECTION_TAB_LABELS[name] || name;
	}
	function inspectObjectFor(instance, meta) {
		meta = meta || {};
		const title = [meta.type || "XML-element", meta.label || ""]
			.filter(Boolean).join(": ");
		const object = {};
		object[title] = [instance];
		if(meta.parent && meta.parent !== instance) object.Parent = [meta.parent];
		Object.keys(instance).forEach(key => {
			const value = instance[key];
			if(Array.isArray(value)) {
				object[inspectionTabLabel(key)] = value;
			} else if(isNestedXmlObject(value)) {
				object[inspectionTabLabel(key)] = [value];
			}
		});
		return object;
	}
	function openBroDocument(preview, evt) {
		if(!evt || !evt.altKey) return false;
		const target = evt.target;
		const link = target && target.closest && target.closest(".bro-id-link");
		if(!link) return false;
		const href = link.getAttribute("href") || link.getAttribute("xlink:href") || "";
		const match = /[?&]bro-id=([A-Z]{3}[0-9]{9,12})(?:[&#]|$)/i.exec(href);
		if(!match) return false;
		const broId = match[1].toUpperCase();
		const root = preview.up && (preview.up("Tabs<Document>:root") || preview.up(":root")) || preview;
		const result = root.vars(["parser-document-result"]) || {};
		const type = String(result.type || "");
		const paths = {
			GMW: "/gm/gmw/v1/objects/",
			GMN: "/gm/gmn/v1/objects/",
			GLD: "/gm/gld/v1/objects/",
			GAR: "/gm/gar/v1/objects/",
			FRD: "/gm/frd/v1/objects/",
			CPT: "/sr/cpt/v1/objects/",
			SFR: "/sr/sfr/v2/objects/"
		};
		if(/^bro-bhr-gt(?:\/|$)/.test(type)) paths.BHR = "/sr/bhrgt/v2/objects/";
		else if(/^bro-bhr(?:\/|$)/.test(type)) paths.BHR = "/sr/bhrp/v2/objects/";
		const path = paths[broId.slice(0, 3)];
		if(!path) return false;

		evt.preventDefault && evt.preventDefault();
		evt.stopPropagation && evt.stopPropagation();
		const portal = root.up && root.up("Portal<>");
		const tree = portal && portal.qs("#tree");
		const parent = tree && tree.getSelection()[0];
		const app = preview.app && preview.app();
		return fetch.text("https://veldoffice.nl/broservices" + path + broId)
			.then(text => O("/" + broId + ".xml", { text: text, parent: parent }))
			.then(node => {
				const reveal = app && app.qs("#reveal-document");
				if(node && reveal) reveal.execute({ node: node });
				return node;
			}).catch(error => {
				if(app) {
					app.print("bro-document-open-failed", { broId: broId, error: error });
					app.toast({ content: "BRO-document kon niet worden geopend: " + broId, ms: 6000 });
				}
				return null;
			});
	}
	function open(preview, evt) {
		const document = openBroDocument(preview, evt);
		if(document) return document;
		const node = refNode(evt && evt.target);
		const ref = node && node.getAttribute("data-bro-ref");
		const item = ref && preview && preview.vars &&
			(preview.vars("bro.preview.instances") || {})[ref];
		if(!item || !item.instance) return false;

		evt.preventDefault && evt.preventDefault();
		evt.stopPropagation && evt.stopPropagation();
		const target = item.meta && item.meta.direct ? item.instance :
			inspectObjectFor(item.instance, item.meta);
		const result = H.i(target);
		return result && result.then instanceof Function ?
			result.then(helper => helper && helper.addClass && helper.addClass("no-shrinking")) : true;
	}

	return {
		createRegistry: createRegistry,
		inspectObjectFor: inspectObjectFor,
		sourceIdentityValues: sourceIdentityValues,
		instanceAttrs: instanceAttrs,
		open: open,
		refNode: refNode
	};
});
