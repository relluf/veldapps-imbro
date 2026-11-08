define(function() {
	"use strict";

	const NIL_VALUE = -999999;
	const RESULT_FIELDS = [
		{ key: "penetrationLength", label: "Penetratielengte", unit: "m" },
		{ key: "depth", label: "Diepte", unit: "m" },
		{ key: "elapsedTime", label: "Verstreken tijd", unit: "s" },
		{ key: "coneResistance", label: "Conusweerstand", unit: "MPa" },
		{ key: "correctedConeResistance", label: "Gecorrigeerde conusweerstand", unit: "MPa" },
		{ key: "netConeResistance", label: "Netto conusweerstand", unit: "MPa" },
		{ key: "magneticFieldStrengthX", label: "Magnetische veldsterkte X", unit: "nT" },
		{ key: "magneticFieldStrengthY", label: "Magnetische veldsterkte Y", unit: "nT" },
		{ key: "magneticFieldStrengthZ", label: "Magnetische veldsterkte Z", unit: "nT" },
		{ key: "magneticFieldStrengthTotal", label: "Totale magnetische veldsterkte", unit: "nT" },
		{ key: "electricalConductivity", label: "Elektrische geleidbaarheid", unit: "S/m" },
		{ key: "inclinationEW", label: "Helling oost-west", unit: "deg" },
		{ key: "inclinationNS", label: "Helling noord-zuid", unit: "deg" },
		{ key: "inclinationX", label: "Helling X", unit: "deg" },
		{ key: "inclinationY", label: "Helling Y", unit: "deg" },
		{ key: "inclinationResultant", label: "Resulterende helling", unit: "deg" },
		{ key: "magneticInclination", label: "Magnetische inclinatie", unit: "deg" },
		{ key: "magneticDeclination", label: "Magnetische declinatie", unit: "deg" },
		{ key: "localFriction", label: "Plaatselijke wrijving", unit: "MPa" },
		{ key: "poreRatio", label: "Waterspanningsgetal", unit: "1" },
		{ key: "temperature", label: "Temperatuur", unit: "degC" },
		{ key: "porePressureU1", label: "Waterspanning u1", unit: "MPa" },
		{ key: "porePressureU2", label: "Waterspanning u2", unit: "MPa" },
		{ key: "porePressureU3", label: "Waterspanning u3", unit: "MPa" },
		{ key: "frictionRatio", label: "Wrijvingsgetal", unit: "%" }
	];
	const SERIES = [
		{ id: "qc", key: "coneResistance", alternatives: ["correctedConeResistance"], label: "Conusweerstand qc", unit: "MPa", color: "#2878b8", combinedSide: "left", preferredMaximum: 50 },
		{ id: "fs", key: "localFriction", label: "Plaatselijke wrijving fs", unit: "MPa", color: "#d84a3a", dash: "6 4", combinedSide: "left", preferredMaximum: 1 },
		{ id: "rf", key: "frictionRatio", label: "Wrijvingsgetal Rf", unit: "%", color: "#2f9363", combinedSide: "right", preferredMaximum: 10 },
		{ id: "inclination", key: "inclinationResultant", label: "Hellingsresultante", unit: "°", color: "#9b4db2", dash: "6 4", combinedSide: "right", preferredMaximum: 8 },
		{ id: "porePressure", key: "porePressureU2", alternatives: ["porePressureU1", "porePressureU3"], label: "Waterspanning", unit: "MPa", color: "#8a58a6", preferredMinimum: -1, preferredMaximum: 1 }
	];

	function localName(key) {
		return String(key || "").split(":").pop();
	}
	function asArray(value) {
		return value === undefined || value === null ? [] :
			(Array.isArray(value) ? value : [value]);
	}
	function isAttributeKey(key) {
		return String(key || "").indexOf("@") === 0;
	}
	function directValues(obj, name) {
		if(!obj || typeof obj !== "object") return [];
		if(Array.isArray(obj)) {
			return obj.reduce((values, item) => values.concat(directValues(item, name)), []);
		}
		return Object.keys(obj)
			.filter(key => !isAttributeKey(key) && localName(key) === name)
			.reduce((values, key) => values.concat(asArray(obj[key])), []);
	}
	function descendants(obj, name, values, seen) {
		values = values || [];
		seen = seen || [];
		if(Array.isArray(obj)) {
			obj.forEach(value => descendants(value, name, values, seen));
			return values;
		}
		if(!obj || typeof obj !== "object" || seen.indexOf(obj) !== -1) return values;
		seen.push(obj);
		Object.keys(obj).filter(key => !isAttributeKey(key)).forEach(key => {
			if(localName(key) === name) asArray(obj[key]).forEach(value => values.push(value));
			descendants(obj[key], name, values, seen);
		});
		return values;
	}
	function textOf(value, seen) {
		if(value === undefined || value === null) return "";
		if(Array.isArray(value)) return value.map(item => textOf(item, seen)).filter(Boolean).join(", ");
		if(typeof value !== "object") return String(value).trim();
		seen = seen || [];
		if(seen.indexOf(value) !== -1) return "";
		seen.push(value);
		const explicit = ["#text", "_", "$text", "value"]
			.filter(key => value[key] !== undefined && typeof value[key] !== "object")
			.map(key => String(value[key]).trim()).filter(Boolean)[0];
		if(explicit) return explicit;
		const keys = Object.keys(value).filter(key => !isAttributeKey(key) && key !== "#text");
		return keys.length === 1 ? textOf(value[keys[0]], seen) : "";
	}
	function childText(obj, names) {
		names = asArray(names);
		for(let index = 0; index < names.length; ++index) {
			const text = textOf(directValues(obj, names[index])[0]);
			if(text) return text;
		}
		return "";
	}
	function numberOf(value) {
		const number = parseFloat(textOf(value).replace(",", "."));
		return isFinite(number) && number !== NIL_VALUE ? number : null;
	}
	function childNumber(obj, names) {
		names = asArray(names);
		for(let index = 0; index < names.length; ++index) {
			const number = numberOf(directValues(obj, names[index])[0]);
			if(number !== null) return number;
		}
		return null;
	}
	function attribute(value, name) {
		if(!value || typeof value !== "object") return "";
		const key = Object.keys(value).filter(candidate =>
			isAttributeKey(candidate) && localName(candidate.replace(/^@_?/, "")) === name)[0];
		return key ? String(value[key]) : "";
	}
	function escapeHtml(value) {
		return String(value === undefined || value === null ? "" : value)
			.replace(/&/g, "&amp;")
			.replace(/</g, "&lt;")
			.replace(/>/g, "&gt;")
			.replace(/\"/g, "&quot;")
			.replace(/'/g, "&#39;");
	}
	function broLoketHref(broId) {
		return "https://broloket.nl/ondergrondgegevens?bro-id=" +
			encodeURIComponent(String(broId || "").trim()).replace(/'/g, "%27");
	}
	function isBroId(value) {
		return /^[A-Z]{3}\d{9,12}$/i.test(String(value || "").trim());
	}
	function broLoketLinkAttrs(broId) {
		return " href='" + broLoketHref(broId) +
			"' target='_blank' rel='noopener noreferrer'";
	}
	function formatNumber(value, precision) {
		if(!isFinite(value)) return "";
		precision = precision === undefined ? 3 : precision;
		return String(Math.round(value * Math.pow(10, precision)) / Math.pow(10, precision)).replace(".", ",");
	}
	function titleCase(value) {
		value = String(value || "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ");
		return value ? value.charAt(0).toUpperCase() + value.slice(1) : "";
	}
	function documentRootKey(obj) {
		if(!obj || typeof obj !== "object" || Array.isArray(obj)) return null;
		return Object.keys(obj).filter(key => {
			const name = localName(key);
			const value = obj[key];
			return !isAttributeKey(key) && value && typeof value === "object" &&
				(/(?:Request|Response)$/.test(name) || /^CPT(?:_|$)/.test(name));
		})[0] || null;
	}
	function xmlOf(result) {
		result = result || {};
		const candidates = [result.xml, result.root, result];
		for(let index = 0; index < candidates.length; ++index) {
			const candidate = candidates[index];
			if(!candidate || typeof candidate !== "object" || Array.isArray(candidate)) continue;
			const key = documentRootKey(candidate);
			if(key && Object.keys(candidate).filter(candidateKey => !isAttributeKey(candidateKey)).length > 1) {
				const wrapper = {};
				wrapper[key] = candidate[key];
				return wrapper;
			}
			return candidate;
		}
		return {};
	}
	function firstPayloadEntry(obj) {
		if(!obj || typeof obj !== "object") return null;
		const key = Object.keys(obj).filter(candidate =>
			!isAttributeKey(candidate) && obj[candidate] && typeof obj[candidate] === "object")[0];
		return key ? { key: key, value: asArray(obj[key])[0] } : null;
	}
	function findCptEntry(value, seen) {
		if(!value || typeof value !== "object" || seen.indexOf(value) !== -1) return null;
		seen.push(value);
		const key = Object.keys(value).filter(candidate => /^CPT(?:_|$)/.test(localName(candidate)))[0];
		if(key) return { key: key, value: asArray(value[key])[0] };
		const keys = Object.keys(value).filter(candidate => !isAttributeKey(candidate));
		for(let index = 0; index < keys.length; ++index) {
			const found = findCptEntry(value[keys[index]], seen);
			if(found) return found;
		}
		return null;
	}
	function documentInfo(xml) {
		const rootKey = documentRootKey(xml);
		const message = rootKey ? xml[rootKey] : xml;
		const dispatch = descendants(message, "dispatchDocument")[0];
		const source = descendants(message, "sourceDocument")[0];
		let entry = firstPayloadEntry(dispatch) || firstPayloadEntry(source);
		if(!entry && rootKey && /^CPT(?:_|$)/.test(localName(rootKey))) {
			entry = { key: rootKey, value: message };
		}
		entry = entry || findCptEntry(message, []);
		return {
			document: entry && entry.value || message,
			report: entry && localName(entry.key) || "CPT",
			message: rootKey && localName(rootKey) || "",
			messageKind: dispatch || /Response$/.test(localName(rootKey)) ? "uitgifte" : "inname"
		};
	}
	function separatorOf(dataArray, name, fallback) {
		const encoding = descendants(dataArray, "TextEncoding")[0] || {};
		return attribute(encoding, name) || fallback;
	}
	function parseValue(value, decimalSeparator) {
		value = String(value === undefined || value === null ? "" : value).trim();
		if(!value) return null;
		if(decimalSeparator && decimalSeparator !== ".") value = value.split(decimalSeparator).join(".");
		const number = Number(value);
		return isFinite(number) && number !== NIL_VALUE ? number : null;
	}
	function parseResultRows(dataArray) {
		if(!dataArray) return [];
		const blockSeparator = separatorOf(dataArray, "blockSeparator", ";");
		const tokenSeparator = separatorOf(dataArray, "tokenSeparator", ",");
		const decimalSeparator = separatorOf(dataArray, "decimalSeparator", ".");
		const values = textOf(descendants(dataArray, "values")[0]);
		if(!values) return [];
		return values.split(blockSeparator).map(record => record.trim()).filter(Boolean).map((record, index) => {
			const tokens = record.split(tokenSeparator);
			const row = { index: index + 1, source: dataArray };
			RESULT_FIELDS.forEach((field, fieldIndex) => {
				row[field.key] = parseValue(tokens[fieldIndex], decimalSeparator);
			});
			row.plotDepth = row.penetrationLength !== null ? row.penetrationLength : row.depth;
			return row;
		});
	}
	function parameterFlags(document) {
		const parameters = descendants(document, "parameters")[0] || {};
		const flags = {};
		Object.keys(parameters).filter(key => !isAttributeKey(key)).forEach(key => {
			flags[localName(key)] = /^(ja|yes|true|1)$/i.test(textOf(parameters[key]));
		});
		return flags;
	}
	function chooseSeries(rows) {
		return SERIES.map(series => {
			const candidates = [series.key].concat(series.alternatives || []);
			const key = candidates.filter(candidate => rows.some(row => row[candidate] !== null))[0];
			return key ? Object.assign({}, series, { key: key }) : null;
		}).filter(Boolean);
	}
	function dissipationModels(document) {
		return descendants(document, "dissipationTest").map((test, index) => {
			const dataArray = descendants(test, "disResult")[0];
			return {
				index: index + 1,
				depth: childNumber(test, "penetrationLength"),
				time: textOf(descendants(test, "timePosition")[0]),
				values: dataArray ? textOf(descendants(dataArray, "values")[0]) : "",
				source: test
			};
		});
	}
	function compactMeasurementRow(row) {
		return {
			Volgnummer: row.index,
			Penetratielengte: row.penetrationLength,
			Diepte: row.depth,
			Conusweerstand: row.coneResistance,
			"Gecorrigeerde conusweerstand": row.correctedConeResistance,
			"Plaatselijke wrijving": row.localFriction,
			Wrijvingsgetal: row.frictionRatio,
			"Waterspanning u2": row.porePressureU2,
			"Resulterende helling": row.inclinationResultant
		};
	}
	function model(result) {
		const xml = xmlOf(result);
		const info = documentInfo(xml);
		const document = info.document || {};
		const survey = descendants(document, "conePenetrometerSurvey")[0] || document;
		const dataArray = descendants(survey, "cptResult")[0];
		const rows = parseResultRows(dataArray);
		const trajectory = descendants(survey, "trajectory")[0] || {};
		const flags = parameterFlags(survey);
		const dissipations = dissipationModels(survey);
		const removedLayers = descendants(document, "removedLayer").map(layer => ({
			upper: childNumber(layer, "upperBoundary"),
			lower: childNumber(layer, "lowerBoundary"),
			description: childText(layer, "description"),
			source: layer
		})).filter(layer => layer.upper !== null && layer.lower !== null);
		const rowDepths = rows.map(row => row.plotDepth).filter(value => value !== null);
		const trajectoryFinalDepth = childNumber(trajectory, "finalDepth");
		const finalDepth = Math.max.apply(Math, rowDepths.concat(
			trajectoryFinalDepth === null ? [0] : [trajectoryFinalDepth]));
		const broId = textOf(descendants(document, "broId")[0]) ||
			textOf(descendants(document, "objectIdAccountableParty")[0]);
		const vertical = descendants(document, "deliveredVerticalPosition")[0] || {};
		const verticalOffset = childNumber(vertical, "offset");
		const verticalDatum = childText(vertical, "verticalDatum");
		const metadata = [
			{ label: "ID", value: broId },
			{ label: "Bericht", value: titleCase(info.messageKind) + (info.message ? " · " + info.message : "") },
			{ label: "Brondocument", value: info.report },
			{ label: "Kwaliteitsregime", value: textOf(descendants(xml, "qualityRegime")[0]) },
			{ label: "Onderzoeksdoel", value: childText(document, "surveyPurpose") },
			{ label: "Sondeernorm", value: childText(document, "cptStandard") },
			{ label: "Sondeermethode", value: childText(survey, "cptMethod") },
			{ label: "Kwaliteitsklasse", value: childText(survey, "qualityClass") },
			{ label: "Stopcriterium", value: childText(survey, "stopCriterion") },
			{ label: "Einddiepte", value: finalDepth ? formatNumber(finalDepth) + " m" : "" },
			{ label: "Voorgeboord", value: childNumber(trajectory, "predrilledDepth") !== null ?
				formatNumber(childNumber(trajectory, "predrilledDepth")) + " m" : "" },
			{ label: "Verticale positie", value: verticalOffset !== null ?
				formatNumber(verticalOffset) + " m " + verticalDatum : "" },
			{ label: "Locatie", value: textOf(descendants(document, "pos")[0]) },
			{ label: "Meetpunten", value: rows.length ? String(rows.length) : "" },
			{ label: "Dissipatietesten", value: dissipations.length ? String(dissipations.length) : "" }
		].filter(item => item.value);
		const overview = {};
		metadata.forEach(item => overview[item.label] = item.value);
		return {
			xml: xml,
			document: document,
			survey: survey,
			dataArray: dataArray,
			info: info,
			broId: broId,
			rows: rows,
			series: chooseSeries(rows),
			parameters: flags,
			dissipations: dissipations,
			removedLayers: removedLayers,
			finalDepth: finalDepth,
			verticalOffset: verticalOffset,
			verticalDatum: verticalDatum,
			predrilledDepth: childNumber(trajectory, "predrilledDepth"),
			metadata: metadata,
			type: result && result.type || "bro-cpt",
			version: result && result.version || "",
			view: {
				Overzicht: [overview],
				Meetreeks: rows.map(compactMeasurementRow),
				Parameters: RESULT_FIELDS.filter(field => flags[field.key] !== undefined).map(field => ({
					Parameter: field.label,
					Eenheid: field.unit,
					Gemeten: flags[field.key] ? "ja" : "nee"
				})),
				Dissipatietesten: dissipations.map(test => ({
					Test: test.index,
					Penetratielengte: test.depth,
					Tijdstip: test.time,
					Waarden: test.values
				}))
			}
		};
	}
	function niceMaximum(value) {
		if(!(value > 0)) return 1;
		const exponent = Math.pow(10, Math.floor(Math.log(value) / Math.LN10));
		const fraction = value / exponent;
		return (fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10) * exponent;
	}
	function niceDepthStep(depth) {
		const raw = Math.max(depth, 1) / 10;
		const exponent = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
		const fraction = raw / exponent;
		return (fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10) * exponent;
	}
	function seriesRange(rows, key, preferredMaximum, scale, preferredMinimum) {
		const values = rows.map(row => row[key]).filter(value => value !== null);
		if(scale === "fixed" && preferredMaximum) return {
			minimum: preferredMinimum === undefined ? 0 : preferredMinimum,
			maximum: preferredMaximum
		};
		if(!values.length) return { minimum: 0, maximum: 1 };
		const minimum = Math.min(0, Math.min.apply(Math, values));
		const maximum = Math.max.apply(Math, values);
		return { minimum: minimum, maximum: niceMaximum(maximum > minimum ? maximum : minimum + 1) };
	}
	function pathFor(rows, key, xOf, yOf, depthOf) {
		let path = "";
		let open = false;
		rows.forEach(row => {
			const depth = depthOf ? depthOf(row) : row.plotDepth;
			if(depth === null || row[key] === null) {
				open = false;
				return;
			}
			path += (open ? "L" : "M") + formatNumber(xOf(row[key]), 2).replace(",", ".") + " " +
				formatNumber(yOf(depth), 2).replace(",", ".");
			open = true;
		});
		return path;
	}
	function plotRows(rows, depthOf) {
		depthOf = depthOf || (row => row.plotDepth);
		return rows.slice().sort((left, right) => {
			const leftDepth = depthOf(left);
			const rightDepth = depthOf(right);
			if(leftDepth === null) return rightDepth === null ? left.index - right.index : 1;
			if(rightDepth === null) return -1;
			return leftDepth - rightDepth || left.index - right.index;
		});
	}
	function verticalDepth(row) {
		return row.depth !== null && row.depth !== undefined ? row.depth : row.plotDepth;
	}
	function napOffset(model_) {
		return model_ && typeof model_.verticalOffset === "number" && isFinite(model_.verticalOffset) &&
			/NAP|normaalAmsterdamspeil/i.test(model_.verticalDatum || "") ? model_.verticalOffset : null;
	}
	function axisDomain(models, reference) {
		const depths = models.map(model_ => Math.max.apply(Math,
			model_.rows.map(verticalDepth).filter(value => value !== null).concat([0])));
		if(reference === "nap" && models.every(model_ => napOffset(model_) !== null)) {
			const top = Math.max.apply(Math, models.map(napOffset));
			const bottom = Math.min.apply(Math, models.map((model_, index) => napOffset(model_) - depths[index]));
			return { reference: "nap", top: top, bottom: bottom, span: Math.max(top - bottom, 1) };
		}
		const maximum = Math.max.apply(Math, depths.concat([1]));
		return { reference: "ground", top: 0, bottom: maximum, span: maximum };
	}
	function visibleSeries(model_, options) {
		const selected = options && options.seriesKeys;
		return Array.isArray(selected) ? model_.series.filter(series => selected.indexOf(series.id) !== -1) : model_.series;
	}
	function rangeForSeries(series, models, scale) {
		const rows = models.reduce((all, model_) => {
			const match = model_.series.filter(candidate => candidate.id === series.id)[0];
			return match ? all.concat(model_.rows.map(row => ({ value: row[match.key] }))) : all;
		}, []);
		return seriesRange(rows, "value", series.preferredMaximum, scale, series.preferredMinimum);
	}
	function metadataTarget(item, document) {
		const value = item && (item.source !== undefined ? item.source : item.value);
		return value && typeof value === "object" ? value : document;
	}
	function svg(model_, options) {
		options = options || {};
		const layout = options.layout === "single" ? "single" : "combined";
		const scale = options.scale === "auto" ? "auto" : "fixed";
		const series = visibleSeries(model_, options);
		const compareModel = options.compareMode === "overlay" ? options.compareModel : null;
		const rangeModels = options.rangeModels || [model_].concat(compareModel ? [compareModel] : []);
		const axis = options.axisDomain || axisDomain(rangeModels, options.reference);
		const instanceAttrs = (instance, label, meta) => typeof options.instanceAttrs === "function" ?
			options.instanceAttrs(instance, label, meta) : "";
		const axisWidth = 76;
		const trackWidth = 205;
		const trackGap = 24;
		const metadataWidth = 420;
		const metadataGap = 35;
		const top = layout === "combined" ? 88 : 72;
		const bottom = 42;
		const plotHeight = Math.max(520, Math.min(1300, axis.span * 45));
		const combinedSeries = series.filter(item => item.combinedSide || item.key === "frictionRatio");
		const extraSeries = series.filter(item => combinedSeries.indexOf(item) === -1);
		const combinedTrackWidth = trackWidth * 2 + trackGap;
		const plotWidth = layout === "combined" ? combinedTrackWidth + extraSeries.length * (trackWidth + trackGap) :
			Math.max(1, series.length) * (trackWidth + trackGap) - trackGap;
		const metadataX = axisWidth + plotWidth + metadataGap;
		const width = metadataX + metadataWidth;
		const height = top + plotHeight + bottom;
		const yOf = (value, subject) => top + (axis.reference === "nap" ?
			(axis.top - (napOffset(subject || model_) - value)) / axis.span : value / axis.span) * plotHeight;
		const depthTick = niceDepthStep(axis.span);
		const rows = plotRows(model_.rows, verticalDepth);
		const fraction = (value, range) => {
			const result = (value - range.minimum) / (range.maximum - range.minimum);
			return scale === "fixed" ? Math.max(0, Math.min(1, result)) : result;
		};
		let content = "<svg class='cpt-chart cpt-layout-" + layout + "' xmlns='http://www.w3.org/2000/svg' width='" + width +
			"' height='" + height + "' viewBox='0 0 " + width + " " + height + "'>" +
			"<style>" +
			".cpt-chart{background:#fff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif}" +
			".depth-grid{stroke:#e3e7ea;stroke-width:1;shape-rendering:crispEdges}" +
			".depth-label{fill:#68747d;font-size:11px;text-anchor:end}" +
			".depth-axis-title{fill:#68747d;font-size:11px;text-anchor:middle}" +
			".track-title{fill:#26323c;font-size:13px;font-weight:600}" +
			".track-scale{fill:#7a858e;font-size:10px}" +
			".track-title-right,.track-scale-right{text-anchor:end}" +
			".track-background{fill:#fbfcfd;stroke:#cfd5da;stroke-width:1;shape-rendering:crispEdges}" +
			".track-zero{stroke:#aab3ba;stroke-width:1;stroke-dasharray:3 3}" +
			".series-line{fill:none;stroke-width:1.5;stroke-linejoin:round;stroke-linecap:round;vector-effect:non-scaling-stroke}" +
			".removed-layer rect{fill:rgba(172,128,73,.12);stroke:rgba(132,93,48,.45);stroke-width:1}" +
			".predrilled-line{stroke:#a66b2d;stroke-width:1.5;stroke-dasharray:7 4}" +
			".predrilled-label{fill:#855420;font-size:10px;font-weight:600;paint-order:stroke;stroke:#fff;stroke-width:3px}" +
			".dissipation-marker line{stroke:#db8d19;stroke-width:1.5;stroke-dasharray:4 3}" +
			".dissipation-marker circle{fill:#db8d19;stroke:#fff;stroke-width:2}" +
			".metadata-divider{stroke:#e1e6ea;stroke-width:1;shape-rendering:crispEdges}" +
			".metadata-title{fill:#26323c;font-size:14px;font-weight:600}" +
			".metadata-label{fill:#4b5862;font-size:11px;font-weight:600}" +
			".metadata-value{fill:#26323c;font-size:11px}" +
			"</style><rect class='cpt-canvas' width='100%' height='100%' fill='#fff'/>";
		if(layout === "combined") {
			content += "<rect class='track-background cpt-combined-track' fill='#fbfcfd' stroke='#cfd5da' " +
				"stroke-width='1' x='" + axisWidth + "' y='" + top + "' width='" + combinedTrackWidth +
				"' height='" + plotHeight + "'/>";
			extraSeries.forEach((series, index) => {
				const x = axisWidth + combinedTrackWidth + trackGap + index * (trackWidth + trackGap);
				content += "<rect class='track-background' fill='#fbfcfd' stroke='#cfd5da' stroke-width='1' x='" +
					x + "' y='" + top + "' width='" + trackWidth + "' height='" + plotHeight + "'/>";
			});
		} else series.forEach((series, index) => {
			const x = axisWidth + index * (trackWidth + trackGap);
			content += "<rect class='track-background' fill='#fbfcfd' stroke='#cfd5da' stroke-width='1' x='" + x +
				"' y='" + top + "' width='" + trackWidth + "' height='" + plotHeight + "'/>";
		});
		const tickStart = axis.reference === "nap" ? Math.floor(axis.top / depthTick) * depthTick : 0;
		for(let tick = tickStart; axis.reference === "nap" ? tick >= axis.bottom - depthTick / 100 :
			tick <= axis.bottom + depthTick / 100; tick += axis.reference === "nap" ? -depthTick : depthTick) {
			const y = axis.reference === "nap" ? top + (axis.top - tick) / axis.span * plotHeight : yOf(tick);
			content += "<line class='depth-grid' x1='" + axisWidth + "' y1='" + y + "' x2='" +
				(axisWidth + plotWidth) + "' y2='" + y + "'/><text class='depth-label' x='" +
				(axisWidth - 10) + "' y='" + (y + 4) + "'>" + escapeHtml(formatNumber(tick)) +
				(axis.reference === "nap" ? " m NAP" : " m") + "</text>";
		}
		content += "<text class='depth-axis-title' transform='translate(17 " + (top + plotHeight / 2) +
			") rotate(-90)'>" + (axis.reference === "nap" ? "Hoogte t.o.v. NAP" : "Diepte onder maaiveld") + "</text>";
		model_.removedLayers.forEach(layer => {
			const y = yOf(layer.upper);
			const layerHeight = Math.max(2, yOf(layer.lower) - y);
			content += "<g class='removed-layer'" + instanceAttrs(layer.source, "Open verwijderde laag", {
				type: "Verwijderde laag", label: formatNumber(layer.upper) + "–" + formatNumber(layer.lower) + " m",
				parent: model_.document
			}) + "><rect x='" + axisWidth + "' y='" + y + "' width='" + plotWidth + "' height='" +
				layerHeight + "'/><title>Verwijderde laag " + escapeHtml(layer.description) + "</title></g>";
		});
		if(model_.predrilledDepth !== null) {
			const y = yOf(model_.predrilledDepth);
			content += "<line class='predrilled-line' x1='" + axisWidth + "' y1='" + y + "' x2='" +
				(axisWidth + plotWidth) + "' y2='" + y + "'/><text class='predrilled-label' x='" +
				(axisWidth + 7) + "' y='" + (y - 6) + "'>voorgeboord tot " +
				escapeHtml(formatNumber(model_.predrilledDepth)) + " m</text>";
		}
		function renderSeries(series, x, width_, reverse, titleY) {
			const range = rangeForSeries(series, rangeModels, scale);
			const xOf = value => reverse ? x + width_ - fraction(value, range) * width_ :
				x + fraction(value, range) * width_;
			const titleX = reverse ? x + width_ : x;
			const anchorClass = reverse ? " track-title-right" : "";
			content += "<g class='cpt-series cpt-series-" + escapeHtml(series.key) + "'" +
				instanceAttrs(model_.dataArray, "Open CPT-meetreeks", {
					type: "CPT meetreeks", label: series.label, parent: model_.survey
				}) + "><text class='track-title" + anchorClass + "' x='" + titleX + "' y='" + titleY + "'>" +
				escapeHtml(series.label) + "</text><text class='track-scale" + (reverse ? " track-scale-right" : "") +
				"' x='" + titleX + "' y='" + (titleY + 17) + "'>" + escapeHtml(formatNumber(range.minimum)) +
				" – " + escapeHtml(formatNumber(range.maximum)) + " " + escapeHtml(series.unit) + "</text>";
			content += "<path class='series-line' fill='none' style='stroke:" + series.color +
				(series.dash ? ";stroke-dasharray:" + series.dash : "") + "' d='" +
				pathFor(rows, series.key, xOf, yOf, verticalDepth) + "'/>";
			if(compareModel) {
				const compared = compareModel.series.filter(item => item.id === series.id)[0];
				if(compared) content += "<path class='series-line cpt-comparison-line' fill='none' style='stroke:" +
					series.color + ";stroke-dasharray:2 3;stroke-opacity:.75' d='" +
					pathFor(plotRows(compareModel.rows, verticalDepth), compared.key, xOf,
						value => yOf(value, compareModel), verticalDepth) + "'/>";
			}
			content += "</g>";
		}
		if(layout === "combined") {
			const halfWidth = (combinedTrackWidth - trackGap) / 2;
			combinedSeries.forEach(series => {
				const right = series.combinedSide === "right" || series.key === "frictionRatio";
				const titleY = series.key === "localFriction" || series.key === "inclinationResultant" ? 49 : 17;
				renderSeries(series, right ? axisWidth + halfWidth + trackGap : axisWidth, halfWidth, right, titleY);
			});
			extraSeries.forEach((series, index) => {
				const x = axisWidth + combinedTrackWidth + trackGap + index * (trackWidth + trackGap);
				renderSeries(series, x, trackWidth, false, 25);
			});
		} else series.forEach((series, index) => {
			const x = axisWidth + index * (trackWidth + trackGap);
			const range = rangeForSeries(series, rangeModels, scale);
			const xOf = value => x + fraction(value, range) * trackWidth;
			content += "<g class='cpt-series cpt-series-" + escapeHtml(series.key) + "'" +
				instanceAttrs(model_.dataArray, "Open CPT-meetreeks", {
					type: "CPT meetreeks", label: series.label, parent: model_.survey
				}) + "><text class='track-title' x='" + x + "' y='25'>" + escapeHtml(series.label) +
				"</text><text class='track-scale' x='" + x + "' y='46'>" +
				escapeHtml(formatNumber(range.minimum)) + " – " + escapeHtml(formatNumber(range.maximum)) + " " +
				escapeHtml(series.unit) + "</text><line class='track-zero' x1='" +
				xOf(0) + "' y1='" + top + "' x2='" + xOf(0) + "' y2='" + (top + plotHeight) + "'/>";
			content += "<path class='series-line' fill='none' style='stroke:" + series.color +
				(series.dash ? ";stroke-dasharray:" + series.dash : "") + "' d='" +
				pathFor(rows, series.key, xOf, yOf, verticalDepth) + "'/>";
			if(compareModel) {
				const compared = compareModel.series.filter(item => item.id === series.id)[0];
				if(compared) content += "<path class='series-line cpt-comparison-line' fill='none' style='stroke:" +
					series.color + ";stroke-dasharray:2 3;stroke-opacity:.75' d='" +
					pathFor(plotRows(compareModel.rows, verticalDepth), compared.key, xOf,
						value => yOf(value, compareModel), verticalDepth) + "'/>";
			}
			content += "</g>";
		});
		model_.dissipations.filter(test => test.depth !== null).forEach(test => {
			const y = yOf(test.depth);
			content += "<g class='dissipation-marker'" + instanceAttrs(test.source,
				"Open dissipatietest " + test.index, { type: "Dissipatietest", label: formatNumber(test.depth) + " m",
					parent: model_.survey }) + "><line x1='" + axisWidth + "' y1='" + y + "' x2='" +
				(axisWidth + plotWidth) + "' y2='" + y + "'/><circle cx='" + (axisWidth + plotWidth) +
				"' cy='" + y + "' r='5'/><title>Dissipatietest op " + escapeHtml(formatNumber(test.depth)) +
				" m</title></g>";
		});
		content += "<line class='metadata-divider' x1='" + (metadataX - 20) + "' y1='18' x2='" +
			(metadataX - 20) + "' y2='" + (height - 18) + "'/><g class='profile-metadata'>";
		content += "<text class='metadata-title' x='" + metadataX + "' y='25'>Geotechnisch sondeeronderzoek</text>";
		model_.metadata.forEach((item, index) => {
			const y = top + index * 24;
			const isId = item.label === "ID";
			const linksToBroLoket = isId && isBroId(item.value);
			content += (linksToBroLoket ? "<a class='metadata-row bro-id-link'" + broLoketLinkAttrs(item.value) :
				"<g class='metadata-row'" + instanceAttrs(metadataTarget(item, model_.document),
				"Open " + item.label, { type: "CPT detail", label: item.label, direct: true })) +
				"><text class='metadata-label' x='" + metadataX + "' y='" + y + "'>" +
				escapeHtml(item.label) + ":</text><text class='metadata-value' x='" + (metadataX + 145) +
				"' y='" + y + "'>" + escapeHtml(item.value) + "</text>" + (linksToBroLoket ? "</a>" : "</g>");
		});
		content += "</g></svg>";
		return content;
	}
	function render(model_, options) {
		options = options || {};
		const instanceAttrs = (instance, label, meta) => typeof options.instanceAttrs === "function" ?
			options.instanceAttrs(instance, label, meta) : "";
		if(!model_ || !model_.rows.length) {
			return "<div class='cpt-empty'>Geen CPT-meetreeks gevonden in dit document.</div>";
		}
		const compared = options.compareModel && options.compareModel.rows.length ? options.compareModel : null;
		const models = compared ? [model_, compared] : [model_];
		const sharedOptions = Object.assign({}, options, {
			axisDomain: axisDomain(models, options.reference),
			rangeModels: models
		});
		const series = visibleSeries(model_, options);
		const summary = [
			model_.broId ? (isBroId(model_.broId) ? "<a class='cpt-preview-id bro-id-link'" +
				broLoketLinkAttrs(model_.broId) + "><strong>" + escapeHtml(model_.broId) + "</strong></a>" :
				"<strong class='cpt-preview-id'" + instanceAttrs(model_.document, "Open ID",
					{ type: "CPT detail", label: model_.broId, direct: true }) + ">" +
					escapeHtml(model_.broId) + "</strong>") : "",
			escapeHtml(titleCase(model_.info.messageKind)),
			model_.rows.length + " meetpunten",
			formatNumber(model_.finalDepth) + " m"
		].filter(Boolean).join("<span class='cpt-separator'>·</span>");
		const chart = compared && options.compareMode === "side" ?
			"<div class='cpt-compare-panels'>" + models.map(subject =>
				"<section class='cpt-compare-panel'><div class='cpt-compare-title'>" +
				escapeHtml(subject.broId || "CPT") + "</div>" + svg(subject,
					Object.assign({}, sharedOptions, { compareModel: null,
						instanceAttrs: subject === model_ ? options.instanceAttrs : null })) + "</section>").join("") + "</div>" :
			(compared ? "<div class='cpt-compare-title'>" + escapeHtml(model_.broId || "CPT") +
				" · " + escapeHtml(compared.broId || "CPT") + " (gestreept)</div>" : "") +
			svg(model_, sharedOptions);
		return "<div class='cpt-preview-header'>" + summary + "</div>" +
			"<div class='cpt-preview-scroll'>" + chart + "</div>" +
			"<div class='cpt-legend'>" + series.map(series => "<span><i style='background:" +
				series.color + (series.dash ? ";background:repeating-linear-gradient(90deg," + series.color +
					" 0 6px,transparent 6px 10px)" : "") + "'></i>" + escapeHtml(series.label) + " (" +
				escapeHtml(series.unit) + ")</span>").join("") +
			(compared && options.compareMode === "overlay" ? "<span>Gestreept: " +
				escapeHtml(compared.broId || "vergelijking") + "</span>" : "") +
			(model_.dissipations.length ? "<span class='dissipation'><i></i>Dissipatietest</span>" : "") + "</div>";
	}

	return {
		NIL_VALUE: NIL_VALUE,
		RESULT_FIELDS: RESULT_FIELDS,
		SERIES: SERIES,
		descendants: descendants,
		directValues: directValues,
		documentInfo: documentInfo,
		model: model,
		axisDomain: axisDomain,
		escapeHtml: escapeHtml,
		napOffset: napOffset,
		parseResultRows: parseResultRows,
		plotRows: plotRows,
		render: render,
		svg: svg,
		textOf: textOf,
		xmlOf: xmlOf
	};
});
