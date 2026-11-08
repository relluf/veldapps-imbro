"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

function asArray(value) {
	return value === undefined || value === null ? [] :
		(Array.isArray(value) ? value : [value]);
}
const Xml = {
	attr(obj, name) {
		if(!obj || typeof obj !== "object") return "";
		const keys = ["@_" + name, "@" + name, name];
		for(let index = 0; index < keys.length; ++index) {
			if(obj[keys[index]] !== undefined && obj[keys[index]] !== null) {
				return obj[keys[index]];
			}
		}
		return "";
	},
	childValues(obj, names) {
		names = asArray(names);
		if(!obj || typeof obj !== "object") return [];
		return Object.keys(obj).filter(key => !this.isAttributeKey(key) &&
			names.indexOf(this.localName(key)) !== -1)
			.reduce((values, key) => values.concat(asArray(obj[key])), []);
	},
	firstChild(obj, names) {
		return this.childValues(obj, names)[0];
	},
	isAttributeKey(key) {
		return (/^@_?/).test(key);
	},
	localName(key) {
		return String(key || "").replace(/^@_?/, "").split(":").pop();
	},
	textOf(value) {
		if(value === undefined || value === null) return "";
		if(typeof value !== "object") return String(value);
		return value["#text"] || "";
	}
};

function loadAmd(file, dependencies) {
	let exported;
	vm.runInNewContext(fs.readFileSync(file, "utf8"), {
		Array: Array,
		Object: Object,
		String: String,
		console: console,
		define(names, factory) {
			exported = factory.apply(null, names.map(name => dependencies[name]));
		}
	}, { filename: file });
	return exported;
}
function isoHour(index) {
	return new Date(Date.UTC(2026, 0, 1, index)).toISOString();
}
function measurement(observationIndex, measurementIndex) {
	return {
		"waterml:MeasurementTVP": {
			"waterml:time": isoHour(observationIndex * 24 + measurementIndex),
			"waterml:value": {
				"@_uom": "m",
				"#text": String(20 + observationIndex / 1000 + measurementIndex / 10000)
			}
		}
	};
}
function observation(index) {
	const count = index === 0 ? 24 : 1;
	const start = isoHour(index);
	const end = isoHour(index + 1);
	return {
		"om:OM_Observation": {
			"@_gml:id": "obs-" + String(index + 1).padStart(4, "0"),
			"om:phenomenonTime": {
				"gml:TimePeriod": {
					"gml:beginPosition": start,
					"gml:endPosition": end
				}
			},
			"om:resultTime": {
				"gml:TimeInstant": { "gml:timePosition": end }
			},
			"om:metadata": {
				"waterml:ObservationMetadata": {
					"waterml:status": "definitief",
					"swe:NamedValue": {
						"swe:name": "urn:bro:gld:observationType",
						"swe:value": "reguliereMeting"
					}
				}
			},
			"om:procedure": { "@_xlink:href": "#process-" + (index + 1) },
			"om:result": {
				"waterml:MeasurementTimeseries": {
					"waterml:point": Array.from({ length: count }, (_, measurementIndex) =>
						measurement(index, measurementIndex))
				}
			}
		}
	};
}

const root = path.resolve(__dirname, "..");
const Gld = loadAmd(path.join(root, "src/Gld.js"), {
	"bxv/Collectors": {
		"bro->sourceDocument": xml => xml.sourceDocument
	},
	"veldapps-xml/index": Xml
});
const facetSource = fs.readFileSync(path.join(root,
	"src/vcl-comps/Tabs$/Document.bro.gld.js"), "utf8");
const observations = Array.from({ length: 427 }, (_, index) => observation(index));
const parsed = {
	type: "bro-gld/1.0",
	version: "1.0",
	xml: {
		sourceDocument: {
			"dsgld:GLD_O": { "dsgld:observation": observations }
		}
	}
};
const model = Gld.model(parsed);

assert.strictEqual(model.observations.length, 427,
	"alle OM_Observation-elementen moeten in het model komen");
assert.strictEqual(model.view.Observaties.length, 427,
	"de Data-tab moet een afzonderlijke Observaties-collectie tonen");
assert.strictEqual(model.view.Observaties[0]["Observatie-ID"], "obs-0001");
assert.strictEqual(model.view.Observaties[0].Begindatum, isoHour(0));
assert.strictEqual(model.view.Observaties[0].Einddatum, isoHour(1));
assert.strictEqual(model.view.Observaties[426]["Observatie-ID"], "obs-0427");
assert.strictEqual(model.measurements.length, 450,
	"meetwaarden uit alle observaties moeten worden samengevoegd, niet alleen de eerste 24");
assert.strictEqual(model.view.Grondwaterstanden.length, 450);
assert.strictEqual(model.view.Grondwaterstanden[23].Observatievolgnummer, 24);
assert.strictEqual(model.view.Grondwaterstanden[24].Observatievolgnummer, 1);
assert.strictEqual(model.view.Grondwaterstanden[24]["Observatie-ID"], "obs-0002",
	"iedere grondwaterstand moet zichtbaar aan zijn observatie gekoppeld blijven");
assert.strictEqual(model.view.Grondwaterstanden[449]["Observatie-ID"], "obs-0427");
assert.strictEqual(model.header.Observaties, 427);
assert.strictEqual(model.header.Meetwaarden, 450);
assert.match(facetSource, /use veldapps-imbro\/Gld/);
assert.match(facetSource, /Gld\.model\(result\)/);
assert.match(facetSource,
	/function refreshGldPreview[\s\S]*applyGldView\(root, result\)[\s\S]*renderGldPreview\(root\)[\s\S]*document\.refreshOwnsData[\s\S]*document\.refreshPreview", refreshGldPreview/,
	"GLD moet Data en Weergave opnieuw uit het actuele parserresultaat projecteren");
assert.match(facetSource, /observationId:\s*row\["Observatie-ID"\]/,
	"de grafiekdata moet het observatie-ID behouden");
assert.match(facetSource, /Observatie: \[\[observationId\]\]/,
	"de grafiekballon moet het observatie-ID tonen");

console.log("GLD observation and measurement model checks: OK");
