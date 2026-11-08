"use veldapps-imbro/Gld, amcharts, amcharts.serial";

const Gld = require("veldapps-imbro/Gld");

const GLD_CHART_COLOR = "rgb(56, 121, 217)";

function rootFor(component) {
	return component.up("Tabs<Document>:root") || component.up(":root") || component;
}
function isGldResult(result) {
	const type = String(result && result.type || "");
	return type === "bro-gld" || type.startsWith("bro-gld/");
}
function applyGldView(root, result) {
	const model = Gld.model(result);
	let reflected;

	root.vars("document.bro.gld.model", model);
	result.view = model.view;
	root.vars("parser-document-result", result);
	const setDataView = root.vars(["document.setDataView"]);
	if(setDataView instanceof Function) {
		reflected = setDataView(model.view);
	} else {
		const alphaview = root.qs("#alphaview");
		const reflect = alphaview && alphaview.qs("#reflect");
		root.vars("parser-document-root", model.view);
		if(alphaview) {
			alphaview.vars("sel", [model.view]);
			reflected = reflect && reflect.execute([model.view]);
		}
	}
	root.vars("document.bro.gld.reflectReady", Promise.resolve(reflected));
	return model;
}
function refreshGldPreview(root) {
	const result = root.vars("parser-document-result") || {};
	if(!isGldResult(result)) return null;
	applyGldView(root, result);
	const rows = renderGldPreview(root);
	return Promise.resolve(root.vars("document.bro.gld.reflectReady")).then(() => rows);
}
function measurementDate(value) {
	const date = new Date(String(value || ""));
	return isNaN(date.getTime()) ? null : date;
}
function chartRows(model) {
	return model.measurements.map((row, index) => ({
		date: measurementDate(row.Tijdstip),
		index: index,
		observationId: row["Observatie-ID"],
		value: typeof row.Grondwaterstand === "number" ?
			row.Grondwaterstand : parseFloat(String(row.Grondwaterstand).replace(",", "."))
	})).filter(row => row.date && isFinite(row.value))
		.sort((left, right) => left.date.getTime() - right.date.getTime() || left.index - right.index);
}
function scheduleGldPreviewRender(root, delay) {
	if(!isGldResult(root.vars("parser-document-result") || {})) return null;
	const render = () => {
		try {
			return renderGldPreview(root);
		} catch(error) {
			root.app().print("bro-gld.preview", error);
		}
	};
	if(root.setTimeout instanceof Function) {
		root.setTimeout("render-bro-gld-preview", render, delay || 0);
	} else {
		setTimeout(render, delay || 0);
	}
}
function renderGldPreview(root) {
	const result = root.vars("parser-document-result") || {};
	if(!isGldResult(result)) return null;
	const preview = root.qs("#preview");
	const host = root.qs("#bro-gld-preview-chart") || preview;
	const node = host && host.getNode && host.getNode();
	const model = root.vars("document.bro.gld.model") ||
		Gld.model(result);
	const rows = chartRows(model);
	const unit = model.header.Eenheid || "";
	const current = preview && preview.vars("document.bro.gld.chart");

	if(current && current.clear instanceof Function) {
		current.clear();
		preview.vars("document.bro.gld.chart", null);
	}
	if(!node) {
		return rows;
	}
	node.innerHTML = "<div class='bro-gld-chart'></div>";
	const chartNode = node.querySelector(".bro-gld-chart");
	if(!rows.length) {
		chartNode.innerHTML = "<div class='bro-gld-empty'>Geen grondwaterstanden gevonden voor deze grafiek.</div>";
		return rows;
	}
	if(typeof AmCharts === "undefined" || !(AmCharts.makeChart instanceof Function)) {
		chartNode.innerHTML = "<div class='bro-gld-empty'>AmCharts is niet beschikbaar.</div>";
		return rows;
	}

	preview.vars("document.bro.gld.chart", AmCharts.makeChart(chartNode, {
		type: "serial",
		categoryField: "date",
		dataProvider: rows,
		graphs: [{
			id: "bro-gld-groundwater-level",
			title: "Grondwaterstand" + (unit ? " (" + unit + ")" : ""),
			valueField: "value",
			type: "line",
			lineThickness: 2,
			lineColor: GLD_CHART_COLOR,
			bullet: "round",
			bulletBorderAlpha: 1,
			bulletBorderColor: GLD_CHART_COLOR,
			bulletColor: "#FFFFFF",
			bulletSize: 4,
			hideBulletsCount: 100,
			connect: true,
			useLineColorForBulletBorder: true,
			balloonText: "<b>[[title]]</b><br>Observatie: [[observationId]]<br>[[category]]" +
				"<br><span style='font-size:16px;'>[[value]]" +
				(unit ? " " + unit : "") + "</span>"
		}],
		valueAxes: [{
			id: "bro-gld-value-axis",
			title: "Grondwaterstand" + (unit ? " (" + unit + ")" : ""),
			axisAlpha: 0.65,
			gridAlpha: 0.15
		}],
		categoryAxis: {
			parseDates: true,
			type: "date",
			minPeriod: "mm",
			dashLength: 1,
			minorGridEnabled: true,
			equalSpacing: false
		},
		chartCursor: {
			categoryBalloonEnabled: true,
			categoryBalloonDateFormat: "YYYY-MM-DD JJ:NN",
			color: "black",
			cursorAlpha: 0.5,
			cursorColor: "#e0e0e0",
			valueLineEnabled: true,
			valueLineBalloonEnabled: true,
			valueLineAlpha: 0.2,
			valueBalloonsEnabled: true,
			valueZoomable: true
		},
		chartScrollbar: {
			oppositeAxis: false,
			offset: 30,
			backgroundAlpha: 0.1,
			backgroundColor: "#888888",
			autoGridCount: true,
			color: "transparent",
			graphFillAlpha: 0,
			graphLineAlpha: 0.5,
			scrollbarHeight: 20,
			selectedBackgroundAlpha: 1,
			selectedBackgroundColor: "white",
			selectedGraphFillAlpha: 0,
			selectedGraphLineAlpha: 1,
			graph: "bro-gld-groundwater-level"
		},
		legend: {
			markerDisabledColor: "gray",
			useGraphSettings: true
		},
		mouseWheelZoomEnabled: true,
		mouseWheelScrollEnabled: false,
		precision: 3
	}));
	return rows;
}
function activateGldFacet(action) {
	const root = rootFor(action);
	const result = root.vars("parser-document-result") || {};
	if(!isGldResult(result)) return null;
	root.vars("document.facet", "bro.gld");
	root.vars("document.refreshOwnsData", true);
	root.vars("document.getSpecificFacet", null);
	root.vars("document.applySpecificFacet", null);
	root.vars("document.refreshPreview", refreshGldPreview);
	root.vars("document.bro.gld.refreshPreview", refreshGldPreview);
	root.vars("document.bro.gld.renderPreview", renderGldPreview);
	applyGldView(root, result);
	root.qs("#tab-preview").show();
	scheduleGldPreviewRender(root, 100);
}

[["./Tabs<Document.bro>"], {
	vars: {
		document: {
			"activate-facet": activateGldFacet,
			facet: "bro.gld",
			getSpecificFacet: null,
			applySpecificFacet: null,
			bro: {
				gld: {
					activate: activateGldFacet,
					refreshPreview: refreshGldPreview,
					renderPreview: renderGldPreview
				}
			}
		}
	}
}, [
	["#preview", {
		css: {
			"& .bro-gld-chart": "width:100%;height:100%;min-height:280px;background:white;",
			"& .bro-gld-empty": "padding:40px;text-align:center;color:#777;font-size:16px;"
		},
		onRender() {
			if(this.isVisible && this.isVisible()) {
				scheduleGldPreviewRender(rootFor(this), 100);
			}
		}
	}, [
		["vcl/ui/Panel", ("bro-gld-preview-chart"), {
			align: "client"
		}]
	]],
	["#tabs-sections", {
		onChange(newTab) {
			const result = this.inherited(arguments);
			if(result !== false && newTab === this.ud("#tab-preview")) {
				scheduleGldPreviewRender(rootFor(this), 100);
			}
			return result;
		}
	}]
]];
