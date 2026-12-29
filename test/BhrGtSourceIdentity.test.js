"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const root = path.resolve(__dirname, "..");
function amd(name) {
	let value;
	vm.runInNewContext(fs.readFileSync(path.join(root, "src", name), "utf8"), {
		define(factory) { value = factory(dependency => amd(dependency + ".js")); }
	});
	return value;
}
const BhrGt = amd("BhrGt.js");
const BroPreview = amd("BroPreview.js");
const layer = (from, to) => ({upperBoundary: {"#text": from, "@_uom": "m"},
	lowerBoundary: {"#text": to, "@_uom": "m"}, soil: {geotechnicalSoilName: "klei"}});
const interval = (from, to) => ({beginDepth: from, endDepth: to, backfillMaterial: "geen"});
const xml = {registrationRequest: {BHR_GT_CompleteReport_V1: {
	"@_gml:id": "_aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
	boreholeSampleDescription: {descriptiveBoreholeLog: [
		{layer: [layer("2.00", "3.00"), layer("0.0", "0.60")]},
		{layer: [layer("0.00", "0.600"), layer("2", "3")]}
	]},
	boring: {boredInterval: interval("0", "3"),
		completedInterval: [interval("0.0", "0.60"), interval("0.00", "0.600")]}
}}};
function xmlText(name, value) {
	if(Array.isArray(value)) return value.map(item => xmlText(name, item)).join("\n");
	if(typeof value !== "object") return "<p:" + name + ">" + value + "</p:" + name + ">";
	const attrs = Object.keys(value).filter(key => key.startsWith("@_")).map(key =>
		" " + key.slice(2) + "='" + value[key] + "'").join("");
	const children = Object.keys(value).filter(key => !key.startsWith("@_")).map(key =>
		key === "#text" ? value[key] : xmlText(key, value[key])).join("\n");
	return "<p:" + name + attrs + ">" + children + "</p:" + name + ">";
}
const text = xmlText("registrationRequest", xml.registrationRequest)
	.replace("<p:registrationRequest>", "<?xml version='1.0'?>\n<p:registrationRequest xmlns:p='urn:bro:test'>")
	.replace("<p:upperBoundary uom='m'>2.00", "<!-- <fake/> -->\n<p:upperBoundary\n uom='m' note='a > b'><![CDATA[2.00]]>");
function cursorAt(source, offset) {
	const before = source.slice(0, offset).split("\n");
	return {row: before.length - 1, column: before[before.length - 1].length};
}
const index = BhrGt.sourceIndex(text);
assert(index.valid);
const model = BhrGt.model({type: "bro-bhr-gt/2.1", xml});
assert.strictEqual(index.records.length, 7);
assert.strictEqual(model.items.length, 7);
const modelKeys = model.items.map(item => item.sourceIdentity.key);
assert.strictEqual(new Set(modelKeys).size, 7);
assert.deepStrictEqual(Array.from(index.records, record => record.identity.key).sort(), Array.from(modelKeys).sort());
assert.strictEqual(model.tracks[0].items[0].sourceIdentity.key, "bhrgt:log-0:layer:0:0.6:0",
	"render sorting must not determine identities");
assert(modelKeys.includes("bhrgt:log-1:layer:0:0.6:0"));
assert(modelKeys.includes("bhrgt:boring-0:completedInterval:0:0.6:1"));
const cursor = cursorAt(text, text.indexOf("geotechnicalSoilName") + 8);
assert.strictEqual(index.at(cursor).identity.key, "bhrgt:log-0:layer:2:3:0");
assert.strictEqual(index.locationAt(cursor), "layer[2-3]/soil/geotechnicalSoilName");
assert.strictEqual(index.locationAt(cursorAt(text, text.indexOf("backfillMaterial"))),
	"boredInterval[0-3]/backfillMaterial");
assert.strictEqual(index.locationAt(cursorAt(text, text.indexOf("boreholeSampleDescription"))),
	"registrationRequest/BHR_GT_CompleteReport_V1/boreholeSampleDescription");
assert.strictEqual(index.locationAt({row: 0, column: 3}), "");
const closing = text.indexOf("</p:layer>") + 4;
assert.strictEqual(index.at(cursorAt(text, closing)).identity.key, index.records[0].identity.key);
assert.strictEqual(index.at(cursorAt(text, text.indexOf("boreholeSampleDescription") + 5)), null);
assert.strictEqual(BhrGt.sourceIndex(text.replace("p:", "other:")).valid, false);
assert.strictEqual(BhrGt.sourceIndex(text.replace(/p:/g, "other:")).at(cursor).identity.key, index.at(cursor).identity.key);
const compact = text.replace(/>\s+</g, "><");
assert.deepStrictEqual(Array.from(BhrGt.sourceIndex(compact).records, item => item.identity.key),
	Array.from(index.records, item => item.identity.key));
assert.strictEqual(BhrGt.sourceIndex(text.slice(0, -10)).valid, false);
assert.strictEqual(BhrGt.sourceIndex("<!DOCTYPE x [<!ENTITY v '1'>]>" + text).valid, false);
const changed = text.replace("<![CDATA[2.00]]>", "2.50");
assert.strictEqual(BhrGt.sourceIndex(changed).records[0].identity.key, "bhrgt:log-0:layer:2.5:3:0");
const registry = BroPreview.createRegistry();
const rendered = BhrGt.render(model, {instanceAttrs: (...args) => BroPreview.instanceAttrs(registry, ...args)});
const groups = rendered.match(/<g\b[^>]*data-bhrgt-key='[^']+'[^>]*>/g);
assert.strictEqual(groups.length, 7);
for(const group of groups) {
	assert.strictEqual((group.match(/ data-source-id=/g) || []).length, 1);
	const key = group.match(/data-bhrgt-key='([^']+)'/)[1];
	assert(group.includes("data-source-id='" + key + "'"));
	assert(group.includes("data-source-focus-target='bro-instance'"));
}
const idLayer = xml.registrationRequest.BHR_GT_CompleteReport_V1.boreholeSampleDescription.descriptiveBoreholeLog[0].layer[0];
idLayer["@_gml:id"] = "_bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
const withId = BhrGt.render(BhrGt.model({xml}), {instanceAttrs: (...args) => BroPreview.instanceAttrs(registry, ...args)});
assert(withId.includes("data-source-id='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb bhrgt:log-0:layer:2:3:0'"));
assert(BhrGt.svg(model).includes("data-source-id='bhrgt:log-0:layer:0:0.6:0'"), "standalone SVGs also expose identities");
assert.strictEqual(Object.keys(idLayer).filter(key => key.includes("sourceIdentity")).length, 0,
	"parsed XML must not acquire derived enumerable properties");
console.log("BHR-GT source identities: ranges, logs, duplicates, sorting, XML syntax and DOM bookmarks passed");
