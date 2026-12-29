define(function() {
    const TYPE = "bro/bhrgt/labdata";
    const LABEL = "BRO-BHR-GT labanalyses";
    const FACET_URI = "veldapps-imbro/Tabs<Document.json.bhrgt-labdata>";
    const SCENARIO_ID = "bro/prepare-bhrgt-labs";
    const METADATA = "$bhrgtOverview";
    const TABLES = ["specimens", "documents", "conflicts", "differences", "unlinked", "coverage"];
    const GROUPS = ["mass", "water", "solids", "organic", "carbonate", "consistency", "grain", "settlement", "shear", "strength", "permeability", "material"];
    const dialects = [
        {
            specimens: "Monsters", documents: "Documenten", conflicts: "Conflicten", differences: "Bronverschillen", unlinked: "Nog koppelen", coverage: "BRO-dekking", coverageTitle: "Bepalingen", messages: "Meldingen",
            selection: "Geselecteerd", yes: "Ja", no: "Nee", projectCode: "Projectcode", borehole: "Boring", sample: "Monster", status: "Status", sources: "Bronnen", name: "Bestand", format: "Formaat", worksheets: "Werkbladen", quantity: "Bepaling", withSource: "Met bron", value: "Waarde", reason: "Reden", absent: "Geen bron",
            select: "Selecteren", deselect: "Deselecteren", selectAll: "Alles selecteren", deselectAll: "Alles deselecteren",
            selectionError: "De exportselectie kon niet worden bijgewerkt.",
            messagesForQuantity: "Meldingen voor deze bepaling", interval: "Interval",
            determinationsForQuantity: "Alle bepalingen van dit type",
            noSourceReason: "Geen bron voor deze bepaling bij dit monster.", reasonUnavailable: "Geen toelichting beschikbaar in het overzicht.",
            selectionUnavailable: "Voor deze rij zijn geen exportintervalgegevens opgeslagen. Open het overzicht vanuit de scan om deze rij voor export te selecteren.",
            supplementBroTabs: "BRO-tabs aanvullen",
            supplementNeedsSources: "Open dit overzicht vanuit de BRO-scan met de Excel-bronnen om BRO-tabs aan of uit te zetten.",
            supplementError: "De BRO-tabs konden niet worden herberekend.",
            analysisReportDate: "Rapportagedatum analyse", analysisProcedure: "Analyseprocedure",
            missing: "Aanvullen", review: "Verwijzing controleren", sampleReview: "Monsterverwijzing controleren", conversion: "Omrekening controleren", found: "Bron gevonden; adapter nodig", derivable: "Afleidbaar; adapter nodig", complete: "Gereed voor labanalyses", determinationComplete: "Compleet",
            mass: "Volumieke massa", water: "Watergehalte", solids: "Massa vaste delen", organic: "Organisch / gloeiverlies", carbonate: "Kalk", consistency: "Consistentiegrenzen", grain: "Korrelverdeling", settlement: "Zetting", shear: "Schuifspanningsverloop", strength: "Maximale schuifsterkte", permeability: "Waterdoorlatendheid", material: "Materiaalcontext"
        },
        {
            specimens: "Samples", documents: "Documents", conflicts: "Conflicts", differences: "Source differences", unlinked: "Not linked", coverage: "BRO coverage", coverageTitle: "Determinations", messages: "Messages",
            selection: "Selected", yes: "Yes", no: "No", projectCode: "Project code", borehole: "Borehole", sample: "Sample", status: "Status", sources: "Sources", name: "File", format: "Format", worksheets: "Worksheets", quantity: "Determination", withSource: "With source", value: "Value", reason: "Reason", absent: "No source",
            select: "Select", deselect: "Deselect", selectAll: "Select all", deselectAll: "Deselect all",
            selectionError: "The export selection could not be updated.",
            messagesForQuantity: "Messages for this determination", interval: "Interval",
            determinationsForQuantity: "All determinations of this type",
            noSourceReason: "No source for this determination for this sample.", reasonUnavailable: "No explanation available in the overview.",
            selectionUnavailable: "This row has no saved export interval data. Open the overview from its scan to select this row for export.",
            supplementBroTabs: "Supplement BRO worksheets",
            supplementNeedsSources: "Open this overview from a BRO scan with its Excel sources to change this option.",
            supplementError: "The BRO worksheets could not be recalculated.",
            analysisReportDate: "Analysis report date", analysisProcedure: "Analysis procedure",
            missing: "Complete metadata", review: "Check reference", sampleReview: "Check sample reference", conversion: "Check conversion", found: "Source found; adapter needed", derivable: "Derivable; adapter needed", complete: "Ready for laboratory analyses", determinationComplete: "Complete",
            mass: "Mass density", water: "Water content", solids: "Particle density", organic: "Organic / ignition loss", carbonate: "Carbonate", consistency: "Consistency limits", grain: "Particle size distribution", settlement: "Settlement", shear: "Shear stress history", strength: "Maximum shear strength", permeability: "Permeability", material: "Material context"
        }
    ];
    const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value);
    const escape = value => String(value === undefined || value === null ? "" : value)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const pillColors = {
        determinationComplete: ["#237a32", "#fff"],
        complete: ["#237a32", "#fff"],
        found: ["#f2c94c", "#332600"],
        derivable: ["#f2c94c", "#332600"],
        review: ["#f57c00", "#fff"],
        sampleReview: ["#f57c00", "#fff"],
        conversion: ["#f57c00", "#fff"],
        missing: ["#f57c00", "#fff"]
    };
    const css = {
        ".bhrgt-selection-checkbox": "position:relative;top:-2px;",
        ".document-data-multiline .bhrgt-selection-checkbox": "vertical-align:middle;",
        ".document-data-multiline .ListCell:not(.bhrgt-interval-cell):not(.Geselecteerd):not(.Selected):not(.document-message-three-lines)":
            "padding-top:1px;",
        ".bhrgt-status-pill": "display:inline-flex;align-items:center;box-sizing:border-box;min-height:20px;" +
            "padding:1px 6px;border:1px solid transparent;border-radius:999px;" +
            "font-size:11px;font-weight:600;line-height:16px;white-space:nowrap;margin:2px 0 0;vertical-align:top;",
        "button.bhrgt-status-pill": "appearance:none;cursor:pointer;font-family:inherit;",
        "button.bhrgt-status-pill:hover, button.bhrgt-status-pill:focus-visible": "text-decoration:underline;",
        ".{ListRow}.selected .bhrgt-status-pill": "border-color:rgba(255,255,255,.95);",
        ".bhrgt-pill-content": "display:inline-flex;align-items:flex-start;height:100%;max-width:100%;vertical-align:top;",
        ".bhrgt-pill-column .autowidth": "font-size:11px;font-weight:600;padding-left:12px;padding-right:12px;",
        "button.bhrgt-overview-label": "appearance:none;display:block;width:100%;margin:0;padding:0;border:0;background:none;" +
            "color:inherit;font:inherit;text-align:left;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;",
        "button.bhrgt-overview-label:hover, button.bhrgt-overview-label:focus-visible": "text-decoration:underline;",
        ".ListCell.bhrgt-interval-cell": "box-sizing:border-box;vertical-align:top;padding-top:2px;padding-bottom:0;line-height:21px;",
        ".bhrgt-interval-label": "display:block;white-space:pre;overflow:hidden;line-height:21px;" +
            "max-height:calc(var(--document-data-lines,2)*21px);",
        ".bhrgt-message-reason": "display:block;white-space:pre-wrap;overflow-wrap:anywhere;",
        ".bhrgt-reason-text": "display:block;white-space:normal;overflow-wrap:anywhere;line-height:inherit;padding-block-end:3px;"
    };
    Object.keys(pillColors).forEach(status => {
        const [background, foreground] = pillColors[status];
        css[".bhrgt-status-pill--" + status] = "background:" + background + ";color:" + foreground + ";";
    });
    const statusPill = (status, text, interactive = false) => {
        const label = escape(text);
        if(!Object.prototype.hasOwnProperty.call(pillColors, status)) return label;
        const tag = interactive ? "button" : "span";
        return "<" + tag + (interactive ? ' type="button"' : "") + ' class="bhrgt-status-pill bhrgt-status-pill--' +
            status + '">' + label + "</" + tag + ">";
    };

    const sourceUri = value => typeof value !== "string" ? "" :
        /^https?:/i.test(value) ? value.split(/[?#]/, 1)[0] : value;
    const create = (view, sources = [], options = {}) => Object.assign({}, view, {
        [METADATA]: { format: TYPE, version: 1, sources: sources.map(({ name, displayName, uri }) =>
            ({ name, displayName, uri: sourceUri(uri) })),
            ...(options.supplementBroTabs ? { supplementBroTabs: true } : {}),
            ...(options.exportSnapshot ? { export: options.exportSnapshot } : {}) }
    });
    const normalizeIntervalUnit = value => typeof value === "string" ? value.replace(/\bm-mv\b/gi, "m-mv") : value;
    const normalizeSpecimenInterval = specimen => {
        if(!isObject(specimen)) return specimen;
        const interval = specimen.Interval;
        if(isObject(interval)) {
            const status = normalizeIntervalUnit(interval.Status);
            return status === interval.Status ? specimen :
                Object.assign({}, specimen, { Interval: Object.assign({}, interval, { Status: status }) });
        }
        const label = normalizeIntervalUnit(interval);
        return label === interval ? specimen : Object.assign({}, specimen, { Interval: label });
    };
    const overviewLabels = value => {
        if(!isObject(value)) return null;
        const marker = value[METADATA];
        if(!isObject(marker) || marker.format !== TYPE || marker.version !== 1) return null;
        return dialects.find(dialect => TABLES.every(key => Array.isArray(value[dialect[key]])));
    };
    const matches = value => Boolean(overviewLabels(value));
    const savedExport = value => {
        const labels = overviewLabels(value);
        if(!labels) return null;
        return {
            snapshot: value[METADATA].export,
            selection: value[labels.specimens].flatMap((row, index) => row?.[labels.selection] === labels.yes ?
                [{ rowIndex: index, projectCode: row[labels.projectCode], borehole: row[labels.borehole], sample: row[labels.sample] }] : [])
        };
    };
    const selectionKey = item => JSON.stringify([item.projectCode, item.borehole, item.sample,
        item.begin, item.end, item.type, (item.sourceIds || []).slice().sort()]);
    const intervalKey = (analysis, interval) => {
        const bro = interval.encoding === "bro", data = interval.data;
        const scalar = value => isObject(value) ? value["#text"] : value;
        return selectionKey({ projectCode: analysis.projectCode, borehole: analysis.borehole,
            sample: bro ? interval.sample : data.monster,
            begin: bro ? Number(scalar(data["bhrgtcom:beginDepth"])) : data.begin,
            end: bro ? Number(scalar(data["bhrgtcom:endDepth"])) : data.eind,
            type: bro ? scalar(data["bhrgtcom:analysisType"]) : data.type, sourceIds: interval.sourceIds });
    };
    const setExportSelection = (value, indices, selected) => {
        const labels = overviewLabels(value);
        if(!labels) throw new Error("Unknown BHR-GT overview");
        const updated = JSON.parse(JSON.stringify(value));
        const snapshot = updated[METADATA].export;
        if(!snapshot || !Array.isArray(snapshot.selection)) throw new Error(labels.selectionError);
        // Read previous saved fields once, then persist only the canonical names.
        for(const [current, previous] of [["labanalyses", "dump"], ["selectionSourceLabanalyses", "selectionSourceDump"]]) {
            if(!Object.hasOwn(snapshot, current) && Object.hasOwn(snapshot, previous)) snapshot[current] = snapshot[previous];
            delete snapshot[previous];
            if(snapshot[current]?.format === "veldoffice-bhrgt-labdump") snapshot[current].format = "veldoffice-bhrgt-labanalyses";
        }
        const rows = updated[labels.specimens];
        const candidates = new Map((snapshot.selectionCandidates || []).concat(snapshot.selection).map(item => [item.rowIndex, item]));
        const scope = indices === null ? Array.from(candidates.keys()) : indices;
        if(scope.some(index => !Number.isInteger(index) || !rows[index] || selected && !candidates.has(index))) {
            throw new Error(labels.selectionUnavailable);
        }
        scope.forEach(index => { rows[index][labels.selection] = selected ? labels.yes : labels.no; });
        snapshot.selectionCandidates = Array.from(candidates.values());
        snapshot.selection = rows.flatMap((row, index) => {
            if(row[labels.selection] !== labels.yes) return [];
            const item = candidates.get(index);
            if(!item || String(row[labels.projectCode]) !== item.projectCode ||
                String(row[labels.borehole]) !== item.borehole || String(row[labels.sample]) !== item.sample) {
                throw new Error(labels.selectionError);
            }
            return [item];
        });
        // Retain prepared trials for re-selection after downloading/reopening. Never re-create a trial from its display text.
        const prepared = snapshot.selectionSourceLabanalyses || snapshot.labanalyses;
        if(prepared) {
            snapshot.selectionSourceLabanalyses = prepared;
            const selectedKeys = new Set(snapshot.selection.map(selectionKey));
            const present = new Set();
            const analyses = prepared.analyses.flatMap(analysis => {
                const investigatedIntervals = analysis.investigatedIntervals.filter(interval => {
                    const key = intervalKey(analysis, interval);
                    if(!selectedKeys.has(key)) return false;
                    present.add(key);
                    return true;
                });
                return investigatedIntervals.length ? [Object.assign({}, analysis, { investigatedIntervals })] : [];
            });
            snapshot.labanalyses = present.size === selectedKeys.size && selectedKeys.size ?
                Object.assign({}, prepared, { analyses }) : null;
        }
        return updated;
    };
    const withoutTemplateRows = (view, labels) => {
        const broFiles = new Set(view[labels.documents].filter(document => isObject(document) &&
            /^(xlsx?|xlsm)$/i.test(document[labels.format]) &&
            Array.isArray(document[labels.worksheets]) && document[labels.worksheets].some(sheet => /^\s*BRO\s*$/i.test(sheet)))
            .map(document => document[labels.name]));
        const templateKeys = new Set();
        const key = row => JSON.stringify([row[labels.projectCode], row[labels.borehole], row[labels.sample], row[labels.sources]]);
        let removed = 0;
        view[labels.specimens] = view[labels.specimens].filter(row => {
            if(!isObject(row) || !Object.hasOwn(row, labels.sample) || String(row[labels.sample] ?? "").trim()) return true;
            const interval = row.Interval;
            if(isObject(interval) || !["", "—", "-"].includes(String(interval ?? "").trim())) return true;
            const sources = row[labels.sources];
            if(!Array.isArray(sources) || sources.length !== 1 || !broFiles.has(sources[0])) return true;
            if(!GROUPS.every(group => {
                const entry = row[labels[group]];
                if(group === "strength" && entry === undefined) return true;
                return isObject(entry) && entry[labels.status] === labels.absent &&
                    Array.isArray(entry[labels.sources]) && !entry[labels.sources].length;
            })) return true;
            templateKeys.add(key(row));
            removed++;
            return false;
        });
        if(!removed) return;
        view[labels.specimens].forEach(row => { if(isObject(row)) templateKeys.delete(key(row)); });
        view[labels.unlinked] = view[labels.unlinked].filter(row => !isObject(row) || !templateKeys.has(key(row)));
        view[labels.coverage] = view[labels.coverage].map(row => isObject(row) && Number.isInteger(row[labels.absent]) &&
            row[labels.absent] >= removed ? Object.assign({}, row, { [labels.absent]: row[labels.absent] - removed }) : row);
    };
    const determinationsFor = (result, quantity) => {
        const { labels } = result.labData;
        if(!GROUPS.some(group => labels[group] === quantity)) return [];
        return result.view[labels.specimens].flatMap(row => {
            const entry = row?.[quantity];
            if(!isObject(entry) || entry[labels.status] === labels.absent) return [];
            return [Object.assign({
                [labels.projectCode]: row[labels.projectCode],
                [labels.borehole]: row[labels.borehole],
                [labels.sample]: row[labels.sample],
                Interval: isObject(row.Interval) ? row.Interval[labels.status] : row.Interval,
                [labels.selection]: row[labels.selection],
                [labels.quantity]: quantity
            }, entry)];
        });
    };
    const messageDetails = new WeakMap();
    const overviewMessages = (specimens, labels) => {
        const messages = [];
        const sourceNames = sources => Array.from(new Set((Array.isArray(sources) ? sources : [])
            .map(source => typeof source === "string" ? source : isObject(source) ? source[labels.name] : "")
            .filter(name => typeof name === "string" && name.length)));
        const append = (row, quantity, status, reason, sources, detail) => {
            const message = {
            [labels.projectCode]: row[labels.projectCode],
            [labels.borehole]: row[labels.borehole],
            [labels.sample]: row[labels.sample],
            Interval: isObject(row.Interval) ? row.Interval[labels.status] : row.Interval,
            [labels.selection]: row[labels.selection],
            [labels.quantity]: quantity,
            [labels.status]: status,
            [labels.sources]: sourceNames(sources),
            [labels.reason]: typeof reason === "string" && reason.trim() ? reason :
                status === labels.absent ? labels.noSourceReason : labels.reasonUnavailable
            };
            if(detail) messageDetails.set(message, detail);
            messages.push(message);
        };
        specimens.forEach(row => {
            if(!isObject(row)) return;
            GROUPS.forEach(group => {
                const entry = row[labels[group]];
                const status = isObject(entry) && entry[labels.status];
                if(typeof status !== "string" || !status.trim() ||
                    status === labels.determinationComplete || status === labels.complete) return;
                append(row, labels[group], status, entry[labels.reason], entry[labels.sources], entry);
            });
            const notices = row[labels.missing];
            if(Array.isArray(notices) && notices.length) {
                append(row, labels.interval, labels.missing, notices.join("\n"), row[labels.sources]);
            }
        });
        const rank = row => [labels.missing, labels.review, labels.sampleReview, labels.conversion].includes(row[labels.status]) ? 0 :
            [labels.found, labels.derivable].includes(row[labels.status]) ? 1 : row[labels.status] === labels.absent ? 3 : 2;
        return messages.map((row, index) => ({ row, index })).sort((a, b) => rank(a.row) - rank(b.row) || a.index - b.index)
            .map(item => item.row);
    };
    const classify = result => {
        const value = result && result.root;
        const labels = overviewLabels(value);
        if(!labels) return null;
        const marker = value[METADATA];
        const tabs = new Set(TABLES.map(key => labels[key]));
        const view = Object.fromEntries(Object.entries(value).filter(([key]) => tabs.has(key)));
        const sourceIndices = new Map(value[labels.specimens].map((row, index) => [row, index]));
        const specimenIndices = new Map();
        withoutTemplateRows(view, labels);
        view[labels.specimens] = view[labels.specimens].map(sourceRow => {
            let row = normalizeSpecimenInterval(sourceRow);
            const notices = row?.[labels.missing];
            if(Array.isArray(notices)) {
                const intervalNotices = notices.filter(notice => notice !== labels.analysisReportDate && notice !== labels.analysisProcedure);
                if(intervalNotices.length !== notices.length) row = Object.assign({}, row, { [labels.missing]: intervalNotices });
            }
            // Reorder only the specimen projection, never the saved document.
            if(isObject(row) && Object.hasOwn(row, labels.selection)) {
                const entries = Object.entries(row).filter(([key]) => key !== labels.selection && key !== labels.sources);
                const ordered = [[labels.selection, row[labels.selection]], ...entries];
                if(Object.hasOwn(row, labels.sources)) ordered.splice(Math.max(1, ordered.length - 1), 0, [labels.sources, row[labels.sources]]);
                row = Object.fromEntries(ordered);
            }
            specimenIndices.set(row, sourceIndices.get(sourceRow));
            return row;
        });
        const legacyComplete = labels === dialects[0] ? "Gereed voor labdump" : "Ready for lab dump";
        view[labels.coverage] = view[labels.coverage].map(row => {
            if(!isObject(row) || !Object.prototype.hasOwnProperty.call(row, legacyComplete) ||
                Object.prototype.hasOwnProperty.call(row, labels.complete)) return row;
            return Object.fromEntries(Object.entries(row).map(([key, value]) =>
                [key === legacyComplete ? labels.complete : key, value]));
        });
        const sources = Array.isArray(marker.sources) ? marker.sources.filter(source => isObject(source) &&
            typeof source.name === "string" && typeof source.displayName === "string") : [];
        const display = {
            [labels.documents]: view[labels.documents],
            [labels.specimens]: view[labels.specimens],
            [labels.coverageTitle]: view[labels.coverage],
            [labels.messages]: overviewMessages(view[labels.specimens], labels),
            [labels.conflicts]: view[labels.conflicts],
            [labels.differences]: view[labels.differences],
            [labels.unlinked]: view[labels.unlinked]
        };
        Object.assign(result, { type: TYPE, sourceLabel: labels === dialects[0] ? LABEL : "BRO-BHR-GT laboratory analyses", view: display,
            labData: { labels, sources, specimenIndices, supplementBroTabs: marker.supplementBroTabs === true } });
        return FACET_URI;
    };
    const matchSources = (saved, available) => {
        const unique = values => Array.from(new Map(values.filter(value => value.node).map(value => [value.node, value])).values());
        return saved.flatMap(source => {
            const uri = sourceUri(source.uri);
            const matchesUri = uri ? unique(available.filter(candidate => sourceUri(candidate.uri) === uri)) : [];
            if(matchesUri.length > 1) return [];
            const sameName = saved.filter(candidate => candidate.name === source.name);
            const matches = matchesUri.length ? matchesUri : sameName.length === 1 ? unique(available.filter(candidate =>
                candidate.name === source.name)) : [];
            return matches.length === 1 ? [Object.assign({}, matches[0], { displayName: source.displayName })] : [];
        });
    };
    const renderReason = (cell, value, source, attribute) => {
        cell.title = value;
        const list = source.vars && source.vars("navigation.list");
        const column = list && list.getColumnByAttribute(attribute);
        let line = cell.firstElementChild;
        if(!line || !line.classList.contains("bhrgt-reason-text")) {
            line = cell.ownerDocument.createElement("span");
            line.className = "bhrgt-reason-text";
            cell.replaceChildren(line);
        }
        if(line.textContent !== value) line.textContent = value;
        if(!column || column.hasClass("bhrgt-hover-value")) return;
        // Alphaview exempts detail columns from its compact table widths.
        if(!column.hasClass("details")) {
            column.addClass("details");
            column.setClassNameCells((column.getClassNameCells() + " details").trim());
        }
        cell.classList.add("details");
        column.setAutoWidth(false);

        // The document's selected row height can cap the ordinary Value cell.
        // Align this row at the top and let its text determine a larger minimum.
        cell.style.maxHeight = "none";
        cell.style.verticalAlign = "top";
        const key = cell.parentElement.querySelector(".ListCell.key, .ListCell.Key");
        if(key) key.style.verticalAlign = "top";

        const listNode = list.getNode();
        const fit = () => {
            if(!line.isConnected) return;
            const width = Math.floor(listNode.getBoundingClientRect().right - cell.getBoundingClientRect().left - 16);
            if(width <= 0) return;
            column.setWidth(Math.max(80, width));
            const height = line.getBoundingClientRect().bottom - cell.parentElement.getBoundingClientRect().top;
            column.setRowHeight(Math.max(23, Math.ceil(height)));
        };
        if(typeof ResizeObserver === "function") {
            let layout = list.vars("bhrgt.reasonLayout");
            if(!layout) {
                layout = {};
                layout.observer = new ResizeObserver(() => layout.fit());
                layout.observer.observe(listNode);
                list.vars("bhrgt.reasonLayout", layout);
                list.once("destroy", () => layout.observer.disconnect());
            }
            layout.fit = fit;
            if(layout.line !== line) {
                if(layout.line) layout.observer.unobserve(layout.line);
                layout.line = line;
                layout.observer.observe(line);
            }
        }
        fit();
    };
    const detailsCells = new WeakSet();
    const intervalCells = new WeakSet();
    const renderOverviewCell = (cell, value, attribute, source, row, openDetails, openDeterminations, openMessage) => {
        if(detailsCells.delete(cell)) {
            cell.onclick = null;
            cell.ondblclick = null;
        }
        if(intervalCells.delete(cell)) cell.classList.remove("bhrgt-interval-cell");
        if(typeof value === "string" && dialects.some(dialect => dialect.quantity === attribute) && openDeterminations) {
            const labels = dialects.find(dialect => dialect.quantity === attribute);
            cell.innerHTML = '<button type="button" class="bhrgt-overview-label">' + escape(value) + "</button>";
            cell.title = labels.determinationsForQuantity;
            detailsCells.add(cell);
            cell.onclick = event => {
                if(event.altKey || event.target.closest?.("a")) return;
                event.stopPropagation();
                if(event.detail <= 1) openDeterminations(value);
            };
            cell.ondblclick = event => event.stopPropagation();
            return { autoWidthText: value };
        }
        if(typeof value === "string" && dialects.some(dialect => dialect.reason === attribute)) {
            cell.innerHTML = '<span class="bhrgt-message-reason">' + escape(value) + "</span>";
            cell.title = value;
            return true;
        }
        if(attribute === "Interval") {
            const label = isObject(value) ? value.Status : value;
            if(typeof label === "string") {
                intervalCells.add(cell);
                cell.classList.add("bhrgt-interval-cell");
                cell.style.paddingBlock = "";
                cell.style.boxSizing = "";
                const lines = label.split("\n");
                cell.innerHTML = '<span class="bhrgt-interval-label">' + escape(label) + "</span>";
                cell.title = label;
                return { autoWidthText: lines.reduce((longest, line) => line.length > longest.length ? line : longest, "") };
            }
        }
        const detail = attribute === "value" || dialects.some(dialect => dialect.value === attribute);
        const entry = detail && source && source.getObject(row);
        const key = entry ? (entry.Key === undefined ? entry.key : entry.Key) : attribute;
        const interactive = isObject(value) && GROUPS.some(group => dialects.some(dialect => dialect[group] === key));
        if(detail && typeof value === "string" && dialects.some(dialect => dialect.reason === key)) {
            renderReason(cell, value, source, attribute);
            return true;
        }
        const label = interactive ? value.Status : key === "Status" ? value : undefined;
        const status = Object.keys(pillColors).find(key => dialects.some(dialect => dialect[key] === label));
        const messageDetail = attribute === "Status" && openMessage && source && messageDetails.get(source.getObject(row));
        const overview = interactive && !detail && typeof label === "string";
        const reasonLabel = overview && status === "missing" && dialects.find(dialect => dialect.missing === label)?.reason;
        const reason = reasonLabel && value[reasonLabel];
        if(!status) {
            if(cell.firstElementChild && cell.firstElementChild.classList.contains("bhrgt-pill-content")) {
                cell.style.paddingBlock = "";
                cell.style.boxSizing = "";
            }
        }
        if(!status && !overview) return false;
        if(!status) {
            cell.innerHTML = '<button type="button" class="bhrgt-overview-label">' + escape(label) + "</button>";
        } else {
            cell.style.paddingBlock = "0";
            cell.style.boxSizing = "border-box";
            cell.innerHTML = '<span class="bhrgt-pill-content">' + statusPill(status, label, interactive || Boolean(messageDetail)) + "</span>";
        }
        if(messageDetail) {
            detailsCells.add(cell);
            cell.onclick = event => {
                if(event.altKey || event.target.closest?.("a")) return;
                event.stopPropagation();
                if(event.detail <= 1) openMessage(messageDetail);
            };
            cell.ondblclick = event => event.stopPropagation();
        } else if(overview && openDetails) {
            detailsCells.add(cell);
            cell.onclick = event => {
                if(event.altKey || event.target.closest?.("a")) return;
                event.stopPropagation();
                if(event.detail <= 1) openDetails(value, attribute);
            };
            cell.ondblclick = event => event.stopPropagation();
        } else if(interactive && detail) {
            const button = cell.querySelector("button");
            button.onclick = event => {
                if(event.altKey) return;
                event.stopPropagation();
                const { MouseEvent } = button.ownerDocument.defaultView;
                // Let Alphaview perform its Alt-click drilldown for this exact cell.
                button.dispatchEvent(new MouseEvent("click", { altKey: true, detail: 1, bubbles: true, cancelable: true }));
            };
        }
        cell.title = typeof reason === "string" && reason.trim() ? reason : label;
        return status ? { autoWidthText: label, autoWidthClass: "bhrgt-pill-column" } : true;
    };

    return { TYPE, LABEL, FACET_URI, SCENARIO_ID, GROUPS, labels: { nl: dialects[0], en: dialects[1] }, css,
        classify, create, matches, savedExport, setExportSelection, matchSources, determinationsFor, statusPill, renderOverviewCell, normalizeIntervalUnit, escape };
});
