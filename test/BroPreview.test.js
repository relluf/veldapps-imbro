"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

let BroPreview;
let opened;
vm.runInNewContext(fs.readFileSync(path.resolve(__dirname, "../src/BroPreview.js"), "utf8"), {
	Array: Array,
	Function: Function,
	H: {
		i(value) {
			opened = value;
			return true;
		}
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
