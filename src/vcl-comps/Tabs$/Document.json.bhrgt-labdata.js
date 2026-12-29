"use veldapps-imbro/BhrGtLabData";

const LabData = require("veldapps-imbro/BhrGtLabData");

function fitDeterminationProperties(view, hasReason) {
	const list = view.qs("#list");
	const node = list.getNode();
	const viewport = node.querySelector(".body");
	const fit = () => {
		const columns = list.getColumns();
		const key = list.getColumnByAttribute("key") || list.getColumnByAttribute("Key");
		const value = list.getColumnByAttribute("value") || list.getColumnByAttribute("Value");
		if(!key || !value || columns.length !== 2 || !viewport.clientWidth) return;

		if(!value.hasClass("bhrgt-hover-value")) {
			value.addClasses("details bhrgt-hover-value");
			value.setClassNameCells((value.getClassNameCells() + " details bhrgt-hover-value").trim());
			value.setAutoWidth(false);
			if(hasReason) value.setRowHeight(46);
		}
		const remaining = viewport.clientWidth - list.getColumnLayoutWidth(key);
		if(remaining > 0) value.setWidth(remaining);
	};
	const schedule = () => list.setTimeout("bhrgt-hover-properties", fit, 0);
	list.override("notifyEvent", function(event) {
		const result = this.inherited(arguments);
		if(event === "columnsChanged") schedule();
		return result;
	});
	const observer = new ResizeObserver(schedule);
	observer.observe(viewport);
	list.once("destroy", () => observer.disconnect());
	schedule();
}

function determinationHover(root) {
	let current, opening = false, disposed = false;
	root.once("destroy", () => {
		disposed = true;
		current?.destroy();
	});
	return async value => {
		if(opening || disposed) return;
		opening = true;
		try {
			current?.destroy();
			const { labels } = root.vars(["parser-document-result"]).labData;
			const table = Array.isArray(value);
			const hasReason = !table && Boolean(value[labels.reason]);
			const hover = await B.i(["Hover<>", {
				css: Object.assign({}, LabData.css, {
					".{ListRow} > .ListCell.key, .{ListRow} > .ListCell.Key":
						"vertical-align:top;line-height:20px;padding-top:2px;",
					".{ListRow} > .ListCell.bhrgt-hover-value":
						"box-sizing:border-box;max-width:none;vertical-align:top;white-space:pre-wrap;" +
						"overflow-wrap:anywhere;line-height:20px;padding:2px 8px 2px 6px;"
				}),
				vars: {
					uri: "devtools/Alphaview<>",
					"storage-uri": "BRO-BHR-GT.determination",
					vars: { sel: [value] }
				}
			}]);
			if(disposed) {
				hover.destroy();
				return;
			}
			current = hover;
			hover.once("destroy", () => { if(current === hover) current = null; });
			hover.on("container-ready", view => {
				root.vars(["document.data.enhanceAlphaview"])(root, view);
				if(!table) fitDeterminationProperties(view, hasReason);
			});
		} catch(error) {
			root.app().print(error);
		} finally {
			opening = false;
		}
	};
}

const selectionActions = [
	["select", true, false],
	["deselect", false, false],
	["selectAll", true, true],
	["deselectAll", false, true]
];

function specimenList(root) {
	const result = root.vars(["parser-document-result"]);
	const data = result?.labData;
	const alphaview = root.qs("#alphaview");
	const tabs = alphaview.qs("#tabs");
	if(!data || !root.qs("#tab-data").isSelected() ||
		tabs?.getSelectedControl(1)?.vars("key") !== data.labels.specimens) return;
	const view = tabs.getOwner();
	if(!view.vars("history")?.length) return view.vars("navigation.activeList") || alphaview.qs("#list");
}

function syncSelectionMenu(root) {
	const list = specimenList(root);
	const edit = root.vars(["bhrgtLabData.setExportSelection"]);
	const visible = Boolean(list && edit);
	root.qs("#document-actions-menu").setVisible(visible);
	selectionActions.forEach(([key, , all]) =>
		root.qs("#bhrgt-" + key).setEnabled(visible && (all || list.hasSelection())));
}

function bindSelectionMenu(root) {
	if(root.vars(["bhrgtLabData.syncSelectionMenu"])) return;
	const sync = () => syncSelectionMenu(root);
	const schedule = () => root.setTimeout("bhrgt-selection-menu", sync, 0);
	const bind = view => {
		view.qs("#tabs").on("change", schedule);
		view.qs("#list").on("selectionchange", schedule);
		schedule();
	};
	const alphaview = root.qs("#alphaview");
	alphaview.on("container-ready", bind);
	const list = alphaview.qs("#list");
	if(list) bind(list.getOwner());
	root.qs("#tabs-sections").on("change", schedule);
	root.vars("bhrgtLabData.syncSelectionMenu", schedule);
}

async function changeExportSelection(root, selected, all) {
	const list = specimenList(root);
	const edit = root.vars(["bhrgtLabData.setExportSelection"]);
	if(!list || !edit || !root.isShowing() || root.vars(["bhrgtLabData.changingSelection"])) return;
	const { labels, specimenIndices } = root.vars(["parser-document-result"]).labData;
	const indices = all ? null : list.getSelection(true).map(row => specimenIndices.get(row)).filter(Number.isInteger);
	if(indices && !indices.length) return;

	root.vars("bhrgtLabData.changingSelection", true);
	try {
		await edit(indices, selected);
	} catch(error) {
		root.app().print(error);
		root.app().toast({ content: error.message === labels.selectionUnavailable ? labels.selectionUnavailable : labels.selectionError });
	} finally {
		root.removeVar("bhrgtLabData.changingSelection");
	}
}

async function setSavedExportSelection(root, indices, selected) {
	const source = root.vars(["document.source"]);
	const updated = LabData.setExportSelection(JSON.parse(source.read()), indices, selected);
	const transaction = source.begin();
	try {
		source.write(JSON.stringify(updated, null, "\t"));
	} finally {
		transaction.finish();
	}
	const result = Object.assign({}, root.vars(["parser-document-result"]), { root: updated });
	LabData.classify(result);
	root.vars("parser-document-result", result);
	await root.vars(["document.setDataView"])(result.view);
	root.vars(["bhrgtLabData.syncSelectionMenu"])();
	return true;
}

// A list cell is reused as the user scrolls; remove selection handlers before
// rendering a different column or a different table in that same cell.
const selectionCells = new WeakSet();
function renderSpecimenSelection(root, cell, value, attribute, source, row, result) {
    if(selectionCells.delete(cell)) { cell.onclick = null; cell.onchange = null; }
    const { labels, specimenIndices } = result.labData;
    const record = source?.getObject(row);
    const index = specimenIndices.get(record);
    if(attribute !== labels.selection) return false;
    const list = source.vars?.("navigation.list") || specimenList(root);
    const column = list?.getColumnByAttribute(labels.selection);
    if(!Number.isInteger(index)) {
        if(column && column.getContent() === "&nbsp;&nbsp;&nbsp;") column.setContent(labels.selection);
        return false;
    }
    const snapshot = result.root.$bhrgtOverview?.export;
    const available = (snapshot?.selectionCandidates || []).concat(snapshot?.selection || [])
        .some(item => item.rowIndex === index);
    const selected = value === labels.yes;
    if(column && column.getContent() !== "&nbsp;&nbsp;&nbsp;") column.setContent("&nbsp;&nbsp;&nbsp;");
    cell.innerHTML = '<input type="checkbox" class="bhrgt-selection-checkbox" aria-label="' + LabData.escape(labels.selection) + '"' +
        (selected ? ' checked' : '') + (!available && !selected ? ' disabled' : '') + '>';
    cell.title = !available && !selected ? labels.selectionUnavailable : labels.selection;
    selectionCells.add(cell);
    cell.onclick = event => event.stopPropagation();
    cell.onchange = async event => {
        event.stopPropagation();
        const input = event.target;
        input.disabled = true;
        try {
            await root.vars(["bhrgtLabData.setExportSelection"])([index], input.checked);
        } catch(error) {
            input.checked = selected;
            root.app().print(error);
            root.app().toast({ content: error.message === labels.selectionUnavailable ? labels.selectionUnavailable : labels.selectionError });
        } finally { input.disabled = !available && !selected; }
    };
    return { autoWidthText: "    " };
}

function activateLabData(action) {
	const root = action.up("Tabs<Document>:root") || action.up(":root");
	const data = root.vars(["parser-document-result"])?.labData;
	if(!data) return;

	let openDetails = root.vars(["bhrgtLabData.openDetails"]);
	if(!openDetails) {
		openDetails = determinationHover(root);
		root.vars("bhrgtLabData.openDetails", openDetails);
	}
	let previousData, previousLiveSources, sources;
	const sourceDocuments = () => {
		const data = root.vars(["parser-document-result"])?.labData;
		const liveSources = root.vars(["resource.sourceDocuments"]);
		if(data !== previousData || liveSources !== previousLiveSources) {
			const tree = root.vars(["document.resourceTree"]);
			previousData = data;
			previousLiveSources = liveSources;
			sources = data ? LabData.matchSources(data.sources, (liveSources || []).concat(tree.documents())) : [];
		}
		return sources || [];
	};
	root.setVars({
		document: {
			facet: "json.bhrgt-labdata",
			defaultTab: "tab-data",
			data: {
				renderCell: (cell, value, attribute, source, row) => {
					const result = root.vars(["parser-document-result"]);
					const { labels } = result.labData;
					const selection = renderSpecimenSelection(root, cell, value, attribute, source, row, result);
					if(selection) return selection;
					const coverage = result.view[labels.coverageTitle];
					const openDeterminations = attribute === labels.quantity && coverage.includes(source.getObject(row)) ?
						quantity => openDetails(LabData.determinationsFor(result, quantity)) : null;
					return LabData.renderOverviewCell(cell, value, attribute, source, row, openDetails, openDeterminations, openDetails);
				},
				messageColumn: data.labels.missing,
				objectContentKey: data.labels.status,
				sourceDocuments,
				mixedSourceLinks: true
			}
		}
	}, true);
	const option = root.qs("#toggle-bhrgt-supplement");
	option.setContent(data.labels.supplementBroTabs);
	option.setState(data.supplementBroTabs);
	selectionActions.forEach(([key]) => root.qs("#bhrgt-" + key).setContent(data.labels[key]));
	if(!root.vars(["bhrgtLabData.setExportSelection"])) {
		root.vars("bhrgtLabData.setExportSelection", (indices, selected) => setSavedExportSelection(root, indices, selected));
	}
	bindSelectionMenu(root);
	root.vars(["bhrgtLabData.syncSelectionMenu"])();
	root.vars(["document.options.sync"])(root);
}

async function toggleSupplement() {
	const root = this.up("Tabs<Document>:root") || this.up(":root");
	const data = root.vars(["parser-document-result"])?.labData;
	if(!data || !this.isEnabled()) return;
	const setSupplement = root.vars(["bhrgtLabData.supplementBroTabs"]);
	const enabled = !this.getState();
	this.setEnabled(false);
	try {
		if(setSupplement && await setSupplement(enabled)) {
			this.setState(enabled);
		} else {
			root.app().toast({ content: data.labels.supplementNeedsSources });
		}
	} catch(error) {
		root.app().print(error);
		root.app().toast({ content: data.labels.supplementError });
	} finally {
		this.setEnabled(true);
	}
}

["", {
	vars: {
		document: { "activate-facet": activateLabData }
	}
}, [
	["vcl/Action", "toggle-bhrgt-supplement", {
		state: false,
		selected: "state",
		onExecute: toggleSupplement
	}],
	["#popup-document-actions", {
		onPopup() {
			syncSelectionMenu(this.up("Tabs<Document>:root") || this.up(":root"));
		}
	}, [
		["#execute-run-print-menu-item", { visible: false }],
		["vcl/ui/Button", { action: "bhrgt-select" }],
		["vcl/ui/Button", { action: "bhrgt-deselect" }],
		["vcl/ui/Element", { classes: "seperator" }],
		["vcl/ui/Button", { action: "bhrgt-selectAll" }],
		["vcl/ui/Button", { action: "bhrgt-deselectAll" }]
	]],
	["#popup-document-options", {}, [
		["vcl/ui/Button", "toggle-bhrgt-supplement-option", { action: "toggle-bhrgt-supplement" }]
	]],
	["#alphaview", { css: Object.assign({}, LabData.css) }]
].concat(selectionActions.map(([key, selected, all]) => ["vcl/Action", "bhrgt-" + key, {
	enabled: false,
	onExecute() { return changeExportSelection(this._owner, selected, all); }
}]))];
