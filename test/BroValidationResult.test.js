"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

let BroValidationResult;
const file = path.resolve(__dirname, "../src/BroValidationResult.js");
const facetSource = fs.readFileSync(path.resolve(__dirname,
	"../src/vcl-comps/Tabs$/Document.bro.js"), "utf8");
const sandbox = {
	Array: Array,
	Object: Object,
	String: String,
	define(factory) {
		BroValidationResult = factory();
	}
};

vm.runInNewContext(fs.readFileSync(file, "utf8"), sandbox, { filename: file });

const unrelated = {
	root: { status: "VALID", errors: [] },
	capabilities: { json: true }
};
assert.strictEqual(BroValidationResult.classify(unrelated, {
	doc: { naam: "resultaat.json" },
	root: { vars() { return null; } }
}), null);

const result = {
	root: {
		status: "INVALID",
		errors: [null, { message: "Ongeldig BRO-document" }]
	},
	capabilities: { json: true }
};
const uri = BroValidationResult.classify(result, {
	doc: { _values: { naam: "validatie-BHR0001.json" } },
	root: { vars(name) { return name[0] === "resource" ? { broValidationResult: true } : null; } }
});

assert.strictEqual(uri, "veldapps-imbro/Tabs<Document.bro>");
assert.strictEqual(result.type, "bro/validatieresultaat/1.0");
assert.strictEqual(result.status, "INVALID");
assert.strictEqual(result.errors.length, 1);
assert.strictEqual(result.root, result.view);
assert.strictEqual(result.capabilities.bro, true);
assert.strictEqual(result.capabilities.validation, true);
const instanceResult = {
	root: { status: "VALID", errors: [] },
	capabilities: { json: true }
};
assert.strictEqual(BroValidationResult.classify(instanceResult, {
	doc: { getAttributeValue(name) { return name === "naam" ? "validatie-GMW0001.json" : null; } },
	root: { vars(name) { return name[0] === "resource" ? { broValidationResult: true } : null; } }
}), "veldapps-imbro/Tabs<Document.bro>");
const genericValidationJson = {
	root: { status: "VALID", errors: [] },
	capabilities: { json: true }
};
assert.strictEqual(BroValidationResult.classify(genericValidationJson, {
	doc: { naam: "validatie-willekeurig.json" },
	root: { vars() { return null; }, up() { return null; } }
}), null, "a similarly shaped JSON document outside an XML/BRO context must stay generic JSON");
const xmlParent = {
	vars(name) {
		if(name[0] === "resource") return { name: "GMW0001" };
		if(name[0] === "control") return {
			getForm() {
				return {
					vars(path) { return path[0] === "parser-document-type" ? "bro-bhr-gt/2.1" : null; }
				};
			}
		};
		return null;
	},
	_parent: null
};
assert.strictEqual(BroValidationResult.classify({
	root: { status: "VALID", errors: [] },
	capabilities: { json: true }
}, {
	doc: { naam: "validatie-GMW0001.json" },
	root: {
		vars() { return null; },
		up() { return { _parent: xmlParent }; }
	}
}), "veldapps-imbro/Tabs<Document.bro>", "a validation result below an XML source must be recognized");
const packageValidation = {};
const sikbSibling = {
	vars(name) {
		if(name[0] === "resource") return { name: "SIKB-document-zonder-extensie" };
		if(name[0] === "control") return {
			getForm() {
				return {
					vars(path) {
						if(path[0] === "parser-document-result") {
							return { type: "sikb/14.8.0", capabilities: { xml: true } };
						}
						return null;
					}
				};
			}
		};
		return null;
	}
};
const packageParent = {
	getControls() { return [sikbSibling, packageValidation]; },
	_parent: null
};
packageValidation._parent = packageParent;
assert.strictEqual(BroValidationResult.classify({
	root: { status: "VALIDE", errors: [] },
	capabilities: { json: true }
}, {
	doc: { naam: "validatie-BHR-GT.json" },
	root: {
		vars() { return null; },
		up() { return packageValidation; }
	}
}), "veldapps-imbro/Tabs<Document.bro>",
"a validation result beside any XML-facet document in the same package must be recognized");
const selectedValidation = { _parent: xmlParent };
const portalTree = { getSelection() { return [selectedValidation]; } };
assert.strictEqual(BroValidationResult.classify({
	root: { status: "VALIDE", errors: [] },
	capabilities: { json: true }
}, {
	doc: { naam: "validatie-portal-fallback.json" },
	root: {
		vars() { return null; },
		up(selector) {
			return selector === "Portal<>" ? { qs() { return portalTree; } } : null;
		}
	}
}), "veldapps-imbro/Tabs<Document.bro>",
"the selected tree node must provide XML parent context when the form owner chain has no tree node");
assert.match(facetSource,
	/function renderBroValidationPreview\([\s\S]*tab\.set\(\{ text: "Weergave", visible: true, selected: true \}\)[\s\S]*root\.vars\("document\.defaultTab", "tab-preview"\)[\s\S]*show-bro-validation-preview/,
	"BRO validation results must render and open directly on Weergave");
assert.match(facetSource,
	/bro\/validatieresultaat\/1\.0<\/b>[\s\S]*tab\.set\(\{ text: "Weergave"/,
	"BRO validation results must show their exact type label and call the preview tab Weergave");
assert.match(facetSource,
	/const parsed = root && root\.vars\(\["parser-document-result"\]\)[\s\S]*const type = parsed\.type \|\|[\s\S]*showOnMap && showOnMap\.setVisible\(!validationResult\)/,
	"BRO activation must use the classified result type and hide the map action for validation results");
assert.match(facetSource,
	/<pre tabindex='0'>" \+ broValidationErrorHtml\(error\) \+ "<\/pre>/,
	"BRO validation errors must be rendered as selectable, escaped preformatted text");
assert.match(facetSource,
	/bro-validation-source-link[\s\S]*data-line[\s\S]*data-column[\s\S]*editor\.gotoLine\(line, Math\.max\(0, column - 1\), true\)/,
	"a clickable rule/column location must select the source document and navigate its Ace editor");
{
	const start = facetSource.indexOf("function broValidationErrorHtml(error)");
	const end = facetSource.indexOf("function openBroValidationSource", start);
	const renderError = new Function("broValidationErrorText",
		facetSource.slice(start, end) + "; return broValidationErrorHtml;")(
		error => typeof error === "string" ? error : error.message
	);
	const html = renderError({ message: "regel: 29, kolom: 59, boodschap: <ongeldig>" });
	assert.match(html, /class='bro-validation-source-link' href='#' data-line='29' data-column='59'>regel: 29, kolom: 59<\/a>/,
		"the rendered source location must link to the one-based validator line and column");
	assert.match(html, /&lt;ongeldig&gt;/,
		"validation messages must remain HTML-escaped when a source-position link is rendered");
	const english = renderError({ line: 4, column: 2, message: "Invalid" });
	assert.match(english, /data-line='4' data-column='2'/,
		"structured line/column fields must also be navigable");
}
assert.match(facetSource,
	/callback_node\(node\)[\s\S]*node\.addClass\("validation-result bro-validation-result"\)/,
	"BRO validation-result nodes must have their own status-marker alignment class");
assert.match(facetSource,
	/reportMarkdown: broValidationMarkdown\(result\)/,
	"new validation resources must carry their own readable preview");
assert.match(facetSource,
	/initialTab: \{ token: "tab-preview" \}/,
	"new validation resources must open on Weergave");
assert.match(facetSource,
	/broValidationResult: true/,
	"new validation resources must carry an explicit BRO validation marker");

console.log("BRO validation-result checks: OK");

{
    const start = facetSource.indexOf("function openBroValidationSource(");
    const end = facetSource.indexOf("function installBroValidationSourceLinks(", start);
    const open = new Function("window", facetSource.slice(start, end) +
        "return openBroValidationSource;")({ setTimeout(callback) { callback(); } });
    const calls = [];
    const editor = { gotoLine(...args) { calls.push(args); }, focus() {} };
    const form = { qs(selector) { return selector === "#ace" ?
        { show() {}, getEditor() { return editor; } } : null; } };
    const node = { getTree() { return { setSelection(nodes) { calls.push(nodes); } }; } };
    const root = { vars(key) { return key[0] === "document.validationSource" ? { node, form } : null; } };
    assert.strictEqual(open(root, 12, 3), true);
    assert.deepStrictEqual(calls, [[node], [12, 2, true]],
        "an embedded validation link opens its own original BRO source");
}


(async () => {
    const applied = [];
    const start = facetSource.indexOf("function enhanceBroValidationData(");
    const end = facetSource.indexOf("function selectBroValidationErrors(", start);
    const enhance = new Function("MessageColumn", facetSource.slice(start, end) +
        "return enhanceBroValidationData;")({ apply(column) { applied.push(column); } });
    const stateful = extra => {
        const values = new Map();
        return Object.assign({ vars(key, value) {
            key = Array.isArray(key) ? key[0] : key;
            if(arguments.length === 2) values.set(key, value);
            return values.has(key) ? values.get(key) : this._owner && this._owner.vars([key]);
        } }, extra);
    };
    const column = attribute => stateful({ getAttribute: () => attribute });
    const message = column("."), metadata = column("status");
    const list = stateful({ getColumns: () => [message, metadata], render_() {} });
    const container = stateful({
        qsa: () => [list],
        override(name, implementation) { this[name] = implementation; },
        inherited(args) { args[0]._owner = this; return args[0]; }
    });
    list.getOwner = () => container;
    list._owner = container;
    const root = { qs: () => ({ qs: () => list }) };
    enhance(root);
    enhance(root);
    assert.deepStrictEqual(applied, [message], "only scalar error columns use the shared message prototype, once");
    const rebuilt = column(".");
    let initialized = 0;
    const fresh = stateful({ getColumns: () => [], render_() {} });
    fresh.vars("autoColumns.onColumnInit", () => { initialized++; });
    container.insertComponent(fresh);
    await Promise.resolve();
    fresh.vars(["autoColumns.onColumnInit"]).call(fresh, rebuilt);
    assert.strictEqual(initialized, 1, "navigation retains existing column initialization");
    assert.deepStrictEqual(applied, [message, rebuilt], "drilled-down error lists also receive the prototype");
    console.log("BRO validation message-column lifecycle: OK");
})().catch(error => { console.error(error); process.exitCode = 1; });
