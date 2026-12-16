"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const source = fs.readFileSync(path.resolve(__dirname,
	"../src/vcl-comps/Tabs$/Document.bro.gmw.js"), "utf8");
const context = vm.createContext({ require: () => ({}) });
const facet = vm.runInContext(source, context);
const api = vm.runInContext("({attachGmwProfileZoom, setGmwZoom, setGmwZoomFromHotkey})", context);
const children = facet[2];
const menu = children.find(item => item[0] === "#popup-document-options");
const buttons = menu[2].slice(1);
const hotkeys = children.find(item => item[1] === "gmw-zoom-hotkeys")[2];
assert.deepStrictEqual(Array.from(buttons, item => item[2].content),
	["•", "25%", "50%", "100%", "125%", "150%"]);
assert.deepStrictEqual(Array.from(hotkeys.hotkey),
	["Alt+Cmd+49", "Alt+Cmd+50", "Alt+Cmd+51", "Alt+Cmd+52", "Alt+Cmd+53"]);
assert.strictEqual(hotkeys.hotkeyPreventsDefault, false);

function fixture() {
	const values = {};
	const listeners = {};
	const selections = {};
	let resize;
	let disconnected = false;
	let showing = true;
	let selected = true;
	let scrollLeft = 0;
	let scrollTop = 0;
	const svg = {
		style: {},
		getAttribute(name) { return name === "width" ? "2000" : "1000"; },
		getBoundingClientRect() {
			return { left: 16 - viewport.scrollLeft, top: 12 - viewport.scrollTop };
		}
	};
	const viewport = {
		clientWidth: 600, clientHeight: 400,
		querySelector: () => svg,
		getBoundingClientRect: () => ({left: 0, top: 0}),
		addEventListener(name, fn, options) {
			assert.strictEqual(options.passive, false);
			assert(!listeners[name], "geen dubbele listener");
			listeners[name] = fn;
		},
		removeEventListener(name, fn) {
			assert.strictEqual(listeners[name], fn);
			delete listeners[name];
		},
		get scrollLeft() { return scrollLeft; },
		set scrollLeft(value) {
			scrollLeft = Math.max(0, Math.min(value,
				Math.max(0, parseFloat(svg.style.width || 2000) + 34 - this.clientWidth)));
		},
		get scrollTop() { return scrollTop; },
		set scrollTop(value) {
			scrollTop = Math.max(0, Math.min(value,
				Math.max(0, parseFloat(svg.style.height || 1000) + 26 - this.clientHeight)));
		}
	};
	const node = {
		querySelector: () => viewport,
		ownerDocument: {defaultView: {ResizeObserver: class {
			constructor(fn) { resize = fn; }
			observe(target) { assert.strictEqual(target, viewport); }
			disconnect() { disconnected = true; }
		}}}
	};
	const root = {
		vars(key, value) {
			if(arguments.length === 2) values[key] = value;
			return values[key];
		},
		qs(selector) {
			if(selector === "#preview") return {getNode: () => node};
			if(selector === "#tab-preview") return {isVisible: () => true, isSelected: () => selected};
			return {setSelected(value) { selections[selector] = value; }};
		},
		isShowing: () => showing
	};
	return {root, node, svg, viewport, listeners, selections,
		state: () => values["document.bro.gmw.zoom"],
		resize: () => resize(), disconnected: () => disconnected,
		hide: () => { showing = false; }, deselect: () => { selected = false; }};
}
function event(overrides) {
	return Object.assign({deltaY: -100, deltaX: 0, deltaMode: 0,
		clientX: 200, clientY: 150, shiftKey: true,
		defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }}, overrides);
}
function close(actual, expected) { assert(Math.abs(actual - expected) < 0.000001, actual + " ≠ " + expected); }
const f = fixture();
api.attachGmwProfileZoom(f.root, f.node);
assert.strictEqual(f.state().scale, 1);
assert.strictEqual(f.selections["#gmw-zoom-1"], true);
f.viewport.scrollLeft = 200;
f.viewport.scrollTop = 100;
const world = {x: (200 - f.svg.getBoundingClientRect().left), y: (150 - f.svg.getBoundingClientRect().top)};
const wheel = event();
f.listeners.wheel(wheel);
assert(wheel.defaultPrevented);
close(f.state().scale, Math.exp(0.24));
close(f.svg.getBoundingClientRect().left + world.x * f.state().scale, 200);
close(f.svg.getBoundingClientRect().top + world.y * f.state().scale, 150);
assert.strictEqual(f.selections["#gmw-zoom-1"], false);
const ordinary = event({shiftKey: false});
f.listeners.wheel(ordinary);
assert.strictEqual(ordinary.defaultPrevented, false, "gewoon scrollen blijft native");
const previous = f.state().scale;
f.listeners.wheel(event({defaultPrevented: true}));
assert.strictEqual(f.state().scale, previous);

for(const [mode, amount] of [[0, -100], [1, -6.25], [2, -0.25]]) {
	api.setGmwZoom(f.root, 1);
	f.listeners.wheel(event({deltaMode: mode, deltaY: amount}));
	close(f.state().scale, Math.exp(0.24));
}
api.setGmwZoom(f.root, 1);
f.listeners.wheel(event({shiftKey: false, ctrlKey: true, deltaY: 0, deltaX: -100}));
close(f.state().scale, Math.exp(0.24));
f.listeners.wheel(event({deltaY: -100000}));
assert.strictEqual(f.state().scale, 5);
f.listeners.wheel(event({deltaY: 100000}));
assert.strictEqual(f.state().scale, 0.1);

const control = {up: () => f.root};
buttons[0][2].onTap.call(control);
assert.strictEqual(f.state().fit, true);
assert.strictEqual(f.selections["#gmw-zoom-fit"], true);
assert(parseFloat(f.svg.style.width) + 34 <= f.viewport.clientWidth);
assert(parseFloat(f.svg.style.height) + 26 <= f.viewport.clientHeight);
f.viewport.clientWidth = 500;
f.resize();
close(f.state().scale, (500 - 34) / 2000);
for(let index = 0; index < 5; index++) {
	const evt = event({keyCode: 49 + index});
	assert.strictEqual(hotkeys.on.call(control, evt), true);
	assert(evt.defaultPrevented);
	close(f.state().scale, [0.25, 0.5, 1, 1.25, 1.5][index]);
	assert(f.selections["#gmw-zoom-" + f.state().scale]);
}
buttons[3][2].onTap.call(control);
assert.strictEqual(f.state().scale, 1);
f.viewport.scrollLeft = 300;
f.viewport.scrollTop = 200;
f.node._gmwProfileZoom.destroy();
assert(f.disconnected());
assert.strictEqual(f.listeners.wheel, undefined);
f.svg.style = {};
api.attachGmwProfileZoom(f.root, f.node);
assert.strictEqual(f.state().scale, 1);
assert.strictEqual(f.viewport.scrollLeft, 300);
assert.strictEqual(f.viewport.scrollTop, 200);
f.hide();
const inactive = event({keyCode: 49});
assert.strictEqual(api.setGmwZoomFromHotkey(f.root, inactive), false);
assert.strictEqual(inactive.defaultPrevented, false);
const other = fixture();
api.attachGmwProfileZoom(other.root, other.node);
other.deselect();
assert.strictEqual(api.setGmwZoomFromHotkey(other.root, event({keyCode: 49})), false);
assert.strictEqual(other.state().scale, 1, "documenten hebben onafhankelijke zoomstanden");
api.attachGmwProfileZoom(f.root, {querySelector: () => null});
console.log("GMW zoom: wheel anchor, modes, presets, hotkeys, fit, resize and lifecycle passed");
