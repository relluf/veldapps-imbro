define(["bxv/Collectors", "veldapps-xml/index"], function(Collectors, Xml) {
	"use strict";

	function displayValue(value) {
		if(value === undefined || value === null) return "";
		if(Array.isArray(value)) return value.map(displayValue).filter(Boolean).join(", ");
		if(typeof value !== "object") return String(value);
		const text = String(Xml.textOf(value) || "").trim();
		return text || Xml.attr(value, "href") || Xml.attr(value, "uom") ||
			Xml.attr(value, "id") || Xml.attr(value, "date") || Xml.attr(value, "time") || "";
	}
	function createSeen(seen) {
		if(seen) return seen;
		return typeof WeakSet !== "undefined" ? new WeakSet() : [];
	}
	function enter(seen, value) {
		if(seen.has instanceof Function) {
			if(seen.has(value)) return false;
			seen.add(value);
			return true;
		}
		if(seen.indexOf(value) !== -1) return false;
		seen.push(value);
		return true;
	}
	function firstDescendant(obj, name, seen) {
		seen = createSeen(seen);
		if(Array.isArray(obj)) {
			for(let index = 0; index < obj.length; ++index) {
				const found = firstDescendant(obj[index], name, seen);
				if(found !== null) return found;
			}
			return null;
		}
		if(!obj || typeof obj !== "object" || !enter(seen, obj)) return null;
		const direct = Xml.firstChild(obj, name);
		if(direct !== undefined) return direct;
		const keys = Object.keys(obj).filter(key => !Xml.isAttributeKey(key));
		for(let index = 0; index < keys.length; ++index) {
			const found = firstDescendant(obj[keys[index]], name, seen);
			if(found !== null) return found;
		}
		return null;
	}
	function descendants(obj, name, values, seen) {
		values = values || [];
		seen = createSeen(seen);
		if(Array.isArray(obj)) {
			obj.forEach(value => descendants(value, name, values, seen));
			return values;
		}
		if(!obj || typeof obj !== "object" || !enter(seen, obj)) return values;
		Object.keys(obj).filter(key => !Xml.isAttributeKey(key)).forEach(key => {
			if(Xml.localName(key) === name) {
				const found = Array.isArray(obj[key]) ? obj[key] : [obj[key]];
				found.forEach(value => values.push(value));
			}
			descendants(obj[key], name, values, seen);
		});
		return values;
	}
	function namedValue(metadata, nameSuffix) {
		const candidate = descendants(metadata, "NamedValue").filter(value => {
			const name = displayValue(firstDescendant(value, "name"));
			return name === nameSuffix || name.endsWith(":" + nameSuffix);
		})[0];
		return candidate ? displayValue(firstDescendant(candidate, "value")) : "";
	}
	function sourceDocumentInfo(result) {
		const xml = result && (result.xml || result.root);
		const sourceDocument = xml && Collectors["bro->sourceDocument"](xml, ["isgld", "dsgld"]);
		const report = sourceDocument && Object.keys(sourceDocument)[0];
		return {
			xml: xml,
			report: report,
			document: report && sourceDocument[report]
		};
	}
	function observationValues(document) {
		let values = descendants(document, "OM_Observation");
		if(!values.length) {
			values = descendants(document, "observation").map(value =>
				firstDescendant(value, "OM_Observation") || value);
		}
		return values.filter((value, index) => values.indexOf(value) === index);
	}
	function measurementRows(timeseries, observationId) {
		return Xml.childValues(timeseries, "point").map((point, index) => {
			const tvp = Xml.firstChild(point, "MeasurementTVP") || point;
			const valueNode = Xml.firstChild(tvp, "value");
			const valueText = displayValue(valueNode);
			const value = parseFloat(String(valueText).replace(",", "."));
			return {
				Volgnummer: 0,
				"Observatie-ID": observationId,
				Observatievolgnummer: index + 1,
				Tijdstip: displayValue(Xml.firstChild(tvp, "time")),
				Grondwaterstand: isFinite(value) ? value : valueText,
				Eenheid: Xml.attr(valueNode, "uom"),
				Metadata: displayValue(Xml.firstChild(tvp, "metadata"))
			};
		});
	}
	function appendMetadataRows(rows, value, path, depth, seen) {
		if(Array.isArray(value)) {
			value.forEach((item, index) => appendMetadataRows(rows, item,
				path + "[" + index + "]", depth, seen));
			return rows;
		}
		if(value === undefined || value === null || typeof value !== "object") {
			if(value !== undefined && value !== null && String(value) !== "") {
				rows.push({ Veld: path, Waarde: value });
			}
			return rows;
		}
		if(seen.indexOf(value) !== -1 || depth > 6 || rows.length >= 500) return rows;
		seen.push(value);
		const text = displayValue(value);
		const keys = Object.keys(value);
		if(text) rows.push({ Veld: path, Waarde: text });
		keys.filter(Xml.isAttributeKey).forEach(key => {
			rows.push({ Veld: path + ".@" + Xml.localName(key), Waarde: value[key] });
		});
		keys.filter(key => !Xml.isAttributeKey(key) && key !== "#text").forEach(key =>
			appendMetadataRows(rows, value[key],
				path ? path + "." + Xml.localName(key) : Xml.localName(key), depth + 1, seen));
		return rows;
	}
	function metadataRows(metadata, process) {
		const rows = [];
		appendMetadataRows(rows, metadata, "Observatiemetadata", 0, []);
		appendMetadataRows(rows, process, "Proces", 0, []);
		return rows;
	}
	function periodPosition(value, name) {
		return displayValue(firstDescendant(value, name));
	}
	function observationModel(observation, index) {
		const metadata = firstDescendant(observation, "ObservationMetadata") ||
			Xml.firstChild(observation, "metadata");
		const process = firstDescendant(observation, "ObservationProcess") ||
			Xml.firstChild(observation, "procedure");
		const timeseries = firstDescendant(observation, "MeasurementTimeseries");
		const phenomenonTime = Xml.firstChild(observation, "phenomenonTime");
		const resultTime = Xml.firstChild(observation, "resultTime");
		const id = Xml.attr(observation, "gml:id") || Xml.attr(observation, "id") ||
			String(index + 1);
		const measurements = measurementRows(timeseries || {}, id);
		const processReference = displayValue(firstDescendant(process, "processReference")) ||
			displayValue(process);
		const row = {
			Volgnummer: index + 1,
			"Observatie-ID": id,
			Begindatum: periodPosition(phenomenonTime, "beginPosition"),
			Einddatum: periodPosition(phenomenonTime, "endPosition"),
			Observatietype: namedValue(metadata, "observationType"),
			Status: displayValue(firstDescendant(metadata, "status")),
			Resultaattijd: displayValue(firstDescendant(resultTime, "timePosition") || resultTime),
			Procesreferentie: processReference,
			Meetwaarden: measurements.length,
			Eenheid: measurements[0] && measurements[0].Eenheid || ""
		};
		return {
			observation: observation,
			metadata: metadata,
			process: process,
			timeseries: timeseries,
			measurements: measurements,
			row: row
		};
	}
	function distinct(rows, key) {
		return rows.map(row => row[key]).filter(Boolean)
			.filter((value, index, values) => values.indexOf(value) === index);
	}
	function rangeValue(rows, key, last) {
		const values = rows.map(row => row[key]).filter(Boolean).sort();
		return values.length ? values[last ? values.length - 1 : 0] : "";
	}
	function summaryValue(values) {
		return values.length < 2 ? values[0] || "" : values.length + " verschillende";
	}
	function model(result) {
		const info = sourceDocumentInfo(result);
		const observations = observationValues(info.document).map(observationModel);
		const observationRows = observations.map(item => item.row);
		const measurements = [];
		observations.forEach(item => item.measurements.forEach(row => measurements.push(row)));
		measurements.forEach((row, index) => row.Volgnummer = index + 1);
		const first = observations[0] || {};
		const units = distinct(measurements, "Eenheid");
		const header = {
			Documenttype: result && result.type || "bro-gld",
			Versie: result && result.version || "",
			Rapport: info.report && info.report.split(":").pop() || "",
			"Observatie-ID": observationRows.length === 1 ? observationRows[0]["Observatie-ID"] : "",
			Observaties: observations.length,
			Observatietype: summaryValue(distinct(observationRows, "Observatietype")),
			Status: summaryValue(distinct(observationRows, "Status")),
			Begindatum: rangeValue(observationRows, "Begindatum", false),
			Einddatum: rangeValue(observationRows, "Einddatum", true),
			Resultaattijd: rangeValue(observationRows, "Resultaattijd", true),
			Procesreferentie: summaryValue(distinct(observationRows, "Procesreferentie")),
			Meetwaarden: measurements.length,
			Eenheid: units.join(", ")
		};
		return {
			info: info,
			observation: first.observation,
			observations: observations,
			metadata: first.metadata,
			process: first.process,
			timeseries: first.timeseries,
			measurements: measurements,
			header: header,
			view: {
				Header: [header],
				Metadata: metadataRows(first.metadata, first.process),
				Observaties: observationRows,
				Grondwaterstanden: measurements
			}
		};
	}

	return {
		descendants: descendants,
		displayValue: displayValue,
		firstDescendant: firstDescendant,
		measurementRows: measurementRows,
		model: model,
		observationValues: observationValues,
		sourceDocumentInfo: sourceDocumentInfo
	};
});
