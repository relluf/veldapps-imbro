"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const rootDir = path.resolve(__dirname, "..");
let BhrGt, BroPreview;
vm.runInNewContext(fs.readFileSync(path.join(rootDir, "src/BroPreview.js"), "utf8"), {define: f => BroPreview = f()});
vm.runInNewContext(fs.readFileSync(path.join(rootDir, "src/BhrGt.js"), "utf8"), {define: f => BhrGt = f(() => BroPreview)});
const context = vm.createContext({Function, require: name => name.endsWith("/BhrGt") ? BhrGt : {
	...BroPreview, createRegistry: () => ({items: {}}), instanceAttrs: () => ""
}});
const source = fs.readFileSync(path.join(rootDir, "src/vcl-comps/Tabs$/Document.bro.bhrgt.js"), "utf8");
const facet = vm.runInContext(source, context);
const api = vm.runInContext("({renderBhrGtPreview, resolveBhrGtSourceIdentity, focusBhrGtPreviewIdentity, invalidateBhrGtSourceIdentity})", context);
const values = {};
let text = "<registrationRequest>\n<descriptiveBoreholeLog>\n<layer><upperBoundary>0</upperBoundary><lowerBoundary>0.6</lowerBoundary><soil>klei</soil></layer>\n</descriptiveBoreholeLog>\n</registrationRequest>";
let reads = 0;
let schedules = 0;
let target;
let selections = 0;
let previewShowing = true;
const viewport = {scrollLeft: 0, scrollTop: 0,
	getBoundingClientRect: () => ({left: 0, top: 0, right: 400, bottom: 300, width: 400, height: 300})};
function newTarget() {
	const classes = new Set();
	const shape = {getBoundingClientRect: () => ({left: 900 - viewport.scrollLeft,
		right: 1000 - viewport.scrollLeft, top: 800 - viewport.scrollTop,
		bottom: 860 - viewport.scrollTop, width: 100, height: 60})};
	return {classes, classList: {remove: c => classes.delete(c), add: c => classes.add(c), contains: c => classes.has(c)},
		closest: () => viewport, querySelector: () => shape,
		getAttribute: name => name === "data-bro-ref" ? "target" : null};
}
const node = {
	set innerHTML(value) { this.html = value; target = newTarget(); },
	querySelectorAll: () => target.classes.has("document-source-focus-selected") ? [target] : []
};
const session = {getValue() { reads++; return text; }};
const ace = {};
const root = {
	vars(key, value) { key = Array.isArray(key) ? key[0] : key;
		if(arguments.length === 2) values[key] = value; return values[key]; },
	qs(selector) {
		if(selector === "#preview") return {
			getNode: () => node, isShowing: () => previewShowing,
			vars: () => ({target: {meta: {type: "Laag", label: "25,6–26,6 m"}}})
		};
		if(selector === "#ace") return ace;
		if(selector === "#tab-preview") return {show() {}};
		return null;
	},
	setTimeout() {}
};
function result(begin = "0") {
	return {type: "bro-bhr-gt/2.1", xml: {registrationRequest: {descriptiveBoreholeLog: {
		layer: {upperBoundary: begin, lowerBoundary: "0.6", soil: {geotechnicalSoilName: "klei"}}
	}}}};
}
root.vars("parser-document-result", result());
root.vars("document.resolveSourceIdentity", () => ({key: "explicit-id"}));
root.vars("document.sourceIdentity.schedule", () => { schedules++; });
root.vars("document.sourceIdentity.scheduleGeneration", 10);
root.vars("document.sourceIdentity.focusBookmark", (owner, identity) => {
	assert.strictEqual(owner.vars("document.sourceIdentity.managedViewport"), true,
		"generic scroll must be suppressed while applying selection");
	if(identity.key.startsWith("bhrgt:")) { selections++; target.classList.add("document-source-focus-selected"); return target; }
	return false;
});
api.renderBhrGtPreview(root);
assert.strictEqual(schedules, 1, "rerender requests the existing shared synchronizer");
const current = {root, session, cursor: {row: 2, column: 20}, generation: 10};
const identity = api.resolveBhrGtSourceIdentity(current);
assert.strictEqual(identity.key, "bhrgt:log-0:layer:0:0.6:0");
api.resolveBhrGtSourceIdentity(current);
assert.strictEqual(reads, 1, "cursor movement reuses the source index");
assert.strictEqual(api.focusBhrGtPreviewIdentity(identity, current), true);
assert(target.classes.has("document-source-focus-selected"));
assert.strictEqual(viewport.scrollLeft, 750);
assert.strictEqual(viewport.scrollTop, 680);
assert.strictEqual(root.vars("document.sourceIdentity.managedViewport"), undefined,
	"facet-local scrolling must not affect other facets");
api.focusBhrGtPreviewIdentity(identity, current);
assert.strictEqual(viewport.scrollLeft, 750, "visible target does not scroll again");
assert.strictEqual(viewport.scrollTop, 680);
const count = selections;
assert.strictEqual(api.focusBhrGtPreviewIdentity(identity, {...current, generation: 9}), false);
assert.strictEqual(selections, count);
assert.strictEqual(api.resolveBhrGtSourceIdentity({...current, cursor: {row: 0, column: 2}}).key, "explicit-id");
const previousTarget = target;
api.renderBhrGtPreview(root);
api.resolveBhrGtSourceIdentity(current);
assert.strictEqual(reads, 1, "an unchanged source also reuses its index after a DOM rerender");
api.focusBhrGtPreviewIdentity(identity, current);
assert.notStrictEqual(target, previousTarget);
assert(target.classes.has("document-source-focus-selected"), "same identity selects the new DOM node");
const silentFormat = {vars: path => path[0] === "document.formatting-silent"};
text = text.replace("<layer>", "\n<layer>");
const formattedCursor = {...current, cursor: {row: 3, column: 20}};
api.invalidateBhrGtSourceIdentity({root, ace: silentFormat});
assert.strictEqual(api.resolveBhrGtSourceIdentity(formattedCursor).key, identity.key,
	"formatting relocates the cursor without requiring a new parser result");
assert(target.classes.has("document-source-focus-selected"), "formatting keeps the existing SVG selection");
text = text.replace("\n<layer>", "<layer>");
api.invalidateBhrGtSourceIdentity({root, ace});
assert(!target.classes.has("document-source-focus-selected"));
text = text.replace("<upperBoundary>0<", "<upperBoundary>0.1<");
assert.strictEqual(api.resolveBhrGtSourceIdentity(current), "");
api.renderBhrGtPreview(root);
assert.strictEqual(api.resolveBhrGtSourceIdentity(current), "", "rendering the old parser result cannot unlock stale mapping");
root.vars("parser-document-result", result("0.1"));
api.renderBhrGtPreview(root);
assert.strictEqual(api.resolveBhrGtSourceIdentity(current).key, "bhrgt:log-0:layer:0.1:0.6:0");
api.invalidateBhrGtSourceIdentity({root, ace});
text += "<broken";
root.vars("parser-document-result", result("0.1"));
api.renderBhrGtPreview(root);
assert.strictEqual(api.resolveBhrGtSourceIdentity(current), "", "malformed source does not reuse a selection");
root.vars("parser-document-result", {type: "bro-gmw/1.1"});
assert.strictEqual(api.renderBhrGtPreview(root), null);
assert.strictEqual(api.resolveBhrGtSourceIdentity(current), "");
const aceFacet = facet[2].find(([selector]) => selector === "#ace")[1];
const events = new (require("events").EventEmitter)();
const cursorEvents = new (require("events").EventEmitter)();
let cursor = {row: 2, column: 1};
let showing = true;
let focused = true;
const editor = Object.assign(events, {
	session, selection: cursorEvents, getCursorPosition: () => cursor, isFocused: () => focused
});
const timers = new Map();
const toastUpdates = [];
let toasts = 0;
let dismissed = 0;
const delay = name => timers.get(name).delay;
const runTimer = name => {
	const timer = timers.get(name);
	timers.delete(name);
	timer.run();
};
Object.assign(ace, {
	up: () => root,
	inherited(args) {
		// VCL's Method.inherited uses args.callee to find the overridden method.
		assert.strictEqual(typeof args.callee, "function");
	},
	vars: root.vars,
	getEditor: () => editor,
	isShowing: () => showing,
	setTimeout(name, run, delay) { timers.set(name, {run, delay}); },
	clearTimeout: name => timers.delete(name)
});
root.app = () => ({toast(options) {
	toasts++;
	assert.strictEqual(options.timeout, false);
	toastUpdates.push(options.content);
	return {
		update: content => toastUpdates.push(content),
		remove: () => { dismissed++; }
	};
}});
root.vars("parser-document-result", result());
text = "<registrationRequest>\n<descriptiveBoreholeLog>\n" +
	"<layer><upperBoundary>25.60</upperBoundary><lowerBoundary>26.6</lowerBoundary>" +
	"<soil><geotechnicalSoilName>zand</geotechnicalSoilName><colour>grijs</colour></soil>" +
	"</layer>\n</descriptiveBoreholeLog>\n</registrationRequest>";
api.renderBhrGtPreview(root);
facet[1].vars.document["activate-facet"](ace);
assert.strictEqual(cursorEvents.listenerCount("changeCursor"), 1, "facet activation reaches an already-rendered Ace");
aceFacet.onRender.call(ace);
aceFacet.onRender.call(ace);
assert.strictEqual(cursorEvents.listenerCount("changeCursor"), 1, "rerender does not add another listener");
assert.strictEqual(timers.size, 0, "rendering is not a cursor move");
cursorEvents.emit("changeCursor");
const showToast = "bro-cursor-toast";
const hideToast = "bro-cursor-toast-hide";
const firstTimer = timers.get(showToast);
cursor = {row: 2, column: text.split("\n")[2].indexOf(">zand") + 1};
cursorEvents.emit("changeCursor");
assert.notStrictEqual(timers.get(showToast), firstTimer);
assert.strictEqual(delay(showToast), 400);
assert.strictEqual(toasts, 0);
root.vars("document.sourceIdentity.followEditor", true);
const renderedIdentity = {key: "bhrgt:log-0:layer:25.6:26.6:0"};
let searchedIdentity;
let hasSvgBookmark = true;
root.vars("document.sourceIdentity.findBookmark", (owner, identity) => {
	assert.strictEqual(owner, root);
	searchedIdentity = identity;
	return hasSvgBookmark && identity.key === renderedIdentity.key ? target : false;
});
api.focusBhrGtPreviewIdentity(renderedIdentity, {root, session, cursor});
runTimer(showToast);
assert.match(toastUpdates[0], />layer\[25\.6-26\.6\]\/soil\/geotechnicalSoilName<\/code><div[^>]*>Gemarkeerd in de Weergave · Laag 25,6–26,6 m<\/div>/);
assert.strictEqual(delay(hideToast), 2300);
cursor = {row: 2, column: text.split("\n")[2].indexOf(">grijs") + 1};
target.classList.remove("document-source-focus-selected");
cursorEvents.emit("changeCursor");
runTimer(showToast);
assert.strictEqual(toasts, 1, "the visible toast updates in place");
assert.match(toastUpdates[1], />layer\[25\.6-26\.6\]\/soil\/colour<\/code><div[^>]*>Gevonden in de Weergave, nog niet gemarkeerd · Laag 25,6–26,6 m<\/div>/);
hasSvgBookmark = false;
cursorEvents.emit("changeCursor");
runTimer(showToast);
assert.strictEqual(searchedIdentity.key, renderedIdentity.key);
assert.match(toastUpdates.at(-1), />Sleutel gevonden, geen SVG-element · bhrgt:log-0:layer:25\.6:26\.6:0<\/div>/);
hasSvgBookmark = true;
runTimer(hideToast);
assert.strictEqual(dismissed, 1);
text = text.replace("25.60", "25.70");
editor.emit("change");
root.vars("document.sourceRefreshState", {stale: true});
cursorEvents.emit("changeCursor");
runTimer(showToast);
assert.match(toastUpdates.at(-1), />layer\[25\.7-26\.6\]\/soil\/colour<\/code><div[^>]*>Weergave wacht op bijgewerkte XML<\/div>/);
api.invalidateBhrGtSourceIdentity({root, ace});
root.vars("document.sourceRefreshState", {stale: false});
searchedIdentity = undefined;
cursorEvents.emit("changeCursor");
runTimer(showToast);
assert.match(toastUpdates.at(-1), />Geen sleutel uit de XML-cursor<\/div>/);
assert.strictEqual(searchedIdentity, undefined, "the DOM is not searched without a cursor key");
previewShowing = false;
cursorEvents.emit("changeCursor");
runTimer(showToast);
assert.match(toastUpdates.at(-1), />Weergave is niet zichtbaar<\/div>/);
previewShowing = true;
cursorEvents.emit("changeCursor");
focused = false;
editor.emit("blur");
assert.strictEqual(timers.size, 0, "blur clears the pending and visible toast");
assert.strictEqual(dismissed, 2);
focused = true;
showing = false;
cursorEvents.emit("changeCursor");
runTimer(showToast);
assert.strictEqual(toasts, 2, "a hidden editor does not display a toast");
showing = true;
editor.selection = new (require("events").EventEmitter)();
editor.emit("changeSession");
assert.strictEqual(cursorEvents.listenerCount("changeCursor"), 0);
editor.selection.emit("changeCursor");
assert(timers.has(showToast), "the new selection is tracked after switching Ace sessions");
aceFacet.onDestroy.call(ace);
assert.strictEqual(timers.size, 0);
assert.strictEqual(editor.selection.listenerCount("changeCursor"), 0);
assert.strictEqual(editor.listenerCount("changeSession"), 0);
function activateCursorToast(name, type, xml) {
	const file = path.join(rootDir, "src/vcl-comps/Tabs$/Document.bro." + name + ".js");
	const definition = vm.runInNewContext(fs.readFileSync(file, "utf8"), { require: () => BroPreview });
	const component = definition[2].find(([selector]) => selector === "#ace")[1];
	root.vars("parser-document-result", {type});
	root.vars("document.bro.cursorLocationFields", definition[1].vars.document.bro.cursorLocationFields);
	text = xml;
	component.onRender.call(ace);
	return component;
}
function toastAt(value, expected) {
	cursor = {row: 0, column: text.indexOf(value)};
	editor.selection.emit("changeCursor");
	runTimer(showToast);
	assert.strictEqual(toastUpdates.at(-1), "<code style='overflow-wrap:anywhere'>" + expected + "</code>" +
		"<div style='margin-top:.25em;overflow-wrap:anywhere'>Weergave volgt editor staat uit</div>");
}
root.vars("document.sourceIdentity.followEditor", false);
const gmwAce = activateCursorToast("gmw", "bro-gmw/1.1",
	"<GMW_PO><monitoringTube><g:tubeNumber>&#52;</g:tubeNumber><screen><g:screenTopPosition>10</g:screenTopPosition></screen>" +
	"</monitoringTube><monitoringTube><g:tubeNumber>1</g:tubeNumber><tubeStatus>second</tubeStatus></monitoringTube>" +
	"<wellCode>example</wellCode></GMW_PO>");
toastAt("10", "monitoringTube[4]/screen/screenTopPosition");
toastAt("second", "monitoringTube[1]/tubeStatus");
toastAt("example", "GMW_PO/wellCode");
text = text.replace("&#52;", "9");
editor.emit("change");
toastAt("10", "monitoringTube[9]/screen/screenTopPosition");

const bhrAce = activateCursorToast("bhr", "bro-bhr/2.0",
	"<BHR_O><b:soilLayer><b:upperBoundary>0.250</b:upperBoundary><b:lowerBoundary>0.500</b:lowerBoundary>" +
	"<b:soil><b:horizonCode>Ah</b:horizonCode></b:soil></b:soilLayer>" +
	"<b:removedLayer><b:upperBoundary>0</b:upperBoundary><b:lowerBoundary>0.2</b:lowerBoundary>" +
	"<b:reason>reasonValue</b:reason></b:removedLayer>" +
	"<b:soilLayer><b:upperBoundary>1</b:upperBoundary><b:soil>incompleteLayer</b:soil></b:soilLayer></BHR_O>");
assert.strictEqual(editor.selection.listenerCount("changeCursor"), 1, "switching facets replaces the old listener");
toastAt("Ah", "soilLayer[0.25-0.5]/soil/horizonCode");
toastAt("reasonValue", "removedLayer[0-0.2]/reason");
toastAt("incompleteLayer", "BHR_O/soilLayer/soil");
gmwAce.onDestroy.call(ace);
assert.strictEqual(editor.selection.listenerCount("changeCursor"), 1, "an old facet cannot clear the new listener");
bhrAce.onDestroy.call(ace);
assert.strictEqual(editor.selection.listenerCount("changeCursor"), 0);
console.log("BRO XML cursor toasts: BHR-GT, GMW, BHR-P, debounce and teardown passed");
