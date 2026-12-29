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

const firstTube = { "gmw:filter": {} };
const secondTube = { "gmw:filter": {} };
const sourceRegistry = BroPreview.createRegistry({ well: { "gmw:tube": [firstTube, secondTube] } });
const firstTubeAttrs = BroPreview.instanceAttrs(sourceRegistry, firstTube, "Buis 4", { sourceBookmark: true });
const filterAttrs = BroPreview.instanceAttrs(sourceRegistry, secondTube["gmw:filter"], "Filter buis 1",
	{ sourceBookmark: true });
assert.match(firstTubeAttrs, /data-source-id='bro-xml\/well:0\/tube:0'/);
assert.match(filterAttrs, /data-source-id='bro-xml\/well:0\/tube:1\/filter:0'/);

const sourceVars = new Map();
const sourceRoot = {
	vars(key, value) {
		if(arguments.length === 2) sourceVars.set(key, value);
		return sourceVars.get(Array.isArray(key) ? key[0] : key);
	},
	qs() { return null; }
};
const result = {};
sourceRoot.vars("parser-document-result", result);
BroPreview.trackSource(sourceRoot, sourceRegistry, result, ".preview");
let xmlLines = [
	"<well><a:tube><a:filter>0</a:filter></a:tube>",
	"<a:tube><a:filter>1</a:filter></a:tube></well>"
];
const context = {
	root: sourceRoot,
	session: { getValue: () => xmlLines.join("\n") },
	cursor: { row: 0, column: xmlLines[0].indexOf("0") }
};
const resolveXml = sourceRoot.vars("document.resolveSourceIdentity");
assert.strictEqual(resolveXml(context).key, "bro-xml/well:0/tube:0", "an unrendered child selects its tube");
context.cursor = { row: 1, column: xmlLines[1].indexOf("1") };
assert.strictEqual(resolveXml(context).key, "bro-xml/well:0/tube:1/filter:0", "a rendered filter takes precedence");

const selectionClass = "document-source-focus-selected";
const tube1Key = "bro-xml/well:0/tube:0";
const tube2Key = "bro-xml/well:0/tube:1";
const filterKey = tube2Key + "/filter:0";
BroPreview.instanceAttrs(sourceRegistry, secondTube, "Buis 1", { sourceBookmark: true });
const bothTubes = { start: { row: 0, column: 6 }, end: { row: 1, column: xmlLines[1].indexOf("</well>") } };
let identity = resolveXml({ ...context, selection: bothTubes, cursor: bothTubes.end });
assert.deepStrictEqual(Array.from(identity.identities, item => item.key), [tube1Key, tube2Key],
	"selecting complete tubes marks each tube without separately selecting its filter");
assert.strictEqual(identity.key, tube2Key, "forward selection scrolls towards the active end");
assert.strictEqual(resolveXml({ ...context, selection: bothTubes, cursor: bothTubes.start }).key, tube1Key,
	"backward selection scrolls towards the active end");
const onlyFirst = { ...bothTubes, end: { row: 1, column: 0 } };
assert.strictEqual(resolveXml({ ...context, selection: onlyFirst, cursor: onlyFirst.end }).key, tube1Key,
	"the exclusive endpoint does not select the tube just outside the range");
const filterRange = { start: { row: 1, column: 8 }, end: { row: 1, column: xmlLines[1].indexOf("</a:tube>") } };
assert.strictEqual(resolveXml({ ...context, selection: filterRange, cursor: filterRange.end }).key, filterKey,
	"a selection inside a tube can target the represented filter");
const cursors = [
	{ start: { row: 0, column: 7 }, end: { row: 0, column: 7 } },
	{ start: context.cursor, end: context.cursor }
];
identity = resolveXml({ ...context, editor: { selection: { getAllRanges: () => cursors } } });
assert.deepStrictEqual(Array.from(identity.identities, item => item.key), [tube1Key, filterKey],
	"multiple cursors can select disjoint bookmarks");
const selectedKeys = new Set();
const targets = new Map([tube1Key, tube2Key, filterKey].map(key => [key, {
	classList: { add(value) { assert.strictEqual(value, selectionClass); selectedKeys.add(key); } }
}]));
sourceRoot.vars("document.sourceIdentity.findBookmark", (_root, item) => targets.get(item.key));
sourceRoot.vars("document.sourceIdentity.focusBookmark", (_root, item) => {
	selectedKeys.clear();
	const target = targets.get(item.key);
	if(target) target.classList.add(selectionClass);
	return target;
});
assert.strictEqual(BroPreview.focusSourceBookmarks(sourceRoot, identity), targets.get(filterKey));
assert.deepStrictEqual([...selectedKeys], [filterKey, tube1Key],
	"extra bookmarks remain selected alongside the active bookmark");
BroPreview.focusSourceBookmarks(sourceRoot, { key: tube2Key });
assert.deepStrictEqual([...selectedKeys], [tube2Key], "a new cursor drops the previous multi-selection");

const silentFormat = { vars: path => path[0] === "document.formatting-silent" };
xmlLines = [xmlLines[0], "", xmlLines[1]];
context.cursor = { row: 2, column: xmlLines[2].indexOf("1") };
sourceRoot.vars("document.invalidateSourceIdentity")({ ...context, ace: silentFormat });
assert.strictEqual(resolveXml(context).key, "bro-xml/well:0/tube:1/filter:0",
	"silent formatting rebuilds source offsets and preserves the rendered bookmarks");
sourceRoot.vars("document.invalidateSourceIdentity")(context);
sourceRoot.vars("document.invalidateSourceIdentity")({ ...context, ace: silentFormat });
BroPreview.trackSource(sourceRoot, sourceRegistry, result, ".preview");
assert.strictEqual(resolveXml(context), "", "rerendering the invalidated parser result cannot restore its selection");
const updatedResult = {};
sourceRoot.vars("parser-document-result", updatedResult);
BroPreview.trackSource(sourceRoot, sourceRegistry, updatedResult, ".preview");
assert.strictEqual(resolveXml(context).key, "bro-xml/well:0/tube:1/filter:0");

const documentSource = fs.readFileSync(path.resolve(__dirname,
	"../src/vcl-comps/Tabs$/Document.bro.js"), "utf8");
const activateStart = documentSource.indexOf("function activateBroFacet");
const activateEnd = documentSource.indexOf("\n[[", activateStart);
const activateBroFacet = new Function("resolveBroSourceIdentity", "focusBroPreviewIdentity",
	"enhanceBroValidationData", "renderBroValidationPreview",
	documentSource.slice(activateStart, activateEnd) + "; return activateBroFacet;")(
	() => {}, () => {}, () => {}, () => {}
);
function broActivation(type) {
	const values = new Map([
		["parser-document-result", { type }],
		["document.facet", "bro.gmw"],
		["document.validation.sync", () => {}],
		["document.sourceIdentity.syncOption", root => {
			selected = root.vars(["document.sourceIdentity.followEditor"]) === true;
		}]
	]);
	let selected;
	const documentRoot = {
		vars(name, value) {
			const key = Array.isArray(name) ? name[0] : name;
			if(arguments.length === 2) values.set(key, value);
			return values.get(key);
		},
		qs(selector) {
			if(selector === "#validate-document") return { setEnabled() {}, setVisible() {} };
			return null;
		}
	};
	return {
		activate() { activateBroFacet({ up: () => documentRoot }); return selected; },
		root: documentRoot,
		values
	};
}
const ordinaryBro = broActivation("bro-gmw/1.1");
assert.strictEqual(ordinaryBro.activate(), true, "a fresh BRO view starts with follow enabled");
const originalGmwFocus = ordinaryBro.values.get("document.focusPreviewIdentity");
BroPreview.trackSource(ordinaryBro.root, sourceRegistry, ordinaryBro.values.get("parser-document-result"), ".preview");
const specificGmwResolve = ordinaryBro.values.get("document.resolveSourceIdentity");
const specificGmwFocus = ordinaryBro.values.get("document.focusPreviewIdentity");
assert.notStrictEqual(specificGmwFocus, originalGmwFocus);
ordinaryBro.activate();
assert.strictEqual(ordinaryBro.values.get("document.resolveSourceIdentity"), specificGmwResolve,
	"BRO reactivation preserves the resolver installed by the renderer");
assert.strictEqual(ordinaryBro.values.get("document.focusPreviewIdentity"), specificGmwFocus);
assert.strictEqual(specificGmwResolve({ ...context, root: ordinaryBro.root }).key, "bro-xml/well:0/tube:1/filter:0");

ordinaryBro.values.set("parser-document-result", { type: "bro-cpt/1.1" });
ordinaryBro.activate();
assert.notStrictEqual(ordinaryBro.values.get("document.resolveSourceIdentity"), specificGmwResolve,
	"changing document type restores the generic resolver until the next renderer is installed");
assert.strictEqual(ordinaryBro.values.get("document.focusPreviewIdentity"), originalGmwFocus);
ordinaryBro.values.set("document.sourceIdentity.followEditor", false);
assert.strictEqual(ordinaryBro.activate(), false, "reactivation preserves an explicit off state");
assert.strictEqual(broActivation("bro/validatieresultaat/1.0").activate(), false,
	"the validation result has no linked preview selection");
assert.match(documentSource, /\["#toggle-document-follow-source", \{ content: locale\("-follow-source-identity"\) \}\]/,
	"the BRO action supplies the plain localized text to the options button");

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
