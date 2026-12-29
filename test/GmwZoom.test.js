"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
let BroPreview;
const src = path.resolve(__dirname, "../src");
vm.runInNewContext(fs.readFileSync(path.join(src, "BroPreview.js"), "utf8"), {
	define(factory) { BroPreview = factory(); }
});
function loadFacet(name) {
	const source = fs.readFileSync(path.join(src, "vcl-comps/Tabs$/Document.bro." + name + ".js"), "utf8");
	return vm.runInNewContext(source, { require: uri => uri.endsWith("/BroPreview") ? BroPreview : {} });
}
function zoomControls(name) {
	const children = loadFacet(name)[2];
	const menu = children.find(item => item[0] === "#popup-document-options");
	return {
		buttons: menu[2].slice(1),
		hotkeys: children.find(item => item[1] === "bro-zoom-hotkeys")[2]
	};
}
const { buttons, hotkeys } = zoomControls("gmw");
for(const name of ["gmw", "bhr", "bhrgt"]) {
	const controls = zoomControls(name);
	assert.deepStrictEqual(Array.from(controls.buttons, item => item[2].content),
		["•", "25%", "50%", "100%", "125%", "150%", "200%", "500%"]);
	assert(controls.buttons.every(item => /^bro-zoom-[\w-]+$/.test(item[1])),
		"all preset names can be queried as a VCL component ID");
	assert.strictEqual(controls.hotkeys.hotkey, "Alt+Cmd+*");
	assert.deepStrictEqual(Array.from(controls.buttons, item => item[2].attributes["aria-keyshortcuts"]),
		["Alt+Meta+0", "Alt+Meta+1", "Alt+Meta+2", "Alt+Meta+3", "Alt+Meta+4", "Alt+Meta+5", "Alt+Meta+6", "Alt+Meta+7"]);
	assert.strictEqual(controls.hotkeys.hotkeyPreventsDefault, false);
}

function fixture(profile = "gmw") {
	const values = {};
	const listeners = {};
	const selections = {};
	const pressed = {};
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
		clientWidth: 600, clientHeight: 400, clientLeft: 0, clientTop: 0,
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
		querySelector: selector => selector === "." + profile + "-preview-scroll" ? viewport : null,
		ownerDocument: {defaultView: {ResizeObserver: class {
			constructor(fn) { resize = fn; }
			observe(target) { assert.strictEqual(target, viewport); }
			disconnect() { disconnected = true; }
		}}}
	};
	const root = {
		vars(key, value) {
			if(Array.isArray(key)) key = key[0];
			if(arguments.length === 2) values[key] = value;
			return values[key];
		},
		qs(selector) {
			if(selector === "#preview") return {getNode: () => node};
			if(selector === "#tab-preview") return {isVisible: () => true, isSelected: () => selected};
			return {
				setSelected(value) { selections[selector] = value; },
				getNode: () => ({ setAttribute(name, value) { pressed[selector] = value; } })
			};
		},
		isShowing: () => showing
	};
	return {root, node, svg, viewport, listeners, selections, pressed,
		state: () => values["document.bro." + profile + ".zoom"],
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
BroPreview.attachProfileZoom(f.root, f.node, "gmw");
assert.strictEqual(f.state().scale, 1);
assert.strictEqual(f.selections["#bro-zoom-100"], true);
f.viewport.scrollLeft = 200;
f.viewport.scrollTop = 100;
const world = {x: (200 - f.svg.getBoundingClientRect().left), y: (150 - f.svg.getBoundingClientRect().top)};
const wheel = event();
f.listeners.wheel(wheel);
assert(wheel.defaultPrevented);
close(f.state().scale, Math.exp(0.24));
close(f.svg.getBoundingClientRect().left + world.x * f.state().scale, 200);
close(f.svg.getBoundingClientRect().top + world.y * f.state().scale, 150);
assert.strictEqual(f.selections["#bro-zoom-100"], false);
const ordinary = event({shiftKey: false});
f.listeners.wheel(ordinary);
assert.strictEqual(ordinary.defaultPrevented, false, "gewoon scrollen blijft native");
const previous = f.state().scale;
f.listeners.wheel(event({defaultPrevented: true}));
assert.strictEqual(f.state().scale, previous);

for(const [mode, amount] of [[0, -100], [1, -6.25], [2, -0.25]]) {
	buttons[3][2].onTap.call({ up: () => f.root });
	f.listeners.wheel(event({deltaMode: mode, deltaY: amount}));
	close(f.state().scale, Math.exp(0.24));
}
buttons[3][2].onTap.call({ up: () => f.root });
f.listeners.wheel(event({shiftKey: false, ctrlKey: true, deltaY: 0, deltaX: -100}));
close(f.state().scale, Math.exp(0.24));
f.listeners.wheel(event({deltaY: -100000}));
assert.strictEqual(f.state().scale, 5);
f.listeners.wheel(event({deltaY: 100000}));
assert.strictEqual(f.state().scale, 0.1);

const control = {up: () => f.root};
buttons[0][2].onTap.call(control);
assert.strictEqual(f.state().fit, true);
assert.strictEqual(f.selections["#bro-zoom-fit"], true);
assert(parseFloat(f.svg.style.width) + 34 <= f.viewport.clientWidth);
assert(parseFloat(f.svg.style.height) + 26 <= f.viewport.clientHeight);
f.viewport.clientWidth = 500;
f.resize();
close(f.state().scale, (500 - 34) / 2000);
for(const [digit, choice] of ["fit", 0.25, 0.5, 1, 1.25, 1.5, 2, 5].entries()) {
	const evt = event({keyCode: 48 + digit});
	assert.strictEqual(hotkeys.on.call(control, evt), true);
	assert(evt.defaultPrevented);
	assert.strictEqual(f.state().fit, choice === "fit");
	if(choice !== "fit") close(f.state().scale, choice);
	const selector = "#bro-zoom-" + (choice === "fit" ? choice : choice * 100);
	assert.deepStrictEqual(Object.keys(f.selections).filter(k => f.selections[k]), [selector]);
	assert.strictEqual(f.pressed[selector], "true");
}
const physicalKey = event({code: "Digit7", keyCode: 0, key: "¶"});
assert.strictEqual(hotkeys.on.call(control, physicalKey), true, "physical digits work with macOS Alt characters");
assert.strictEqual(f.state().scale, 5);
const otherShortcut = event({code: "Digit8", keyCode: 56});
assert.strictEqual(hotkeys.on.call(control, otherShortcut), false);
assert.strictEqual(otherShortcut.defaultPrevented, false);
buttons[4][2].onTap.call(control);
assert.strictEqual(f.state().scale, 1.25);
assert.deepStrictEqual(Object.keys(f.selections).filter(k => f.selections[k]), ["#bro-zoom-125"]);
assert.strictEqual(f.pressed["#bro-zoom-500"], "false");
buttons[3][2].onTap.call(control);
assert.strictEqual(f.state().scale, 1);
f.viewport.scrollLeft = 300;
f.viewport.scrollTop = 200;
BroPreview.detachProfileZoom(f.node);
assert(f.disconnected());
assert.strictEqual(f.listeners.wheel, undefined);
f.svg.style = {};
BroPreview.attachProfileZoom(f.root, f.node, "gmw");
assert.strictEqual(f.state().scale, 1);
assert.strictEqual(f.viewport.scrollLeft, 300);
assert.strictEqual(f.viewport.scrollTop, 200);
f.hide();
const inactive = event({keyCode: 49});
assert.strictEqual(hotkeys.on.call(control, inactive), false);
assert.strictEqual(inactive.defaultPrevented, false);
const other = fixture();
BroPreview.attachProfileZoom(other.root, other.node, "gmw");
other.deselect();
assert.strictEqual(hotkeys.on.call({ up: () => other.root }, event({keyCode: 49})), false);
assert.strictEqual(other.state().scale, 1, "documenten hebben onafhankelijke zoomstanden");
BroPreview.attachProfileZoom(f.root, {querySelector: () => null}, "gmw");
for(const name of ["bhr", "bhrgt"]) {
	const f = fixture(name);
	BroPreview.attachProfileZoom(f.root, f.node, name);
	const controls = zoomControls(name);
	const owner = { up: () => f.root };
	assert.strictEqual(controls.hotkeys.on.call(owner, event({ code: "Digit7" })), true);
	assert.strictEqual(f.svg.style.width, "10000px");
	assert.strictEqual(f.pressed["#bro-zoom-500"], "true");
	controls.buttons[6][2].onTap.call(owner);
	assert.strictEqual(f.svg.style.width, "4000px");
	assert.strictEqual(f.pressed["#bro-zoom-200"], "true");
	assert.strictEqual(f.pressed["#bro-zoom-500"], "false");
	controls.buttons[1][2].onTap.call(owner);
	assert.strictEqual(f.svg.style.width, "500px");
	assert.strictEqual(f.pressed["#bro-zoom-25"], "true");
	assert.strictEqual(f.pressed["#bro-zoom-200"], "false");
}
for(const name of ["gmw", "bhr", "bhrgt"]) {
	const profile = fixture(name);
	const controls = zoomControls(name);
	const owner = { up: () => profile.root };
	const position = (left, top, width, height) => {
		const box = { getBoundingClientRect() {
			const svg = profile.svg.getBoundingClientRect();
			const scale = profile.state().scale;
			return {
				left: svg.left + left * scale, right: svg.left + (left + width) * scale,
				top: svg.top + top * scale, bottom: svg.top + (top + height) * scale,
				width: width * scale, height: height * scale
			};
		}};
		return {
			classList: { contains: name => name === "document-source-focus-selected" },
			querySelector: () => box,
			getBoundingClientRect: box.getBoundingClientRect
		};
	};
	const active = position(540, 340, 20, 20);
	const nearby = position(640, 370, 20, 20);
	const distant = position(50, 50, 20, 20);
	let marked = [nearby, active];
	profile.viewport.querySelectorAll = selector => {
		assert.strictEqual(selector, ".document-source-focus-selected");
		return marked;
	};
	BroPreview.attachProfileZoom(profile.root, profile.node, name);
	profile.root.vars("document.sourceIdentity.current", "current");
	profile.root.vars("document.sourceIdentity.findBookmark", () => active);
	const inView = node => {
		const box = node.getBoundingClientRect();
		return box.left >= 0 && box.right <= profile.viewport.clientWidth &&
			box.top >= 0 && box.bottom <= profile.viewport.clientHeight;
	};
	assert(inView(active), "active selection starts inside the viewport");
	controls.buttons[7][2].onTap.call(owner);
	assert(!inView(active), "the zoom uses its normal anchor with follow editor off");
	controls.buttons[0][2].onTap.call(owner);
	profile.root.vars("document.sourceIdentity.followEditor", true);
	controls.buttons[7][2].onTap.call(owner);
	assert(inView(active) && inView(nearby), "preset zoom keeps the entire selection, even with an exact fit");
	marked = [distant, nearby, active];
	controls.hotkeys.on.call(owner, event({code: "Digit0"}));
	assert.strictEqual(profile.viewport.scrollLeft, 0);
	assert.strictEqual(profile.viewport.scrollTop, 0);
	controls.hotkeys.on.call(owner, event({code: "Digit7"}));
	assert(inView(active) && inView(nearby), "keyboard zoom keeps the active and nearby items");
	assert(!inView(distant), "a distant item cannot displace the active selection or the nearer item");
	controls.buttons[0][2].onTap.call(owner);
	marked = [nearby, active];
	profile.listeners.wheel(event({deltaY: -1000, clientX: 60, clientY: 60}));
	assert(inView(active) && inView(nearby), "wheel zoom keeps multiple selected items visible");
}
console.log("BRO profile zoom: wheel anchor, modes, presets, hotkeys, fit, resize and lifecycle passed");
