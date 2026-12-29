"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

function loadAmd(file) {
	let exported;
	vm.runInNewContext(fs.readFileSync(file, "utf8"), {
		Array: Array,
		Math: Math,
		Object: Object,
		String: String,
		console: console,
		define(factory) {
			exported = factory(name => loadAmd(path.resolve(path.dirname(file), name + ".js")));
		}
	}, { filename: file });
	return exported;
}

const root = path.resolve(__dirname, "..");
const BhrGt = loadAmd(path.join(root, "src/BhrGt.js"));
const broFacetSource = fs.readFileSync(path.join(root,
	"src/vcl-comps/Tabs$/Document.bro.js"), "utf8");
const bhrGtFacetSource = fs.readFileSync(path.join(root,
	"src/vcl-comps/Tabs$/Document.bro.bhrgt.js"), "utf8");
assert.match(bhrGtFacetSource, /function isBhrGtResult[\s\S]*if\(!isBhrGtResult\(result\)\) return null/,
	"een achtergebleven BHR-GT-renderer mag geen ander documenttype overschrijven");
const xml = {
	"isbhrgt:registrationRequest": {
		"isbhrgt:sourceDocument": {
			"isbhrgt:BHR_GT_CompleteReport_V1": {
				"isbhrgt:objectIdAccountableParty": "BHR-GT-TEST",
				"isbhrgt:boreholeSampleDescription": {
					"bhrgtcom:descriptiveBoreholeLog": {
						"bhrgtcom:describedMaterial": "grondGesteente",
						"bhrgtcom:descriptionQuality": "klasse2",
						"bhrgtcom:layer": [{
							"bhrgtcom:upperBoundary": { "#text": "0", "@_uom": "m" },
							"bhrgtcom:lowerBoundary": { "#text": "1.5", "@_uom": "m" },
							"bhrgtcom:specialMaterial": "puin"
						}, {
							"bhrgtcom:upperBoundary": "1.5",
							"bhrgtcom:lowerBoundary": "3.25",
							"bhrgtcom:soil": {
								"bhrgtcom:geotechnicalSoilName": "sterkGrindigZand",
								"bhrgtcom:colour": "lichtgeel"
							}
						}, {
							"bhrgtcom:upperBoundary": "3.25",
							"bhrgtcom:lowerBoundary": "4",
							"bhrgtcom:rock": { "bhrgtcom:rockType": "kalksteen" }
						}],
						"bhrgtcom:notDescribedInterval": {
							"bhrgtcom:beginDepth": "4",
							"bhrgtcom:endDepth": "4.4",
							"bhrgtcom:noDescriptionReason": "monsterOntbreekt"
						},
						"bhrgtcom:postSedimentaryDiscontinuity": {
							"bhrgtcom:beginDepth": "4.4",
							"bhrgtcom:endDepth": "4.5",
							"bhrgtcom:discontinuityType": "breuk"
						}
					}
				},
				"isbhrgt:boreholeSampleAnalysis": {
					"bhrgtcom:investigatedInterval": {
						"bhrgtcom:beginDepth": "1.5",
						"bhrgtcom:endDepth": "1.7",
						"bhrgtcom:analysisType": "basisparameter",
						"bhrgtcom:sampleQuality": "QM2"
					}
				},
				"isbhrgt:boring": {
					"bhrgtcom:finalDepthBoring": "5",
					"bhrgtcom:excavatedLayer": {
						"bhrgtcom:upperBoundary": "0",
						"bhrgtcom:lowerBoundary": "0.3",
						"bhrgtcom:excavatedMaterial": "ophoogmateriaal"
					},
					"bhrgtcom:boredInterval": {
						"bhrgtcom:beginDepth": "0.3",
						"bhrgtcom:endDepth": "5",
						"bhrgtcom:boringTechnique": "handDraaien",
						"bhrgtcom:boredDiameter": "100"
					},
					"bhrgtcom:sampledInterval": {
						"bhrgtcom:beginDepth": "0.5",
						"bhrgtcom:endDepth": "2",
						"bhrgtcom:samplingMethod": "steken"
					},
					"bhrgtcom:completedInterval": {
						"bhrgtcom:beginDepth": "0",
						"bhrgtcom:endDepth": "1",
						"bhrgtcom:backfillMaterial": "bentoniet"
					},
					"bhrgtcom:contaminatedInterval": {
						"bhrgtcom:beginDepth": "2.5",
						"bhrgtcom:endDepth": "2.8"
					}
				},
				"isbhrgt:fluidMudLayer": {
					"bhrgtcom:thickness": "0.2",
					"bhrgtcom:colour": "donkergrijs"
				}
			}
		}
	}
};

// CompleteReport may contain both soil and rock description procedures.
// Their codeSpace attributes keep them as objects in the XML parser output.
const procedures = ["ISO14688d1v2019c2020", "ISO14689d1v2018"];
for(const count of [1, 2]) {
	const procedureXml = JSON.parse(JSON.stringify(xml));
	procedureXml["isbhrgt:registrationRequest"]["isbhrgt:sourceDocument"]
		["isbhrgt:BHR_GT_CompleteReport_V1"]["isbhrgt:boreholeSampleDescription"]
		["bhrgtcom:descriptionProcedure"] = procedures.slice(0, count).map(value => ({
			"@_codeSpace": "urn:bro:bhrgt:DescriptionProcedure",
			"#text": value
		}));
	const procedureModel = BhrGt.model({ type: "bro-bhr-gt/2.1", xml: procedureXml });
	assert.strictEqual(procedureModel.metadata.find(item =>
		item.label === "Beschrijfprocedure").value, procedures.slice(0, count).join(", "),
		"alle beschrijfprocedures met attributen moeten in volgorde worden weergegeven");
	const procedureHtml = BhrGt.render(procedureModel);
	procedures.slice(0, count).forEach(value => assert.ok(procedureHtml.includes(value)));
}

const model = BhrGt.model({ type: "bro-bhr-gt/2.1", version: "2.1", xml: xml });
const layers = model.tracks.find(track => track.key === "layers-0");

const dispatchResult = {
	type: "bro-bhr-gt/2.1",
	version: "2.1",
	root: "dispatchDataResponse",
	xml: "dispatchDataResponse",
	"dsbhrgt:dispatchDataResponse": {
		"brocom:responseType": "dispatch",
		"dsbhrgt:dispatchDocument": {
			"dsbhrgt:BHR_GT_O": {
				"brocom:broId": "BHR000000368931",
				"dsbhrgt:boring": {
					"bhrgtcom:finalDepthBoring": "6",
					"bhrgtcom:boredInterval": {
						"bhrgtcom:beginDepth": "0",
						"bhrgtcom:endDepth": "6",
						"bhrgtcom:boringTechnique": "mechanischBoren"
					}
				},
				"dsbhrgt:boreholeSampleDescription": {
					"bhrgtcom:descriptiveBoreholeLog": {
						"bhrgtcom:layer": {
							"bhrgtcom:upperBoundary": "0",
							"bhrgtcom:lowerBoundary": "6",
							"bhrgtcom:soil": {
								"bhrgtcom:geotechnicalSoilName": "klei"
							}
						}
					}
				}
			}
		}
	}
};
const dispatchModel = BhrGt.model(dispatchResult);
const dispatchDocument = dispatchResult["dsbhrgt:dispatchDataResponse"]
	["dsbhrgt:dispatchDocument"]["dsbhrgt:BHR_GT_O"];
const borehole = { "@_gml:id": "borehole-1" };
const meetpunt = { code: "meetpunt-1" };

assert.match(broFacetSource,
	/"bro-bhr-gt":\s*"veldapps-imbro\/Tabs<Document\.bro\.bhrgt>"/,
	"de generieke BRO-facet moet BHR-GT naar het package-gekwalificeerde facet routeren");
assert.match(bhrGtFacetSource, /defaultTab:\s*"tab-preview"/,
	"BHR-GT moet standaard met de Weergave-tab openen");
assert.match(broFacetSource, /bro:\s*{\s*applyView:\s*applyBroView/,
	"de generieke BRO-facet moet zijn Data-viewfunctie aan specifieke facets beschikbaar stellen");
assert.match(bhrGtFacetSource,
	/root\.vars\(\["document\.bro\.applyView"\]\)[\s\S]*applyBroView\(root\)/,
	"de directe BHR-GT-facet moet de Data-tab met de specifieke BRO-view vullen");
assert.match(bhrGtFacetSource,
	/function refreshBhrGtPreview[\s\S]*Promise\.resolve\(reflected\)[\s\S]*document\.refreshOwnsData[\s\S]*document\.refreshPreview", refreshBhrGtPreview/,
	"BHR-GT-bronrefresh moet wachten op de nieuwe BRO-dataweergave");
assert.match(bhrGtFacetSource, /BroPreview\.open\(this, evt\)/,
	"BHR-GT moet klikbare profielobjecten in een Alphaview openen");
assert.strictEqual(dispatchModel.broId, "BHR000000368931",
	"een uitgiftebericht met root/xml-naam-tokens moet zijn werkelijke dsbhrgt-root gebruiken");
assert.strictEqual(dispatchModel.document, dispatchDocument,
	"preview-links moeten het geselecteerde BHR-GT-document openen en niet de bericht-wrapper");
assert.strictEqual(BhrGt.model({ xml: { "imsikb0101:Borehole": borehole } }).document, borehole);
assert.strictEqual(BhrGt.model({ xml: { Meetpunt: meetpunt } }).document, meetpunt);
assert.strictEqual(dispatchModel.finalDepth, 6);
assert.strictEqual(dispatchModel.tracks.find(track => track.key === "layers-0").items[0].title, "klei");
assert.ok(dispatchModel.tracks.some(track => track.key === "boredInterval"));
assert.deepStrictEqual(Array.from(BhrGt.materialBands("sterkGrindigZand").map(band =>
	[band.kind, band.percentage])), [["sand", 60], ["gravel", 40]],
	"sterk grindig zand moet zoals het referentieprofiel in zand en grind worden verdeeld");
assert.deepStrictEqual(Array.from(BhrGt.materialBands("siltigZand").map(band =>
	[band.kind, band.percentage])), [["sand", 70], ["silt", 30]]);
assert.deepStrictEqual(Array.from(BhrGt.materialBands("zwakZandigeKlei").map(band =>
	[band.kind, band.percentage])), [["clay", 80], ["sand", 20]]);
assert.strictEqual(model.broId, "BHR-GT-TEST");
assert.strictEqual(model.finalDepth, 5);
assert.strictEqual(model.maximumDepth, 5);
assert.strictEqual(layers.title, "Grond / Gesteente / Bijzonder materiaal",
	"de laagkop moet de aanwezige materiaalsoorten benoemen");
assert.strictEqual(layers.items.length, 5,
	"gewone, niet-beschreven en post-sedimentaire lagen moeten samen zichtbaar zijn");
assert.deepStrictEqual(Array.from(layers.items.map(item => item.kind)), [
	"specialMaterial", "soil", "rock", "notDescribedInterval", "postSedimentaryDiscontinuity"
]);
assert.strictEqual(layers.items.find(item => item.kind === "soil").title, "sterk grindig zand");
BhrGt.INTERVAL_KINDS.forEach(kind => assert.ok(model.tracks.some(track => track.key === kind),
	kind + " moet als dieptetrack worden gemodelleerd"));
assert.ok(model.tracks.some(track => track.key === "excavatedLayer"));
assert.ok(model.tracks.some(track => track.key === "fluidMudLayer"));

const html = BhrGt.render(model);
assert.match(html, /<strong class='bhrgt-preview-id'>BHR-GT-TEST<\/strong>/,
	"een object-ID die geen BRO-ID is moet zonder Broloket-opmaak worden getoond");
assert.doesNotMatch(html, /bro-id-link/);
assert.doesNotMatch(BhrGt.svg(model), /bro-id-link/,
	"een niet-BRO-ID mag ook in de metadata geen Broloket-link krijgen");
const internalBhrGt = BhrGt.render(model, {
	instanceAttrs(instance) {
		return instance === model.document ? " data-bro-ref='bhr-gt-root'" : "";
	}
});
assert.match(internalBhrGt,
	/<strong class='bhrgt-preview-id' data-bro-ref='bhr-gt-root'>BHR-GT-TEST<\/strong>/,
	"een niet-BRO-ID in de previewheader moet de BHR-GT-root openen");
assert.match(internalBhrGt,
	/<g class='metadata-row' data-bro-ref='bhr-gt-root'><text class='metadata-label'[^>]*>ID:<\/text>/,
	"een niet-BRO-ID in de metadata moet de BHR-GT-root openen");
const firstSvg = BhrGt.svg(model);
const secondSvg = BhrGt.svg(model);
assert.match(firstSvg,
	/<rect class='profile-background'[^>]*fill='#fbfcfd'[^>]*stroke='#aab2b9'[^>]*shape-rendering='crispEdges'\/>/,
	"de profielachtergrond moet zonder externe facet-CSS correct blijven na klonen of exporteren");
assert.match(firstSvg,
	/<rect class='layer-outline'[^>]*fill='none'[^>]*stroke='#27343e'[^>]*shape-rendering='crispEdges'\/>/,
	"de laag-outline mag zonder externe facet-CSS de materiaalvulling niet zwart afdekken");
assert.match(firstSvg,
	/<rect class='track-background'[^>]*fill='#fbfcfd'[^>]*stroke='#cfd5da'[^>]*shape-rendering='crispEdges'\/>/,
	"lege delen van trajectkolommen moeten zonder externe facet-CSS licht blijven");
const interactiveSvg = BhrGt.svg(model, {
	instanceAttrs(instance) {
		return instance ? " data-bro-ref='test-layer'" : "";
	}
});
const trackLinks = [];
const trackHeadingSvg = BhrGt.svg(model, {
	instanceAttrs(instance, label, meta) {
		if(Array.isArray(instance) && meta && meta.direct) trackLinks.push({
			instance: instance,
			label: label,
			meta: meta
		});
		return Array.isArray(instance) ? " data-bro-ref='test-track'" : "";
	}
});
let documentLinkCount = 0;
const interactiveHtml = BhrGt.render(dispatchModel, {
	instanceAttrs(instance, label, meta) {
		if(instance === dispatchDocument && meta && meta.direct) ++documentLinkCount;
		return instance === dispatchDocument ? " data-bro-ref='bhr-gt-document'" : "";
	}
});
const firstSandPattern = firstSvg.match(/id='(bhrgt-sand-[^']+)'/)[1];
const secondSandPattern = secondSvg.match(/id='(bhrgt-sand-[^']+)'/)[1];

assert.notStrictEqual(firstSandPattern, secondSandPattern,
	"ieder gerenderd profiel moet documentglobaal unieke SVG-pattern-IDs krijgen");
assert.ok(firstSvg.indexOf("url(#" + firstSandPattern + ")") !== -1,
	"de laagvulling moet naar de unieke pattern-def van hetzelfde profiel verwijzen");
assert.ok(secondSvg.indexOf("url(#" + secondSandPattern + ")") !== -1);
assert.match(interactiveSvg, /class='profile-layer[^']*' data-bro-ref='test-layer'/,
	"BHR-GT-lagen moeten aan hun XML-bronobject gekoppeld kunnen worden");
assert.match(trackHeadingSvg,
	/<g class='track-heading' data-bro-ref='test-track'><text class='track-title'[^>]*>Grond \/ Gesteente \/ Bijzonder materiaal<\/text><text class='track-detail'[^>]*>/,
	"de laagkop en zijn detailtekst moeten samen klikbaar zijn");
assert.match(trackHeadingSvg,
	/<g class='track-heading' data-bro-ref='test-track'><text class='track-title'[^>]*>Geboord<\/text><text class='track-detail'[^>]*>1 traject<\/text><\/g>/,
	"een intervalkop en zijn aantal moeten samen klikbaar zijn");
assert.strictEqual(trackLinks.find(link => link.label === "Open Geboord").instance,
	model.tracks.find(track => track.key === "boredInterval").items,
	"de kop moet de bijbehorende items-array rechtstreeks aan H.i aanbieden");
assert.ok(trackLinks.every(link => link.meta.direct === true));
assert.match(interactiveSvg, /class='metadata-row' data-bro-ref='test-layer'/,
	"metadata-label en -waarde moeten samen het geselecteerde document openen");
assert.match(interactiveHtml,
	/<g class='metadata-heading' data-bro-ref='bhr-gt-document'><text class='metadata-title' x='[^']+' y='25'>Registratie en boring<\/text><\/g>/,
	"Registratie en boring moet de BHR-GT-root openen");
const bhrGtBroLoketUrl = "https://broloket.nl/ondergrondgegevens\\?bro-id=BHR000000368931";
assert.match(interactiveHtml, new RegExp("<a class='bhrgt-preview-id bro-id-link' href='" +
	bhrGtBroLoketUrl + "' target='_blank' rel='noopener noreferrer'>"),
	"het BRO-id linksboven moet Broloket in een nieuw tabblad openen");
assert.match(interactiveHtml, new RegExp("<a class='metadata-row bro-id-link' href='" +
	bhrGtBroLoketUrl + "' target='_blank' rel='noopener noreferrer'><text class='metadata-label'[^>]*>ID:</text>"),
	"de ID-rij van BHR-GT moet naar hetzelfde Broloket-record verwijzen");
assert.strictEqual(documentLinkCount, dispatchModel.metadata.length,
	"de registratiekop plus alle metadata behalve het externe BRO-id moeten intern inspecteerbaar zijn");
assert.match(bhrGtFacetSource, /& \.bhrgt-preview-header \.bro-id-link[^\n]*color:inherit;/,
	"een BRO-id in de previewheader moet de gewone tekstkleur behouden");
assert.match(html, />Onderzocht</);
assert.match(html, />Geboord</);
assert.match(html, />Bemonsterd</);
assert.doesNotMatch(html, /Geboorde intervallen|Bemonsterde intervallen/);
assert.match(html, /1 traject/);
assert.match(html, /bhrgt-not-described/);
assert.match(html, /profile-layer/);
assert.match(html, /Diepte t\.o\.v\. maaiveld/);
assert.match(BhrGt.render(dispatchModel), /Registratie en boring/);
assert.match(html, /kalksteen/);
assert.match(html, /sterk grindig zand/);
assert.match(html, /Einddiepte 5 m/);
assert.doesNotMatch(BhrGt.render(BhrGt.model({ xml: {
	"bhrgtcom:layer": {
		"bhrgtcom:upperBoundary": "0",
		"bhrgtcom:lowerBoundary": "1",
		"bhrgtcom:specialMaterial": "<script>alert(1)</script>"
	}
} })), /<script>/, "waarden uit XML moeten voor HTML/SVG worden ge-escaped");

{
	const interval = (type, begin, end) => ({
		"gt:analysisType": { "#text": type, "@_codeSpace": "urn:bro:bhrgt:AnalysisType" },
		"gt:beginDepth": begin,
		"gt:endDepth": end
	});
	const analysisSource = {
		boring: { finalDepthBoring: 35 },
		boreholeSampleAnalysis: { "gt:investigatedInterval": [
			interval("basisparameter", 0.8, 0.85),
			interval("basisparameter", 0.86, 0.91),
			interval("consistentie", 0.8, 0.9),
			interval("korrelgrootteverdeling", 0.8, 0.9),
			interval("consistentieKorrelverdeling", 0.81, 0.91),
			interval("zetting", 4, 4.5)
		] }
	};
	const analysis = BhrGt.model({ xml: analysisSource });
	const html = BhrGt.render(analysis);
	const group = [...html.matchAll(/<g class='interval interval-investigatedInterval'[^>]*>(.*?)<\/g>/gs)];
	const byType = type => group.filter(([, body]) => body.startsWith("<title>" + type + "\n"))
		.map(([, body]) => body);
	const bars = markup => [...markup.matchAll(/<rect x='([^']+)' y='([^']+)' width='([^']+)' height='([^']+)' fill='([^']+)'\/>/g)]
		.map(([, x, y, width, height, fill]) => ({ x: +x, y: +y, width: +width, height: +height, fill }));
	const code = markup => [...markup.matchAll(/<text class='analysis-label'[^>]+y='([^']+)'[^>]*>([A-Z +]+)<\/text>/g)]
		.map(([, y, value]) => ({ y: +y, value }));
	const [bp, cg, kv] = ["basisparameter", "consistentie", "korrelgrootteverdeling"].map(type => byType(type)[0]);
	assert.strictEqual(group.length, 6, "elk broninterval heeft één SVG-doel, inclusief combinaties");
	assert.deepStrictEqual([bp, cg, kv].map(body => code(body)[0].value), ["BP", "CG", "KV"]);
	const [bpBar, cgBar, kvBar] = [bp, cg, kv].map(body => bars(body)[0]);
	assert.strictEqual(bpBar.x + bpBar.width, cgBar.x);
	assert.strictEqual(cgBar.x + cgBar.width, kvBar.x);
	assert.strictEqual(bpBar.y, cgBar.y, "analysetypen op dezelfde diepte blijven naast elkaar");
	assert.strictEqual(cgBar.y, kvBar.y);
	for(const bar of [bpBar, cgBar, kvBar]) assert.strictEqual(bar.fill, BhrGt.COLORS.investigatedInterval);
	assert(bpBar.height < 9, "de korte balk heeft een leesbaar label buiten de hoogte op schaal");
	const bpLabels = byType("basisparameter").map(body => code(body)[0]);
	assert(bpLabels[1].y - bpLabels[0].y >= 12, "nabije labels in dezelfde kolom overlappen niet");
	const combined = byType("consistentieKorrelverdeling")[0];
	const combinedLabels = code(combined);
	assert.deepStrictEqual(combinedLabels.map(label => label.value), ["CG + KV"]);
	const combinedBars = bars(combined);
	assert.strictEqual(combinedBars.length, 1);
	assert.strictEqual(combinedBars[0].x, cgBar.x);
	assert.strictEqual(combinedBars[0].width, cgBar.width + kvBar.width);
	assert.strictEqual(combinedBars[0].fill, bpBar.fill);
	for(const separate of [cg, kv]) {
		assert(combinedLabels[0].y - code(separate)[0].y >= 12, "het gecombineerde label reserveert beide kolommen");
	}
	assert.strictEqual(bars(byType("zetting")[0])[0].width, bpBar.width * 3, "overige analyses behouden hun eigen balk");
	assert.deepStrictEqual(code(byType("zetting")[0]), []);
	const legend = html.split("<div class='bhrgt-legend'>")[1];
	const investigatedColor = BhrGt.COLORS.investigatedInterval;
	assert(legend.includes("<i style='background:" + investigatedColor + "'></i>Onderzocht interval</span>"));
}

console.log("BhrGt tests passed");
