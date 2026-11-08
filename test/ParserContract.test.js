"use strict";

const path = require("path");
const parserRoot = path.resolve(__dirname, "../../veldapps-bxv-parser");
const { assertInstallIdempotent, runCases } = require(path.join(parserRoot, "test/Contract"));
const { createHarness } = require(path.join(parserRoot, "test/ParserHarness"));
const harness = createHarness();
const Papa = require(path.join(parserRoot, "node_modules/papaparse"));
const GldFullCsv = harness.loadAmd(path.resolve(__dirname, "../src/GldFullCsv.js"), { papaparse: Papa });
const GldSeriesCsv = harness.loadAmd(path.resolve(__dirname, "../src/GldSeriesCsv.js"), {
	papaparse: Papa, "./GldFullCsv": GldFullCsv
});
const FullProfile = harness.loadAmd(path.resolve(__dirname, "../src/profiles/gld-full-csv.js"), {
	"veldapps-imbro/GldFullCsv": GldFullCsv
});
const SeriesProfile = harness.loadAmd(path.resolve(__dirname, "../src/profiles/gld-series-csv.js"), {
	"../GldSeriesCsv": GldSeriesCsv
});
const XmlProfiles = harness.loadAmd(path.resolve(__dirname, "../src/profiles/xml.js"), {
	module: { id: "veldapps-imbro/profiles/xml" },
	"veldapps-xml/index": harness.Xml
}, { id: "veldapps-imbro/profiles/xml" });
const Bxv = harness.loadAmd(path.resolve(__dirname, "../src/bxv.js"), {
	"bxv/Profiles": harness.Profiles,
	"./profiles/xml": XmlProfiles,
	"./profiles/gld-full-csv": FullProfile,
	"./profiles/gld-series-csv": SeriesProfile
}, { id: "veldapps-imbro/bxv" });

assertInstallIdempotent(Bxv, harness.Profiles, ["csv", "xml"]);

runCases(harness.Parser, [{
	base: __dirname,
	fixture: "fixtures/bro-gld-sr-1.0.xml",
	expect: {
		format: "bxv/formats/xml",
		profile: "veldapps-imbro/profiles/xml/bro-gld-sr",
		type: "bro-gld/sr/1.0",
		version: "1.0",
		facetUri: "veldapps-imbro/Tabs<Document.bro.gld.sr>",
		capabilities: ["bro", "xml", "view"],
		rootKeys: ["registrationRequest"]
	}
}, {
	base: __dirname,
	fixture: "fixtures/bro-gld-1.0.xml",
	expect: {
		format: "bxv/formats/xml",
		profile: "veldapps-imbro/profiles/xml/bro-gld",
		type: "bro-gld/1.0",
		version: "1.0",
		facetUri: "veldapps-imbro/Tabs<Document.bro.gld>",
		capabilities: ["bro", "xml", "view"],
		rootKeys: ["registrationRequest"]
	}
}, {
	base: __dirname,
	fixture: "fixtures/bro-cpt-1.1.xml",
	expect: {
		format: "bxv/formats/xml",
		profile: "veldapps-imbro/profiles/xml/bro-cpt",
		type: "bro-cpt/1.1",
		version: "1.1",
		facetUri: "veldapps-imbro/Tabs<Document.bro.cpt>",
		capabilities: ["bro", "xml", "view"],
		rootKeys: ["dispatchDataResponse"]
	}
}, {
	base: __dirname,
	fixture: "fixtures/bro-bhr-gt-2.1.xml",
	expect: {
		format: "bxv/formats/xml",
		profile: "veldapps-imbro/profiles/xml/bro-bhrgt",
		type: "bro-bhr-gt/2.1",
		version: "2.1",
		facetUri: "veldapps-imbro/Tabs<Document.bro.bhrgt>",
		capabilities: ["bro", "xml", "view"],
		rootKeys: ["dispatchDataResponse"]
	}
}, {
	base: __dirname,
	fixture: "fixtures/bro-gmn-1.0.xml",
	expect: {
		format: "bxv/formats/xml",
		profile: "veldapps-imbro/profiles/xml/bro-gmn",
		type: "bro-gmn/1.0",
		version: "1.0",
		facetUri: "veldapps-imbro/Tabs<Document.bro.gmn>",
		capabilities: ["bro", "xml", "view"],
		rootKeys: ["dispatchDataResponse"]
	}
}, {
	base: __dirname,
	fixture: "fixtures/bro-sad-1.1.xml",
	expect: {
		format: "bxv/formats/xml",
		profile: "veldapps-imbro/profiles/xml/bro-sad",
		type: "bro-sad/1.1",
		version: "1.1",
		facetUri: "veldapps-imbro/Tabs<Document.bro.sad>",
		capabilities: ["bro", "xml", "view"],
		rootKeys: ["dispatchDataResponse"]
	}
}, {
	base: __dirname,
	fixture: "fixtures/generic.xml",
	expect: {
		format: "bxv/formats/xml",
		profile: "bxv/profiles/xml",
		type: "xml",
		version: "generic",
		capabilities: ["xml", "view"]
	}
}]).then(() => console.log("BRO parser contract tests passed")).catch(error => {
	console.error(error);
	process.exitCode = 1;
});
