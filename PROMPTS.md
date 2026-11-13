## `2026/11/08` — BRO-validatiemenu behoudt Valideren

De gebruiker meldt met twee schermbeelden dat de BRO-validatieactie na validatie **VALIDE** of **NIET_VALIDE** gaat heten en bevestigt dat er geen bijbehorend issue is. De gewone BRO- en BRO-SAD-validator wijzigen het actie-`content` na de respons niet meer; de statusweergave van document en resultaat blijft actief. Een directe uitvoerproef van beide validatorfuncties met **VALIDE** en **NIET_VALIDE**, `node --check` op beide bronnen, `test/BroValidationResult.test.js` en `git diff --check` slagen. `test/Sad.test.js` stopt op de al bekende ontbrekende `detachSikbPreviewLazyLoading`; browseracceptatie is open. De schermbeelden dienden als referentie en zijn niet openbaar gearchiveerd. Implementatie: [.md]().

## `2026/11/08` — Actuele changelog-entry en commitboodschap

Op verzoek beschrijft de nieuwe, onderwerpgegroepeerde [CHANGELOG.md]()-entry alle huidige repositorywijzigingen: GLD-A, GLD-SR en full/series-CSV, CPT-weergave en vergelijking, gedeelde BRO-navigatie en validatie, facetlifecycle, documentatie, fixtures en alle nieuwe regressiebestanden. `AGENTS.md-` blijft conform de workspace-instructies als tijdelijk backupbestand buiten beschouwing. Na controle wordt op basis van de definitieve entry en diff een commitboodschap teruggegeven. De bestaande bronwijzigingen zijn niet aangepast en er zijn voor deze documentatiestap geen tests, build, commit, push of deploy uitgevoerd.

## `2026/11/05` — Issue-screenshots archiveren

Voor [VA-20261026-3-BXV-formats-profielen-facetten](/Dropbox-veldapps/Issues/VA-20261026-3-BXV-formats-profielen-facetten/) verwijzen de betrokken repositoryafbeeldingen naar de geverifieerde GitHub-archiefkopieën. De bestaande en nieuw opgeslagen bestanden zijn op bereikbaarheid en identieke inhoud gecontroleerd; de bijbehorende issueverwijzingen zijn bijgewerkt.

## `2026/11/04` — Bestaande screenshotverwijzingen herstellen

Voor [VA-20240222-1-BRO-RESTAPI-v2](/Dropbox-veldapps/Issues/VA-20240222-1-BRO-RESTAPI-v2/) verwijzen de betrokken documentatieafbeeldingen naar hun GitHub-archiefkopieën. De nieuwe uploads zijn op bereikbaarheid en identieke inhoud gecontroleerd; oudere archieflinks zijn op basis van issuegeschiedenis en waar beschikbaar een eerdere hash hersteld.

# PROMPTS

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

## 2026/10/14-2254 — Document-root en parserresultaat herstellen

Over de twee concrete fouten die je hebt gevonden:

1. Lost soup() (selfOrUp) dat misschien op?
2. root.up() is inderdaad niet logisch, gewoon root gebruiken

Fix het ajb

## 2026/10/14-2232 — SAD/SIKB repareren

Fix het ajb
