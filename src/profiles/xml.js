define(["module", "veldapps-xml/index"], function(module, Xml) {

	function matchNamespace(path) {
		const pattern = new RegExp("<[^>]*xmlns.*\\=\\\"https?:\\/\\/www\\.broservices\\.nl\\/xsd\\/" + path + "\\/", "s");
		return function(text) {
			return pattern.test(Xml.skipPrologue(text));
		};
	}
	function namespaceVersion(path, fallback) {
		const pattern = new RegExp(path + "\\/([^\\\"]*)", "s");
		return function(text) {
			const match = String(text || "").match(pattern);
			return match ? match[1] : fallback;
		};
	}
	function profile(id, types, path, facet, matchesDocument) {
		return {
			id: module.id + "/" + id,
			types: types,
			match: function(text) {
				return matchNamespace(path)(text) && (!matchesDocument || matchesDocument(text));
			},
			version: namespaceVersion(path, "1.0"),
			interpret(ctx, root, done) {
				done({
					type: id === "bro-gld-sr" ? "bro-gld/sr/" + ctx.version : undefined,
					xml: root,
					root: root,
					facetUri: "veldapps-imbro/Tabs<Document.bro." + facet + ">",
					capabilities: { bro: true }
				});
			}
		};
	}

	return [
		profile("bro-gld-sr", [], "(?:is|ds)gld", "gld.sr",
			text => /<\s*(?:[\w.-]+:)?GLD_StartRegistration\b/.test(text)),
		profile("bro-bhr", ["bro-bhr"], "(?:is|ds)bhr", "bhr"),
		profile("bro-bhrgt", ["bro-bhr-gt"], "(?:is|ds)bhr-gt", "bhrgt"),
		profile("bro-cpt", ["bro-cpt"], "(?:is|ds)cpt", "cpt"),
		profile("bro-gld", [], "(?:is|ds)gld", "gld"),
		profile("bro-gmn", ["bro-gmn"], "(?:is|ds)gmn", "gmn"),
		profile("bro-gmw", ["bro-gmw"], "(?:is|ds)gmw", "gmw"),
		profile("bro-sad", ["bro-sad"], "(?:is|ds)sad(?:-internal)?", "sad")
	];
});
