"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const packages = path.resolve(__dirname, "../..");
const { loadAmd, defaultJs } = require(path.join(packages, "veldapps-bxv-parser/test/amd"));
const js = defaultJs();
Array.as = value => value == null ? [] : Array.isArray(value) ? value : [value];
String.format = js.sf;
const Xml = loadAmd(path.join(packages, "veldapps-xml/src/index.js"), {
	"./fast-xml-parser/parser": require(path.join(packages, "veldapps-xml/src/fast-xml-parser/parser")),
	"./comment-parser": {}, "js/nameOf": { methods: [] }
});
const Geometry = loadAmd(path.join(packages, "veldapps-imsikb/src/ol/geometry.js"), {
	ol: {}, proj4: () => {}, "veldapps-ol/proj/RD": {}
});
const DocumentModel = loadAmd(path.join(packages, "veldapps-imsikb/src/DocumentModel.js"), { "./ol/geometry": Geometry });
const Profiles = loadAmd(path.join(packages, "veldapps-imsikb/src/profiles.js"), {
	"./ol/geometry": Geometry, "./ol/layers/common": {}, "./guess": () => {}
});
const namespaces = loadAmd(path.join(packages, "veldapps-bxv-parser/src/xml/Namespaces.js"));
const parseXml = text => Xml.parse(text, { namespaces, decodeHTMLchar: true, comments: false, defaultNSPrefix: false });
const sadSource = fs.readFileSync(path.resolve(__dirname, "../src/vcl-comps/Tabs$/Document.bro.sad.js"), "utf8");
const sikbSource = fs.readFileSync(path.join(packages, "veldapps-imsikb/src/vcl-comps/Tabs$/Document.sikb.js"), "utf8");
// Optional cross-package check with the host's real Data setter, not a UI stub.
const shellSource = process.env.DOCUMENT_SHELL_SOURCE && fs.readFileSync(process.env.DOCUMENT_SHELL_SOURCE, "utf8");
const sad = new Function("require", "js", "console",
	sadSource.slice(0, sadSource.indexOf("function validateBroSadXml(")) +
	"\nreturn {normalizeBroSadResult, activateBroSadFacet, activateParsedBroSadFacet, refreshBroSadPreview, renderBroSadPreview, embeddedSikbRootOf, sikbVersionOf};"
)(id => id === "veldapps-xml/index" ? Xml : {}, js, { info() {}, warn: console.warn });

function functionSource(source, name) {
	const start = source.indexOf("function " + name + "(");
	assert.ok(start >= 0, name);
	const end = source.indexOf("\nfunction ", start + 1);
	return source.slice(start, end < 0 ? source.length : end);
}

// Execute the actual deferred-render/cancellation functions, not source-pattern assertions.
const queue = [];
let renderCount = 0;
const sikb = new Function("scheduleSikbPreviewWork", "sikbPreviewContentNodeOf",
	"renderSikbPreviewPending", "renderSikbPreview", "renderSikbValidationPreview", "console",
	["cancelSikbPreview", "renderSikbPreviewOnce", "refreshSikbPreview"].map(name => functionSource(sikbSource, name)).join("\n") +
	"\nreturn {cancelSikbPreview, renderSikbPreviewOnce, refreshSikbPreview};"
)((component, key, callback) => queue.push(callback), () => null, () => {}, (component, result) => {
	renderCount++;
	const names = DocumentModel.from(result).collectType("boreholes").map(value => value["imsikb0101:name"]);
	// Model/renderer boundary: leave completion pending until the simulated DOM write.
	return new Promise(resolve => queue.push(() => {
		component.ud("#sikb_preview_html").setContent("SIKB: " + names.join(", "));
		resolve(names.length);
	}));
}, () => 0, console);

const collection = `<imsikb0101:FeatureCollectionIMSIKB0101 xmlns:imsikb0101="http://www.sikb.nl/imsikb0101" xmlns:gml="http://www.opengis.net/gml/3.2">
 <imsikb0101:metaData><imsikb0101:version>14.9.0</imsikb0101:version></imsikb0101:metaData>
 <imsikb0101:featureMember><imsikb0101:Borehole gml:id="b1"><imsikb0101:name>B1</imsikb0101:name></imsikb0101:Borehole></imsikb0101:featureMember>
 <imsikb0101:featureMember><imsikb0101:Borehole gml:id="b2"><imsikb0101:name>B2</imsikb0101:name></imsikb0101:Borehole></imsikb0101:featureMember>
</imsikb0101:FeatureCollectionIMSIKB0101>`;
const embedded = `<issad:registrationRequest xmlns:issad="http://www.broservices.nl/xsd/issad/1.1"><sourceDocument><SAD_CompleteReport><featureCollection>${collection}</featureCollection></SAD_CompleteReport></sourceDocument></issad:registrationRequest>`;
const native = `<dispatchDataResponse xmlns="http://www.broservices.nl/xsd/dssad-internal/1.1"><dispatchDocument><SAD_O><broId>SAD000000000001</broId><name>Rapport &lt;test&gt;</name></SAD_O></dispatchDocument></dispatchDataResponse>`;
const parsed = text => ({type: "bro-sad/1.1", version: "1.1", xml: parseXml(text)});

function component() {
	const values = {};
	return { content: "", vars(key, value) {
		if(Array.isArray(key)) return values[key[0]];
		if(arguments.length === 2) values[key] = value;
		return values[key];
	}, setContent(value) { this.content = value; }, hide() {}, setVisible() {}, setEnabled() {}, update() {}, render() {} };
}
function rootFor(text) {
	const root = component();
	const controls = { "#preview": component(), "#sikb_preview_html": component() };
	// A raw parent DOM write must fail: VCL owns these child controls.
	controls["#preview"].getNode = () => { throw new Error("Do not replace the preview parent DOM"); };
	const parent = component();
	// Real up() excludes self, even when this document has another document owner.
	root.up = () => parent;
	root.qs = root.ud = root.down = selector => controls[selector] || null;
	root.qsa = selector => controls[selector] ? [controls[selector]] : [];
	controls["#activate-document-facet"] = component();
	Object.values(controls).forEach(control => {
		control.up = () => root;
		control.ud = root.ud;
	});
	root.vars("parser-document-result", parsed(text));
	root.vars("document.sikb.renderPreview", sikb.renderSikbPreviewOnce);
	root.vars("document.sikb.refreshPreview", sikb.refreshSikbPreview);
	root.vars("document.sikb.cancelPreview", sikb.cancelSikbPreview);
	root.vars("document.sikb.activateUi", (action, opts) => assert.strictEqual(opts.facet, false));
	root.vars("document.validation.sync", () => {});
	root.vars("document.setDataView", view => { root.data = view; return Promise.resolve(); });
	if(shellSource) {
		controls["#tab-data"] = {show() {}};
		const begin = shellSource.indexOf("const setDataView = (value, opts) => {");
		const end = shellSource.indexOf('this.vars("document.setDataView", setDataView);', begin);
		const alphaview = {qs: () => ({execute: args => { root.data = args[0]; return Promise.resolve(); }})};
		const setDataView = new Function("parsedResult", "alphaview", "prepareAlphaviewValue", "syncSelectedSection",
			"let dataSectionAvailable = false;" + shellSource.slice(begin, end) + "return setDataView;"
		).call(root, root.vars("parser-document-result"), alphaview, (_, value) => ({value}), () => {});
		root.vars("document.setDataView", setDataView);
	}
	// A poisoned inherited callback must never be captured as the SIKB renderer.
	root.vars("document.refreshPreview", () => { throw new Error("Inherited callback used"); });
	return root;
}
async function flush() {
	for(let i = 0; i < 20; i++) {
		while(queue.length) queue.shift()();
		await Promise.resolve();
	}
}

async function main() {
	for(const text of [embedded, collection]) {
		const root = rootFor(text);
		const result = sad.normalizeBroSadResult(root);
		assert.strictEqual(result.sikbVersion, "14.9.0");
		assert.strictEqual(DocumentModel.from(result).collectType("boreholes").length, 2);
		assert.strictEqual(result.xml, result.broSadEnvelope);
		assert.doesNotThrow(() => JSON.stringify(result));
	}
	const nested = parseXml(`<root><item><unrelated/></item><item>${collection}</item></root>`);
	assert.ok(sad.embeddedSikbRootOf(nested), "search all repeated elements, not just the first");
	assert.strictEqual(sad.sikbVersionOf({"s:metaData":{"s:version":"14.9.0"}}), "14.9.0");
	assert.strictEqual(sad.sikbVersionOf({"s:metaData":{"s:version":{"@_xlink:href":"https://example.test/14.8.0"}}}), "14.8.0");
	assert.ok(Number.isNaN(Profiles.sikbVersionOf({type: "bro-sad/1.1", version: "1.1", sikbXml: {}}, {})),
		"missing SIKB metadata must not use the outer BRO version as legacy SIKB");

	const root = rootFor(embedded);
	let finished = false;
	const initial = sad.activateBroSadFacet(root).then(() => { finished = true; });
	await Promise.resolve();
	assert.strictEqual(finished, false, "activation waits for the scheduled render");
	queue.shift()(); // renderer starts, DOM update still pending
	await Promise.resolve();
	assert.strictEqual(finished, false, "refresh waits for renderer completion, not just scheduling");
	await flush(); await initial;
	assert.strictEqual(root.ud("#sikb_preview_html").content, "SIKB: B1, B2");
	const count = renderCount;
	const repeat = sad.activateBroSadFacet(root);
	await flush(); await repeat;
	assert.ok(renderCount > count, "repeated activation still calls SIKB");
	assert.strictEqual(root.vars(["document.facet"]), "bro.sad");
	assert.strictEqual(root.vars(["document.sikb.refreshPreview"]), sikb.refreshSikbPreview);

	// The host's post-parse hook must not reactivate the standalone SIKB facet.
	const afterParse = root.vars(["document.activateParsed"])(root, parsed(embedded.replace(/B2/g, "B3")));
	await flush(); await afterParse;
	assert.strictEqual(root.vars(["document.facet"]), "bro.sad");
	assert.strictEqual(root.ud("#sikb_preview_html").content, "SIKB: B1, B3");

	root.vars("parser-document-result", parsed(embedded.replace(/B2/g, "B4")));
	const refresh = sad.refreshBroSadPreview(root);
	await flush(); await refresh;
	assert.strictEqual(root.ud("#sikb_preview_html").content, "SIKB: B1, B4");
	assert.strictEqual(root.data.Borehole[1]["imsikb0101:name"], "B4", "Data uses the same new model");

	// No cached embedded payload may survive its removal from the current XML.
	root.vars(["parser-document-result"]).xml = parseXml(native);
	const nativeRefresh = sad.refreshBroSadPreview(root);
	await flush(); await nativeRefresh;
	assert.strictEqual(root.vars(["parser-document-result"]).sikbXml, null);
	assert.match(root.ud("#sikb_preview_html").content, /SAD000000000001/);
	assert.match(root.ud("#sikb_preview_html").content, /Rapport &lt;test&gt;/);
	assert.match(root.ud("#sikb_preview_html").content, /geen ingesloten SIKB/);
	await root.vars(["document.previewOnSelect"])(root);
	assert.doesNotMatch(root.ud("#sikb_preview_html").content, /^SIKB:/);

	// Cancel queued SIKB work when the source becomes native SAD before it runs.
	root.vars("parser-document-result", parsed(embedded));
	const pending = sad.refreshBroSadPreview(root);
	root.vars("parser-document-result", parsed(native));
	const replaced = sad.refreshBroSadPreview(root);
	await flush(); await Promise.all([pending, replaced]);
	assert.match(root.ud("#sikb_preview_html").content, /geen ingesloten SIKB/);

	// Direct SIKB remains awaitable and coalesces repeated renders of the same result.
	root.vars("parser-document-result", sad.normalizeBroSadResult(rootFor(embedded)));
	const first = sikb.refreshSikbPreview(root.qs("#preview"));
	assert.strictEqual(sikb.renderSikbPreviewOnce(root.qs("#preview")), first);
	await flush(); assert.strictEqual(await first, 2);

	// The initial profile cards also complete asynchronously; an old frame must
	// not apply filters or append profiles after SAD replaced the preview.
	const frames = [];
	let filterWrites = 0;
	const scheduleFilters = new Function("window", "applySikbPreviewFilters", "scheduleSikbPreviewLoadMore",
		functionSource(sikbSource, "scheduleSikbPreviewApplyFilters") + "\nreturn scheduleSikbPreviewApplyFilters;"
	)({requestAnimationFrame: callback => frames.push(callback)}, () => filterWrites++, () => {});
	const preview = component();
	preview.vars("sikb.preview.render-state", {});
	const filtersReady = scheduleFilters(preview);
	assert.strictEqual(scheduleFilters(preview), filtersReady);
	while(frames.length) frames.shift()();
	assert.strictEqual(await filtersReady, true);
	assert.strictEqual(filterWrites, 1);
	const staleFrame = scheduleFilters(preview);
	preview.vars("sikb.preview.render-state", null);
	while(frames.length) frames.shift()();
	assert.strictEqual(await staleFrame, false);
	assert.strictEqual(filterWrites, 1);

	// Optional local real-world inputs stay outside the repository.
	for(const filename of process.argv.slice(2)) {
		const sample = rootFor(fs.readFileSync(filename, "utf8"));
		const ready = sad.activateBroSadFacet(sample);
		await flush(); await ready;
		const result = sample.vars(["parser-document-result"]);
		const count = DocumentModel.from(result).collectType("boreholes").length;
		const second = sad.activateBroSadFacet(sample);
		await flush(); await second;
		assert.strictEqual(sample.vars(["document.facet"]), "bro.sad");
		assert.strictEqual(DocumentModel.from(sample.vars(["parser-document-result"])).collectType("boreholes").length, count);
		console.log(path.basename(filename) + ": " + count + " boreholes; embedded SIKB=" + !!result.sikbXml);
	}

	assert.doesNotThrow(() => new Function(sadSource));
	assert.doesNotThrow(() => new Function(sikbSource));
	console.log("BRO-SAD real XML/model + activation/render lifecycle tests: OK");
}
main().catch(error => { console.error(error); process.exitCode = 1; });
