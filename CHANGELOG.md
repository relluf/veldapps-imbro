# `2026/12/29` — Extends BRO profile navigation and laboratory review

BRO profiles share zoom and source selection, and BHR-GT lab overviews make specimen selection and determination details easier to inspect.

## Profile navigation and zoom

* Extends [src/BroPreview.js]() and the GMW, BHR-P and BHR-GT facets under [src/vcl-comps/Tabs$/]() with shared zoom, fit and presets up to 500%, preserving selection in the viewport where possible.
* Adds source identities in [src/BhrGt.js]() for repeated depth intervals and XML path identities in [src/Bhr.js]() and [src/Gmw.js]() for objects without a GML ID.
* Links cursor positions and multiple XML selections to blue SVG highlights, keeps focus in the editor and shows a debounced toast with the XML path and preview status.
* Changes [src/vcl-comps/Tabs$/Document.bro.js]() to enable source following by default and preserve subtype bookmarks and the document's choice during reactivation.
* Separates BP, CG and KV intervals in the BHR-GT **Onderzocht** track, with a shared bar for combined CG and KV and spaced labels.

## Laboratory review and coverage

* Extends [src/BhrGtLabData.js]() with maximum shear strength, orange reference review statuses and detail links from findings and determination types.
* Updates [src/vcl-comps/Tabs$/Document.json.bhrgt-labdata.js]() with specimen selection checkboxes tied to saved export selections, and aligns text, pills and checkboxes in multiline rows.
* Adds [test/BhrGtSourceIdentity.test.js]() and [test/BhrGtSourceSync.test.js](), extends the BRO profile, zoom, refresh and laboratory suites under [test/](), and updates [package.json]().
* Updates [README.md](), [.md]() and [PROMPTS.md]() for profile navigation and lab review.

# `2026/12/16` — Adds BHR-GT laboratory overviews and improves BRO source links

Tagged BHR-GT laboratory overviews can be inspected and used to revise saved export selections. Nested validation results link back to their source.

## BHR-GT laboratory workflows

* Adds [src/BhrGtLabData.js]() and exports it from [src/index.js]() for version-1 tagged overviews with source metadata and saved export candidates.
* Adds [src/vcl-comps/Tabs$/Document.json.bhrgt-labdata.js]() with source links, ordered tabs, status pills and related determination messages. Derives **Meldingen** from non-green findings and unresolved intervals while preserving available reasons and original source rows.
* Adds saved export selection and reselection, including retained interval candidates, compatibility with legacy dump keys and the option to supplement the BRO tabs.
* Fixes [src/BhrGt.js]() for repeated description procedures and extends [src/js/nameOf/methods.js]() with readable depth, soil and water-content labels.

## Validation and regression coverage

* Changes [src/vcl-comps/Tabs$/Document.bro.js]() to resolve source links for nested validation results through the original document node and form.
* Adds [test/BhrGtLabData.test.js]() for tagged recognition, projections, source identity and export selections. Extends [test/BhrGt.test.js]() and [test/BroValidationResult.test.js]() for repeated procedures and nested navigation.
* Documents the lab-data and source-link contracts in [README.md](), [.md]() and [PROMPTS.md](). The preceding GMW entry covers the zoom regression [test/GmwZoom.test.js]().

# `2026/12/04` — Adds GMW profile zoom controls

GMW profile previews now support pointer-centered zoom and document-specific view state while retaining the existing scroll and source links.

## GMW preview interaction

* Adds Shift/Ctrl-wheel zoom around the pointer in [src/vcl-comps/Tabs$/Document.bro.gmw.js]() with normalized wheel delta and bounded scale.
* Adds fit, 25%, 50%, 100%, 125% and 150% choices to the GMW Options menu and Option+Command+1–5 shortcuts for the percentage presets.
* Keeps the GMW heading and legend outside the zoomed SVG and preserves per-document zoom and scroll position across preview rerenders.
* Recomputes fit on viewport resize and removes wheel listeners and the resize observer when a preview is replaced or destroyed.
* Tightens only the GMW preset button typography so longer percentage labels remain readable.

## Documentation and regression coverage

* Updates [README.md](), [.md]() and [PROMPTS.md]() with the GMW zoom contract and its verification limits.
* Adds [test/GmwZoom.test.js]() for wheel anchoring, presets, hotkeys, fit, resizing and lifecycle; updates [test/Refresh.test.js]() for zoom attachment and [package.json]() to run the new suite.

# `2026/11/28` — Opens BRO documents from previews and improves map navigation

BRO identifiers in previews can open their registered XML, while validation tables and document map actions use the shared inspection and navigation behavior.

## BRO preview and validation

* Changes [src/BroPreview.js]() and [src/vcl-comps/Tabs$/Document.bro.gmw.js]() so Alt/Option-click on a BRO ID opens its registered XML under the selected Documents node, while an ordinary click keeps object inspection.
* Changes [src/vcl-comps/Tabs$/Document.bro.js]() to keep long validation messages readable across three lines in existing and rebuilt lists.
* Extends [test/BroPreview.test.js](), [test/Gmw.test.js]() and [test/BroValidationResult.test.js]() for XML opening, handler order and validation-cell lifecycle.

## Document map actions and documentation

* Changes [src/vcl-comps/Tabs$/Document.bro.js]() to return the map result through the shared `ol-document-added` navigation action and use the map icon in the document menu.
* Updates [README.md](), [.md]() and [PROMPTS.md]() with BRO-link, validation and map-action behavior.

# `2026/11/08` — Expands GLD formats and makes BRO previews directly navigable

## GLD XML and CSV documents

* Adds [src/Gld.js]() as the shared GLD-A observation and measurement model and [src/GldSr.js]() with [src/vcl-comps/Tabs$/Document.bro.gld.sr.js]() for dedicated `GLD_StartRegistration` data and preview handling.
* Registers GLD-SR before the general GLD XML profile in [src/profiles/xml.js](), preserves ordinary GLD routing and makes the shared BRO refresh dispatcher reselect the specific SR facet.
* Adds [src/GldSeriesCsv.js]() and [src/profiles/gld-series-csv.js]() for content-based BRO series-CSV recognition with separate provisional, assessed, control and unknown measurement channels.
* Renames the full CSV result to `bro-gld/full`, adds the physical [src/vcl-comps/Tabs$/Document.bro-gld/full.js]() and [src/vcl-comps/Tabs$/Document.bro-gld/series.js]() facets and removes the former [src/vcl-comps/Tabs$/Document.gld-full.js]() source.
* Updates [src/GldFullCsv.js](), [src/bxv.js]() and [src/veldoffice/UitleesrondeGldFull.js]() for the final profile/facet contracts and conservative package recognition when unrelated files dominate an offered collection.

## CPT graph and comparison controls

* Changes [src/Cpt.js]() to sort only the rendered measurement projection by physical depth, preserving source order while preventing long backtracking lines.
* Adds combined and single-track modes, maaiveld/NAP references, automatic or fixed horizontal scales, selectable curves and comparison with another open CPT document on shared axes.
* Extends [src/vcl-comps/Tabs$/Document.bro.cpt.js]() with persistent, non-closing option controls and gives critical SVG tracks explicit light fills, strokes and `fill="none"` paths for portable folder previews.

## Shared BRO navigation, validation and facet lifecycle

* Extends [src/BroPreview.js]() and the BHR, BHR-GT, CPT, GLD, GMN, GMW and SAD facets under [src/vcl-comps/Tabs$/]() with canonical source identities, direct preview bookmarks and guarded refresh/activation behavior.
* Enhances [src/BroValidationResult.js]() and [src/vcl-comps/Tabs$/Document.bro.js]() with status presentation, clickable rule positions and GUID navigation to the original XML while keeping validation-result documents separate from editable sources.
* Restores the generic XML/CSV parent contracts for package-owned BRO facets, keeps package-specific leaves active and shares validator progress, timeout, abort and error handling across ordinary BRO and SAD documents.

## Documentation, fixtures and regression coverage

* Updates [README.md](), [.md]() and the new [PROMPTS.md]() with the GLD, CPT, validation, source-navigation and facet-resolution contracts.
* Adds [test/DocumentGenericBase.test.cjs](), [test/Gld.test.js](), [test/GldCsv.test.js](), [test/GldSr.test.js](), [test/Refresh.test.js]() and [test/Sad.test.js]() and extends the existing BRO preview, validation, parser, CPT, GMW, GMN, BHR and uitleesronde suites.
* Adds [test/fixtures/bro-gld-1.0.xml](), [test/fixtures/bro-gld-sr-1.0.xml]() and [test/fixtures/bro-sad-1.1.xml]() as focused GLD-A, GLD-SR and SAD regression inputs.

# `2026/08/07` Adds GMN inspection and registered GMW comparison

## GMN documents

* Adds [src/Gmn.js]() to normalize intake and dispatch GMN payloads into a compact network summary, one row per groundwater-monitoring-tube reference and a Data view that retains the original document.
* Adds the inspectable [src/vcl-comps/Tabs$/Document.bro.gmn.js]() preview with guarded delayed rendering and direct Broloket links for valid GMN and GMW identifiers.
* Registers the `bro-gmn` XML profile and package facet in [src/profiles/xml.js]() and [src/vcl-comps/Tabs$/Document.bro.js](), documents it in [README.md](), and adds [test/Gmn.test.js](), [test/fixtures/bro-gmn-1.0.xml]() and [test/ParserContract.test.js]() coverage; [package.json]() includes the new suite.

## GMW source inspection and BRO comparison

* Extends [src/Gmw.js]() to distinguish explicitly registered GMW BRO IDs from local object IDs, prefer registration-envelope IDs, expose the original GMW document/tubes/events in the Data view and format event names as sentence case.
* Adds namespace- and wrapper-independent comparison of put data, numbered tubes and events, normalizing numeric representations and deriving missing screen positions before reporting changed, local-only and BRO-only fields.
* Adds a generated Markdown comparison report with a clear conclusion, summary tables, normalized JSON fragments and a link to the BRO source document.
* Extends [src/vcl-comps/Tabs$/Document.bro.gmw.js]() with an Acties-menu comparison that fetches and parses the registered BRO object, plus header navigation that opens the current GMW XML below the selected tree node; the action remains disabled without an explicit GMW BRO ID.
* Makes the shared BRO facet use the same source-object GMW view before generic dispatch handling and extends [test/Gmw.test.js]() with envelope-ID, Data-view, normalized comparison, report and facet-action regressions.

## Portable previews and nested inspection

* Gives BHR-GT profile, layer and interval-track rectangles explicit SVG fills, strokes and crisp-edge rendering in [src/BhrGt.js](), so exported or cloned SVGs remain legible without external facet CSS; [test/BhrGt.test.js]() covers the standalone markup.
* Extends [src/BroPreview.js]() so nested XML objects become inspection tabs, with domain labels for soil, rock and sampler objects while scalar value wrappers stay inline; [test/BroPreview.test.js]() covers the new inspection shape.

# `2026/08/05` Makes BRO previews safer and directly inspectable

## GMN

* Adds the package-owned `bro.gmn` document facet and routes both `isgmn` intake and `dsgmn` dispatch documents to it.
* Replaces deeply nested `measuringPoint` arrays with a compact network summary and one overview row per groundwater-monitoring-tube reference, while keeping the original GMN document available in the Data view.
* Adds an inspectable GMN preview table with direct Broloket links for valid GMN and GMW BRO IDs.

## Profile routing and facet lifecycle

* Gives every package-owned BRO XML profile an explicit component URI in [src/profiles/xml.js](), so BHR, BHR-GT, CPT, GLD, GMN, GMW and SAD Documents select their specialized facet without application-side inference.
* Adds document-type guards to [src/vcl-comps/Tabs$/Document.bro.bhr.js](), [src/vcl-comps/Tabs$/Document.bro.bhrgt.js](), [src/vcl-comps/Tabs$/Document.bro.cpt.js](), [src/vcl-comps/Tabs$/Document.bro.gld.js]() and [src/vcl-comps/Tabs$/Document.bro.gmw.js]() so delayed renderers cannot overwrite a subsequently opened document.
* Exposes the shared BRO view applicator from [src/vcl-comps/Tabs$/Document.bro.js]() and reapplies it when BHR and BHR-GT specializations activate.

## Interactive BRO previews

* Extends [src/BroPreview.js]() with direct inspection targets, allowing document roots, arrays and complete metadata rows to open unchanged through `H.i`.
* Makes BHR and BHR-GT track headings, registration headings, metadata rows and source objects inspectable in [src/Bhr.js]() and [src/BhrGt.js](); the previews now resolve the actual borehole/meetpunt document object instead of defaulting to the full envelope.
* Makes CPT and GMW metadata rows inspect their underlying source value or document in [src/Cpt.js]() and [src/Gmw.js](). Valid BRO IDs in all four preview families link directly to Broloket, while non-BRO identifiers remain internal inspection links.
* Refines BHR-GT material and interval labels, keeps composite material descriptions readable, and reduces the GMW vertical plot height to improve the preview balance.
* Updates the BHR, BHR-GT, CPT and GMW facet styles so internal targets and external BRO-ID links have consistent hover and SVG behavior.

## ElliTrack output

* Moves [src/veldoffice/UitleesrondeGldFull.js]() to the logger-scoped ElliTrack module and supports import grouping per year, quarter or month, preserving the selected period classification in every generated file.

## Regression coverage

* Extends [test/BroPreview.test.js](), [test/Bhr.test.js](), [test/BhrGt.test.js](), [test/Cpt.test.js]() and [test/Gmw.test.js]() with direct-inspection, Broloket-link, clickable-heading, layout and material-label assertions.
* Adds the BHR-GT 2.1 dispatch fixture [test/fixtures/bro-bhr-gt-2.1.xml]() and verifies its profile, version, facet and Document contract in [test/ParserContract.test.js]().
* Extends [test/UitleesrondeGldFull.test.js]() with the logger-module migration, stale GLD facet protection and quarterly/monthly ElliTrack filenames.

# `2026/07/31` `1.0.9` BRO document facets and GLD full CSV uitleesrondes

## BXV integration contract

* Adds package-owned XML profiles for BHR, BHR-GT, CPT, GLD, GMW and SAD plus an explicit, idempotent `bxv.install()` entrypoint.
* Refactors GLD full CSV registration to use the shared profile registry while preserving the compatibility entry module.
* Adds positive BRO, generic XML fallback and duplicate-installation contract coverage against the shared parser harness.

## CPT

* Adds the `bro.cpt` document facet for CPT 1.0/1.1 intake and dispatch documents, decoding the fixed SWE `DataArray` measurement record and its declared text separators.
* Shows depth-scaled cone resistance, local friction, friction ratio and pore-pressure profiles, together with predrilled depth, removed layers, dissipation tests and registration metadata.
* Makes CPT series, document metadata, removed layers and dissipation tests clickable so their parsed XML source opens in the shared BRO Alphaview, and supplies compact measurement and parameter collections for the Data tab.

## BHR

* Adds the `bro.bhr` document facet for BHR 1.1/2.0 intake and dispatch documents, with a depth-scaled pedological bore profile, layer-component proportions, bore and research intervals, registration metadata, groundwater levels and root-penetrable depth.
* Makes BHR layers, intervals and depth markers clickable so their parsed XML source opens in the shared BRO Alphaview.

## GMW

* Adds the `bro.gmw` document facet with a depth-scaled groundwater monitoring well profile on the Weergave tab, including monitoring tubes, screens, sumps, electrodes, registration metadata and well events.
* Routes both `isgmw` intake documents and `dsgmw` dispatch documents to the same facet and derives missing intake screen positions from the supplied tube-part lengths.

## BHR-GT

* Adds the `bro.bhrgt` document facet with a traditional, depth-scaled bore-profile Weergave tab: patterned material fractions, layer thicknesses, registration metadata, investigated intervals and bored intervals.
* Covers every BHR-GT 2.1 layer form: soil, rock and special-material layers, not-described intervals, post-sedimentary discontinuities, excavated layers and fluid-mud layers.
* Also shows sampled, completed and contaminated intervals when present and corrects the BHR-GT Data view to collect all repeated logs and XSD-defined layer forms.
* Makes BHR-GT layers and intervals and GMW tubes, tube parts, electrodes and events clickable, opening their parsed XML source in the same floating Alphaview used by the IMSIKB preview.
* Gives each rendered BHR-GT and GMW SVG its own pattern IDs, so material and filter hatching remains visible when multiple documents are previewed successively.
* Improves the GMW profile balance with a wider tube track and metadata column, compact deep-well scaling, non-overlapping labels and suppression of meaningless zero diameters.

## BRO-validatieresultaten

* Moves JSON recognition and normalization of `validatie-*.json` BRO service responses from the generic Veldoffice JSON facet into `veldapps-imbro/BroValidationResult`.
* Registers the classifier instance-scoped through the application document context and keeps `Tabs<Document.json>` domain-neutral.

## GLD full CSV

* Adds `GldFullCsv.js` for detecting and parsing BRO `GLD…_full.csv` exports by filename or their identifying header structure.
* Preserves the registration GLD ID, source holder, quality regime, well GMW ID, tube number, observations and individual groundwater-level measurements as separate document data.
* Produces normalized `bro-gld-full-csv` results with rows, headers, summaries, capabilities and the package-owned `Tabs<Document.gld-full>` facet.
* Adds a chronological GLD preview with observation-period guides and quality-control-specific measurement markers.
* Registers the GLD full profile ahead of the generic BXV CSV fallback through the `gld-full-csv` entry module.

## Uitleesronde workflow

* Adds `veldoffice/UitleesrondeGldFull` for processing one or more GLD full CSV files from a flat folder or a single-root folder/zip package.
* Links GLD registrations primarily through the registration BRO ID to `MeetpuntFilter.broId`, then selects `LoggerPlaatsing` records that cover the complete measurement period.
* Uses the well BRO ID and tube number as context checks without overriding the authoritative GLD-ID match.
* Supports manual logger-placement selection when several filters or placements match and reports invalid package structures and unsupported resources through the shared uitleesronde workflow.
* Generates deduplicated, timezone-aware ElliTrack import files while deliberately leaving `Controlemetingen` empty because GLD full exports do not provide unambiguous control measurements.

## BRO document facets

* Moves the BRO-specific document facets out of `veldoffice-vcl-comps` and makes this package the canonical owner of `Tabs<Document.bro>`, `Tabs<Document.bro.gld>` and `Tabs<Document.bro.sad>`.
* Renames the former VCL specializations `Tabs<Document.bro-gld>` and `Tabs<Document.brosad>` to `Tabs<Document.bro.gld>` and `Tabs<Document.bro.sad>`, expressing GLD and SAD as refinements of the shared BRO facet.
* Keeps the external parser and format identifiers `bro-gld` and `bro-sad` unchanged; the host facet registry maps those identifiers to the dotted package-qualified VCL component URIs.
* Lets the GLD and SAD facets inherit their package-local BRO base through `./Tabs<Document.bro>`; SAD additionally composes the package-qualified SIKB facet for its embedded SIKB document.
* Adds BRO domain views for dispatch responses, GMW, BHR-GT, GLD time series and SAD envelopes with embedded SIKB documents.
* Adds BRO and SAD validation actions, package-specific facet activation and OpenLayers geometry handling for locations, projects and boreholes.

## Schemas, code lists and tests

* Adds the BRO SWE 1.0 profile and BHR-GT Common 2.1 XSD resources.
* Adds 457 package-local code-list resources covering BHR, BHR-G, BHR-GT, SFR, SR, CPT, EPL, GAR, GLD, GMN, GMW and shared BRO domains.
* Adds GLD full regression coverage for format detection, package structure, authoritative ID matching, ambiguous placement selection, preview ordering and ElliTrack conversion.
* Replaces the placeholder npm test command with the GLD full uitleesronde test suite and documents the workflow in `README.md`.

# `2021/09/22` @1.0.7

* Voorbereiden BHR-GT updaten naar 2.1

# `2021/09/08` @1.0.2

* Updating [src/domains.json](:), bumping up from 299 to 456 domains
* Updating all domains
* Adjust V7 to use this package
* Get SoilNames back online

# `2021/05/10` @1.0.1

* Promoting this package to be the canonical one, ie. to be used by:
	* veldoffice-publiek-putten
	* veldoffice-rapportage-vcl
	* veldoffice-geografie-vcl
	* V7, VA, cavalion-code, etc.

# `2020-07-22` @1.0.0
* First version with this log, note that a predecessor project [has been around for some time](https://www.npmjs.com/package/veldapps-codes-broservices) already

>> ![image](https://user-images.githubusercontent.com/686773/88216603-eddf2500-cc22-11ea-83af-b8578729c4b1.png)
