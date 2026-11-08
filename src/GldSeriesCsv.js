define(["papaparse", "./GldFullCsv"], function(Papa, GldFullCsv) {

	const PROFILE = "veldapps-imbro/profiles/gld-series-csv";
	const FACET_URI = "veldapps-imbro/Tabs<Document.bro-gld/series>";
	const HEADERS = ["Tijdstip", "Voorlopige Waarde [m]", "Voorlopige Opmerking",
		"Beoordeelde Waarde [m]", "Beoordeelde Opmerking", "Controle Waarde [m]",
		"Controle Opmerking", "Onbekend Waarde [m]", "Onbekend Opmerking"];
	const FIELDS = ["voorlopig", "beoordeeld", "controle", "onbekend"];
	const COLORS = ["#387fd9", "#d4a000", "#2ea043", "#dc3545"];
	const PAPA_OPTIONS = GldFullCsv.PAPA_OPTIONS;

	function text(value) {
		return String(value === undefined || value === null ? "" : value).replace(/^\ufeff/, "").trim();
	}
	function isHeader(row) {
		return row && row.length === HEADERS.length && HEADERS.every((name, index) =>
			text(row[index]).toLowerCase() === name.toLowerCase());
	}
	function isGldSeriesText(value) {
		const line = String(value || "").replace(/^\ufeff/, "").split(/\r\n|\n|\r/, 1)[0];
		return isHeader(Papa.parse(line, PAPA_OPTIONS).data[0]);
	}
	function parseRows(rows, source) {
		if(!isHeader(rows && rows[0])) {
			throw new Error("Geen geldig BRO GLD series CSV-bestand.");
		}
		const measurements = [];
		rows.slice(1).forEach((row, index) => {
			if(!row.some(value => text(value))) return;
			const timestamp = new Date(text(row[0]));
			if(isNaN(timestamp.getTime())) {
				throw new Error("Ongeldig tijdstip op regel " + (index + 2) + ".");
			}
			const measurement = { tijdstip: timestamp };
			FIELDS.forEach((field, fieldIndex) => {
				const raw = text(row[1 + fieldIndex * 2]).replace(",", ".");
				const value = raw === "" ? null : Number(raw);
				if(value !== null && !isFinite(value)) {
					throw new Error("Ongeldige waterstand op regel " + (index + 2) + ".");
				}
				measurement[field] = value;
				measurement[field + "Opmerking"] = text(row[2 + fieldIndex * 2]);
			});
			measurements.push(measurement);
		});
		const root = { Metingen: measurements };
		return {
			type: "bro-gld/series",
			profile: PROFILE,
			facetUri: FACET_URI,
			specificFacetUri: FACET_URI,
			root: root,
			view: root,
			rows: measurements,
			headers: Object.keys(measurements[0] || {}),
			meta: { gldSeriesCsv: { source: GldFullCsv.fileName(source), unit: "m" } },
			capabilities: { csv: true, bro: true, gld: true, rows: true, timeSeries: true, view: true }
		};
	}
	function parse(value, source) {
		const csv = typeof value === "string" ? Papa.parse(value, PAPA_OPTIONS) : value;
		const result = parseRows(Array.isArray(csv) ? csv : csv.data, source);
		if(!Array.isArray(csv)) {
			result.csv = csv;
			result.errors = csv.errors || [];
		}
		return result;
	}
	function previewModel(parsed) {
		const root = parsed && (parsed.root || parsed.view || parsed) || {};
		const measurements = root.Metingen || [];
		const points = measurements.map(measurement => {
			const point = { date: new Date(measurement.tijdstip) };
			FIELDS.forEach(field => {
				point[field] = measurement[field];
				point[field + "Remark"] = measurement[field + "Opmerking"];
			});
			return point;
		}).filter(point => !isNaN(point.date.getTime()) &&
			FIELDS.some(field => typeof point[field] === "number" && isFinite(point[field])))
			.sort((left, right) => left.date - right.date);
		return {
			points: points,
			observations: [],
			series: FIELDS.map((field, index) => ({
				field: field, title: HEADERS[1 + index * 2], color: COLORS[index]
			}))
		};
	}

	return {
		PROFILE: PROFILE,
		FACET_URI: FACET_URI,
		HEADERS: HEADERS,
		PAPA_OPTIONS: PAPA_OPTIONS,
		isGldSeriesText: isGldSeriesText,
		parse: parse,
		parseRows: parseRows,
		previewModel: previewModel
	};
});
