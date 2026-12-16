define(function(require) {
	
	const rxe = require("veldapps-xml/index").replaceXmlEntities;
	
	// const lookup = (str) => require("../../lookup")(str);
	// const guess = (obj) => require("../../guess")(obj);
	const joinNames = (names, ch) => names.filter(v => v).map(v=>js.nameOf(v)).join(ch || ": ");
	const types = ["analysisType", "samplingMethod", "samplingQuality"];

	const depthType = (obj) => types.reduce((r, key) => r ? r : obj["bhrgtcom:" + key], 0);
	const measurement = (obj) => {
		var t = obj['#text'], u = obj['@_uom'];
		return (obj.hasOwnProperty("#text") && u) ? js.sf("%s %s", rxe(t), u) : undefined;
	};

	require("js/nameOf").methods.push(
		measurement,
		(obj) => {
			if(obj.hasOwnProperty("bhrgtcom:lowerBoundary")) {
				return joinNames([obj['bhrgtcom:upperBoundary'], obj['bhrgtcom:lowerBoundary']]);
			}
		},
		(obj) => {
			if(obj.hasOwnProperty("bhrgtcom:beginDepth")) {
				const type = depthType(obj);
				if(type) {
					return js.sf("%n-%n - %n",
						// js.get("bhrgtcom:beginDepth.#text", obj),
						obj['bhrgtcom:beginDepth'], 
						obj['bhrgtcom:endDepth'], 
						type);
				}
				const soil = obj['bhrgtcom:soil'];
				if(soil) {
					return js.sf("%n-%n - %n",
						// js.get("bhrgtcom:beginDepth.#text", obj),
						obj['bhrgtcom:beginDepth'], 
						obj['bhrgtcom:endDepth'], 
						obj['bhrgtcom:geotechnicalSoilName']);
				}
				return js.sf("%n-%n", obj['bhrgtcom:beginDepth'],  obj['bhrgtcom:endDepth']);
			}
		},
		(obj) => {
			obj = js.get("bhrgtcom:determinationResult.bhrgtcom:waterContent", obj);
			return obj && measurement(obj);
		}
	);
});