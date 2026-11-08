"use strict";

const assert = require("assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const rootPath = path.resolve(__dirname, "..");
const Xml = {
	isAttributeKey(key) { return /^@_?/.test(key); },
	localName(key) { return String(key).split(":").pop(); },
	childValues(object, name) {
		if(!object || typeof object !== "object") return [];
		return Object.keys(object).filter(key => !this.isAttributeKey(key) &&
			this.localName(key) === name).reduce((values, key) =>
			values.concat(Array.isArray(object[key]) ? object[key] : [object[key]]), []);
	},
	firstChild(object, name) { return this.childValues(object, name)[0]; },
	textOf(value) {
		return value === undefined || value === null ? "" :
			(typeof value === "object" ? value["#text"] || "" : String(value));
	}
};
let GldSr;
vm.runInNewContext(fs.readFileSync(path.join(rootPath, "src/GldSr.js"), "utf8"), {
	define(factory) {
		GldSr = factory(name => name === "veldapps-xml/index" ? Xml : null);
	}
});
const result = {
	type: "bro-gld/sr/1.0",
	xml: {
		"isgld:registrationRequest": {
			"brocom:requestReference": "referentie-001",
			"brocom:deliveryAccountableParty": "50200097",
			"brocom:qualityRegime": "IMBRO",
			"isgld:sourceDocument": {
				"isgld:GLD_StartRegistration": {
					"isgld:objectIdAccountableParty": "Meetpunt1",
					"isgld:groundwaterMonitoringNet": [{
						"gldcom:GroundwaterMonitoringNet": { "gldcom:broId": "GMN000000000083" }
					}, {
						"gldcom:GroundwaterMonitoringNet": { "gldcom:broId": "GMN000000000084" }
					}],
					"isgld:monitoringPoint": {
						"gldcom:GroundwaterMonitoringTube": {
							"gldcom:broId": "GMW000000026292",
							"gldcom:tubeNumber": 1
						}
					}
				}
			}
		}
	}
};
const model = GldSr.model(result);
assert.equal(model.registration["Object-ID bronhouder"], "Meetpunt1");
assert.equal(model.registration["GMW BRO-ID"], "GMW000000026292");
assert.equal(model.registration.Buisnummer, "1");
assert.equal(model.view.Monitoringnetten.length, 2);
assert.equal(model.view.Monitoringnetten[1]["GMN BRO-ID"], "GMN000000000084");
assert.equal(model.delivery.Verzoekreferentie, "referentie-001");
assert.equal(model.delivery.Bronhouder, "50200097");
assert.equal(model.delivery.Kwaliteitsregime, "IMBRO");
assert.equal(model.view.Brondocument[0], model.document);
assert.deepEqual(Object.keys(model.view), ["Startregistratie", "Monitoringnetten", "Aanlevering", "Brondocument"]);
assert.match(GldSr.render(model), /GLD-startregistratie/);
model.registration["Object-ID bronhouder"] = "<script>";
assert.doesNotMatch(GldSr.render(model), /<script>/);

const source = fs.readFileSync(path.join(rootPath,
	"src/vcl-comps/Tabs$/Document.bro.gld.sr.js"), "utf8");
const facet = new Function("require", source.replace('[["./Tabs<Document.bro>"],',
	'return [["./Tabs<Document.bro>"],'))(name => name === "veldapps-imbro/GldSr" ? GldSr : null);
assert.equal(facet[0][0], "./Tabs<Document.bro>");
const values = { "parser-document-result": result };
const dataViews = [];
const root = {
	vars(key, value) {
		if(Array.isArray(key)) return key[0] === "document.setDataView" ?
			view => dataViews.push(view) : values[key[0]];
		if(arguments.length === 1) return values[key];
		values[key] = value;
	},
	qs() { return { show() {} }; },
	setTimeout() {}
};
facet[1].vars.document["activate-facet"]({ up() { return root; } });
assert.equal(values["document.facet"], "bro.gld.sr");
assert.equal(values["document.refreshOwnsData"], true);
assert.equal(dataViews.length, 1);
assert.equal(dataViews[0].Startregistratie[0]["GMW BRO-ID"], "GMW000000026292");
assert.equal(dataViews[0].Observaties, undefined);

values["parser-document-result"] = { type: "bro-gld/1.0" };
facet[1].vars.document["activate-facet"]({ up() { return root; } });
assert.equal(dataViews.length, 1);
assert.equal(values["document.refreshPreview"](root), null);

const broSource = fs.readFileSync(path.join(rootPath,
	"src/vcl-comps/Tabs$/Document.bro.js"), "utf8");
assert.match(broSource, /type === "bro-gld\/sr" \|\| type\.startsWith\("bro-gld\/sr\/"\)/);
assert.match(broSource, /"bro-gld\/sr": "veldapps-imbro\/Tabs<Document\.bro\.gld\.sr>"/);
console.log("BRO GLD-SR model and facet checks: OK");
