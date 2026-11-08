define(function() {
	const TYPE = "bro/validatieresultaat/1.0";
	const FACET_URI = "veldapps-imbro/Tabs<Document.bro>";

	function documentName(doc) {
		const values = doc && doc._values || doc;
		const attribute = doc && typeof doc.getAttributeValue === "function" ?
			doc.getAttributeValue("naam") : null;
		return String(attribute || values && (values.naam || values.name || values.id) || "")
			.split("/").pop();
	}
	function nodeResource(node) {
		return node && typeof node.vars === "function" &&
			(node.vars(["resource"]) || node.vars(["instance"]));
	}
	function resourceLooksLikeXml(resource) {
		const values = resource && resource._values || resource || {};
		const name = String(values.naam || values.name || values.uri || "").toLowerCase();
		const mimeType = String(values.mimeType || values.type || "").toLowerCase();
		const text = typeof values.text === "string" ? values.text.trim() : "";
		return /\.xml(?:$|[?#])/.test(name) || mimeType.indexOf("xml") !== -1 || text.indexOf("<") === 0;
	}
	function nodeLooksLikeXml(node) {
		if(resourceLooksLikeXml(nodeResource(node))) return true;
		const control = node && typeof node.vars === "function" && node.vars(["control"]);
		const form = control && typeof control.getForm === "function" && control.getForm();
		const documentControl = form || control;
		if(!documentControl || typeof documentControl.vars !== "function") return false;
		const result = documentControl.vars(["parser-document-result"]) || {};
		const type = String(
			documentControl.vars(["parser-document-type"]) || result.type || ""
		).toLowerCase();
		const facet = String(documentControl.vars(["document.facet"]) || "").toLowerCase();
		return type === "xml" || !!(result.capabilities && result.capabilities.xml) ||
			!!result.xml || /^(?:bro|sikb|imkl|mon)[-./]/.test(type) ||
			/^(?:bro|sikb|imkl|mon)[-.]/.test(facet);
	}
	function documentTreeNode(root) {
		const owned = root && typeof root.up === "function" && root.up("vcl/ui/Node-closeable");
		if(owned) return owned;
		const portal = root && typeof root.up === "function" && root.up("Portal<>");
		const tree = portal && typeof portal.qs === "function" && portal.qs("#tree");
		const selection = tree && typeof tree.getSelection === "function" ? tree.getSelection() : [];
		return selection && selection[0] || null;
	}
	function hasBroValidationContext(opts) {
		const root = opts && opts.root;
		const resource = root && typeof root.vars === "function" && root.vars(["resource"]);
		if(resource && resource.broValidationResult === true) return true;

		const node = documentTreeNode(root);
		const directParent = node && node._parent;
		if(directParent) {
			if(nodeLooksLikeXml(directParent)) return true;
			const siblings = typeof directParent.getControls === "function" ? directParent.getControls() : [];
			if(siblings.some(sibling => sibling !== node && nodeLooksLikeXml(sibling))) return true;
		}

		let parent = directParent && directParent._parent;
		while(parent) {
			if(nodeLooksLikeXml(parent)) return true;
			parent = parent._parent;
		}
		return false;
	}
	function matches(result, opts) {
		const root = result && result.root;
		const doc = opts && opts.doc;

		return hasBroValidationContext(opts) &&
			documentName(doc).toLowerCase().indexOf("validatie-") === 0 &&
			root && typeof root === "object" &&
			root.errors instanceof Array &&
			typeof root.status === "string";
	}
	function classify(result, opts) {
		if(!matches(result, opts)) return null;

		const source = result.root;
		const view = {
			errors: source.errors.filter(error => error !== null && error !== undefined)
		};

		result.type = TYPE;
		result.status = source.status;
		result.errors = view.errors;
		result.root = view;
		result.view = view;
		result.capabilities = Object.assign({}, result.capabilities || {}, {
			bro: true,
			json: true,
			validation: true,
			view: true
		});
		return FACET_URI;
	}

	return {
		FACET_URI: FACET_URI,
		TYPE: TYPE,
		classify: classify,
		matches: matches,
		hasBroValidationContext: hasBroValidationContext
	};
});
