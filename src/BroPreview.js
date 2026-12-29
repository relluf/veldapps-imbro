define(function() {
	"use strict";

	const INSPECTION_TAB_LABELS = {
		soil: "Grondsoort",
		rock: "Gesteente",
		sampler: "Apparaat"
	};
	const PROFILE_ZOOM_PRESETS = ["fit", 0.25, 0.5, 1, 1.25, 1.5, 2, 5];
	let registrySequence = 0;

	function profileZoomOptionId(choice) {
		// VCL treats dots in component selectors as class separators.
		return "bro-zoom-" + (choice === "fit" ? choice : Math.round(choice * 100));
	}
	function syncProfileZoomOptions(root, state) {
		PROFILE_ZOOM_PRESETS.forEach(choice => {
			const button = root.qs("#" + profileZoomOptionId(choice));
			if(!button) return;
			const selected = state.fit ? choice === "fit" : choice === state.scale;
			button.setSelected(selected);
			button.getNode().setAttribute("aria-pressed", String(selected));
		});
	}
	function zoomScrollOffset(start, end, viewStart, viewEnd) {
		const leading = start - viewStart;
		const trailing = end - viewEnd;
		if(leading > 0 && trailing > 0) return Math.min(leading, trailing);
		if(leading < 0 && trailing < 0) return Math.max(leading, trailing);
		return 0;
	}
	function zoomSelectionBounds(selected, active, width, height) {
		const activeBox = previewTargetShape(active).getBoundingClientRect();
		if(selected.length === 1 || activeBox.width > width || activeBox.height > height) return activeBox;

		const distance = box => Math.hypot(
			(box.left + box.right - activeBox.left - activeBox.right) / width,
			(box.top + box.bottom - activeBox.top - activeBox.bottom) / height);
		const boxes = selected.filter(target => target !== active)
			.map(target => previewTargetShape(target).getBoundingClientRect())
			.sort((a, b) => distance(a) - distance(b));

		// If the whole selection cannot fit, keep the active item and add nearby items that fit with it.
		let bounds = activeBox;
		for(const box of boxes) {
			const left = Math.min(bounds.left, box.left);
			const right = Math.max(bounds.right, box.right);
			const top = Math.min(bounds.top, box.top);
			const bottom = Math.max(bounds.bottom, box.bottom);
			if(right - left <= width && bottom - top <= height) bounds = {left, right, top, bottom};
		}
		return bounds;
	}
	function keepZoomSelectionVisible(root, viewport) {
		if(root.vars(["document.sourceIdentity.followEditor"]) !== true) return;
		const selected = Array.from(viewport.querySelectorAll(".document-source-focus-selected"));
		if(!selected.length) return;
		const width = viewport.clientWidth;
		const height = viewport.clientHeight;
		if(!width || !height) return;

		const key = root.vars(["document.sourceIdentity.current"]);
		const find = root.vars(["document.sourceIdentity.findBookmark"]);
		const target = key && typeof find === "function" ? find(root, key) : null;
		const active = selected.includes(target) ? target : selected[0];
		const box = zoomSelectionBounds(selected, active, width, height);
		const view = viewport.getBoundingClientRect();
		const left = view.left + viewport.clientLeft;
		const top = view.top + viewport.clientTop;
		const marginX = Math.min(8, Math.max(0, (width - (box.right - box.left)) / 2));
		const marginY = Math.min(8, Math.max(0, (height - (box.bottom - box.top)) / 2));
		viewport.scrollLeft += zoomScrollOffset(box.left, box.right, left + marginX, left + width - marginX);
		viewport.scrollTop += zoomScrollOffset(box.top, box.bottom, top + marginY, top + height - marginY);
	}
	function attachProfileZoom(root, node, profile) {
		const viewport = node.querySelector && node.querySelector("." + profile + "-preview-scroll");
		const svg = viewport && viewport.querySelector && viewport.querySelector("svg");
		if(!svg) return;
		const width = Number(svg.getAttribute("width"));
		const height = Number(svg.getAttribute("height"));
		if(!(width > 0 && height > 0)) return;
		const stateKey = "document.bro." + profile + ".zoom";
		const state = root.vars(stateKey) || { scale: 1, fit: false };
		root.vars(stateKey, state);
		let scale = 1;
		const zoomAt = (next, point) => {
			next = Math.min(5, next);
			const rect = svg.getBoundingClientRect();
			const x = (point.x - rect.left) / scale;
			const y = (point.y - rect.top) / scale;
			svg.style.width = width * next + "px";
			svg.style.height = height * next + "px";
			viewport.scrollLeft += x * (next - scale);
			viewport.scrollTop += y * (next - scale);
			scale = state.scale = next;
			if(!state.fit) keepZoomSelectionVisible(root, viewport);
			syncProfileZoomOptions(root, state);
		};
		const center = () => {
			const rect = viewport.getBoundingClientRect();
			return { x: rect.left + viewport.clientWidth / 2,
				y: rect.top + viewport.clientHeight / 2 };
		};
		const set = choice => {
			state.fit = choice === "fit";
			if(state.fit && (viewport.clientWidth <= 34 || viewport.clientHeight <= 26)) {
				syncProfileZoomOptions(root, state);
				return;
			}
			const next = state.fit ? Math.min((viewport.clientWidth - 34) / width,
				(viewport.clientHeight - 26) / height) : Number(choice);
			zoomAt(next, center());
			if(state.fit) viewport.scrollLeft = viewport.scrollTop = 0;
		};
		const onWheel = evt => {
			if(evt.defaultPrevented || !(evt.shiftKey || evt.ctrlKey)) return;
			const multiplier = evt.deltaMode === 1 ? 16 :
				(evt.deltaMode === 2 ? viewport.clientHeight : 1);
			const amount = (evt.deltaY || evt.deltaX) * multiplier;
			if(!amount) return;
			evt.preventDefault();
			state.fit = false;
			zoomAt(Math.max(0.1, scale * Math.exp(-amount * 0.0024)), { x: evt.clientX, y: evt.clientY });
		};
		viewport.addEventListener("wheel", onWheel, { passive: false });
		const view = node.ownerDocument && node.ownerDocument.defaultView;
		const observer = view && view.ResizeObserver ? new view.ResizeObserver(() => {
			if(state.fit) set("fit");
		}) : null;
		observer && observer.observe(viewport);
		node._broProfileZoom = {
			set: set,
			destroy() {
				state.scrollLeft = viewport.scrollLeft;
				state.scrollTop = viewport.scrollTop;
				viewport.removeEventListener("wheel", onWheel);
				observer && observer.disconnect();
				delete node._broProfileZoom;
			}
		};
		set(state.fit ? "fit" : state.scale);
		if(!state.fit) {
			viewport.scrollLeft = state.scrollLeft || 0;
			viewport.scrollTop = state.scrollTop || 0;
		}
	}
	function detachProfileZoom(node) {
		const zoom = node && node._broProfileZoom;
		if(zoom) zoom.destroy();
	}
	function setProfileZoom(root, choice) {
		const preview = root.qs("#preview");
		const node = preview && preview.getNode && preview.getNode();
		const zoom = node && node._broProfileZoom;
		if(!zoom) return false;
		zoom.set(choice);
		return true;
	}
	function profileZoomHotkey(root, evt) {
		const tab = root.qs("#tab-preview");
		const digit = evt && /^Digit([0-9])$/.exec(evt.code);
		const choice = evt && PROFILE_ZOOM_PRESETS[digit ? Number(digit[1]) : evt.keyCode - 48];
		if(!choice || !root.isShowing() || !tab || !tab.isVisible() || !tab.isSelected() ||
			!setProfileZoom(root, choice)) return false;
		evt.preventDefault();
		return true;
	}
	function profileZoomComponents(rootFor) {
		return [
			["vcl/Action", "bro-zoom-hotkeys", {
				hotkey: "Alt+Cmd+*",
				hotkeyPreventsDefault: false,
				on(evt) { return profileZoomHotkey(rootFor(this), evt); }
			}],
			["#popup-document-options", {
				classes: "bro-zoom-menu",
				css: {
					"&.bro-zoom-menu": {
						"": "min-width:360px;",
						".bro-zoom-label": "display:block;padding:8px 8px 2px;font-size:12px;font-weight:600;color:#475569;",
						".{Button}.bro-zoom-option": "box-sizing:border-box;display:inline-block;width:12.5%;margin:2px 0 0;padding:6px 4px;font-size:11px;line-height:16px;white-space:nowrap;text-align:center;border-width:1px;",
						".{Button}.bro-zoom-option.selected.selected": "background-color:rgba(56,121,217,0.18);border-color:transparent;box-shadow:inset 3px 0 rgb(56,121,217);color:inherit;font-weight:600;",
						".bro-zoom-option:focus-visible": "outline:2px solid rgb(56,121,217);outline-offset:1px;"
					}
				}
			}, [
				["vcl/ui/Element", { classes: "bro-zoom-label", content: "Zoom" }],
				...PROFILE_ZOOM_PRESETS.map((choice, shortcut) => {
					const content = choice === "fit" ? "•" : Math.round(choice * 100) + "%";
					const label = choice === "fit" ? "Volledig profiel passend in beeld" : "Zoom " + content;
					const attributes = {
						title: label + " (⌥⌘" + shortcut + ")",
						"aria-label": label,
						"aria-pressed": String(choice === 1),
						"aria-keyshortcuts": "Alt+Meta+" + shortcut
					};
					return ["vcl/ui/Button", profileZoomOptionId(choice), {
						content: content,
						selected: choice === 1,
						classes: "bro-zoom-option",
						attributes: attributes,
						onTap() { return setProfileZoom(rootFor(this), choice); }
					}];
				})
			]]
		];
	}

	function escapeHtml(value) {
		return String(value === undefined || value === null ? "" : value)
			.replace(/&/g, "&amp;")
			.replace(/</g, "&lt;")
			.replace(/>/g, "&gt;")
			.replace(/"/g, "&quot;")
			.replace(/'/g, "&#39;");
	}
	function xmlName(key) {
		return key.split(":").pop();
	}
	function sourceRanges(text, open, finish) {
		text = String(text || "");
		const stack = [];
		const records = [];
		const lines = [0];
		for(let i = 0; i < text.length; ++i) if(text.charAt(i) === "\n") lines.push(i + 1);
		let valid = true;
		let offset = 0;
		let roots = 0;
		const close = end => {
			const frame = stack.pop();
			const parent = stack[stack.length - 1];
			if(frame.record) frame.record.end = end;
			finish && finish(frame, parent);
		};
		while(valid && offset < text.length) {
			const start = text.indexOf("<", offset);
			if(stack.length) stack[stack.length - 1].text += text.slice(offset, start < 0 ? text.length : start);
			else if(text.slice(offset, start < 0 ? text.length : start).trim()) valid = false;
			if(start < 0) break;
			const comment = text.slice(start, start + 4) === "<!--";
			const cdata = text.slice(start, start + 9) === "<![CDATA[";
			const instruction = text.slice(start, start + 2) === "<?";
			if(comment || cdata || instruction) {
				const terminator = comment ? "-->" : cdata ? "]]>" : "?>";
				const end = text.indexOf(terminator, start + (comment ? 4 : cdata ? 9 : 2));
				if(end < 0) { valid = false; break; }
				if(cdata && stack.length) stack[stack.length - 1].text += text.slice(start + 9, end);
				offset = end + terminator.length;
				continue;
			}
			// Unsupported declarations have no source bookmarks.
			if(text.slice(start, start + 2) === "<!") { valid = false; break; }
			let end = start + 1;
			let quote = "";
			for(; end < text.length; ++end) {
				const ch = text.charAt(end);
				if(quote) { if(ch === quote) quote = ""; }
				else if(ch === "\"" || ch === "'") quote = ch;
				else if(ch === ">") break;
			}
			if(end === text.length) { valid = false; break; }
			const tag = text.slice(start, end + 1);
			const match = /^<\/?([A-Za-z_][\w.:-]*)(?:\s|\/?\>)/.exec(tag);
			if(!match) { valid = false; break; }
			const qname = match[1];
			if(tag.charAt(1) === "/") {
				if(!stack.length || stack[stack.length - 1].qname !== qname || !/^<\/[\w.:-]+\s*>$/.test(tag)) {
					valid = false; break;
				}
				close(end + 1);
			} else {
				const parent = stack[stack.length - 1];
				if(!parent) roots++;
				const frame = { qname: qname, name: xmlName(qname), text: "" };
				frame.record = open(frame, parent, start);
				if(frame.record) {
					frame.record.openEnd = end + 1;
					records.push(frame.record);
				}
				stack.push(frame);
				if(/\/\s*>$/.test(tag)) close(end + 1);
			}
			offset = end + 1;
		}
		valid = valid && stack.length === 0 && roots === 1;
		const positionOf = point => point && point.row >= 0 && point.row < lines.length ?
			lines[point.row] + point.column : null;
		return {
			valid: valid,
			records: records,
			positionOf: positionOf,
			at(cursor) {
				const position = positionOf(cursor);
				if(!valid || position === null) return null;
				let low = 0;
				let high = records.length;
				while(low < high) {
					const middle = (low + high) >>> 1;
					if(records[middle].start <= position) low = middle + 1;
					else high = middle;
				}
				let record = records[low - 1];
				while(record && position >= record.end) record = record.parent;
				return record || null;
			}
		};
	}
	function elementPath(parent, name, index) {
		return parent + "/" + name + ":" + index;
	}
	function xmlObjectPaths(xml) {
		const paths = new WeakMap();
		const visit = (object, path) => {
			if(!object || typeof object !== "object" || paths.has(object)) return;
			paths.set(object, path);
			const counts = Object.create(null);
			Object.keys(object).filter(key => /^[A-Za-z_][\w.:-]*$/.test(key)).forEach(key => {
				const name = xmlName(key);
				const children = Array.isArray(object[key]) ? object[key] : [object[key]];
				children.forEach(child => {
					const index = counts[name] || 0;
					counts[name] = index + 1;
					visit(child, elementPath(path, name, index));
				});
			});
		};
		visit(xml, "bro-xml");
		return paths;
	}
	function xmlPathIndex(text, locationFields) {
		const roots = Object.create(null);
		return sourceRanges(text, (frame, parent, start) => {
			const counts = parent ? parent.counts : roots;
			const index = counts[frame.name] || 0;
			counts[frame.name] = index + 1;
			frame.counts = Object.create(null);
			const record = { start: start, name: frame.name, parent: parent ? parent.record : null,
				key: elementPath(parent ? parent.record.key : "bro-xml", frame.name, index) };
			if(locationFields && Object.hasOwn(locationFields, frame.name)) {
				record.fields = locationFields[frame.name];
				record.values = Object.create(null);
			}
			return record;
		}, (frame, parent) => {
			const record = frame.record;
			const container = parent && parent.record;
			if(container && container.fields && container.fields.includes(frame.name) &&
				!Object.hasOwn(container.values, frame.name)) {
				container.values[frame.name] = decodeSourceNumber(frame.text);
			}
			if(record.fields) {
				const values = record.fields.map(name => record.values[name]);
				if(values.every(value => value !== undefined)) {
					const label = values.length === 1 ? values[0] :
						[Math.min(...values), Math.max(...values)].join("-");
					record.locationLabel = record.name + "[" + label + "]";
				}
			}
		});
	}
	function decodeSourceNumber(text) {
		const value = decodeNumericEntities(text).trim().replace(",", ".");
		if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)) return undefined;
		const number = Number(value);
		return Number.isFinite(number) ? number : undefined;
	}
	function decodeNumericEntities(text) {
		return text.replace(/&#(x[0-9a-f]+|[0-9]+);/ig, (match, value) => {
			const code = value.charAt(0).toLowerCase() === "x" ? parseInt(value.slice(1), 16) : Number(value);
			return code <= 0x10ffff ? String.fromCodePoint(code) : "";
		});
	}
	function locationPath(record) {
		const path = [];
		for(; record; record = record.parent) {
			path.push(record.locationLabel || record.name);
			if(record.locationLabel) break;
		}
		return path.reverse().join("/");
	}
	function xmlSourceIndex(root, session) {
		const fields = root.vars(["document.bro.cursorLocationFields"]);
		let source = root.vars("document.bro.xmlSourceIndex");
		if(!source || source.session !== session || source.fields !== fields) {
			source = { session, fields, index: xmlPathIndex(session.getValue(), fields) };
			root.vars("document.bro.xmlSourceIndex", source);
		}
		return source.index;
	}
	function invalidateXmlSourceIndex(root) {
		root.vars("document.bro.xmlSourceIndex", null);
	}
	function bookmarkAttrs(registry, instance, sources) {
		if(!registry.paths || !sources) return "";
		const keys = [];
		(sources === true ? [instance] : sources).forEach(source => {
			const field = source.owner && typeof source.field === "string" ? source.field : "";
			const path = registry.paths.get(field ? source.owner : source);
			const key = path && (field ? elementPath(path, field, 0) : path);
			if(key && !registry.bookmarks.has(key)) {
				registry.bookmarks.add(key);
				keys.push(key);
			}
		});
		return keys.length ? keys.join(" ") : "";
	}
	function resolveSelectionIdentity(context, index, identityFor) {
		const selection = context.editor && context.editor.selection;
		const ranges = selection && typeof selection.getAllRanges === "function" ?
			selection.getAllRanges() : [context.selection];
		const selected = new Map();
		for(const range of ranges) {
			if(!range) continue;
			const start = index.positionOf(range.start);
			const end = index.positionOf(range.end);
			if(start === null || end === null) continue;
			if(start === end) {
				if(ranges.length === 1) continue;
				for(let record = index.at(range.start); record; record = record.parent) {
					const identity = identityFor(record);
					if(!identity) continue;
					selected.set(identity.key, identity);
					break;
				}
				continue;
			}
			const matches = new Map();
			for(const record of index.records) {
				if(record.start >= end) break;
				if(record.end <= start) continue;
				const identity = identityFor(record);
				if(!identity) continue;
				let parent = record.parent;
				while(parent && !matches.has(parent)) parent = parent.parent;
				if(parent) {
					// A selected container represents its descendants in the preview.
					if(start < parent.openEnd || end >= parent.end) continue;
					matches.delete(parent);
				}
				matches.set(record, identity);
			}
			matches.forEach(identity => selected.set(identity.key, identity));
		}
		const identities = Array.from(selected.values());
		if(identities.length <= 1) return identities[0];
		for(let record = index.at(context.cursor); record; record = record.parent) {
			const identity = identityFor(record);
			if(identity && selected.has(identity.key)) return { ...identity, identities };
		}
		const cursor = index.positionOf(context.cursor);
		const backwards = ranges.some(range => range && index.positionOf(range.start) === cursor);
		const primary = backwards ? identities[0] : identities[identities.length - 1];
		return { ...primary, identities };
	}
	function resolveXmlIdentity(context) {
		const root = context.root;
		const state = root.vars("document.bro.previewSource");
		if(!state || state.invalidated || state.result !== root.vars("parser-document-result") ||
			!context.session || !context.cursor) return "";
		const index = xmlSourceIndex(root, context.session);
		if(!index.valid) return "";
		const identityFor = record => state.bookmarks.has(record.key) ? { key: record.key } : null;
		const selection = resolveSelectionIdentity(context, index, identityFor);
		if(selection) return selection;
		for(let record = index.at(context.cursor); record; record = record.parent) {
			const identity = identityFor(record);
			if(identity) return identity;
		}
		const fallback = root.vars(["document.bro.resolveExplicitIdentity"]) || state.fallback;
		return typeof fallback === "function" ? fallback(context) : "";
	}
	function isSilentSourceFormatting(ace) {
		return ace && ace.vars && ace.vars(["document.formatting-silent"]) === true;
	}
	function invalidateXmlIdentity(context) {
		const root = context.root;
		invalidateXmlSourceIndex(root);
		// The layout changes, but the existing SVG still represents the parsed XML.
		if(isSilentSourceFormatting(context.ace)) return;
		const state = root.vars("document.bro.previewSource");
		if(state) state.invalidated = true;
		const preview = root.qs("#preview");
		const node = preview && preview.getNode && preview.getNode();
		if(node) Array.prototype.forEach.call(node.querySelectorAll(".document-source-focus-selected"),
			element => element.classList.remove("document-source-focus-selected"));
	}
	function previewTargetShape(target) {
		return target.querySelector(".layer-outline, .tube-cap, .ground-label") || target;
	}
	function scrollToPreviewTarget(target, viewportSelector) {
		const viewport = target.closest && target.closest(viewportSelector);
		if(!viewport) return;
		const box = previewTargetShape(target).getBoundingClientRect();
		const view = viewport.getBoundingClientRect();
		const margin = 16;
		const left = view.left + viewport.clientLeft;
		const top = view.top + viewport.clientTop;
		const right = left + viewport.clientWidth;
		const bottom = top + viewport.clientHeight;
		if(box.left < left + margin || box.right > right - margin) {
			viewport.scrollLeft += box.width > viewport.clientWidth - margin * 2 ?
				box.left - left - margin : (box.left + box.right - left - right) / 2;
		}
		if(box.top < top + margin || box.bottom > bottom - margin) {
			viewport.scrollTop += box.height > viewport.clientHeight - margin * 2 ?
				box.top - top - margin : (box.top + box.bottom - top - bottom) / 2;
		}
	}
	function focusXmlIdentity(identity, context) {
		const root = context.root;
		const state = root.vars("document.bro.previewSource");
		if(!state || state.invalidated || state.result !== root.vars("parser-document-result") ||
			(context.generation !== undefined &&
				root.vars(["document.sourceIdentity.scheduleGeneration"]) !== context.generation)) return false;
		const target = focusSourceBookmarks(root, identity);
		if(!target) return false;
		scrollToPreviewTarget(target, state.viewport);
		return true;
	}
	function focusSourceBookmarks(root, identity) {
		const focus = root.vars(["document.sourceIdentity.focusBookmark"]);
		if(typeof focus !== "function") return null;
		const managed = root.vars(["document.sourceIdentity.managedViewport"]);
		let target;
		root.vars("document.sourceIdentity.managedViewport", true);
		try { target = focus(root, identity); }
		finally { root.vars("document.sourceIdentity.managedViewport", managed); }
		const find = root.vars(["document.sourceIdentity.findBookmark"]);
		if(identity.identities && typeof find === "function") {
			identity.identities.forEach(item => {
				if(item.key === identity.key) return;
				const additional = find(root, item);
				if(!additional) return;
				additional.classList.add("document-source-focus-selected");
				if(!target) target = additional;
			});
		}
		return target;
	}
	function trackSource(root, registry, result, viewport) {
		let state = root.vars("document.bro.previewSource");
		if(!state || state.result !== result) {
			invalidateXmlSourceIndex(root);
			state = { result: result, fallback: state && state.fallback };
		}
		state.bookmarks = registry.bookmarks;
		state.viewport = viewport;
		const resolve = root.vars(["document.resolveSourceIdentity"]);
		if(resolve !== resolveXmlIdentity) state.fallback = resolve;
		root.vars("document.bro.previewSource", state);
		root.vars("document.bro.sourceIdentityType", result.type);
		root.vars("document.resolveSourceIdentity", resolveXmlIdentity);
		root.vars("document.focusPreviewIdentity", focusXmlIdentity);
		root.vars("document.invalidateSourceIdentity", invalidateXmlIdentity);
		const ace = root.qs("#ace");
		const schedule = root.vars(["document.sourceIdentity.schedule"]);
		if(ace && typeof schedule === "function") schedule(root, ace, true, "render");
	}
	function cursorPreviewStatus(context) {
		const root = context.root;
		if(root.vars(["document.sourceIdentity.followEditor"]) !== true) {
			return "Weergave volgt editor staat uit";
		}
		const preview = root.qs("#preview");
		if(!preview || !preview.getNode() || (preview.isShowing && !preview.isShowing())) {
			return "Weergave is niet zichtbaar";
		}
		const refresh = root.vars(["document.sourceRefreshState"]);
		if(refresh && refresh.stale) return "Weergave wacht op bijgewerkte XML";

		const resolve = root.vars(["document.resolveSourceIdentity"]);
		const find = root.vars(["document.sourceIdentity.findBookmark"]);
		if(typeof resolve !== "function" || typeof find !== "function") return "Weergave is nog niet beschikbaar";

		const identity = resolve(context);
		const key = identity && (typeof identity === "object" ? identity.key : identity);
		if(!key) return "Geen sleutel uit de XML-cursor";

		if(identity.identities) {
			const targets = new Set(identity.identities.map(item => find(root, item)).filter(Boolean));
			const highlighted = Array.from(targets).filter(target =>
				target.classList.contains("document-source-focus-selected")).length;
			if(highlighted > 0) return highlighted + (highlighted === 1 ?
				" onderdeel gemarkeerd in de Weergave" : " onderdelen gemarkeerd in de Weergave");
		}
		const target = find(root, identity);
		if(!target) return "Sleutel gevonden, geen SVG-element · " + key;

		const instances = preview.vars("bro.preview.instances") || {};
		const item = instances[target.getAttribute("data-bro-ref")];
		const meta = item && item.meta;
		const label = (meta && [meta.type, meta.label].filter(Boolean).join(" ")) ||
			(target.getAttribute("aria-label") || "").replace(/^Open /, "");
		const status = target.classList.contains("document-source-focus-selected") ?
			"Gemarkeerd in de Weergave" : "Gevonden in de Weergave, nog niet gemarkeerd";
		return label ? status + " · " + label : status;
	}
	function installCursorToast(root, ace, isResult, locationAt, invalidateSource) {
		if(!ace || typeof ace.getEditor !== "function") return;
		locationAt = locationAt || ((root, session, cursor) => locationPath(xmlSourceIndex(root, session).at(cursor)));
		invalidateSource = invalidateSource || invalidateXmlSourceIndex;
		const current = ace.vars("bro.cursorToast");
		if(current && current.isResult === isResult) return;
		if(current) current.destroy();
		const editor = ace.getEditor();
		if(!editor || !editor.selection) return;

		let selection = editor.selection;
		let toast = null;
		const dismiss = () => {
			ace.clearTimeout("bro-cursor-toast-hide");
			if(toast) {
				toast.remove(0);
				toast = null;
			}
		};
		const cancel = () => {
			ace.clearTimeout("bro-cursor-toast");
			dismiss();
		};
		const show = () => {
			if(!editor.isFocused() || !ace.isShowing() || !editor.session ||
				!isResult(root.vars("parser-document-result"))) return cancel();
			const cursor = editor.getCursorPosition();
			const selection = editor.getSelectionRange && editor.getSelectionRange();
			const location = locationAt(root, editor.session, cursor);
			if(!location) return dismiss();

			const status = cursorPreviewStatus({ root, ace, editor, session: editor.session, cursor,
				selection, reason: "cursor" });
			const content = "<code style='overflow-wrap:anywhere'>" + escapeHtml(location) + "</code>" +
				"<div style='margin-top:.25em;overflow-wrap:anywhere'>" + escapeHtml(status) + "</div>";
			if(toast) toast.update(content);
			else toast = root.app().toast({ content: content, timeout: false });
			ace.setTimeout("bro-cursor-toast-hide", dismiss, 2300);
		};
		const schedule = () => ace.setTimeout("bro-cursor-toast", show, 400);
		const invalidate = () => invalidateSource(root);
		const scheduleAfterRangeChange = () => {
			const follow = root.vars(["document.sourceIdentity.schedule"]);
			if(typeof follow === "function") follow(root, ace, false, "selection");
			schedule();
		};
		const bindSelection = (selection, method) => {
			if(!selection) return;
			selection[method]("changeCursor", schedule);
			selection[method]("changeSelection", schedule);
			selection[method]("addRange", scheduleAfterRangeChange);
			selection[method]("removeRange", scheduleAfterRangeChange);
		};
		const changeSession = () => {
			cancel();
			invalidate();
			bindSelection(selection, "off");
			selection = editor.selection;
			bindSelection(selection, "on");
		};
		bindSelection(selection, "on");
		editor.on("changeSession", changeSession);
		editor.on("change", invalidate);
		editor.on("blur", cancel);
		ace.vars("bro.cursorToast", {
			isResult: isResult,
			destroy() {
				cancel();
				bindSelection(selection, "off");
				editor.off("changeSession", changeSession);
				editor.off("change", invalidate);
				editor.off("blur", cancel);
				ace.vars("bro.cursorToast", null);
			}
		});
	}
	function detachCursorToast(ace, isResult) {
		const current = ace.vars("bro.cursorToast");
		if(current && current.isResult === isResult) current.destroy();
	}
	function createRegistry(xml) {
		return {
			id: ++registrySequence,
			sequence: 0,
			items: {},
			paths: xml ? xmlObjectPaths(xml) : null,
			bookmarks: new Set()
		};
	}
	function sourceIdentityValues(instance, seen, depth) {
		if(!instance || typeof instance !== "object" || depth > 4) return [];
		seen = seen || [];
		if(seen.indexOf(instance) !== -1) return [];
		seen.push(instance);
		const values = [];
		Object.keys(instance).forEach(key => {
			const value = instance[key];
			const name = key.split(":").pop().replace(/^@_/, "");
			if((name === "id" || name === "href" || name === "broId" ||
				name === "objectIdAccountableParty") && (typeof value === "string" || typeof value === "number")) {
				values.push(String(value).replace(/^#?[_-]?/, ""));
			}
			if(value && typeof value === "object") {
				sourceIdentityValues(value, seen, depth + 1).forEach(item => values.push(item));
			}
		});
		return values.filter((value, index, all) => value && all.indexOf(value) === index);
	}
	function instanceAttrs(registry, instance, label, meta) {
		if(!registry || !instance || typeof instance !== "object") return "";
		const key = "bro-" + registry.id + "-" + (++registry.sequence);
		registry.items[key] = {
			instance: instance,
			meta: meta || {}
		};
		const identities = sourceIdentityValues(instance, [], 0);
		const bookmark = bookmarkAttrs(registry, instance, meta && meta.sourceBookmark);
		if(bookmark) identities.push(bookmark);
		if(meta && meta.sourceIdentity && identities.indexOf(meta.sourceIdentity) === -1) {
			identities.push(meta.sourceIdentity);
		}
		return " data-bro-ref='" + key + "'" + (identities.length ?
			" data-source-id='" + escapeHtml(identities.join(" ")) + "'" : "") +
			" data-source-focus-target='bro-instance'" +
			" role='button' tabindex='0' aria-label='" +
			escapeHtml(label || "Open BRO XML-element") + "'";
	}
	function refNode(target) {
		let node = target;
		while(node && node.nodeType === 1) {
			if(node.getAttribute && node.getAttribute("data-bro-ref")) return node;
			node = node.parentNode;
		}
		return null;
	}
	function isNestedXmlObject(value) {
		return value && typeof value === "object" && !Array.isArray(value) &&
			Object.keys(value).some(key => key !== "#text" && key.charAt(0) !== "@");
	}
	function inspectionTabLabel(key) {
		const name = key.split(":").pop();
		return INSPECTION_TAB_LABELS[name] || name;
	}
	function inspectObjectFor(instance, meta) {
		meta = meta || {};
		const title = [meta.type || "XML-element", meta.label || ""]
			.filter(Boolean).join(": ");
		const object = {};
		object[title] = [instance];
		if(meta.parent && meta.parent !== instance) object.Parent = [meta.parent];
		Object.keys(instance).forEach(key => {
			const value = instance[key];
			if(Array.isArray(value)) {
				object[inspectionTabLabel(key)] = value;
			} else if(isNestedXmlObject(value)) {
				object[inspectionTabLabel(key)] = [value];
			}
		});
		return object;
	}
	function openBroDocument(preview, evt) {
		if(!evt || !evt.altKey) return false;
		const target = evt.target;
		const link = target && target.closest && target.closest(".bro-id-link");
		if(!link) return false;
		const href = link.getAttribute("href") || link.getAttribute("xlink:href") || "";
		const match = /[?&]bro-id=([A-Z]{3}[0-9]{9,12})(?:[&#]|$)/i.exec(href);
		if(!match) return false;
		const broId = match[1].toUpperCase();
		const root = preview.up && (preview.up("Tabs<Document>:root") || preview.up(":root")) || preview;
		const result = root.vars(["parser-document-result"]) || {};
		const type = String(result.type || "");
		const paths = {
			GMW: "/gm/gmw/v1/objects/",
			GMN: "/gm/gmn/v1/objects/",
			GLD: "/gm/gld/v1/objects/",
			GAR: "/gm/gar/v1/objects/",
			FRD: "/gm/frd/v1/objects/",
			CPT: "/sr/cpt/v1/objects/",
			SFR: "/sr/sfr/v2/objects/"
		};
		if(/^bro-bhr-gt(?:\/|$)/.test(type)) paths.BHR = "/sr/bhrgt/v2/objects/";
		else if(/^bro-bhr(?:\/|$)/.test(type)) paths.BHR = "/sr/bhrp/v2/objects/";
		const path = paths[broId.slice(0, 3)];
		if(!path) return false;

		evt.preventDefault && evt.preventDefault();
		evt.stopPropagation && evt.stopPropagation();
		const portal = root.up && root.up("Portal<>");
		const tree = portal && portal.qs("#tree");
		const parent = tree && tree.getSelection()[0];
		const app = preview.app && preview.app();
		return fetch.text("https://veldoffice.nl/broservices" + path + broId)
			.then(text => O("/" + broId + ".xml", { text: text, parent: parent }))
			.then(node => {
				const reveal = app && app.qs("#reveal-document");
				if(node && reveal) reveal.execute({ node: node });
				return node;
			}).catch(error => {
				if(app) {
					app.print("bro-document-open-failed", { broId: broId, error: error });
					app.toast({ content: "BRO-document kon niet worden geopend: " + broId, ms: 6000 });
				}
				return null;
			});
	}
	function open(preview, evt) {
		const document = openBroDocument(preview, evt);
		if(document) return document;
		const node = refNode(evt && evt.target);
		const ref = node && node.getAttribute("data-bro-ref");
		const item = ref && preview && preview.vars &&
			(preview.vars("bro.preview.instances") || {})[ref];
		if(!item || !item.instance) return false;

		evt.preventDefault && evt.preventDefault();
		evt.stopPropagation && evt.stopPropagation();
		const target = item.meta && item.meta.direct ? item.instance :
			inspectObjectFor(item.instance, item.meta);
		const result = H.i(target);
		return result && result.then instanceof Function ?
			result.then(helper => helper && helper.addClass && helper.addClass("no-shrinking")) : true;
	}

	return {
		createRegistry: createRegistry,
		profileZoomComponents: profileZoomComponents,
		attachProfileZoom: attachProfileZoom,
		detachProfileZoom: detachProfileZoom,
		sourceRanges: sourceRanges,
		resolveSelectionIdentity: resolveSelectionIdentity,
		focusSourceBookmarks: focusSourceBookmarks,
		decodeNumericEntities: decodeNumericEntities,
		locationPath: locationPath,
		installCursorToast: installCursorToast,
		detachCursorToast: detachCursorToast,
		trackSource: trackSource,
		isSilentSourceFormatting: isSilentSourceFormatting,
		inspectObjectFor: inspectObjectFor,
		sourceIdentityValues: sourceIdentityValues,
		instanceAttrs: instanceAttrs,
		open: open,
		refNode: refNode
	};
});
