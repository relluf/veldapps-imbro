"use js, ol, proj4, veldapps-ol/proj/RD, bxv/Layers, bxv/Parser, bxv/Collectors, veldapps-xml/index, veldapps-imbro/BhrGt, veldapps-imbro/Gmw, blocks/Factory!blocks/prototypes/Column.message";

const ol = require("ol");
const proj4 = require("proj4");
const Layers = require("bxv/Layers");
const Parser = require("bxv/Parser");
const Collectors = require("bxv/Collectors");
const Xml = require("veldapps-xml/index");
const BhrGt = require("veldapps-imbro/BhrGt");
const Gmw = require("veldapps-imbro/Gmw");
const MessageColumn = require("blocks/Factory!blocks/prototypes/Column.message");
require("veldapps-ol/proj/RD");
const collectObjectsForKeys = Xml.collectObjectsForKeys;
const collectValuesForKeys = Xml.collectValuesForKeys;
const coordinatePairsFromText = Xml.coordinatePairsFromText;
const srsNameOf = Xml.srsNameOf;
const textOf = Xml.textOf;

const locale = window.locale.prefixed("Document");
const TARGET_PROJECTION = "EPSG:28992";
const BRO_FACETS = {
	"bro-bhr": "veldapps-imbro/Tabs<Document.bro.bhr>",
	"bro-bhr-gt": "veldapps-imbro/Tabs<Document.bro.bhrgt>",
	"bro-cpt": "veldapps-imbro/Tabs<Document.bro.cpt>",
	"bro-gmn": "veldapps-imbro/Tabs<Document.bro.gmn>",
	"bro-gmw": "veldapps-imbro/Tabs<Document.bro.gmw>",
	"bro-gld": "veldapps-imbro/Tabs<Document.bro.gld>",
	"bro-gld/sr": "veldapps-imbro/Tabs<Document.bro.gld.sr>",
	"bro-sad": "veldapps-imbro/Tabs<Document.bro.sad>"
};
const BRO_XML_NAMESPACES = Object.assign({}, Parser.XML_NAMESPACES, {
	"isbhr": (Parser.XML_NAMESPACES.isbhr || []).concat([
		"http://www.broservices.nl/xsd/isbhr/2.0"
	]),
	"isbhrgt": (Parser.XML_NAMESPACES.isbhrgt || []).concat([
		"http://www.broservices.nl/xsd/isbhr-gt/1.0",
		"http://www.broservices.nl/xsd/isbhr-gt/2.0",
		"http://www.broservices.nl/xsd/isbhr-gt/2.1"
	]),
	"dsbhrgt": (Parser.XML_NAMESPACES.dsbhrgt || []).concat([
		"http://www.broservices.nl/xsd/dsbhr-gt/2.0",
		"http://www.broservices.nl/xsd/dsbhr-gt/2.1"
	]),
	"bhrcom": (Parser.XML_NAMESPACES.bhrcom || []).concat([
		"http://www.broservices.nl/xsd/bhrcommon/2.0"
	]),
	"bhrgtcom": (Parser.XML_NAMESPACES.bhrgtcom || []).concat([
		"http://www.broservices.nl/xsd/bhrgtcommon/1.0",
		"http://www.broservices.nl/xsd/bhrgtcommon/2.0",
		"http://www.broservices.nl/xsd/bhrgtcommon/2.1"
	]),
	"iscpt": (Parser.XML_NAMESPACES.iscpt || []).concat([
		"http://www.broservices.nl/xsd/iscpt/1.0",
		"http://www.broservices.nl/xsd/iscpt/1.1"
	]),
	"dscpt": (Parser.XML_NAMESPACES.dscpt || []).concat([
		"http://www.broservices.nl/xsd/dscpt/1.0",
		"http://www.broservices.nl/xsd/dscpt/1.1"
	]),
	"cptcom": (Parser.XML_NAMESPACES.cptcom || []).concat([
		"http://www.broservices.nl/xsd/cptcommon/1.0",
		"http://www.broservices.nl/xsd/cptcommon/1.1"
	]),
	"isgmn": (Parser.XML_NAMESPACES.isgmn || []).concat([
		"http://www.broservices.nl/xsd/isgmn/1.0"
	]),
	"dsgmn": (Parser.XML_NAMESPACES.dsgmn || []).concat([
		"http://www.broservices.nl/xsd/dsgmn/1.0"
	]),
	"gmncom": (Parser.XML_NAMESPACES.gmncom || []).concat([
		"http://www.broservices.nl/xsd/gmncommon/1.0"
	]),
	"issad": (Parser.XML_NAMESPACES.issad || []).concat([
		"http://www.broservices.nl/xsd/issad/1.0",
		"http://www.broservices.nl/xsd/issad/1.1"
	]),
	"dssad": (Parser.XML_NAMESPACES.dssad || []).concat([
		"http://www.broservices.nl/xsd/dssad/1.0",
		"http://www.broservices.nl/xsd/dssad-internal/1.1"
	]),
	"sadcom": [
		"http://www.broservices.nl/xsd/sadcommon/1.0",
		"http://www.broservices.nl/xsd/sadcommon/1.1",
		"http://www.broservices.nl/xsd/sadcommon-internal/1.1"
	]
});
function broFacetUri(facet, root) {
	const registered = root && root.vars && root.vars(["document.facetUris." + facet]);
	return registered || BRO_FACETS[facet] || null;
}
function normalizeBroSourceIdentity(value) {
	value = String(value === undefined || value === null ? "" : value).trim().replace(/^#?[_-]?/, "");
	const guid = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.exec(value);
	if(guid) return guid[0].toLowerCase();
	const broId = /\b[A-Z]{3}[A-Z0-9-]{5,}\b/i.exec(value);
	return broId ? broId[0].toUpperCase() : "";
}
function resolveBroSourceIdentity(context) {
	const session = context && context.session;
	const cursor = context && context.cursor;
	if(!session || !cursor || !(session.getLine instanceof Function)) return "";
	const line = String(session.getLine(cursor.row) || "");
	const tokens = [];
	const pattern = /(?:gml:id|xlink:href)\s*=\s*(["'])([^"']+)\1|\b(?:[A-Z]{3}[A-Z0-9-]{5,}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\b/ig;
	let match;
	while((match = pattern.exec(line))) {
		const raw = match[2] || match[0];
		const valueOffset = match[2] ? match.index + match[0].indexOf(match[2]) : match.index;
		tokens.push({
			key: normalizeBroSourceIdentity(raw),
			value: raw,
			range: { start: { row: cursor.row, column: valueOffset }, end: { row: cursor.row, column: valueOffset + raw.length } }
		});
	}
	const explicit = tokens.filter(token => token.key && cursor.column >= token.range.start.column &&
		cursor.column <= token.range.end.column)[0];
	if(explicit) return explicit;
	const element = /<[^>]*?(?:broId|objectIdAccountableParty)[^>]*>\s*([^<\s]+)\s*</i.exec(line);
	const key = normalizeBroSourceIdentity(element && element[1]);
	return key ? { key: key, value: element[1] } : "";
}
function focusBroPreviewIdentity(identity, context) {
	const root = context && context.root;
	const focusBookmark = root && root.vars(["document.sourceIdentity.focusBookmark"]);
	const bookmarked = focusBookmark instanceof Function && focusBookmark(root, identity);
	return !!bookmarked;
}
function getSpecificBroFacetUri(result, opts) {
	const type = result && result.type || "";
	if(type === "bro-bhr" || type.startsWith("bro-bhr/")) {
		return broFacetUri("bro-bhr", opts && opts.root);
	}
	if(type === "bro-bhr-gt" || type.startsWith("bro-bhr-gt/")) {
		return broFacetUri("bro-bhr-gt", opts && opts.root);
	}
	if(type === "bro-cpt" || type.startsWith("bro-cpt/")) {
		return broFacetUri("bro-cpt", opts && opts.root);
	}
	if(type === "bro-gmn" || type.startsWith("bro-gmn/")) {
		return broFacetUri("bro-gmn", opts && opts.root);
	}
	if(type === "bro-gmw" || type.startsWith("bro-gmw/")) {
		return broFacetUri("bro-gmw", opts && opts.root);
	}
	if(type === "bro-gld/sr" || type.startsWith("bro-gld/sr/")) {
		return broFacetUri("bro-gld/sr", opts && opts.root);
	}
	if(type === "bro-gld" || type.startsWith("bro-gld/")) {
		return broFacetUri("bro-gld", opts && opts.root);
	}
	if(type === "bro-sad" || type.startsWith("bro-sad/")) {
		return broFacetUri("bro-sad", opts && opts.root);
	}
	return null;
}
function applySpecificBroFacet(root, result, applyDocumentFacet) {
	const uri = getSpecificBroFacetUri(result, { root: root });
	if(!uri || !(applyDocumentFacet instanceof Function)) {
		return null;
	}
	result.facetUri = uri;
	root.vars("parser-document-result", result);
	return applyDocumentFacet(root, uri)
		.catch(e => window.console.error("Error applying BRO-specific document facet", uri, e));
}
function closeRing(coordinates) {
	const first = coordinates[0];
	const last = coordinates[coordinates.length - 1];
	if(first && last && (first[0] !== last[0] || first[1] !== last[1])) {
		coordinates = coordinates.concat([[first[0], first[1]]]);
	}
	return coordinates;
}
function isWgs84Coordinate(coordinate) {
	const x = coordinate[0], y = coordinate[1];
	return x >= 3 && x <= 8 && y >= 50 && y <= 54;
}
function isWgs84AxisFlippedCoordinate(coordinate) {
	const x = coordinate[0], y = coordinate[1];
	return x >= 50 && x <= 54 && y >= 3 && y <= 8;
}
function normalizeWgs84Coordinate(coordinate) {
	return isWgs84AxisFlippedCoordinate(coordinate) ? [coordinate[1], coordinate[0]] : coordinate;
}
function transformCoordinateToRD(coordinate, srsName) {
	if(!srsName || srsName.includes("28992")) {
		return isWgs84Coordinate(coordinate) || isWgs84AxisFlippedCoordinate(coordinate) ?
			proj4("EPSG:4326", TARGET_PROJECTION, normalizeWgs84Coordinate(coordinate)) :
			coordinate;
	}
	return proj4("EPSG:4326", TARGET_PROJECTION, normalizeWgs84Coordinate(coordinate));
}
function transformCoordinatesToRD(coordinates, srsName) {
	return coordinates.map(coordinate => transformCoordinateToRD(coordinate, srsName));
}
function geometryOf(obj) {
	return js.get("immetingen:geometry", obj) ||
		js.get("imsikb0101:geometry", obj) ||
		js.get("geometry", obj) ||
		js.get("bhrgtcom:location", obj) ||
		js.get("bhrcom:location", obj) ||
		js.get("gmwcom:location", obj) ||
		js.get("brocom:deliveredLocation", obj) ||
		js.get("brocom:standardizedLocation", obj) ||
		js.get("deliveredLocation.location", obj) ||
		js.get("standardizedLocation", obj) ||
		js.get("location", obj) ||
		(js.get("gml:Point", obj) || js.get("Point", obj) ||
			js.get("gml:Polygon", obj) || js.get("Polygon", obj) ||
			js.get("gml:MultiSurface", obj) || js.get("MultiSurface", obj) ||
			obj["gml:pos"] || obj.pos || obj["gml:posList"] || obj.posList ? obj : null);
}
function pointGeometryFrom(geometry) {
	if(!geometry) return null;
	const point = js.get("gml:Point", geometry) || js.get("Point", geometry) || geometry;
	const srsName = srsNameOf(point) || srsNameOf(geometry);
	const values = [
		js.get("gml:pos", point),
		js.get("pos", point),
		js.get("gml:coordinates", point),
		js.get("coordinates", point),
		typeof geometry === "string" ? geometry : ""
	].concat(collectValuesForKeys(point, ["gml:pos", "pos", "gml:coordinates", "coordinates"]));
	const coordinates = values.map(coordinatePairsFromText).filter(value => value.length)[0];
	return coordinates ? new ol.geom.Point(transformCoordinateToRD(coordinates[0], srsName)) : null;
}
function polygonCandidatesFrom(geometry) {
	const candidates = [];
	Array.as(js.get("gml:Polygon", geometry)).forEach(value => candidates.push(value));
	Array.as(js.get("Polygon", geometry)).forEach(value => candidates.push(value));
	Array.as(js.get("gml:MultiSurface.gml:surfaceMember", geometry)).forEach(member => {
		Array.as(js.get("gml:Polygon", member) || member).forEach(value => candidates.push(value));
	});
	Array.as(js.get("MultiSurface.surfaceMember", geometry)).forEach(member => {
		Array.as(js.get("Polygon", member) || member).forEach(value => candidates.push(value));
	});
	return candidates;
}
function polygonGeometryFrom(geometry) {
	const polygons = polygonCandidatesFrom(geometry).map(function(polygon) {
		const srsName = srsNameOf(polygon) || srsNameOf(geometry);
		let rings = collectValuesForKeys(polygon, ["gml:posList", "posList", "gml:coordinates", "coordinates", "gml:exterior", "exterior"])
			.map(coordinatePairsFromText)
			.filter(value => value.length);
		if(!rings.length) {
			const positions = collectValuesForKeys(polygon, ["gml:pos", "pos"])
				.map(coordinatePairsFromText)
				.filter(value => value.length === 1)
				.map(value => value[0]);
			if(positions.length) {
				rings = [positions];
			}
		}
		return rings.length ? [closeRing(transformCoordinatesToRD(rings[0], srsName))] : null;
	}).filter(Boolean);

	if(polygons.length > 1) {
		return new ol.geom.MultiPolygon(polygons);
	}
	return polygons.length ? new ol.geom.Polygon(polygons[0]) : null;
}
function openLayersGeometryFrom(obj) {
	const geometry = geometryOf(obj);
	if(!geometry) return null;
	const surface = js.get("gml:MultiSurface", geometry) || js.get("MultiSurface", geometry) ||
		js.get("gml:Polygon", geometry) || js.get("Polygon", geometry);
	return surface ? polygonGeometryFrom(geometry) : pointGeometryFrom(geometry);
}
function featureNameOf(obj, fallback) {
	return textOf(js.get("brocom:requestReference", obj)) ||
		textOf(js.get("sadcom:requestReference", obj)) ||
		textOf(js.get("isbhrgt:objectIdAccountableParty", obj)) ||
		textOf(js.get("objectIdAccountableParty", obj)) ||
		textOf(js.get("objectIdAccountablePartyId", obj)) ||
		textOf(js.get("immetingen:name", obj)) ||
		textOf(js.get("imsikb0101:name", obj)) ||
		textOf(js.get("name", obj)) ||
		textOf(js.get("naam", obj)) ||
		textOf(js.get("code", obj)) ||
		obj["@_gml:id"] ||
		obj.gml_id ||
		fallback;
}
function createFeature(obj, type, index, geometry) {
	if(!geometry) return null;
	const name = featureNameOf(obj, js.sf("%s %d", type, index + 1));
	const feature = new ol.Feature({ geometry: geometry });
	feature.set("name", name);
	feature.set("bro:type", type);
	feature.set("bro:object", obj);
	feature.set("hint", js.sf("<b>%H</b><br><span class='muted'>%H</span>", name, type));
	return feature;
}
function createBroFeature(obj, type, index) {
	return createFeature(obj, type, index, openLayersGeometryFrom(obj));
}
function featureKey(feature) {
	const geometry = feature.getGeometry();
	return [
		feature.get("bro:type"),
		geometry.getType(),
		geometry.getExtent().join(",")
	].join("|");
}
function uniqueFeatures(features) {
	const keys = {};
	return features.filter(feature => {
		const key = featureKey(feature);
		if(keys[key]) return false;
		keys[key] = true;
		return true;
	});
}

const BroLocationKeys = [
	"brocom:deliveredLocation",
	"brocom:standardizedLocation",
	"isbhrgt:deliveredLocation",
	"dsbhrgt:deliveredLocation",
	"dsbhr:deliveredLocation",
	"isgmw:deliveredLocation",
	"dsgmw:deliveredLocation",
	"isgld:deliveredLocation",
	"dsgld:deliveredLocation",
	"msg:deliveredLocation",
	"bhrgtcom:location",
	"bhrcom:location",
	"gmwcom:location",
	"deliveredLocation",
	"standardizedLocation"
];
function collectBroLocationFeatures(xml) {
	return uniqueFeatures(collectObjectsForKeys(xml, BroLocationKeys)
		.map((obj, index) => createBroFeature(obj, "Locatie", index))
		.filter(Boolean));
}
function collectSadProjectFeatures(xml) {
	return collectObjectsForKeys(xml, ["imsikb0101:Project", "Project"])
		.map((obj, index) => createBroFeature(obj, "Project", index))
		.filter(Boolean);
}
function collectSadBoreholeFeatures(xml) {
	return collectObjectsForKeys(xml, ["immetingen:Borehole", "imsikb0101:Borehole", "Borehole"])
		.map((obj, index) => createBroFeature(obj, "Borehole", index))
		.filter(Boolean);
}
function removeLayerFromCollection(collection, layer) {
	if(!collection || !layer) return false;
	const items = collection.getArray instanceof Function ? collection.getArray().slice() : [];
	let removed = false;
	items.forEach(function(item) {
		if(item === layer) {
			collection.remove(layer);
			removed = true;
			return;
		}
		const children = item && item.getLayers instanceof Function ? item.getLayers() : null;
		if(children && removeLayerFromCollection(children, layer)) {
			removed = true;
		}
	});
	return removed;
}
function removeLayerFromMap(map, layer) {
	removeLayerFromCollection(map && map.getLayers instanceof Function ? map.getLayers() : null, layer);
}

const BroStyles = {
	Borehole: new ol.style.Style({
		image: new ol.style.Circle({
			radius: 6,
			fill: new ol.style.Fill({ color: "rgba(49, 132, 194, 0.85)" }),
			stroke: new ol.style.Stroke({ color: "white", width: 2 })
		})
	}),
	Location: new ol.style.Style({
		image: new ol.style.Circle({
			radius: 7,
			fill: new ol.style.Fill({ color: "rgba(30, 155, 117, 0.9)" }),
			stroke: new ol.style.Stroke({ color: "white", width: 2 })
		})
	}),
	Project: new ol.style.Style({
		fill: new ol.style.Fill({ color: "rgba(30, 155, 117, 0.18)" }),
		stroke: new ol.style.Stroke({ color: "#1e9b75", width: 2 }),
		image: new ol.style.Circle({
			radius: 7,
			fill: new ol.style.Fill({ color: "#1e9b75" }),
			stroke: new ol.style.Stroke({ color: "white", width: 2 })
		})
	})
};
function createVectorLayer(name, features, style) {
	const source = new ol.source.Vector({ features: features });
	const layer = ol.create(["ol:layer.Vector", {
		name: name,
		source: source,
		style: style
	}]);
	return { name: name, features: features, source: source, layer: layer };
}
function documentIdentityFor(action) {
	const doc = action.vars(["instance"]);
	const resource = action.vars(["resource"]);
	return js.get("uri", resource) ||
		js.get("resource_.uri", doc) ||
		js.get("_values.resource_.uri", doc) ||
		js.get("id", doc) ||
		js.get("_values.id", doc) ||
		js.get("ID", doc) ||
		js.get("uuid", doc) ||
		js.get("naam", doc) ||
		js.get("_values.naam", doc) ||
		(doc && doc.getKey instanceof Function && doc.getKey()) ||
		(action.up(":root").hashCode && action.up(":root").hashCode()) ||
		"current";
}
function layerKeyFor(action) {
	return "extra-layers/document-bro/" + documentIdentityFor(action);
}
function documentNameFor(action) {
	const doc = action.vars(["instance"]);
	const naam = js.get("_values.naam", doc);
	return naam || (doc && js.nameOf(doc)) || "BRO document";
}
function validationResultNameFor(action) {
	return "validatie-" + documentNameFor(action).replace(/\.[^.]+$/, "") + ".json";
}
function documentUriFor(action) {
	const doc = action.vars(["instance"]);
	const resource = action.vars(["resource"]);
	return js.get("uri", resource) ||
		js.get("resource_.uri", doc) ||
		js.get("_values.resource_.uri", doc) ||
		js.get("naam", doc) ||
		js.get("_values.naam", doc) ||
		documentNameFor(action);
}
function documentMapInfoFor(action) {
	return {
		id: documentIdentityFor(action),
		uri: documentUriFor(action),
		name: documentNameFor(action),
		root: action.up("Tabs<Document>:root")
	};
}
function showBroOnMap(action) {
	const result = action.vars(["parser-document-result"]);
	const menubar = action.ud("#menubar");
	const OL = menubar.udr("OpenLayers<Onderzoek>:root");
	if(!OL) {
		action.app().toast({ content: "Open eerst de Kaart-sectie.", classes: "fade glassy" });
		return;
	}

	const added = Layers.addToMap(OL, documentMapInfoFor(action), result, { fit: false });
	if(!added) {
		action.app().toast({ content: "Geen BRO geometrieën gevonden.", classes: "fade glassy" });
		return;
	}
	action.app().toast({ content: js.sf("%H geladen", documentUriFor(action)), classes: "fade glassy" });
	return OL.ud("#ol-document-added").execute(added);
}
function firstPayloadObject(item) {
	if(!item || typeof item !== "object") return item;
	const key = Object.keys(item).filter(key => key.indexOf("@") !== 0)[0];
	return key ? item[key] : item;
}
function arrayOf(value) {
	return value === undefined || value === null ? [] : Array.as(value);
}
function broXmlOf(result) {
	if(!result || typeof result !== "object") return result;
	const candidates = [result.xml, result.root, result];
	for(let index = 0; index < candidates.length; ++index) {
		const candidate = candidates[index];
		if(!candidate || typeof candidate !== "object" || candidate instanceof Array) continue;
		const keys = Object.keys(candidate).filter(key => {
			const name = Xml.localNameOf(key);
			return !Xml.isAttributeKey(key) && candidate[key] && typeof candidate[key] === "object" &&
				(/(?:Request|Response)$/.test(name) || /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+$/.test(name));
		});
		if(keys.length && Object.keys(candidate).filter(key => !Xml.isAttributeKey(key)).length > 1) {
			const wrapper = {};
			wrapper[keys[0]] = candidate[keys[0]];
			return wrapper;
		}
		return candidate;
	}
	return result;
}
function dispatchResponseView(xml) {
	const key = Object.keys(xml || {}).filter(key => [
		"dispatchCharacteristicsResponse",
		"dispatchDataResponse"
	].indexOf(Xml.localNameOf(key)) !== -1)[0];
	if(!key) return null;
	const response = xml[key];
	const docs = arrayOf(BhrGt.directValues(response, "dispatchDocument"));
	return {
		Response: [response],
		Documents: docs.map(firstPayloadObject)
	};
}
function broGmwView(xml) {
	return Gmw.model({ type: "bro-gmw", xml: xml }).view;
}
function broBhrGtView(xml) {
	let sourceDocument = Collectors["bro->sourceDocument"](xml, ["isbhrgt", "dsbhrgt"]);
	const requestKey = Object.keys(xml).filter(k => /Request$/.test(Xml.localNameOf(k)))[0];
	const request = xml[requestKey];
	const responseKey = Object.keys(xml).filter(k => /Response$/.test(Xml.localNameOf(k)))[0];
	const response = xml[responseKey];
	const dispatchDocument = response && BhrGt.directValues(response, "dispatchDocument");
	const firstDispatchDocument = arrayOf(dispatchDocument)[0];
	const dispatchDoc = firstDispatchDocument && firstPayloadObject(firstDispatchDocument);

	sourceDocument = BhrGt.directValues(request, "sourceDocument")[0] || sourceDocument;

	const report = firstDispatchDocument ? Object.keys(firstDispatchDocument)[0] : Object.keys(sourceDocument || {})[0];
	const doc = dispatchDoc || report && sourceDocument[report];
	if(!report || !doc) {
		return xml;
	}
	const boring = BhrGt.directValues(doc, "boring")[0];
	const description = BhrGt.directValues(doc, "boreholeSampleDescription")[0];
	const analysis = BhrGt.directValues(doc, "boreholeSampleAnalysis")[0];
	const collect = name => BhrGt.descendants(doc, name);
	const result = {
		[report.split(":").pop()]: [doc],
		"Analysis": arrayOf(analysis),
		"Investigated Intervals": collect("investigatedInterval"),
		"Boring": arrayOf(boring),
		"Description": arrayOf(description),
		"Layers": collect("layer"),
		"Not Described Intervals": collect("notDescribedInterval"),
		"Post-sedimentary Discontinuities": collect("postSedimentaryDiscontinuity"),
		"Excavated Layers": collect("excavatedLayer"),
		"Fluid Mud Layer": collect("fluidMudLayer"),
		"Bored Intervals": collect("boredInterval"),
		"Completed Intervals": collect("completedInterval"),
		"Sampled Intervals": collect("sampledInterval"),
		"Boring Velocity": collect("boringVelocity"),
		"Contaminated Intervals": collect("contaminatedInterval")
	};

	if(requestKey) result[requestKey] = arrayOf(request);
	if(responseKey) result[responseKey] = arrayOf(response);

	return result;
}
function broViewFor(result) {
	const type = result && result.type || "";
	const xml = broXmlOf(result);
	if(!xml || !type.startsWith("bro-")) {
		return null;
	}
	Xml.applyParseOptions(xml, { namespaces: BRO_XML_NAMESPACES });
	if(type.startsWith("bro-bhr-gt/")) {
		return broBhrGtView(xml);
	}
	if(type.startsWith("bro-gmw/")) {
		return broGmwView(xml);
	}
	const dispatch = dispatchResponseView(xml);
	if(dispatch) {
		return dispatch;
	}
	return null;
}
function applyBroView(root) {
	const result = root && root.vars(["parser-document-result"]);
	const view = broViewFor(result);
	if(!view) return;

	result.view = view;
	root.vars("parser-document-result", result);
	const setDataView = root.vars(["document.setDataView"]);
	let reflected;
	if(setDataView instanceof Function) {
		reflected = setDataView(view);
	} else {
		const alphaview = root.qs("#alphaview");
		alphaview.vars("sel", [view]);
		const reflect = alphaview.qs("#reflect");
		reflected = reflect && reflect.execute([view]);
		root.vars("parser-document-root", view);
	}
	return Promise.resolve(reflected).then(() => view);
}
function broValidationErrorText(error) {
	if(typeof error === "string") return error;
	if(error && typeof error.message === "string") return error.message;
	try {
		return JSON.stringify(error, null, 2);
	} catch(e) {
		return String(error);
	}
}
function broValidationErrorHtml(error) {
	const text = broValidationErrorText(error);
	const match = /((?:regel|line)\s*:\s*)(\d+)(\s*,\s*(?:kolom|column)\s*:\s*)(\d+)/i.exec(text);
	const fieldLine = error && Number(error.regel || error.line || error.lineNumber);
	const fieldColumn = error && Number(error.kolom || error.column || error.columnNumber);
	const line = match ? Number(match[2]) : fieldLine;
	const column = match ? Number(match[4]) : fieldColumn;
	const escape = value => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;")
		.replace(/>/g, "&gt;").replace(/\"/g, "&quot;").replace(/'/g, "&#39;");

	if(!(line > 0) || !(column > 0)) return escape(text);
	const label = match ? match[0] : "regel: " + line + ", kolom: " + column;
	const link = "<a class='bro-validation-source-link' href='#' data-line='" + line +
		"' data-column='" + column + "'>" + escape(label) + "</a>";
	if(match) {
		return escape(text.slice(0, match.index)) + link + escape(text.slice(match.index + match[0].length));
	}
	return link + "\n" + escape(text);
}
function openBroValidationSource(root, line, column) {
	const embedded = root.vars(["document.validationSource"]);
	const sourceNode = embedded && embedded.node || root.vars(["bro.validation.sourceNode"]);
	const sourceForm = embedded && embedded.form || root.vars(["bro.validation.sourceForm"]) ||
		sourceNode && sourceNode.getForm && sourceNode.getForm();
	if(!sourceForm) return false;

	let parent = sourceNode && sourceNode._parent;
	while(parent) {
		if(parent.setExpanded instanceof Function) parent.setExpanded(true);
		parent = parent._parent;
	}
	if(sourceNode) {
		sourceNode.makeVisible && sourceNode.makeVisible();
		const tree = sourceNode.getTree && sourceNode.getTree();
		if(tree && tree.setSelection) tree.setSelection([sourceNode]);
	}

	const goToSource = () => {
		const ace = sourceForm.qs("#ace");
		if(!ace) return;
		ace.show();
		const editor = ace.getEditor && ace.getEditor();
		if(!editor) return;
		editor.gotoLine(line, Math.max(0, column - 1), true);
		editor.focus();
	};
	const toggle = sourceForm.qs("#toggle-source");
	if(toggle && toggle.getState && toggle.getState() !== true) toggle.execute();
	window.setTimeout(goToSource, 0);
	return true;
}
function installBroValidationSourceLinks(root, preview) {
	const node = preview && preview.getNode && preview.getNode();
	if(!node || root.vars(["bro.validation.sourceLinksInstalled"])) return;
	root.vars("bro.validation.sourceLinksInstalled", true);
	node.addEventListener("click", evt => {
		let target = evt.target;
		while(target && !(target.classList && target.classList.contains("bro-validation-source-link"))) {
			target = target.parentNode;
		}
		if(!target) return;
		evt.preventDefault();
		openBroValidationSource(root, Number(target.getAttribute("data-line")),
			Number(target.getAttribute("data-column")));
	});
}
function broValidationMarkdown(result) {
	const errors = result && result.errors instanceof Array ? result.errors : [];
	const status = String(result && result.status || "Onbekend").replace(/_/g, " ");
	const text = errors.length ? errors.map(broValidationErrorText).join("\n\n") :
		"Geen validatiefouten gevonden.";
	return [
		"# " + status,
		"",
		"~~~text",
		text,
		"~~~"
	].join("\n");
}
function renderBroValidationPreview(root, result) {
	const preview = root.qs("#preview");
	const tab = root.qs("#tab-preview");
	const errors = result && result.errors instanceof Array ? result.errors : [];
	const statusCode = String(result && result.status || "ONBEKEND").replace(/[^A-Za-z0-9_-]/g, "_");
	const status = statusCode.replace(/_/g, " ");
	const errorContent = errors.length ? errors.map(error =>
		"<pre tabindex='0'>" + broValidationErrorHtml(error) + "</pre>").join("\n") :
		"<pre tabindex='0'>Geen validatiefouten gevonden.</pre>";

	if(!preview || !tab) return false;
	const content = js.sf([
		"<section class='bro-validation-preview'>",
			"<header><strong class='status-%H'>%H</strong></header>",
			"<div class='bro-validation-errors'>%s</div>",
		"</section>"
	].join(""), statusCode, status, errorContent);
	const show = () => {
		const source = root.qs("#toggle-source");
		if(source) source.setContent("<i class='fa fa-file-code-o'></i> <b>bro/validatieresultaat/1.0</b>");
		preview.setContent(content);
		installBroValidationSourceLinks(root, preview);
		tab.set({ text: "Weergave", visible: true, selected: true });
		preview.show();
		const sync = root.vars(["document.syncSelectedSection"]);
		if(sync instanceof Function) sync();
	};
	root.vars("document.defaultTab", "tab-preview");
	show();
	root.setTimeout("show-bro-validation-preview", show, 0);
	return true;
}
function enhanceBroValidationData(root) {
	const alphaview = root.qs("#alphaview");
	if(!alphaview) return;
	const configureColumn = column => {
		if(column.getAttribute() !== "." || column.vars(["bro.validation.messageColumn"])) return;
		column.vars("bro.validation.messageColumn", true);
		MessageColumn.apply(column, column, null, [], []);
	};
	const enhanceList = list => {
		if(list.vars(["bro.validation.messageRows"])) return;
		list.vars("bro.validation.messageRows", true);
		const onColumnInit = list.vars(["autoColumns.onColumnInit"]);
		list.vars("autoColumns.onColumnInit", function(column) {
			if(typeof onColumnInit === "function") onColumnInit.call(this, column);
			configureColumn(column);
		});
		list.getColumns().forEach(configureColumn);
		list.render_(true);
	};
	const attach = container => {
		if(container.vars(["bro.validation.messageContainer"])) return;
		container.vars("bro.validation.messageContainer", true);
		container.override("insertComponent", function(component) {
			const result = this.inherited(arguments);
			if(typeof component.getColumns === "function") Promise.resolve().then(() => {
				if(component._owner === container) enhanceList(component);
			});
			return result;
		});
		container.qsa("vcl/ui/List").forEach(enhanceList);
	};
	const list = alphaview.qs("#list");
	if(list) attach(list.getOwner());
	else alphaview.once("container-ready", attach);
}
function selectBroValidationErrors(form, result) {
	const errors = result && result.errors;
	if(!(errors instanceof Array)) return;

	const select = () => {
		const alphaview = form.qs("#alphaview");
		const reflect = alphaview && alphaview.qs("#reflect");
		const done = reflect && reflect.execute([result]);
		Promise.resolve(done).then(() => {
			const selectErrors = attempt => {
				const list = alphaview && alphaview.qs("#list");
				const source = list && list.getSource && list.getSource();
				const array = source && source.getArray && source.getArray();
				const index = array instanceof Array ? array.findIndex(item => item && item.key === "errors") : -1;
				if(list && index >= 0) {
					list.setSelection([index]);
					list.focus && list.focus();
				} else if(attempt < 10) {
					form.setTimeout("select-bro-validation-errors-list", () => selectErrors(attempt + 1), 50);
				}
			};
			selectErrors(0);
		});
	};

	const wait = (attempt) => {
		const ready = form.vars && form.vars(["parser-document-ready"]);
		if(ready && ready.then instanceof Function) {
			ready.then(select);
		} else if(attempt < 10) {
			form.setTimeout("select-bro-validation-errors", () => wait(attempt + 1), 50);
		} else {
			select();
		}
	};
	wait(0);
}
function setBroValidationStatus(component, status) {
	if(!component) return;
	component.syncClass("status-VALIDE status-WARNING status-NIET_VALIDE", [
		status === "VALIDE",
		status === "WARNING",
		status === "NIET_VALIDE"
	]);
}
function broValidationResultNodeFor(parent, id) {
	return parent && parent.getControls && parent.getControls()
		.filter(control => control.vars && control.vars(["resource.uri"]) === id)
		.pop();
}
function openBroValidationResult(action, result) {
	const name = validationResultNameFor(action);
	const id = "pouchdb://veldoffice/" + name;
	const text = JSON.stringify(result, null, "\t");
	const parent = action.up("vcl/ui/Node-closeable");
	const sourceForm = action.up("Tabs<Document>:root") || action.up(":root");

	action.bubble("openform", {
		uri: "Tabs<Document>",
		title: name,
		parent: parent,
		params: {
			document: {
				initialTab: { token: "tab-preview" }
			},
			instance: {
				id: id,
				naam: name,
				omschrijving: "BRO validatieresultaat"
			},
			resource: {
				uri: id,
				text: text,
				broValidationResult: true,
				reportMarkdown: broValidationMarkdown(result),
				generated: Date.now()
			}
		},
		callback_node(node) {
			node.addClass("validation-result bro-validation-result");
			node.vars("bro.validation.sourceNode", parent);
			setBroValidationStatus(node, result.status);
		},
		callback(form) {
			const node = form.up("vcl/ui/Node-closeable");
			form.vars("bro.validation.sourceNode", parent);
			form.vars("bro.validation.sourceForm", sourceForm);
			node.addClass("validation-result bro-validation-result");
			setBroValidationStatus(form, result.status);
			setBroValidationStatus(node, result.status);
			selectBroValidationErrors(form, result);
		}
	});
	setBroValidationStatus(broValidationResultNodeFor(parent, id), result.status);
}
function validateBroXml(action, evt) {
	const root = action.up("Tabs<Document>:root") || action.up();
	const node = action.up("vcl/ui/Node-closeable");
	const ace = action.ud("#ace");
	const console = action.ud("#console");
	const text = ace.getValue();
	const type = root.vars(["parser-document-type"]) || Parser.determineType(text) || "";

	if(!type.startsWith("bro-")) {
		action.app().print(action, {name: "type unknown (" + type + ")", text: text, ace: ace });
		return;
	}

	const endpoint = "/bro-validatie";
	const token = "3dd5f1d4b4c0|50556649|1213:591c601d04bc0751e2585de53e8a76ee8084f9dd1052bd7cd1c46b813d8e071a";
	const headers = {
		"Content-Type": "application/xml",
		"Authorization": "Basic " + btoa(token)
	};
	const loading = action.ud("#loading");

	loading.show();
	setBroValidationStatus(root);
	setBroValidationStatus(node);

	const request = root.vars(["document.validation.track"])(action, signal =>
			fetch(endpoint, {
				method: "POST",
				cache: "no-cache",
				headers: headers,
				body: text,
				signal: signal
			})
			.then(res => !res.ok ? res.text().then(message => { throw new Error(message || res.statusText); }) : res.json().then(res => {
				setBroValidationStatus(root, res.status);
				setBroValidationStatus(node, res.status);

				if(res.errors && res.errors.length) {
					res.errors = res.errors.filter(Array.fn.nonNull);
				}
				openBroValidationResult(action, res);
				if(res.errors && res.errors.length) {
					throw res;
				}

				return res;
			}))
			.finally(() => loading.setTimeout("hide", 250)));
	return console.print("Validatieresultaat", request);
}
function activateBroFacet(action) {
	const root = action.up("Tabs<Document>:root") || action.up(":root");
	const parsed = root && root.vars(["parser-document-result"]) || {};
	const type = parsed.type || root && root.vars(["parser-document-type"]) || "";
	const validationResult = type.startsWith("bro/validatieresultaat/");
	const activeFacet = String(root.vars(["document.facet"]) || "");
	const specificFacetActive = activeFacet.startsWith("bro.");

	// Specialised BRO facets activate before this inherited base action. Keep
	// their projector and renderer: replacing those here made the initial view
	// correct, but source refreshes fall back to the generic BRO projection.
	if(!specificFacetActive) {
		root.vars("document.facet", "bro");
		root.vars("document.refreshOwnsData", true);
		root.vars("document.refreshPreview", applyBroView);
		root.vars("document.getSpecificFacet", getSpecificBroFacetUri);
		root.vars("document.applySpecificFacet", applySpecificBroFacet);
		applyBroView(root);
	}
	const resolveExplicitIdentity = validationResult ? null : resolveBroSourceIdentity;
	root.vars("document.bro.resolveExplicitIdentity", resolveExplicitIdentity);
	// A rendered subtype owns its source bookmarks across BRO reactivation.
	if(validationResult || root.vars("document.bro.sourceIdentityType") !== type) {
		root.vars("document.bro.sourceIdentityType", null);
		root.vars("document.resolveSourceIdentity", resolveExplicitIdentity);
		root.vars("document.focusPreviewIdentity", validationResult ? null : focusBroPreviewIdentity);
	}
	if(!validationResult && root.vars(["document.sourceIdentity.followEditor"]) === undefined) {
		root.vars("document.sourceIdentity.followEditor", true);
	}
	const previewNode = root.qs("#preview") && root.qs("#preview").getNode();
	if(previewNode) previewNode.setAttribute("data-source-focus-target", "bro-document");
	const syncSourceIdentityOption = root.vars(["document.sourceIdentity.syncOption"]);
	syncSourceIdentityOption instanceof Function && syncSourceIdentityOption(root);
	if(validationResult) {
		enhanceBroValidationData(root);
		renderBroValidationPreview(root, parsed);
	}
	const validate = root.qs("#validate-document");
	const actions = root.qs("#document-actions-menu");
	const showOnMap = root.qs("#show-on-map");
	validate.setEnabled(!validationResult);
	validate.setVisible(!validationResult);
	actions && actions.setVisible(!validationResult);
	showOnMap && showOnMap.setVisible(!validationResult);
	root.vars("document.validation.actions", validationResult ? [] : [
		{ action: "validate-document", menu: "document-validation-menu" }
	]);
	root.vars(["document.validation.sync"])(root);
}

[["Tabs<Document.xml>"], {
	vars: {
		document: {
			"activate-facet": activateBroFacet,
			facet: "bro",
			getSpecificFacet: getSpecificBroFacetUri,
			applySpecificFacet: applySpecificBroFacet,
			bro: {
				applyView: applyBroView
			}
		}
	}
}, [
	[("#activate-document-facet"), {
		on() {
			activateBroFacet(this);
			return this.inherited(arguments);
		}
	}],
	[("#validate-document"), {
		on(evt) {
			return validateBroXml(this, evt);
		}
	}],
	["#toggle-document-follow-source", { content: locale("-follow-source-identity") }],
	["#toggle-document-follow-source-option", { classes: "document-options-choice" }],
	["#toggle-document-console-option", { classes: "document-options-choice" }],
	[("#document-actions"), [
		["vcl/ui/Button", { action: "show-on-map", classes: "map" }]
	]],
	
	["vcl/Action", ("show-on-map"), {
		content: js.sf("<i class='fa fa-map-o'></i> %s", locale("-show-on-map")),
		visible: false,
		vars: {
			document: { action: { batch: true } }
		},
		on() {
			return showBroOnMap(this);
		}
	}],
	["#preview", {
		css: {
			"& .bro-source-identity-selected": "outline:2px solid #3979d9;outline-offset:2px;",
			"& .bro-validation-preview": "box-sizing:border-box;height:100%;overflow:auto;padding:18px 22px;background:#f7f8fa;color:#26323c;user-select:text;",
			"& .bro-validation-preview header": "display:flex;align-items:center;gap:16px;margin-bottom:14px;",
			"& .bro-validation-preview header strong": "font-size:1.15em;",
			"& .bro-validation-preview header .status-VALIDE": "color:#188038;",
			"& .bro-validation-preview header .status-WARNING": "color:#b06000;",
			"& .bro-validation-preview header .status-NIET_VALIDE": "color:#b42318;",
			"& .bro-validation-preview pre": "box-sizing:border-box;width:100%;max-width:100%;margin:0;padding:14px 16px;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;background:white;border:1px solid #dfe3e7;border-radius:4px;font:13px/1.55 Menlo,Monaco,Consolas,monospace;user-select:text;",
			"& .bro-validation-source-link": "color:#1769c2;text-decoration:underline;text-underline-offset:2px;cursor:pointer;",
			"& .bro-validation-source-link:hover": "color:#0b4f99;"
		}
	}]
]];
