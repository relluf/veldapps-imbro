define(function(require) {
	"use strict";

	const Xml = require("veldapps-xml/index");

	function child(parent, name) {
		return Xml.firstChild(parent, name);
	}
	function value(parent, name) {
		return Xml.textOf(child(parent, name));
	}
	function find(value_, name, seen) {
		if(!value_ || typeof value_ !== "object") return null;
		seen = seen || [];
		if(seen.indexOf(value_) !== -1) return null;
		seen.push(value_);
		const direct = child(value_, name);
		if(direct) return direct;
		const keys = Object.keys(value_).filter(key => !Xml.isAttributeKey(key));
		for(let index = 0; index < keys.length; ++index) {
			const found = find(value_[keys[index]], name, seen);
			if(found) return found;
		}
		return null;
	}
	function model(result) {
		const xml = result && result.xml || {};
		const request = find(xml, "registrationRequest") || xml;
		const source = find(request, "sourceDocument") || {};
		const document = find(source, "GLD_StartRegistration");
		if(!document) return null;
		const monitoringPoint = child(document, "monitoringPoint");
		const tube = child(monitoringPoint, "GroundwaterMonitoringTube") || {};
		const nets = Xml.childValues(document, "groundwaterMonitoringNet")
			.map(item => child(item, "GroundwaterMonitoringNet"))
			.filter(Boolean);
		const registration = {
			"Object-ID bronhouder": value(document, "objectIdAccountableParty"),
			"GMW BRO-ID": value(tube, "broId"),
			Buisnummer: value(tube, "tubeNumber")
		};
		const delivery = {
			Verzoekreferentie: value(request, "requestReference"),
			Bronhouder: value(request, "deliveryAccountableParty"),
			Kwaliteitsregime: value(request, "qualityRegime")
		};
		return {
			request: request,
			document: document,
			registration: registration,
			delivery: delivery,
			nets: nets.map(net => ({ "GMN BRO-ID": value(net, "broId") })),
			view: {
				Startregistratie: [registration],
				Monitoringnetten: nets.map(net => ({ "GMN BRO-ID": value(net, "broId") })),
				Aanlevering: [delivery],
				Brondocument: [document]
			}
		};
	}
	function escapeHtml(value_) {
		return String(value_ === undefined || value_ === null ? "" : value_)
			.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
			.replace(/"/g, "&quot;").replace(/'/g, "&#39;");
	}
	function render(model_) {
		if(!model_) return "<div class='gld-sr-empty'>Geen GLD-startregistratie gevonden.</div>";
		const rows = [
			["Object-ID bronhouder", model_.registration["Object-ID bronhouder"]],
			["Monitoringbuis (GMW)", model_.registration["GMW BRO-ID"]],
			["Buisnummer", model_.registration.Buisnummer],
			["Monitoringnetten (GMN)", model_.nets.map(net => net["GMN BRO-ID"]).join(", ")],
			["Verzoekreferentie", model_.delivery.Verzoekreferentie],
			["Bronhouder", model_.delivery.Bronhouder],
			["Kwaliteitsregime", model_.delivery.Kwaliteitsregime]
		];
		return "<section class='gld-sr-preview'><h2>GLD-startregistratie</h2><table><tbody>" +
			rows.map(row => "<tr><th>" + escapeHtml(row[0]) + "</th><td>" +
				escapeHtml(row[1]) + "</td></tr>").join("") + "</tbody></table></section>";
	}

	return { model: model, render: render };
});
