- [Update changelogs and release notes](codex://threads/01a1d5ee-452a-7ec0-a69a-0e4e6c9a6269)
- [VA-20261202-2-BRO-XML-rendering](codex://threads/01a238af-dfdc-7043-a441-1c72be8ec300)
- [VA-20261122-1-Koops-BRO-BHR-GT - bestandsmatrix](codex://threads/01a1f428-fe0c-7823-8c8e-2fd948f0813b)
- [VA-20261122-1-Koops-BRO-BHR-GT - naamgeving labanalyses](codex://threads/01a27ba3-ef97-7892-ad54-1d87e9ca0ad1)

## `2026/12/16` — BRO-labanalyses en releaseoverzicht

Voor [VA-20261122-1-Koops-BRO-BHR-GT](/Dropbox-veldapps/Issues/:/) en [VA-20261202-2-BRO-XML-rendering](/Dropbox-veldapps/Issues/:/) beschrijft [CHANGELOG.md]() de actuele packagewijzigingen en dient deze als basis voor het voorgestelde commitbericht. De controle voor deze documentatiestap omvat de bronverschillen, de ongetrackte bestanden en de nieuwe Markdown-wijzigingen.

## `2026/12/16` — Meldingen, Bepalingen en de tabvolgorde

Voor [VA-20261122-1-Koops-BRO-BHR-GT](/Dropbox-veldapps/Issues/:/) krijgt het getagde versie-1-overzicht de vaste zichtbare volgorde Documenten, Monsters, Bepalingen, Meldingen, Conflicten, Bronverschillen en Nog koppelen. De zes bronkeys blijven het invoercontract; BRO-dekking wordt alleen zichtbaar hernoemd en Meldingen wordt bij classificatie opnieuw afgeleid. Alle niet-groene bestaande statussen, inclusief Geen bron en uitsluiting, plus overblijvende intervalmeldingen behouden context, selectie en de exacte beschikbare Reden. Zonder opgeslagen uitleg verschijnt een expliciete neutrale toelichting. Ontbrekende broncellen worden niet als nieuwe fouten bedacht. Een bepalingsnaam opent alle gerelateerde meldingen in de bestaande Hover; aantallen zijn geen exacte statusfilters, want de dekking betrekt ook intervalmetadata.

BhrGtLabData.test.js en BHRGT.Handler.test.cjs slagen; de tweede draait ook de producer-/servercontracttests. De regressie controleert NL/EN, dubbele monsternummers met andere intervallen, volgorde, niet-groene en groene statussen, bronbehoud, herberekening van eventuele oude Meldingen, directe statuspillen en de echte facet-rendercallback. Syntax en de eigen whitespacecontrole slagen. Het echte MB09-bestand geeft 23 rijen en 260 meldingen: 43 Aanvullen (inclusief 23 intervalmeldingen), 55 gevonden/afleidbare adaptermeldingen en 162 Geen bron. Bronbestand en selectie blijven ongewijzigd. De algemene git diff --check meldt bestaande trailing whitespace in src/js/nameOf/methods.js. De twee screenshots zijn eenmaal SHA-256-geverifieerd gearchiveerd en geregistreerd. Browseracceptatie van deze UI is niet uitgevoerd; geen build, commit, push of uitrol.

## `2026/12/15` — Naamgeving van het labanalysedocument

De selectiebewerking bewaart de actuele voorbereide set in export.labanalyses en de herselecteerbare proefbron in selectionSourceLabanalyses. Oude dump-/selectionSourceDump-velden en de eerdere formaatcode worden op de bewerkingskopie genormaliseerd; bestaande canonieke velden gaan voor en oude velden worden niet opnieuw opgeslagen. BhrGtLabData slaagt, inclusief oude opgeslagen invoer, deselectie/herselectie, bronbehoud en de reguliere facet/source-mutatie. Node-syntaxcontrole en whitespacecontrole van deze wijziging slagen. De globale git diff --check meldt uitsluitend bestaande trailing whitespace in het ongerelateerde src/js/nameOf/methods.js. Ralph heeft expliciet bevestigd dat hij de serveruitrol zelf uitvoert; deze taak rolt niets uit. Eerdere lokale wijzigingen zijn behouden. Geen build of publicatie. [VA-20261122-1-Koops-BRO-BHR-GT](/Dropbox-veldapps/Issues/:/)


## `2026/12/13` — Exportselectie in opgeslagen overzichten en één intervalregel

Het zelfstandige getagde overzicht krijgt dezelfde Acties-bediening als het levende scenario. De document-source-API schrijft de nieuwe exportselectie in de bewerkbare bron; classificatie en Data-reflectie volgen dezelfde mutatie. selectionCandidates bewaart herselecteerbare intervalgegevens en selectionSourceDump bewaart eventuele voorbereide proeven; de actuele dump wordt op de exacte gekozen intervallen gefilterd. Oudere bestanden kunnen de al opgeslagen selectie de- en herselecteren; onbekende intervaldata worden niet uit presentatietekst afgeleid. De intervalcel gebruikt een eigen bovenuitlijning met 2 px bovenruimte en een afgekapt volledig label in de tooltip. Gerichte facet/menu-/source-/heropenproeven slagen. De echte 15411-download geeft in een lokale geheugenkopie na expliciete deselectie van index 10 vijftien intervallen aan de echte serverparser; de oorspronkelijke zestien blijven op schijf intact. Chrome-layoutfixture met echte CSS: primaire regel begint op 5 px en eindigt op 20 px bij rijhoogtes 23/46/69 px. De nieuwe selectiebediening zelf is met een componentharness gecontroleerd; de open gebruikerspagina is niet herladen. Screenshot blijft privé bij het issue; publieke archivering niet uitgevoerd. [VA-20261122-1-Koops-BRO-BHR-GT](/Dropbox-veldapps/Issues/:/)

## `2026/12/13` — Value op volle breedte in de Hover

Een gewone klik op een BRO-bepalingscel opent de standaard AlphaView in de Hover. De Key-kolom volgt haar inhoud en Value gebruikt de resterende lijstbreedte. Een lange Reden breekt over meerdere regels af binnen de rij en blijft via de bestaande celhint toegankelijk. [VA-20261122-1-Koops-BRO-BHR-GT](/Dropbox-veldapps/Issues/:/)

In Chrome besloeg Value bij MB-001 698 van 772 px en na versmallen 456 van 530 px. Key nam beide keren 74 px. De uitleg bij BRO!N37 was op beide breedtes volledig zichtbaar op twee regels. Een opnieuw geopende Hover met de korte status **Compleet** benutte dezelfde breedte. De geneste bronverwijzing en Option-klik naar de hoofdviewer werkten.

## `2026/12/13` — Exportselectie via Acties

In **Monsters** van het levende BRO-BHR-GT-overzicht staan **Selecteren**, **Deselecteren**, een scheiding, **Alles selecteren** en **Alles deselecteren** in het gewone Acties-menu. Gemarkeerde lijstregels wijzen naar de bijbehorende intervallen. Het scenario beheert de exportvinkjes. [VA-20261122-1-Koops-BRO-BHR-GT](/Dropbox-veldapps/Issues/:/)

In Chrome werkten de vier acties volgens de getoonde scope en verdween het menu bij **Documenten**. De nieuwe volgorde van beide groepen is in het echte menu gecontroleerd. Een zelfstandig geopend JSON-overzicht toont de bewaarde selectie. Bewerken gebeurt vanuit het levende scenario met de oorspronkelijke bronbestanden.

## `2026/12/13` — BRO-overzicht als exportbron

De versie-1-tag kan de voorbereide exportgegevens, invoer en selectie meenemen naast de zes bestaande tabellen. De rapportage leest de selectie uit de gemarkeerde monsterrijen en gebruikt de verborgen exportsectie voor het payloadcontract. [VA-20261122-1-Koops-BRO-BHR-GT](/Dropbox-veldapps/Issues/:/)

In Chrome opende het gedownloade MB-001-overzicht opnieuw met zestien rijen, één aangevinkt interval en zes tabellen. De gerichte facet- en BHR-GT-tests slagen.

## `2026/12/13` — Reden bij Aanvullen en analysegegevens bij de analyse

Bij het openen van een ouder getagd BRO-labanalysesoverzicht laat de Data-projectie **Rapportagedatum analyse** en **Analyseprocedure** weg uit de rijmeldingen. De oorspronkelijke JSON en de interval- en bepalingsmeldingen blijven intact. De opgeslagen Reden wordt met dezelfde details weergegeven. [VA-20261122-1-Koops-BRO-BHR-GT](/Dropbox-veldapps/Issues/:/)

In Chrome zijn het oude MB-001-overzicht met de twee analysevelden in het opgeslagen bestand en de nieuwe download afzonderlijk heropend. In beide Data-weergaven bleven de intervalmeldingen zichtbaar en verschenen de analysevelden nergens in de rijmeldingen. De nieuwe detailweergave toonde beide opgeslagen redenen van monster 9.

Op verzoek is de oranje **Aanvullen**-pil hersteld. De Hover opent de gewone AlphaView met de aangeklikte waarde in `sel`. Chrome controleerde de reden van `BRO!K37`, het doorklikken naar de bron, Enter, Alt-klik in Monsters en dubbelklik zonder aparte actie.

## `2026/12/13` — Interval met tweede hoogtereferentie

De cel toont het opgeslagen interval met echte regeleinden en houdt beide regels in de celhint. De gekozen hoogte bepaalt hoeveel regels direct zichtbaar zijn. Chrome controleerde 23, 46 en 69 px en heropende een gedownloade MB09-JSON met beide referenties. [VA-20261122-1-Koops-BRO-BHR-GT](/Dropbox-veldapps/Issues/:/)

## `2026/12/13` — Geselecteerde opties in BRO-XML

De geselecteerde **Weergave volgt editor** en **Console tonen** in het BRO-XML-menu **Opties** gebruiken dezelfde lichtblauwe achtergrond, linkeraccentstreep en donkere halfvette tekst als **Rijhoogte** in het JSON-overzicht. Het BRO-XML-facet koppelt alleen deze twee knoppen aan de gedeelde stijl. [VA-20261122-1-Koops-BRO-BHR-GT](/Dropbox-veldapps/Issues/:/)

Chrome bevestigde op BHR-GT-XML 2.1 voor beide knoppen dezelfde achtergrondkleur, accentstreep, tekstkleur, lettergewicht en afronding als bij de actieve JSON-rijhoogte. Omschakelen naar uit gaf voor beide knoppen de gewone grijze stijl terug. De gerichte documentoptie-, rijhoogte- en BHR-GT-tests slagen.

## `2026/12/13` — Getagde overzichten en BRO-tabs aanvullen

Getagde oudere overzichten verbergen de lege BRO-templatevermeldingen zonder monster, interval of proefbron in de gegevensweergave. Een proef met bronbewijs blijft zichtbaar als het traject nog niet vastgesteld is. Het getagde facet toont **BRO-tabs aanvullen** in het bestaande Opties-menu en bewaart de toestand bij heropening. [VA-20261122-1-Koops-BRO-BHR-GT](/Dropbox-veldapps/Issues/:/)

In Chrome bleven echte proefgegevens zichtbaar in het oudere getagde proefbestand. De optie werkte in beide standen in de levende scan en gaf in het losse overzicht een gerichte melding. De getagde JSON-versie en tabelvolgorde blijven bruikbaar.

## `2026/12/12` — BHR-GT labdata als getagd documentfacet

Voor [VA-20261122-1-Koops-BRO-BHR-GT](/Dropbox-veldapps/Issues/:/) herkent het facet uitsluitend het vaste formaatkenmerk met versie 1. Het projecteert zes tabellen en verzorgt statuspillen, Reden en de bronkoppeling. De compacte CSS-pillen zijn gecontroleerd in Chrome bij 23 en 69 px rijhoogte. De test voor getagd en generiek JSON, versiecontrole, gelijknamige bronnen en bestaande BRO-weergaven slaagt.

Bij heropening normaliseert de dataprojectie `m-MV` tot `m-mv` in Interval. Een getagd proefbestand in Chrome toonde de gewenste Excel- en GDS-eenheden met behoud van `m NAP`. De exportclient gebruikt dezelfde formaatherkenning via een controle die de gegevens ongemoeid laat. De regressietest controleert de specifieke exportmelding.

De facettitel luidt nu **BRO-BHR-GT labanalyses**. De gegevensweergave vertaalt de oude dekkingskolom naar **Gereed voor labanalyses** en behoudt het formaatkenmerk. De gerichte test toetst de compatibele heropening. De nieuwe facettitel is gecontroleerd in Chrome.

- [VA-20261106-2-BoToVa-toetsing - Interface](codex://threads/01a1d2ef-bfcd-7970-8fb0-f4b0b7bbe2ca)

## `2026/12/11` — BHR-GT-beschrijfprocedures zonder map-index als cycluslijst

Voor [VA-20261202-2-BRO-XML-rendering](/Dropbox-veldapps/Issues/:/) zijn de gemelde CompleteReport- en StartReport-excepties teruggebracht tot `descriptionProcedure.map(textOf)`. Bij de tweede procedure met `codeSpace` ontving `textOf` index 1 als `seen` en faalde `seen.indexOf`. Alleen deze callback is vervangen door `value => textOf(value)`. De aanvullende test bewaakt één en twee procedureobjecten, de volgorde van hun metadatawaarden en hun aanwezigheid in de gerenderde weergave; zij reproduceerde de oorspronkelijke TypeError en slaagt na de correctie.

Beide volledige aangeleverde XML-documenten zijn ongewijzigd met Python ElementTree gelezen en naar de door het model ondersteunde `#text`/`@_`-objectvorm omgezet; de oorspronkelijke modelbron reproduceerde voor beide exact de exceptie. De herstelde model-/renderroute toont beide ISO-procedures en levert CompleteReport met 6 banen/10 onderdelen en StartReport met 5 banen/9 onderdelen; geen `NaN`/`Infinity` in de SVG-uitvoer. `node test/BhrGt.test.js`, syntax en gerichte diffcontrole slagen. `npm test` passeert BHR-GT en de overige tests tot SAD, waar de bekende ontbrekende `detachSikbPreviewLazyLoading` de harness stopt. Geen live productherlaadproef, build of wijzigingen aan de bron-XML of referentierepositories. De [issuegeschiedenis](/Dropbox-veldapps/Issues/VA-20261202-2-BRO-XML-rendering/CHANGELOG.md) bevat beide oorspronkelijke prompts en het permanent gearchiveerde screenshot.

## `2026/12/08` — Bronlinks voor geneste validatieresultaten

Voor [VA-20261106-2-BoToVa-toetsing](/Dropbox-veldapps/Issues/:/) volgen BRO-resultaatlinks in de generieke Validatie-tab de oorspronkelijke documentnode en het bronformulier. De gerichte BRO-validatietest en syntaxcontrole slagen; geen live browserproef of build.

## `2026/12/04` — Changelog en module-notitie voor GMW-zoom

Voor [VA-20261202-2-BRO-XML-rendering](/Dropbox-veldapps/Issues/:/) beschrijft [CHANGELOG.md]() de huidige GMW-zoomdiff en de nieuwe [test/GmwZoom.test.js](). De bediening is opgenomen in Rapportage-303. `git diff --check` slaagt; voor deze release-documentatie zijn geen tests, build, commit of publicatie uitgevoerd. De live VCL-bediening blijft buiten deze controle.

## `2026/12/02` — GMW-profiel zoomen met wiel, menu en toetsen

Voor [VA-20261202-2-BRO-XML-rendering](/Dropbox-veldapps/Issues/:/) is de bestaande SIKB-Shift/Ctrl-wielinteractie toegepast op het GMW-SVG: muispositie als zoomanker, dezelfde exponentiële gevoeligheid en delta-eenheden. De lokale facetcontroller schaalt de SVG-afmetingen met behoud van native scroll en bronlinks; kop en legenda blijven vast. Eén menu-rij biedt passend maken en 25/50/100/125/150%, bereikbaar via Option+Command+1–5. Zoom en scroll blijven per document behouden bij opnieuw renderen; listeners en ResizeObserver worden opgeruimd. De SIKB-menukleuren blijven buiten deze opdracht.

`test/GmwZoom.test.js` bewaakt wielanker, delta-eenheden, grenzen, menu- en toetscallbacks, actieve-tabcontrole, passend maken, resize, onafhankelijke documenten en opruiming. De gerichte zoom- en bestaande GMW-tests, bronsyntax en gerichte diffcontrole slagen. De geïsoleerde Chrome-proef met de echte renderer, facetcallbacks en CSS bevestigt het muisanker binnen 1px, presets, passend SVG inclusief metadata, vaste kop/legenda en her-renderlifecycle. De live VCL-productinterface en fysieke sneltoetsroutering zijn niet beproefd. `npm test` stopt vóór en na de wijziging op dezelfde ontbrekende `syncSikbPreviewSubtabs` in de SAD-harness; `Refresh.test.js` passeert GMW en stopt op de al bestaande ontbrekende `registerCptDocument`, ook bevestigd met de oorspronkelijke GMW-bron. Geen build uitgevoerd. De volledige bronopdrachten en permanent gearchiveerde referentiebeelden staan in het [issuechangelog](/Dropbox-veldapps/Issues/VA-20261202-2-BRO-XML-rendering/CHANGELOG.md).

De visuele acceptatie van hetzelfde GMW-menu toont te krappe 100/125/150%-labels bij de geërfde knoptypografie. Op expliciet verzoek zijn uitsluitend de GMW-zoomknoppen verkleind naar 11px tekst, 16px regelhoogte en 4px horizontale padding, met `white-space:nowrap`. De geïsoleerde Chrome-layoutproef met de bron-CSS reproduceert krappe labels bij 14px geërfde tekst en meet na de reparatie alle labels binnen hun contentvak op rijbreedten van 300/360/420 px, inclusief vette selectie; minimaal 8,625 px ruimte resteert. `test/GmwZoom.test.js`, bronsyntax en de gerichte diffcontrole slagen. Alleen deze CSS-regel is functioneel gewijzigd; presets, zoomhandlers en SIKB-styling zijn gelijk gebleven. Het live uitgangsbeeld is permanent gearchiveerd en de oorspronkelijke vervolgvraag is toegevoegd aan hetzelfde [issuechangelog](/Dropbox-veldapps/Issues/VA-20261202-2-BRO-XML-rendering/CHANGELOG.md). De aangepaste live productweergave is nog niet opnieuw beoordeeld.

## `2026/11/28` — Changelog en module-notities voor BRO-documenten

Voor [VA-20261106-1-SIKB-rendering-en-navigatie](/Dropbox-veldapps/Issues/VA-20261106-1-SIKB-rendering-en-navigatie/:) en [VA-20261111-1-VO-geografie-coordinatenimport](/Dropbox-veldapps/Issues/VA-20261111-1-VO-geografie-coordinatenimport/:) zijn de huidige BRO-preview-, validatie- en kaartverschillen in [CHANGELOG.md]() samengevat. De bestaande Rapportage-302- en Geografie-167-notities zijn waar relevant aangevuld. De werkboom is behouden en `git diff --check` slaagt; voor deze documentatiestap zijn geen tests of builds uitgevoerd en geen commit of publicatie gedaan.

## `2026/11/24` — Kaarticoon voor Mappen

Voor [VA-20261118-1-VO-geografie-UI](/Dropbox-veldapps/Issues/VA-20261118-1-VO-geografie-UI/.md) zijn de markericonen bij BRO en de daarvan afgeleide documentfacetten vervangen door `fa-map-o`. De gedeelde DocumentMapRoutes-proef controleert de BRO-kaartactie en slaagt. Node-syntaxcontrole slaagt; vergelijking met de werkmap van vóór deze opdracht bevestigt uitsluitend icoonvervangingen in de bronbestanden. Bestaande wijzigingen zijn behouden. Geen browserproef of build. Volledige opdracht en uitgangsbeeld: [issuechangelog](/Dropbox-veldapps/Issues/VA-20261118-1-VO-geografie-UI/CHANGELOG.md).

## `2026/11/24` — Gedeelde navigatie na documentkaartacties

Voor [VA-20261111-1-VO-geografie-coordinatenimport](/Dropbox-veldapps/Issues/VA-20261111-1-VO-geografie-coordinatenimport/.md): De BRO-documentkaartactie geeft het geslaagde MapBridge-resultaat door aan de gedeelde `ol-document-added`-actie en retourneert de afrondingspromise. Kaartselectie, boompositie en labelzoom worden door de host afgehandeld. De gedeelde routeproef controleert BRO-succes en lege geometrie; syntaxcontrole slaagt. De BRO-packagesuite stopt in de bestaande Sad-previewtest op ontbrekend detachSikbPreviewLazyLoading; dezelfde fout treedt op met de bronnen van vóór deze wijziging. De afzonderlijke Refresh-test mist registerCptDocument in haar testcontext. Geen build of live gebruikersproef. Bestaande werkmapwijzigingen zijn behouden. Het [gedeelde kaartcontract](/Workspaces/veldoffice.nl/veldoffice-vcl-comps/src/vcl-comps/Tabs$/README.md) beheert het hostgedrag; de volledige opdracht staat in het [issuechangelog](/Dropbox-veldapps/Issues/VA-20261111-1-VO-geografie-coordinatenimport/CHANGELOG.md).

## `2026/11/24` — BRO-validatiemeldingen over drie regels

Voor [VA-20261106-1-SIKB-rendering-en-navigatie](/Dropbox-veldapps/Issues/VA-20261106-1-SIKB-rendering-en-navigatie/:) vraagt de gebruiker 69px rijen, een kleinere standaardbreedte en kleiner lettertype voor de foutmeldingentabel. Het BRO-facet hergebruikt `Column.message` met zijn bestaande standaard van 720 px en 12px tekst; de volledige melding blijft binnen de drie-regelige cel scrollbaar. De helper behandelt bestaande, later aangemaakte en herbouwde scalaire kolommen, bewaart bestaande initialisatie en laat metadata ongemoeid. De gerichte validatie-/navigatieregressie, generieke-basistest, parsercontract, bronsyntax en gerichte diffcontrole slagen. De geïsoleerde browserproef gebruikt de echte VCL-lijst, blocks-factory en kolomrenderer en bevestigt de maatvoering en scrollbaarheid. De gedeelde buildinventaris bevat het prototype al en is niet gewijzigd. Geen volledige BRO-suite herhaald vanwege de bekende afzonderlijke SAD-harnesfout; geen productherlaadproef, build, commit, push of uitrol. Het screenshot is bytegelijk lokaal bewaard; permanente archivering staat open.

## `2026/11/22` — BRO-id via Alt/Option in Documenten openen

Voor [VA-20261106-1-SIKB-rendering-en-navigatie](/Dropbox-veldapps/Issues/VA-20261106-1-SIKB-rendering-en-navigatie/.md) vraagt de gebruiker het BRO-XML bij Alt/Option+klik op een BRO-id in Documenten te openen. `BroPreview.open` onderschept deze linkklik vóór objectinspectie, kiest de bestaande BRO-objectservice, haalt het XML op en opent het onder de bij de klik geselecteerde boomnode. `reveal-document` toont de node in Documenten; de GMW-headerhandler volgt de gedeelde route. De tests dekken het getoonde BHR-GT-object, BHR-P, CPT, GMW-verwijzingen en GMN, SVG-links, gewone klik, boomselectie tijdens asynchroon laden en fouten. De gerichte BRO-preview-, GMW-, BHR-, BHR-GT-, CPT- en GMN-tests slagen, evenals bronsyntax en diffcontrole van de gewijzigde bron- en testbestanden. De BRO-service levert voor `BHR000000377184` HTTP 200 met 135.629 bytes XML waarin dezelfde ID voorkomt. De volledige suite stopt op de bestaande SAD-testfout `detachSikbPreviewLazyLoading is not defined`; de afzonderlijk uitgevoerde Refresh-test heeft de bestaande ontbrekende testhelper `registerCptDocument`. De resterende uitleesronde- en validatieresultaattests slagen. De live interface is niet opnieuw geladen; geen build, commit, push of uitrol. De bestaande checkoutwijziging in `.md` is behouden, inclusief de al aanwezige whitespace. Het beeld staat byte-identiek lokaal bij de issue; openbare archivering is niet uitgevoerd.

## `2026/11/08` — BRO-validatiemenu behoudt Valideren

De gebruiker meldt met twee schermbeelden dat de BRO-validatieactie na validatie **VALIDE** of **NIET_VALIDE** gaat heten en bevestigt dat er geen bijbehorend issue is. De gewone BRO- en BRO-SAD-validator wijzigen het actie-`content` na de respons niet meer; de statusweergave van document en resultaat blijft actief. Een directe uitvoerproef van beide validatorfuncties met **VALIDE** en **NIET_VALIDE**, `node --check` op beide bronnen, `test/BroValidationResult.test.js` en `git diff --check` slagen. `test/Sad.test.js` stopt op de al bekende ontbrekende `detachSikbPreviewLazyLoading`; browseracceptatie is open. De schermbeelden dienden als referentie en zijn niet openbaar gearchiveerd. Implementatie: [.md]().

## `2026/11/08` — Actuele changelog-entry en commitboodschap

Op verzoek beschrijft de nieuwe, onderwerpgegroepeerde [CHANGELOG.md]()-entry alle huidige repositorywijzigingen: GLD-A, GLD-SR en full/series-CSV, CPT-weergave en vergelijking, gedeelde BRO-navigatie en validatie, facetlifecycle, documentatie, fixtures en alle nieuwe regressiebestanden. `AGENTS.md-` blijft conform de workspace-instructies als tijdelijk backupbestand buiten beschouwing. Na controle wordt op basis van de definitieve entry en diff een commitboodschap teruggegeven. De bestaande bronwijzigingen zijn niet aangepast en er zijn voor deze documentatiestap geen tests, build, commit, push of deploy uitgevoerd.

## `2026/11/05` — Issue-screenshots archiveren

Voor [VA-20261026-3-BXV-formats-profielen-facetten](/Dropbox-veldapps/Issues/VA-20261026-3-BXV-formats-profielen-facetten/) verwijzen de betrokken repositoryafbeeldingen naar de geverifieerde GitHub-archiefkopieën. De bestaande en nieuw opgeslagen bestanden zijn op bereikbaarheid en identieke inhoud gecontroleerd; de bijbehorende issueverwijzingen zijn bijgewerkt.

## `2026/11/04` — Bestaande screenshotverwijzingen herstellen

Voor [VA-20240222-1-BRO-RESTAPI-v2](/Dropbox-veldapps/Issues/VA-20240222-1-BRO-RESTAPI-v2/) verwijzen de betrokken documentatieafbeeldingen naar hun GitHub-archiefkopieën. De nieuwe uploads zijn op bereikbaarheid en identieke inhoud gecontroleerd; oudere archieflinks zijn op basis van issuegeschiedenis en waar beschikbaar een eerdere hash hersteld.

## `2026/11/04` — CPT-weergave vergelijken met BRO

Voor [VA-20261026-3-BXV-formats-profielen-facetten](/Dropbox-veldapps/Issues/VA-20261026-3-BXV-formats-profielen-facetten/:/) vraagt de gebruiker de CPT-rendering voor `CPT000000165039` aan de BRO-grafiek te toetsen en **Gecombineerd** naast **Enkelvoudig** aan te bieden. De grafiek sorteert alleen zijn projectie, combineert standaard `qc + fs` en `Rf + hellingsresultante` en bewaart losse banen als tweede stand. Lichte baanattributen en `fill="none"` staan rechtstreeks op de SVG-vormen, zodat de folderclone niet van interne CSS afhankelijk is. In vervolgwerk kwamen in hetzelfde openblijvende **Opties**-menu maaiveld/NAP, vaste/automatische schaal, curvekeuze en vergelijking met een ander geopend CPT-document erbij. De vergelijking gebruikt één diepte-as en dezelfde schaal per curve, naast elkaar of gestreept over elkaar; sluiten van het tweede document ruimt de keuze op. De aangeleverde geselecteerd-stijl is toegepast zonder draghandle. De gerichte CPT-test, syntax-, legacy-minificatie- en diffcontrole slagen; de eerdere gegevenscontrole omvatte alle 1.958 aangeleverde punten. De volledige suite werd eerder na de geslaagde CPT- en overige BRO-tests gestopt door een bestaande SAD-testfout; een live visuele hercontrole van juist dat document blijft open. De twee nieuwe referentiebeelden zijn lokaal in het issue bewaard, omdat automatische goedkeuringscontrole de externe archiefupload heeft afgewezen.

## `2026/11/03` — GLD-SR-brondocument als specifiek XML-facet

Voor [VA-20240222-1-BRO-RESTAPI-v2/](/Dropbox-veldapps/Issues/:/)[.md](/Dropbox-veldapps/Issues/VA-20240222-1-BRO-RESTAPI-v2/:) vraagt de gebruiker dat een gedubbelklikt BRO-brondocument uit de leveringslijst via `Tabs<Document.xml>` naar een BRO-GLD-SR-facet resolvet. Een vervolgprompt corrigeert de onjuiste GLD-A-aanname in dat facet. Het package herkent `GLD_StartRegistration` vóór het algemene GLD-profiel en laat het SR-facet nu zelfstandig de startregistratie, monitoringbuis, monitoringnetten en aanlevergegevens projecteren. Ook de herparseroute kiest expliciet SR. De GLD-SR-, GLD-A- en parsercontracttests, syntax- en diffcontrole slagen. De lokale Waterstanden-bronapp toont voor brondocument `19040430` de SR-velden in Data en Weergave. Geen build of uitrol. Het screenshot is lokaal in het issue bewaard; een permanent archiefadres ontbreekt. Implementatie: [.md](); volledige prompts en screenshot: issue-[CHANGELOG.md](/Dropbox-veldapps/Issues/VA-20240222-1-BRO-RESTAPI-v2/CHANGELOG.md).

## `2026/10/28` — Generieke documentfacetbases

Op expliciet verzoek zonder afzonderlijk issue erven de betrokken documentfacetten de generieke formaatbasis rechtstreeks. Specifieke pakketinterne ouders blijven behouden. De gerichte basistest en volledige package-suite slagen; bron- en buildacceptatie staan nog open. Geen build, push of deploy.

## `2026/10/23` BRO-aansluiting op gedeelde editor-/previewbookmarks

Voor [VA-20261023-4-SIKB-BRO-editor-previewbookmarks](/Dropbox-veldapps/Issues/VA-20261023-4-SIKB-BRO-editor-previewbookmarks/:/) **Weergave volgt editor** herbruikbaar maken voor BRO zonder SIKB-semantiek in de generieke laag. BRO levert zijn eigen resolver voor BRO-id's, `gml:id` en `xlink:href`; de renderer declareert bronidentiteiten op de bestaande interactieve HTML/SVG-elementen. De gedeelde documentlaag klimt van zo'n bookmark naar het expliciete previewfocusdoel. Ontbrekende identities geven geen selectie en hergebruiken geen oude focus. De volledige package-suite en contractcontroles slagen.

Vervolgcorrectie: maak het DOM-bookmarkcontract leidend voor iedere BRO-visualisatie met een Weergave-tab. [BroPreview.js](src/:) publiceert de relevante bronidentiteiten als `data-source-id`-tokens en markeert ieder interactief instance-element als `data-source-focus-target`. [Document.bro.js](src/vcl-comps/Tabs$/:) gebruikt uitsluitend de gedeelde directe bookmarkfocus; de eigen lineaire scan op tekst, `data-source-identity` en `data-bro-ref` is verwijderd. UUID-prefixen canonicaliseren identiek aan SIKB en er bestaat geen cursor-time GUID-index.

Vervolg voor hetzelfde issue: concrete BRO-facetten moeten behalve hun eigen activator ook de geërfde BRO/XML-actionketen precies eenmaal uitvoeren, zodat bronhooks en **Opties** beschikbaar zijn. Gewone BRO-XML en BRO-SAD publiceren elk hun validator als gedeelde capaciteit; BRO-validatieresultaten blijven zonder bronhooks. Beide validatorrequests delen de voortgangs-, fout- en timeoutafhandeling. [Sad.test.js](test/:) en de host-[DocumentFacetActivation.test.js](/Users/ralph/Workspaces/veldoffice.nl/veldoffice-vcl-comps/test/DocumentFacetActivation.test.js) dekken de keten. `npm test`, legacy-minificatie en diffcontrole slagen; live browseracceptatie is open. Geen commit, push of deploy. Implementatie: [.md](.md); verzoekgeschiedenis: het issue-[CHANGELOG.md](/Dropbox-veldapps/Issues/VA-20261023-4-SIKB-BRO-editor-previewbookmarks/CHANGELOG.md).

## `2026/10/22` BRO-GLD CSV-profielen en slashfacets

Voor [VA-20261021-2-VO-BRO-WS-in-de-grafiek/](/Dropbox-veldapps/Issues/:/)[.md](/Dropbox-veldapps/Issues/VA-20261021-2-VO-BRO-WS-in-de-grafiek/:) series-CSV-herkenning en grafiek toevoegen en de definitieve namen `bro-gld/full` en `bro-gld/series` doorvoeren. Het package bezit de herkenning, interpretatie en beide geneste facetbronnen; series hergebruikt de full-renderer. Volledige `npm test`, echte full/series-exports, VCL-resolutie en legacy minifier slagen. Geen live browseracceptatie uitgevoerd. Implementatie en bestanden: [.md](); volledige verzoekgeschiedenis: het issue-[CHANGELOG.md](/Dropbox-veldapps/Issues/VA-20261021-2-VO-BRO-WS-in-de-grafiek/CHANGELOG.md).

## `2026/10/21-0003` Gemengde documentmap niet als GLD-uitleesronde herkennen

Een documentverzameling met één herkende GLD-full-CSV en overwegend andere documenten wordt niet meer door de GLD-uitleesrondecontroller geclaimd. De controller blijft stil wanneer er meer niet-herkende dan herkende bestanden zijn, zodat de normale mapweergave actief blijft. Bij een gelijke verhouding of een GLD-meerderheid blijft het pakket herkenbaar; eventuele vreemde bestanden leveren dan de bestaande validatiefout op. De gerichte regressietest bootst de getoonde map met twee XML-, twee SVG- en één GLD-CSV-document na. De gerichte test en de volledige `npm test`-suite slagen.

<details>
<summary>Implementation details</summary>

### Affected files

- [src/veldoffice/UitleesrondeGldFull.js]() — eist dat herkende GLD-CSV's minstens de helft van de gewone pakketbestanden vormen voordat de controller het pakket claimt.
- [test/UitleesrondeGldFull.test.js]() — borgt zowel de gemengde 1-op-4-map als de bestaande validatie van een 1-op-1-pakket.
- [.md]() — documenteert het herkenningscontract en de verificatie.
- [PROMPTS.md]() — registreert het verzoek; de meegestuurde screenshot kon zonder expliciete toestemming niet naar het externe screenshotarchief worden geüpload en is daarom niet als lokale of gebroken verwijzing opgenomen.

</details>

<details>
<summary>Requests and attachments</summary>

#### `2026/10/21-0003`

De map **VO docs** wordt onterecht als `uitleesronde / gld` herkend. De meegestuurde weergave bevat één `GLD…_full.csv`, twee XML-documenten en twee SVG-documenten; het grotere aantal niet-CSV-documenten hoort een sterke aanwijzing te zijn dat de verzameling geen GLD-uitleesronde is.

De screenshot is niet extern gearchiveerd omdat daarvoor geen expliciete toestemming beschikbaar was.

</details>

## `2026/10/19-2254` CPT-folderpreview zelfstandig licht renderen

De BRO-CPT-grafiek draagt nu zelf een wit canvas en alle niet-interactieve basisstijlen. Daardoor behoudt een losgekoppelde SVG-clone in het folderraster dezelfde lichte presentatie als de normale CPT-weergave, zonder afhankelijk te zijn van VCL-facet-CSS. Live inspectie wees uit dat de eerdere generieke clone-aanpassingen niet op deze renderroute terechtkwamen; die experimenten zijn teruggedraaid en de oplossing staat nu in het owning BRO-pakket.

<details>
<summary>Implementation details</summary>

### Affected files

- [src/Cpt.js]() — voegt een wit SVG-canvas en ingebedde basisstijlen aan iedere CPT-grafiek toe.
- [test/Cpt.test.js]() — borgt de zelfstandige canvas-, track- en reeksstijlen.
- [.md]() — documenteert diagnose, oplossingslaag, verificatie en vergelijkingsbeelden.
- [PROMPTS.md]() — registreert het oorspronkelijke verzoek en de twee correctierondes.

De gerichte CPT-test, `node --check` en `git diff --check` slagen. Live DOM-inspectie bevestigde de oorspronkelijke zwarte computed fills; de definitieve package-uitvoer is contractmatig getest maar nog niet met hetzelfde tijdelijke dropped pakket na reload geaccepteerd.

</details>

<details>
<summary>Requests and attachments</summary>

#### `2026/10/19-2232`

Repareer de CPT-weergave die als kleine preview een zwarte achtergrond toont, terwijl dezelfde CPT op normale grootte wel goed wordt weergegeven.

![CPT-folderpreview met zwarte standaardvulling](https://raw.githubusercontent.com/relluf/screenshots/master/telegram/202610/20261019-223200-task-codex-cpt-folder-preview-cpt-folder-preview-black-background.png)

![Normale CPT-weergave met correcte lichte achtergrond](https://raw.githubusercontent.com/relluf/screenshots/master/telegram/202610/20261019-223200-task-codex-cpt-folder-preview-cpt-normal-preview-correct-background.png)

#### `2026/10/19-2248` Eerste correctie

De eerste reparatie werkt nog niet zoals gewenst; de CPT-folderpreviews blijven zwart.

![CPT-folderpreview bleef zwart na de eerste reparatie](https://raw.githubusercontent.com/relluf/screenshots/master/telegram/202610/20261019-224800-task-codex-cpt-folder-preview-cpt-folder-preview-still-black-after-first-fix.png)

#### `2026/10/19-2254` Live diagnose en definitieve oplossingslaag

De preview is nog steeds problematisch. Inspecteer daarom de actuele browser-DOM en los de stijl op in de zelfstandig gegenereerde CPT-SVG in plaats van in generieke clonecode.

</details>

## `2026/10/14-2254` — Document-root en parserresultaat herstellen

Over de twee concrete fouten die je hebt gevonden:

1. Lost soup() (selfOrUp) dat misschien op?
2. root.up() is inderdaad niet logisch, gewoon root gebruiken

Fix het ajb

## `2026/10/14-2232` — SAD/SIKB repareren

Fix het ajb
