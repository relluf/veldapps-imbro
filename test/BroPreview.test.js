"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

let BroPreview;
let opened;
const requestedDocuments = [];
const openedDocuments = [];
const revealedDocuments = [];
const documentErrors = [];
let fetchFailure = null;
const documentNode = { name: "BRO XML" };
vm.runInNewContext(fs.readFileSync(path.resolve(__dirname, "../src/BroPreview.js"), "utf8"), {
	Array: Array,
	Function: Function,
	H: {
		i(value) {
			opened = value;
			return true;
		}
	},
	fetch: {
		text(uri) {
			requestedDocuments.push(uri);
			return fetchFailure ? Promise.reject(fetchFailure) : Promise.resolve("<dispatchDocument/>");
		}
	},
	O(uri, options) {
		openedDocuments.push({ uri, options });
		return Promise.resolve(documentNode);
	},
	Object: Object,
	String: String,
	define(factory) {
		BroPreview = factory();
	}
});

const registry = BroPreview.createRegistry();
const soil = { "bhrgtcom:geotechnicalSoilName": "zand" };
const rock = { "bhrgtcom:rockType": "kalksteen" };
const sampler = { "bhrgtcom:samplerType": "steekbus" };
const instance = {
	"@_gml:id": "_aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
	"bhrgtcom:beginDepth": "1",
	"bhrgtcom:soil": soil,
	"bhrgtcom:rock": rock,
	"bhrgtcom:sampler": sampler,
	"bhrgtcom:measurement": { "#text": "1.5", "@_uom": "m" },
	values: [1, 2]
};
const attrs = BroPreview.instanceAttrs(registry, instance, "Open laag", {
	type: "Laag",
	label: "1–2 m"
});
const ref = attrs.match(/data-bro-ref='([^']+)'/)[1];
const inspected = BroPreview.inspectObjectFor(instance, registry.items[ref].meta);

assert.strictEqual(registry.items[ref].instance, instance);
assert.match(attrs, /role='button'/);
assert.match(attrs, /tabindex='0'/);
assert.match(attrs, /data-source-id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'/,
	"BRO renderer bookmarks expose normalized XML source identities");
assert.match(attrs, /data-source-focus-target='bro-instance'/,
	"BRO renderer instances explicitly identify their focus and scroll target");
assert.strictEqual(inspected["Laag: 1–2 m"][0], instance);
assert.deepStrictEqual(Array.from(inspected.values), [1, 2]);
assert.strictEqual(inspected.Grondsoort[0], soil,
	"soil moet als tab Grondsoort naar het oorspronkelijke XML-object verwijzen");
assert.strictEqual(inspected.Gesteente[0], rock,
	"rock moet als tab Gesteente naar het oorspronkelijke XML-object verwijzen");
assert.strictEqual(inspected.Apparaat[0], sampler,
	"sampler moet als tab Apparaat naar het oorspronkelijke XML-object verwijzen");
assert.strictEqual(inspected.measurement, undefined,
	"een simpele XML-waardewrapper hoort geen afzonderlijke tab te krijgen");

const node = {
	nodeType: 1,
	parentNode: null,
	getAttribute(name) {
		return name === "data-bro-ref" ? ref : null;
	}
};
assert.strictEqual(BroPreview.open({
	vars(name) {
		return name === "bro.preview.instances" ? registry.items : null;
	}
}, {
	target: node,
	preventDefault() {},
	stopPropagation() {}
}), true);
assert.strictEqual(opened["Laag: 1–2 m"][0], instance,
	"preview-links moeten het gekoppelde object via H.i openen");

const directAttrs = BroPreview.instanceAttrs(registry, instance, "Open document", { direct: true });
const directRef = directAttrs.match(/data-bro-ref='([^']+)'/)[1];
node.getAttribute = name => name === "data-bro-ref" ? directRef : null;
BroPreview.open({ vars: () => registry.items }, { target: node });
assert.strictEqual(opened, instance,
	"document-id's moeten het Meetpunt/Borehole-hoofdobject rechtstreeks via H.i openen");

const detailArray = [{ waarde: 1 }, { waarde: 2 }];
const arrayAttrs = BroPreview.instanceAttrs(registry, detailArray, "Open detailarray", { direct: true });
const arrayRef = arrayAttrs.match(/data-bro-ref='([^']+)'/)[1];
node.getAttribute = name => name === "data-bro-ref" ? arrayRef : null;
BroPreview.open({ vars: () => registry.items }, { target: node });
assert.strictEqual(opened, detailArray,
	"array-details moeten bij aanklikken rechtstreeks door H.i worden geïnspecteerd");

const documentSource = fs.readFileSync(path.resolve(__dirname,
	"../src/vcl-comps/Tabs$/Document.bro.js"), "utf8");
const resolverStart = documentSource.indexOf("function normalizeBroSourceIdentity");
const resolverEnd = documentSource.indexOf("function focusBroPreviewIdentity", resolverStart);
const resolveBroSourceIdentity = new Function(documentSource.slice(resolverStart, resolverEnd) +
	"; return resolveBroSourceIdentity;")();
const line = '<brocom:broId>GMW000000040214</brocom:broId> <gml:Point xlink:href="#_bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb">';
const session = { getLine() { return line; } };
const broId = resolveBroSourceIdentity({ session, cursor: { row: 0, column: 15 } });
const xlink = resolveBroSourceIdentity({ session, cursor: { row: 0, column: line.indexOf("bbbb") } });
const missing = resolveBroSourceIdentity({ session: { getLine() { return "<brocom:name>geen id</brocom:name>"; } },
	cursor: { row: 0, column: 8 } });
assert.strictEqual(broId.key, "GMW000000040214", "BRO ids resolve independently from nearby references");
assert.strictEqual(xlink.key, "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", "BRO xlinks retain their own identity");
assert.strictEqual(missing, "", "a BRO line without an identity does not reuse a previous target");

const normalizeBroSourceIdentity = new Function(documentSource.slice(resolverStart,
	documentSource.indexOf("function resolveBroSourceIdentity", resolverStart)) +
	"; return normalizeBroSourceIdentity;")();
[
	"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
	"_bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
	"#_bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
	"-bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
	"#-bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb"
].forEach(value => assert.strictEqual(normalizeBroSourceIdentity(value),
	"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
	"BRO UUID prefixes normalize to the shared canonical DOM token"));
const focusStart = documentSource.indexOf("function focusBroPreviewIdentity");
const focusEnd = documentSource.indexOf("function getSpecificBroFacetUri", focusStart);
const focusSource = documentSource.slice(focusStart, focusEnd);
assert.doesNotMatch(focusSource, /querySelectorAll|data-source-identity|data-bro-ref/,
	"BRO navigation should have no independent DOM scan or cursor-time GUID index");
const focused = {};
let focusCalls = 0;
const focusBroPreviewIdentity = new Function(focusSource + "; return focusBroPreviewIdentity;")();
assert.strictEqual(focusBroPreviewIdentity({ key: "GMW000000040214" }, {
	root: { vars() { return () => { focusCalls++; return focused; }; } }
}), true, "BRO focus delegates to the domain-neutral bookmark contract");
assert.strictEqual(focusCalls, 1, "BRO performs one direct bookmark focus lookup");

console.log("BRO preview interaction checks: OK");

async function checkBroDocumentClicks() {
	let selected = { name: "source document" };
	const app = {
		qs(name) {
			assert.strictEqual(name, "#reveal-document");
			return { execute(evt) { revealedDocuments.push(evt.node); } };
		},
		print(name, details) { documentErrors.push({ name, details }); },
		toast(message) { documentErrors.push(message); }
	};
	const preview = type => {
		const portal = { qs() { return { getSelection() { return [selected]; } }; } };
		const root = {
			vars() { return { type }; },
			up(name) { return name === "Portal<>" ? portal : null; }
		};
		return {
			up() { return root; },
			app() { return app; }
		};
	};
	const event = (id, altKey = true, svg = false) => {
		const href = "https://broloket.nl/ondergrondgegevens?bro-id=" + id;
		const link = { getAttribute(name) {
			return name === (svg ? "xlink:href" : "href") ? href : null;
		} };
		return {
			altKey, prevented: false, stopped: false,
			target: { closest(selector) {
				assert.strictEqual(selector, ".bro-id-link");
				return link;
			} },
			preventDefault() { this.prevented = true; },
			stopPropagation() { this.stopped = true; }
		};
	};
	const ordinary = event("BHR000000377184", false);
	assert.strictEqual(BroPreview.open(preview("bro-bhr-gt/2.1"), ordinary), false);
	assert.strictEqual(ordinary.prevented, false, "ordinary Broloket navigation stays native");
	assert.strictEqual(requestedDocuments.length, 0);

	for(const [type, id, path, svg] of [
		["bro-bhr-gt/2.1", "BHR000000377184", "/sr/bhrgt/v2/objects/", false],
		["bro-bhr/2.0", "BHR000000000001", "/sr/bhrp/v2/objects/", true],
		["bro-cpt/1.1", "CPT000000165039", "/sr/cpt/v1/objects/", true],
		["bro-gmn/1.0", "GMW000000040214", "/gm/gmw/v1/objects/", false],
		["bro-gmn/1.0", "GMN000000000001", "/gm/gmn/v1/objects/", false]
	]) {
		const evt = event(id, true, svg);
		const parent = selected;
		const result = BroPreview.open(preview(type), evt);
		selected = { name: "changed selection after click" };
		assert.strictEqual(await result, documentNode);
		assert.strictEqual(evt.prevented, true);
		assert.strictEqual(evt.stopped, true);
		assert.strictEqual(requestedDocuments.at(-1), "https://veldoffice.nl/broservices" + path + id);
		assert.strictEqual(openedDocuments.at(-1).uri, "/" + id + ".xml");
		assert.strictEqual(openedDocuments.at(-1).options.text, "<dispatchDocument/>");
		assert.strictEqual(openedDocuments.at(-1).options.parent, parent,
			"the document belongs to the node selected at click time");
		assert.strictEqual(revealedDocuments.at(-1), documentNode,
			"the opened XML is revealed in the Documents section");
	}
	const before = requestedDocuments.length;
	for(const [type, id] of [["bro-cpt/1.1", "BHR000000377184"],
		["bro-bhr-gt/2.1", "NOT-A-BRO-ID"]]) {
		const evt = event(id);
		assert.strictEqual(BroPreview.open(preview(type), evt), false);
		assert.strictEqual(evt.prevented, false, "unknown object routes are not intercepted");
	}
	assert.strictEqual(requestedDocuments.length, before);
	fetchFailure = new Error("BRO unavailable");
	const openedBefore = openedDocuments.length;
	assert.strictEqual(await BroPreview.open(preview("bro-bhr-gt/2.1"), event("BHR000000377184")), null);
	assert.strictEqual(openedDocuments.length, openedBefore, "a failed fetch does not open an empty XML");
	assert.strictEqual(documentErrors[0].details.error, fetchFailure);
	assert.match(documentErrors[1].content, /BHR000000377184/);
	console.log("BRO Alt-click opens and reveals the registered XML: OK");
}
checkBroDocumentClicks().catch(error => {
	console.error(error);
	process.exitCode = 1;
});
