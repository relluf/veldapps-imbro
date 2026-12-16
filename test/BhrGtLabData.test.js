"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

let LabData;
const path = require.resolve("../src/BhrGtLabData.js");
vm.runInNewContext(fs.readFileSync(path, "utf8"), {
    define(factory) { LabData = factory(); }
}, { filename: path });

const root = {
    Monsters: [
        { Interval: "-0.8–-0.75 m-MV", Opmerking: "Bron gebruikt m-MV" },
        { Interval: { Status: "2,601–2,62138 m-MV", Bronnen: [{ "Depth Reference": "m-MV" }] } },
        { Interval: "-3,56 tot -3,58038 m NAP", "Volumieke massa": { Status: "Compleet", Bronnen: [] } }
    ],
    Documenten: [], Conflicten: [], Bronverschillen: [], "Nog koppelen": [], "BRO-dekking": [{ Bepaling: "Watergehalte", "Gereed voor labdump": 1 }]
};
const availableFile = { name: "basis.xlsm", displayName: "basis.xlsm [s1]", uri: "dropped://basis.xlsm", node: {} };
const availableZip = { name: "basis.xlsm", displayName: "basis.xlsm [s2]", uri: "zip://input.zip/basis.xlsm", node: {} };
const missingFile = { name: "weg.xlsm", displayName: "weg.xlsm", uri: "dropped://weg.xlsm" };
const tagged = LabData.create(root, [availableFile, availableZip, missingFile]);
assert.equal(tagged.$bhrgtOverview.format, "bro/bhrgt/labdata");
assert.equal(tagged.$bhrgtOverview.version, 1);
assert(!JSON.stringify(tagged).includes('"node"'), "the saved overview must not contain app nodes");
const saved = JSON.parse(JSON.stringify(tagged));
const result = { root: saved };
assert.equal(LabData.classify(result), LabData.FACET_URI);
assert.equal(result.sourceLabel, "BRO-BHR-GT labanalyses");
assert.deepEqual(Object.keys(result.view), ["Documenten", "Monsters", "Bepalingen", "Meldingen", "Conflicten", "Bronverschillen", "Nog koppelen"]);
assert.equal(result.view.Monsters[0].Interval, "-0.8–-0.75 m-mv");
assert.equal(result.view.Monsters[0].Opmerking, "Bron gebruikt m-MV");
assert.equal(result.view.Monsters[1].Interval.Status, "2,601–2,62138 m-mv");
assert.equal(result.view.Monsters[1].Interval.Bronnen, saved.Monsters[1].Interval.Bronnen);
assert.equal(result.view.Monsters[2], saved.Monsters[2], "NAP remains unchanged");
assert.equal(saved.Monsters[0].Interval, "-0.8–-0.75 m-MV");
assert.equal(saved.Monsters[1].Interval.Status, "2,601–2,62138 m-MV");
assert.equal(result.root, saved);
assert.equal(result.view.Bepalingen[0]["Gereed voor labanalyses"], 1);
assert(!Object.hasOwn(result.view.Bepalingen[0], "Gereed voor labdump"));
assert.equal(saved["BRO-dekking"][0]["Gereed voor labdump"], 1);
assert(!Object.hasOwn(result.view, "$bhrgtOverview"), "format metadata is excluded only from the Data tables");
const untagged = { root };
assert.equal(LabData.classify(untagged), null);
assert(!Object.hasOwn(untagged, "view"));
assert.equal(LabData.classify({ root: { ...saved, $bhrgtOverview: { ...saved.$bhrgtOverview, version: 2 } } }), null);
assert.equal(LabData.classify({ root: { format: "veldoffice-bhrgt-labdump", version: 1, sources: [], analyses: [] } }), null);

const sources = result.labData.sources;
const matches = LabData.matchSources(sources, [availableZip, availableFile]);
assert.equal(matches.length, 2);
assert.equal(matches[0].node, availableFile.node);
assert.equal(matches[1].node, availableZip.node);
assert.equal(matches[1].displayName, "basis.xlsm [s2]");
const zipOnly = LabData.matchSources(sources, [availableZip]);
assert.equal(zipOnly.length, 1, "an absent ordinary file must not link to its ZIP namesake");
assert.equal(zipOnly[0].displayName, "basis.xlsm [s2]");
assert.equal(LabData.matchSources([missingFile], [{ ...missingFile, node: {} }, { ...missingFile, node: {} }]).length, 0);
const url = LabData.create(root, [{ ...missingFile, uri: "https://example.test/source?test=discard#fragment" }]);
assert.equal(url.$bhrgtOverview.sources[0].uri, "https://example.test/source");

const labels = LabData.labels.nl;
const emptyGroups = Object.fromEntries(LabData.GROUPS.map(group => [labels[group], { Status: "Geen bron", Bronnen: [] }]));
const template = { Projectcode: "15411", Boring: "MB-001", Monster: "", Interval: "—", Bronnen: ["basis.xlsm"], ...emptyGroups };
const unfinished = { ...template, Monster: "16",
    Aanvullen: ["Rapportagedatum analyse", "Analyseprocedure", "Geldig begin- en eindinterval", "Korrelfractie ontbreekt."] };
const realSource = { ...template, Korrelverdeling: { Status: "Aanvullen", Reden: "De standaardverdeling ontbreekt.",
    Bronnen: [{ Bestand: "proef.xlsm", Waarde: 1 }] } };
const legacy = LabData.create({
    ...root, Monsters: [template, unfinished, { ...realSource, Bronnen: ["proef.xlsm"] }],
    Documenten: [
        { Bestand: "basis.xlsm", Formaat: "xlsm", Werkbladen: ["BRO"] },
        { Bestand: "proef.xlsm", Formaat: "xlsm", Werkbladen: ["BRO"] }
    ],
    "Nog koppelen": [{ Projectcode: "15411", Boring: "MB-001", Monster: "", Bronnen: ["basis.xlsm"] }],
    "BRO-dekking": [{ Bepaling: "Watergehalte", "Geen bron": 3 }]
}, [], { supplementBroTabs: true });
const legacyResult = { root: legacy };
assert.equal(LabData.classify(legacyResult), LabData.FACET_URI);
assert.equal(legacyResult.view.Monsters.length, 2);
assert.equal(legacyResult.view.Monsters[0].Monster, "16", "a real numbered sample may have no interval");
assert.deepEqual(Array.from(legacyResult.view.Monsters[0].Aanvullen), ["Geldig begin- en eindinterval", "Korrelfractie ontbreekt."]);
assert.equal(unfinished.Aanvullen.length, 4, "the projection must leave the original notices on disk intact");
assert.equal(legacyResult.view.Monsters[1].Korrelverdeling.Reden, realSource.Korrelverdeling.Reden);
assert.equal(legacyResult.view.Monsters[1].Korrelverdeling.Bronnen.length, 1);
assert.equal(legacyResult.view["Nog koppelen"].length, 0);
assert.equal(legacyResult.view.Bepalingen[0]["Geen bron"], 2);
assert.equal(legacyResult.labData.supplementBroTabs, true);
assert.equal(legacyResult.root.Monsters.length, 3, "stored rows are retained in the original JSON");

const facet = fs.readFileSync(require.resolve("../src/vcl-comps/Tabs$/Document.json.bhrgt-labdata.js"), "utf8");
let resize, runFit, destroy;
class ResizeObserverStub {
    constructor(callback) { resize = callback; }
    observe(node) { assert.equal(node, viewport); }
    disconnect() { resize = null; }
}
const fitDeterminationProperties = new Function("ResizeObserver",
    facet.slice(facet.indexOf("function fitDeterminationProperties"), facet.indexOf("function determinationHover")) +
    "return fitDeterminationProperties;"
)(ResizeObserverStub);

const viewport = { clientWidth: 772 };
const keyColumn = { width: 74 };
const classes = new Set();
const valueColumn = {
    addClasses(value) { value.split(" ").forEach(name => classes.add(name)); },
    hasClass: name => classes.has(name),
    getClassNameCells: () => "",
    setClassNameCells(value) { this.cells = value; },
    setAutoWidth(value) { this.auto = value; },
    setRowHeight(value) { this.rowHeight = value; },
    setWidth(value) { this.width = value; }
};
const columns = [keyColumn, valueColumn];
const list = {
    getNode: () => ({ querySelector: () => viewport }),
    getColumns: () => columns,
    getColumnByAttribute: name => ({ key: keyColumn, value: valueColumn })[name],
    getColumnLayoutWidth: column => column.width,
    override(name, callback) { this[name] = callback; },
    inherited() {},
    setTimeout(name, callback) { runFit = callback; },
    once(name, callback) { destroy = callback; }
};
fitDeterminationProperties({qs: () => list}, true);
runFit();
assert.equal(valueColumn.width, 698);
assert.equal(valueColumn.auto, false);
assert.equal(valueColumn.rowHeight, 46);
assert.match(valueColumn.cells, /bhrgt-hover-value/);
viewport.clientWidth = 530;
resize();
runFit();
assert.equal(valueColumn.width, 456);
keyColumn.width = 90;
list.notifyEvent("columnsChanged");
runFit();
assert.equal(valueColumn.width, 440, "a wider Key leaves less room for Value");
columns.push({});
viewport.clientWidth = 772;
resize();
runFit();
assert.equal(valueColumn.width, 440, "a drilldown with more columns keeps its standard layout");
destroy();
assert.equal(resize, null, "each closed Hover releases its resize observer");

console.log("BHR-GT labdata version, table projection and saved source identity tests passed");

// Reopened overviews edit the stored export selection rather than just highlighting rows.
const selectedRows = [0, 1, 2].map(index => ({ rowIndex: index, projectCode: "15411", borehole: "MB-001", sample: index < 2 ? "9" : "10",
    begin: 9.87 + index / 10, end: 9.92 + index / 10, type: "basisparameter", sourceIds: ["s1"], depthConfirmed: false }));
const preparedLabanalyses = { format: "veldoffice-bhrgt-labanalyses", version: 1, sources: [{ id: "s1", name: "basis.xlsm", format: "xlsm" }],
    analyses: [{ projectCode: "15411", borehole: "MB-001", analysisReportDate: "2026-12-13", analysisProcedure: "geen",
        investigatedIntervals: selectedRows.slice(0, 2).map(item => ({ encoding: "collector", sourceIds: item.sourceIds,
            data: { type: item.type, monster: item.sample, begin: item.begin, eind: item.end, volumetricmass: { value: 1.7 } } })) }] };
const editable = LabData.create({ ...root, Monsters: selectedRows.map((item, index) => ({ Projectcode: item.projectCode,
    Boring: item.borehole, Monster: item.sample, Geselecteerd: index < 2 ? "Ja" : "Nee", Interval: "source interval " + index })) }, [],
    { exportSnapshot: { selection: selectedRows.slice(0, 2), selectionCandidates: selectedRows, metadata: { analysisProcedure: "geen" }, labanalyses: preparedLabanalyses } });
const beforeSelection = JSON.stringify(editable);
const legacyEditable = JSON.parse(beforeSelection);
const legacySnapshot = legacyEditable.$bhrgtOverview.export;
legacySnapshot.dump = legacySnapshot.labanalyses;
legacySnapshot.dump.format = "veldoffice-bhrgt-labdump";
legacySnapshot.selectionSourceDump = JSON.parse(JSON.stringify(legacySnapshot.dump));
delete legacySnapshot.labanalyses;
const legacyBefore = JSON.stringify(legacyEditable);
const migrated = LabData.setExportSelection(legacyEditable, [1], false).$bhrgtOverview.export;
assert.equal(migrated.labanalyses.format, "veldoffice-bhrgt-labanalyses");
assert.equal(migrated.labanalyses.analyses[0].investigatedIntervals.length, 1);
assert.equal(migrated.selectionSourceLabanalyses.analyses[0].investigatedIntervals.length, 2);
assert(!Object.hasOwn(migrated, "dump"));
assert(!Object.hasOwn(migrated, "selectionSourceDump"));
assert.equal(JSON.stringify(legacyEditable), legacyBefore);
const deselected = LabData.setExportSelection(editable, [1], false);
assert.equal(deselected.Monsters[0].Geselecteerd, "Ja");
assert.equal(deselected.Monsters[1].Geselecteerd, "Nee");
assert.deepEqual(Array.from(deselected.$bhrgtOverview.export.selection, item => item.rowIndex), [0]);
assert.equal(deselected.$bhrgtOverview.export.labanalyses.analyses[0].investigatedIntervals.length, 1);
assert.equal(JSON.stringify(editable), beforeSelection, "opening/editing creates a new source and preserves the original file");
const reopened = JSON.parse(JSON.stringify(deselected));
const reselected = LabData.setExportSelection(reopened, [1], true);
assert.deepEqual(Array.from(reselected.$bhrgtOverview.export.selection, item => item.rowIndex), [0, 1]);
assert.equal(reselected.$bhrgtOverview.export.labanalyses.analyses[0].investigatedIntervals.length, 2);
assert.equal(reselected.Monsters[0].Interval, editable.Monsters[0].Interval);
const allOff = LabData.setExportSelection(reselected, null, false);
assert.equal(allOff.$bhrgtOverview.export.selection.length, 0);
assert.equal(allOff.$bhrgtOverview.export.labanalyses, null);
const allOn = LabData.setExportSelection(JSON.parse(JSON.stringify(allOff)), null, true);
assert.equal(allOn.$bhrgtOverview.export.selection.length, 3);
assert.equal(allOn.$bhrgtOverview.export.labanalyses, null, "an unprepared newly chosen trial is not invented");
assert.equal(LabData.classify({ root: allOn }), LabData.FACET_URI);
const previousFormat = JSON.parse(beforeSelection);
delete previousFormat.$bhrgtOverview.export.selectionCandidates;
assert.equal(LabData.setExportSelection(LabData.setExportSelection(previousFormat, [1], false), [1], true).Monsters[1].Geselecteerd, "Ja");
assert.throws(() => LabData.setExportSelection(previousFormat, [2], true), /geen exportintervalgegevens/);
assert.equal(LabData.setExportSelection(previousFormat, null, true).Monsters[2].Geselecteerd, "Nee");

// The facet updates the regular document source, resource/download path and Data projection together.
const setSavedExportSelection = new Function("LabData", facet.slice(facet.indexOf("async function setSavedExportSelection"),
    facet.indexOf("function activateLabData")) + "return setSavedExportSelection;")(LabData);
let sourceText = beforeSelection, currentResult = { root: editable }, dataView, transactionFinished = false, menuSynced = false;
const sourceApi = { read: () => sourceText, write(text) { sourceText = text; }, begin() { return { finish() { transactionFinished = true; } }; } };
const docVars = { "document.source": sourceApi, "document.setDataView": async value => { dataView = value; },
    "bhrgtLabData.syncSelectionMenu": () => { menuSynced = true; } };
const documentRoot = { vars(key, value) {
    if(arguments.length === 2) { assert.equal(key, "parser-document-result"); currentResult = value; return; }
    return key[0] === "parser-document-result" ? currentResult : docVars[key[0]];
} };
setSavedExportSelection(documentRoot, [1], false).then(() => {
    assert.equal(JSON.parse(sourceText).Monsters[1].Geselecteerd, "Nee");
    assert.equal(currentResult.root.Monsters[1].Geselecteerd, "Nee");
    assert.equal(dataView.Monsters[1].Geselecteerd, "Nee");
    assert(transactionFinished && menuSynced);
    console.log("Saved BHR-GT export selection, re-selection and document write tests passed");
}).catch(error => { console.error(error); process.exitCode = 1; });

const intervalClasses = new Set();
const intervalCell = { style: { paddingBlock: "0" }, classList: { add: key => intervalClasses.add(key), remove: key => intervalClasses.delete(key) } };
const intervalLabel = "-9,96 tot -10,01 m NAP\n8,19–8,24 m-mv";
assert(LabData.renderOverviewCell(intervalCell, { Status: intervalLabel }, "Interval"));
assert(intervalClasses.has("bhrgt-interval-cell"));
assert.equal(intervalCell.style.paddingBlock, "");
assert.equal(intervalCell.title, intervalLabel);
assert.match(intervalCell.innerHTML, /-9,96 tot -10,01 m NAP\n8,19–8,24 m-mv/);
assert.match(LabData.css[".ListCell.bhrgt-interval-cell"], /vertical-align:top;padding-top:2px/);
LabData.renderOverviewCell(intervalCell, "other", "Monster");
assert(!intervalClasses.has("bhrgt-interval-cell"), "a reused cell drops interval-specific layout");

const selectionUi = new Function(facet.slice(facet.indexOf("const selectionActions"), facet.indexOf("async function setSavedExportSelection")) +
    "return {syncSelectionMenu,changeExportSelection};")();
const editableResult = { root: editable }; LabData.classify(editableResult);
const markedRow = editableResult.view.Monsters[1];
const menuControls = Object.fromEntries(["document-actions-menu", "bhrgt-select", "bhrgt-deselect", "bhrgt-selectAll", "bhrgt-deselectAll"].map(name =>
    ["#" + name, { setVisible(value) { this.visible = value; }, setEnabled(value) { this.enabled = value; } }]));
let activeTable = "Monsters", marked = [markedRow], showing = true, history = [], calledSelection;
const selectionList = { hasSelection: () => marked.length > 0, getSelection: objects => { assert.equal(objects, true); return marked; } };
const navigation = { vars: key => key === "history" ? history : key === "navigation.activeList" ? selectionList : undefined };
const tabs = { getSelectedControl: () => ({ vars: () => activeTable }), getOwner: () => navigation };
const alpha = { qs: selector => selector === "#tabs" ? tabs : selectionList };
const menuVars = new Map();
const menuRoot = { qs(selector) { return selector === "#alphaview" ? alpha : selector === "#tab-data" ? { isSelected: () => true } : menuControls[selector]; },
    vars(key, value) {
        if(arguments.length === 2) { menuVars.set(key, value); return; }
        return key[0] === "parser-document-result" ? editableResult : key[0] === "bhrgtLabData.setExportSelection" ?
            async (indices, selected) => { calledSelection = { indices: indices && Array.from(indices), selected }; } : menuVars.get(key[0]);
    }, removeVar: key => menuVars.delete(key), isShowing: () => showing,
    app: () => ({ print() {}, toast() { throw new Error("unexpected toast"); } }) };
selectionUi.syncSelectionMenu(menuRoot);
assert.equal(menuControls["#document-actions-menu"].visible, true);
assert.equal(menuControls["#bhrgt-deselect"].enabled, true);
selectionUi.changeExportSelection(menuRoot, false, false).then(async () => {
    assert.deepEqual(calledSelection, { indices: [1], selected: false });
    await selectionUi.changeExportSelection(menuRoot, true, true);
    assert.deepEqual(calledSelection, { indices: null, selected: true });
    marked = []; selectionUi.syncSelectionMenu(menuRoot);
    assert.equal(menuControls["#bhrgt-select"].enabled, false);
    assert.equal(menuControls["#bhrgt-selectAll"].enabled, true);
    activeTable = "Documenten"; selectionUi.syncSelectionMenu(menuRoot);
    assert.equal(menuControls["#document-actions-menu"].visible, false);
    activeTable = "Monsters"; history = [{}]; selectionUi.syncSelectionMenu(menuRoot);
    assert.equal(menuControls["#document-actions-menu"].visible, false, "the menu does not target a drilldown list");
    console.log("Saved overview selection menu scope and row-index mapping passed");
}).catch(error => { console.error(error); process.exitCode = 1; });

// All non-green specimen statuses can be read together without changing the saved document.
for(const labels of [LabData.labels.nl, LabData.labels.en]) {
    const specimen = {
        [labels.projectCode]: "P42", [labels.borehole]: "MB09", [labels.sample]: "2",
        Interval: "1.8–1.85 m-MV", [labels.selection]: labels.yes, [labels.sources]: ["basis.xlsm"],
        [labels.mass]: { [labels.status]: labels.missing, [labels.reason]: "BRO!K28 bevat 0 g/cm³.",
            [labels.sources]: [{ [labels.name]: "basis.xlsm" }, { [labels.name]: "basis.xlsm" }] },
        [labels.water]: { [labels.status]: labels.determinationComplete },
        [labels.carbonate]: { [labels.status]: labels.found, [labels.reason]: "BRO!R27 verwijst naar ander monster <3>.",
            [labels.sources]: [{ [labels.name]: "kalk.xlsm" }] },
        [labels.solids]: { [labels.status]: labels.absent, [labels.sources]: [] },
        [labels.organic]: { [labels.status]: labels.derivable, [labels.reason]: "Afleidbare waarde" },
        [labels.grain]: { [labels.status]: "Excluded / Uitgesloten", [labels.reason]: "Buiten selectie" },
        [labels.consistency]: { [labels.status]: labels.complete },
        [labels.missing]: [labels.analysisReportDate, labels.analysisProcedure, "Bevestig diepte"]
    };
    const overview = Object.fromEntries(["documents", "specimens", "conflicts", "differences", "unlinked", "coverage"]
        .map(key => [labels[key], key === "specimens" ? [specimen, { ...specimen, Interval: "2.8–2.85 m-mv", [labels.selection]: labels.no }] : []]));
    const saved = JSON.parse(JSON.stringify(LabData.create(overview)));
    saved[labels.messages] = [{ [labels.reason]: "stale derived data" }];
    const original = JSON.stringify(saved), parsed = { root: saved };
    LabData.classify(parsed);
    assert.deepEqual(Object.keys(parsed.view), [labels.documents, labels.specimens, labels.coverageTitle, labels.messages,
        labels.conflicts, labels.differences, labels.unlinked]);
    const messages = parsed.view[labels.messages];
    assert.equal(messages.length, 12);
    assert(!messages.some(row => [labels.complete, labels.determinationComplete].includes(row[labels.status])));
    assert.equal(messages[0][labels.quantity], labels.mass);
    assert.equal(messages[0][labels.reason], "BRO!K28 bevat 0 g/cm³.");
    assert.deepEqual(Array.from(messages[0][labels.sources]), ["basis.xlsm"]);
    assert.equal(messages[0].Interval, "1.8–1.85 m-mv");
    assert.equal(messages[0][labels.selection], labels.yes);
    assert(messages.some(row => row.Interval === "2.8–2.85 m-mv" && row[labels.selection] === labels.no));
    assert.equal(messages.find(row => row[labels.quantity] === labels.interval)[labels.reason], "Bevestig diepte");
    assert.equal(messages.filter(row => row[labels.quantity] === labels.solids).length, 2);
    assert(messages.some(row => row[labels.status] === "Excluded / Uitgesloten"));
    assert.equal(JSON.stringify(saved), original, "deriving messages never rewrites source tables, warnings or selection");
    assert.equal(JSON.stringify(parsed.view[labels.coverageTitle]), JSON.stringify(saved[labels.coverage]));
}
assert.equal(legacyResult.view.Meldingen.filter(row => row.Bepaling === "Interval").length, 1,
    "empty BRO template rows do not generate messages and analysis metadata stays in the export form");

const messageStatusCell = { style: {} };
assert.equal(LabData.renderOverviewCell(messageStatusCell, "Aanvullen", "Status"), true);
assert.match(messageStatusCell.innerHTML, /bhrgt-status-pill--missing/);
const messageReasonCell = {};
LabData.renderOverviewCell(messageReasonCell, "Bron <3> & controle", "Reden");
assert.match(messageReasonCell.innerHTML, /Bron &lt;3&gt; &amp; controle/);
assert.equal(messageReasonCell.title, "Bron <3> & controle");

const quantityCell = {};
let clickedQuantity, stopped = 0;
LabData.renderOverviewCell(quantityCell, "Kalk", "Bepaling", null, null, null, quantity => { clickedQuantity = quantity; });
quantityCell.onclick({ target: {}, detail: 1, stopPropagation() { stopped++; } });
assert.equal(clickedQuantity, "Kalk");
assert.equal(stopped, 1);
assert.equal(quantityCell.title, LabData.labels.nl.messagesForQuantity);
LabData.renderOverviewCell(quantityCell, "Kalk", "Bepaling");
assert.equal(quantityCell.onclick, null, "a recycled cell does not retain a determination link on other tables");
console.log("BHR-GT non-green messages, source preservation, bilingual tab order and determination links passed");

// A click in Bepalingen uses the current document projection and opens only its related messages.
const activateLabData = new Function("LabData", "determinationHover", "selectionActions", "bindSelectionMenu", "setSavedExportSelection",
    facet.slice(facet.indexOf("function activateLabData"), facet.indexOf("async function toggleSupplement")) + "return activateLabData;"
)(LabData, () => { throw new Error("the existing details opener should be reused"); }, [], () => {}, () => {});
let openedMessages, renderer;
const facetVars = new Map([
    ["parser-document-result", legacyResult],
    ["bhrgtLabData.openDetails", rows => { openedMessages = rows; }],
    ["bhrgtLabData.setExportSelection", () => {}],
    ["bhrgtLabData.syncSelectionMenu", () => {}],
    ["document.options.sync", () => {}]
]);
const facetRoot = {
    vars(key, value) {
        if(arguments.length === 2) facetVars.set(key, value);
        return facetVars.get(Array.isArray(key) ? key[0] : key);
    },
    setVars(value) { renderer = value.document.data.renderCell; },
    qs() { return { setContent() {}, setState() {} }; }
};
activateLabData({ up: () => facetRoot });
const coverageRow = legacyResult.view.Bepalingen[0];
const coverageCell = {};
renderer(coverageCell, coverageRow.Bepaling, "Bepaling", { getObject: () => coverageRow }, 0);
coverageCell.onclick({ target: {}, detail: 1, stopPropagation() {} });
assert(openedMessages.length > 0);
assert(openedMessages.every(row => row.Bepaling === coverageRow.Bepaling));
assert.equal(JSON.stringify(openedMessages), JSON.stringify(legacyResult.view.Meldingen.filter(row => row.Bepaling === coverageRow.Bepaling)));
const anotherCell = {};
assert.equal(renderer(anotherCell, openedMessages[0].Bepaling, "Bepaling", { getObject: () => openedMessages[0] }, 0), false);
assert.equal(anotherCell.onclick, undefined, "message rows do not acquire coverage drilldown links");
console.log("BHR-GT determination-to-message drilldown through the document facet passed");
