"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const parserRoot = path.resolve(__dirname, "../../veldapps-bxv-parser");
const { createHarness } = require(path.join(parserRoot, "test/ParserHarness"));
const { assertDocumentContract, assertInstallIdempotent } = require(path.join(parserRoot, "test/Contract"));
const Papa = require(path.join(parserRoot, "node_modules/papaparse"));
const harness = createHarness();
const src = file => path.resolve(__dirname, "../src", file);
const Full = harness.loadAmd(src("GldFullCsv.js"), { papaparse: Papa });
const Series = harness.loadAmd(src("GldSeriesCsv.js"), { papaparse: Papa, "./GldFullCsv": Full });
const FullProfile = harness.loadAmd(src("profiles/gld-full-csv.js"), { "veldapps-imbro/GldFullCsv": Full });
const SeriesProfile = harness.loadAmd(src("profiles/gld-series-csv.js"), { "../GldSeriesCsv": Series });
const integration = harness.loadAmd(src("bxv.js"), {
	"bxv/Profiles": harness.Profiles,
	"./profiles/xml": [],
	"./profiles/gld-full-csv": FullProfile,
	"./profiles/gld-series-csv": SeriesProfile
});
const sample = [Series.HEADERS.join(","),
	"2017-01-24T16:04:00+01:00,20.697,,,,,,,",
	"2017-01-24T17:04:00+01:00,,,20.698,beoordeeld,,,,",
	"2017-01-24T18:04:00+01:00,,,,,0,controle,,",
	"2017-01-24T19:04:00+01:00,,,,,,,20.7,onbekend"
].join("\n");
const fullSample = [Full.GLD_FULL_HEADER,
	'"GLD000000009759","houder","","IMBRO","2017-01-24","2017-01-25"', "",
	'"put BRO-ID","put buisnummer"', '"GMW000000000001","1"', "",
	'"observatie ID","start observatieperiode","eind observatieperiode"',
	'"obs1","2017-01-24","2017-01-25"', "",
	'"tijdstip meting","waterstand","status kwaliteitscontrole"',
	'"2017-01-24T16:04:00+01:00","20.697","goedgekeurd"'
].join("\n");

const workspace = path.resolve(__dirname, "../../..");
const vclRoot = path.join(workspace, "cavalion.org/cavalion-vcl/src");
const componentSource = fs.readFileSync(path.join(vclRoot, "Component.js"), "utf8");
const keysStart = componentSource.indexOf("getKeysByUri: function (uri)");
const keysEnd = componentSource.indexOf("load: function", keysStart);
const Component = vm.runInNewContext("({" + componentSource.slice(keysStart, keysEnd) + "})");
const factorySource = fs.readFileSync(path.join(vclRoot, "Factory.js"), "utf8");
const resolveStart = factorySource.lastIndexOf("resolveUri: function(uri)");
const resolveEnd = factorySource.indexOf("makeUri: function", resolveStart);
const resolveContext = { Component, Factory: { PREFIX_APP: "vcl-comps/", POSTFIX_SPECIALIZED: "$/" } };
vm.createContext(resolveContext);
vm.runInContext('String.format = (text, ...args) => { let index = 0; return text.replace(/%s/g, () => args[index++]); };', resolveContext);
const resolver = vm.runInContext("({" + factorySource.slice(resolveStart, resolveEnd) + "})", resolveContext);
const jsSource = fs.readFileSync(path.join(workspace, "cavalion.org/cavalion-js/src/js/_js.js"), "utf8");
const normalizeStart = jsSource.indexOf("normalize: function(base, uri, first)");
const normalizeEnd = jsSource.indexOf("up: function", normalizeStart);
const normalizer = vm.runInNewContext("({" + jsSource.slice(normalizeStart, normalizeEnd) + "})");
let minify;
vm.runInNewContext(fs.readFileSync(path.join(workspace, "cavalion.org/cavalion-js/src/js/minify.js"), "utf8"), {
	define(factory) { minify = factory(); }
});
for(const [variant, uri] of [["full", Full.FACET_URI], ["series", Series.FACET_URI]]) {
	const id = resolver.resolveUri(uri) + ".js";
	assert.strictEqual(id, "vcl-comps/veldapps-imbro/Tabs$/Document.bro-gld/" + variant + ".js");
	const file = src(id.replace("vcl-comps/veldapps-imbro/", "vcl-comps/"));
	assert(fs.existsSync(file), "de echte VCL-resolver moet een bestaande nested facetbron aanwijzen");
	assert.doesNotThrow(() => new vm.Script(minify(fs.readFileSync(file, "utf8"))));
}

function readFacet(file, dependencies) {
	return vm.runInNewContext(fs.readFileSync(src(file), "utf8"), {
		Function: Function,
		require: name => dependencies[name],
		AmCharts: { makeChart(node, config) { readFacet.chart = config; return { clear() {} }; } },
		setTimeout: callback => callback()
	}, { filename: file });
}
function renderFacet(parsed, expectedFacet, expectedFields) {
	const theme = { seriesStyle: () => ({}) };
	const full = readFacet("vcl-comps/Tabs$/Document.bro-gld/full.js", {
		"veldapps-imbro/GldFullCsv": Full,
		"cavalion-blocks/TimelineOf<>/filtermeting/prototype": theme
	});
	assert.strictEqual(normalizer.normalize(Full.FACET_URI, full[0][0]),
		"Tabs<Document.csv>", "de CSV-basis is generiek, ook bij een geneste facet-URI");
	const config = Object.assign({}, full[1].vars.document, {
		gldFull: Object.assign({}, full[1].vars.document.gldFull)
	});
	if(expectedFacet === "bro-gld/series") {
		const series = readFacet("vcl-comps/Tabs$/Document.bro-gld/series.js", {
			"veldapps-imbro/GldSeriesCsv": Series
		});
		assert.strictEqual(series[0][0], Full.FACET_URI);
		Object.assign(config, series[1].vars.document, {
			gldFull: Object.assign(config.gldFull, series[1].vars.document.gldFull)
		});
	}
	const values = { document: config, "parser-document-result": parsed };
	const node = { innerHTML: "", querySelector() { return this; } };
	const root = {
		vars(key, value) {
			const keys = (Array.isArray(key) ? key[0] : key).split(".");
			const last = keys.pop();
			const obj = keys.reduce((obj, key) => obj[key] || (obj[key] = {}), values);
			if(arguments.length > 1) obj[last] = value;
			return obj[last];
		},
		up() { return root; },
		qs() { return root; },
		getNode() { return node; },
		show() {},
		setTimeout(name, callback) { callback(); }
	};
	config["activate-facet"](root);
	assert.strictEqual(root.vars("document.facet"), expectedFacet);
	assert.strictEqual(root.vars("document.getSpecificFacet"), null);
	assert.strictEqual(root.vars("document.applySpecificFacet"), null);
	const chart = readFacet.chart;
	assert.deepStrictEqual(Array.from(chart.graphs, graph => graph.valueField), expectedFields);
	assert.strictEqual(new Set(chart.graphs.map(graph => graph.lineColor)).size, expectedFields.length);
	assert.strictEqual(chart.valueAxes[0].title, "Grondwaterstand (m)");
	assert.strictEqual(chart.chartScrollbar.graph, chart.graphs[0].id);
	if(expectedFacet === "bro-gld/series") {
		assert(chart.graphs.every(graph => graph.bullet), "ook losse controlewaarden moeten een zichtbaar datapunt krijgen");
	}
}

async function main() {
	assertInstallIdempotent(integration, harness.Profiles, ["csv"]);
	for(const text of [sample, "\ufeff" + sample.replace(/\n/g, "\r\n")]) {
		const parsed = await harness.Parser.run({ resource: { name: "GLD000000009759_series.csv", text } });
		assertDocumentContract(parsed, {
			format: "bxv/formats/csv", profile: Series.PROFILE, type: "bro-gld/series",
			facetUri: Series.FACET_URI, capabilities: ["csv", "bro", "gld", "timeSeries"], rows: 4
		});
		assert.strictEqual(parsed.rows[0].beoordeeld, null);
		assert.strictEqual(parsed.rows[2].controle, 0);
		const model = Series.previewModel(JSON.parse(JSON.stringify(parsed)));
		assert.strictEqual(model.points.length, 4);
		assert.strictEqual(model.points[1].beoordeeldRemark, "beoordeeld");
		renderFacet(parsed, "bro-gld/series", ["voorlopig", "beoordeeld", "controle", "onbekend"]);
	}
	const full = await harness.Parser.run({ resource: { name: "GLD000000009759_full.csv", text: fullSample } });
	assertDocumentContract(full, { format: "bxv/formats/csv", profile: Full.PROFILE,
		type: "bro-gld/full", facetUri: Full.FACET_URI, rootKeys: ["Registratie", "Put", "Observaties", "Metingen"] });
	renderFacet(full, "bro-gld/full", ["value"]);
	for(const text of ["naam,waarde\nA,2", "naam,waarde\n" + sample, "Tijdstip,Waarde [m]\n2017-01-24,2"]) {
		const generic = await harness.Parser.run({ resource: { name: "GLD000000009759_series.csv", text } });
		assert.strictEqual(generic.type, "csv", "bestandsnaam alleen mag geen BRO-facet kiezen");
		assert.notStrictEqual(generic.facetUri, Series.FACET_URI);
	}
	await assert.rejects(() => harness.Parser.run({ resource: {
		name: "invalid.csv", text: Series.HEADERS.join(",") + "\ngeen-datum,3,,,,,,,"
	} }), /regel 2/);
	await assert.rejects(() => harness.Parser.run({ resource: {
		name: "invalid.csv", text: Series.HEADERS.join(",") + "\n2017-01-24,onzin,,,,,,,"
	} }), /regel 2/);
	if(process.env.GLD_CSV_EXAMPLES) {
		for(const variant of ["full", "series"]) {
			const name = "GLD000000009759_" + variant + ".csv";
			const parsed = await harness.Parser.run({ resource: { name,
				text: fs.readFileSync(path.join(process.env.GLD_CSV_EXAMPLES, name), "utf8") } });
			assert.strictEqual(parsed.type, "bro-gld/" + variant);
			assert(parsed.rows.length > 1000);
			console.log(name + ": " + parsed.rows.length + " metingen, " + parsed.facetUri);
		}
	}
	console.log("BRO GLD CSV profiles and shared chart checks: OK");
}
main().catch(error => { console.error(error); process.exitCode = 1; });
