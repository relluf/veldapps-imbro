"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const facetPath = path.resolve(__dirname, "../src/vcl-comps/Tabs$");
const read = name => fs.readFileSync(path.join(facetPath, "Document.bro" + name + ".js"), "utf8");
function functionSource(source, name) {
	const start = source.indexOf("function " + name + "(");
	assert(start >= 0, name);
	const next = source.indexOf("\nfunction ", start + 1);
	return source.slice(start, next < 0 ? source.indexOf("\n[[", start) : next);
}
function component(owner, isDocument) {
	const values = {};
	const controls = {};
	return {
		owner, isDocument, controls,
		up(selector) {
			let candidate = this.owner;
			while(candidate) {
				if(selector === ":root" || candidate.isDocument) return candidate;
				candidate = candidate.owner;
			}
			return null;
		},
		vars(key, value) {
			key = Array.isArray(key) ? key[0] : key;
			if(arguments.length === 2) values[key] = value;
			return values[key];
		},
		qs(selector) { return controls[selector] || null; },
		setTimeout(key, fn) { this.pending = fn; },
		app() { return {print(label, error) { throw error; }}; }
	};
}

// Test the actual callbacks and their ownership contract. Domain model math is
// tested separately; this double makes every model/DOM write observable.
async function main() {
	for(const nested of [false, true]) {
		for(const [facet, name, type] of [
			["gmw", "Gmw", "bro-gmw/1.1"], ["bhr", "Bhr", "bro-bhr/1.1"],
			["bhrgt", "BhrGt", "bro-bhr-gt/2.1"], ["cpt", "Cpt", "bro-cpt/1.1"],
			["gmn", "Gmn", "bro-gmn/1.0"], ["gld", "Gld", "bro-gld/1.0"]
		]) {
			const parent = component(null, nested);
			parent.vars("parser-document-result", {type, xml: {marker: "parent"}});
			const root = component(parent, true);
			const child = component(root, false);
			const preview = component(root, false);
			const chartNode = {};
			const node = {innerHTML: "old", querySelector: () => chartNode};
			preview.getNode = () => node;
			root.controls["#preview"] = preview;
			const observed = [];
			const domain = {
				model(result) {
					observed.push(result);
					return {marker: result.xml.marker, view: {General: [result.xml]}, header: {}, measurements: []};
				},
				render(model) { return "rendered:" + model.marker; }
			};
			const projected = {General: [{marker: "new"}]};
			const applyBroView = new Function("broViewFor", functionSource(read(""), "applyBroView") + "\nreturn applyBroView;")(
				result => { assert.strictEqual(result, root.vars("parser-document-result")); return projected; }
			);
			root.vars("document.bro.applyView", applyBroView);
			let reflected;
			root.vars("document.setDataView", value => {
				root.data = value;
				return new Promise(resolve => { reflected = resolve; });
			});
			const source = read("." + facet);
			const renderName = "render" + name + "Preview";
			const refreshName = ["bhr", "bhrgt", "gld"].includes(facet) ? "refresh" + name + "Preview" : renderName;
			const scheduleName = "schedule" + name + "Preview" + (facet === "gld" ? "Render" : "");
			const names = ["rootFor", "is" + name + "Result", renderName, scheduleName];
			if(source.includes("function apply" + name + "View(")) names.push("apply" + name + "View");
			if(refreshName !== renderName) names.push(refreshName);
			if(facet === "bhrgt") names.push("bhrGtSourceState", "bhrGtSourceIndex", "installBhrGtSourceIdentity",
				"resolveBhrGtSourceIdentity", "focusBhrGtPreviewIdentity", "invalidateBhrGtSourceIdentity");
			if(facet === "gld") names.push("measurementDate", "chartRows");
			const api = new Function(name, "BroPreview", "syncGmwActions", "GLD_CHART_COLOR",
				names.map(n => functionSource(source, n)).join("\n") +
				"\nreturn {refresh:" + refreshName + ", schedule:" + scheduleName + ", rootFor};"
			)(domain, {createRegistry: () => ({items: {}}), instanceAttrs: () => "", trackSource() {},
				attachProfileZoom() {}, detachProfileZoom() {}}, () => {}, "blue");
			assert.strictEqual(api.rootFor(child), root);
			assert.strictEqual(root.up("Tabs<Document>:root"), nested ? parent : null);
			const parsed = {type, xml: {marker: "new"}};
			root.vars("parser-document-result", parsed);
			let completed = false;
			const ready = api.refresh(root).then(() => { completed = true; });
			await Promise.resolve();
			assert(!completed, facet + " must await Data reflection");
			assert(root.data, facet + " must write Data without a tab change");
			assert(observed.length > 0 && observed.every(result => result === parsed), facet + " must model the current document");
			assert.notStrictEqual(node.innerHTML, "old", facet + " must replace the preview DOM");
			reflected(); await ready;
			assert.strictEqual(parent.vars("parser-document-result").xml.marker, "parent");
			api.schedule(root, 0);
			assert(root.pending, facet + " must schedule on the document, not its owner");
			const scheduled = root.pending();
			reflected(); await scheduled;
		}
	}
	console.log("BRO refresh ownership: 6 facets, standalone and nested, Data and preview passed");
}
main().catch(error => { console.error(error); process.exitCode = 1; });
