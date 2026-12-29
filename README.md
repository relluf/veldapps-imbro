# veldapps-imbro

## BRO-id als XML openen

Alt/Option+klik op een BRO-id-link in de BRO-Weergave haalt het geregistreerde XML-document op en opent en onthult het in de Documenten-sectie. De geselecteerde documentboomnode bij het klikken blijft de ouder voor het geopende document. De gedeelde route werkt voor HTML- en SVG-links; de aangeklikte ID bepaalt het object, ook bij een GMW-verwijzing in een GMN-netwerk. Voor BHR wordt het huidige facet gebruikt om BHR-GT en BHR-P van elkaar te onderscheiden. Een mislukte aanvraag opent geen leeg document en toont een foutmelding.

## Profielzoom in GMW, BHR-P en BHR-GT

Zoom met **Shift+muiswiel** of **Ctrl+muiswiel** rond de muispositie. Zonder modificatietoets scroll je door het profiel. Kop en legenda blijven zichtbaar.

Het menu **Opties** markeert de actieve zoomstand. In de Weergave kiest **Alt+Cmd+0** de optie **•**, waarmee het volledige profiel inclusief metadata in beeld past. **Alt+Cmd+1–7** kiest respectievelijk **25%**, **50%**, **100%**, **125%**, **150%**, **200%** en **500%**. Bij een tussenstand van de wielzoom is geen vaste stand geselecteerd. Elk document bewaart zijn eigen zoom en scrollpositie bij opnieuw renderen.

Als **Weergave volgt editor** aanstaat, houdt zoom via menu, sneltoets of muiswiel alle geselecteerde onderdelen in beeld zolang ze samen in het profielvenster passen. Bij te weinig ruimte krijgt het actieve onderdeel voorrang, met de dichtstbijzijnde geselecteerde onderdelen die erbij passen.

## BHR-GT: Weergave volgt editor

De XML-cursor selecteert het omsluitende laag- of trajectobject in de BHR-GT-SVG, ook zonder eigen `gml:id`. Het geselecteerde object krijgt een blauwe rand en blauwe tekst en wordt binnen het profielvenster zichtbaar gemaakt; toetsenbordfocus blijft in de editor. Dit gebruikt de bestaande optie **Weergave volgt editor** en de gedeelde editorlisteners/bookmarkselectie.

`BhrGt.model()` kent ieder diepteobject een afgeleide `sourceIdentity` toe zonder het geparseerde XML te wijzigen. De sleutel heeft de vorm `bhrgt:<scope>:<XML-type>:<begin>:<eind>:<herhaling>`, bijvoorbeeld `bhrgt:log-0:layer:0:0.6:0`. Scope onderscheidt beschrijvingskolommen en boringen; herhaling onderscheidt identieke trajecten in dezelfde scope. Nummering gebeurt in bronvolgorde vóór de geometrische sortering. Diepten gebruiken de numerieke meterwaarden; `0.60` en `0.6` zijn gelijk.

`BhrGt.sourceIndex(text)` maakt een lexicale positie-index met `valid`, `records` en `at({row, column})`. Dezelfde sleutelvorm wordt gepubliceerd als `data-source-id` en `data-bhrgt-key`, naast `data-source-focus-target`, `data-bhrgt-kind`, `data-bhrgt-scope`, `data-depth-from` en `data-depth-to`. Een directe, op de preview begrensde lookup kan daardoor een specifiek SVG-object vinden. `BroPreview.instanceAttrs()` voegt de optionele `meta.sourceIdentity` aan eventuele echte XML-identiteiten toe.

De facetcache hergebruikt de index bij cursorbewegingen. Een inhoudelijke bronwijziging wist de selectie en blokkeert nieuwe koppelingen tot een nieuw parserresultaat is gerenderd; daarna wordt de actuele cursor opnieuw gesynchroniseerd. Automatische XML-opmaak bij het openen van de editor vernieuwt alleen de positie-index. Een nieuwe DOM-render mag dezelfde sleutel opnieuw selecteren. Bij onvolledige XML of niet-ondersteunde declaraties zoals DOCTYPE wordt geen synthetische match gebruikt. Buiten de diepteobjecten blijft de bestaande expliciete ID-resolver beschikbaar.

In de BHR-GT-editor toont een korte cursorpauze het XML-pad, bijvoorbeeld `layer[25.6-26.6]/soil/geotechnicalSoilName`. Binnen een laag of traject begint het pad bij het diepteobject en bevat het diens dieptebereik. Elders toont de melding het pad vanaf het bovenliggende XML-document. De toast volgt de editor ook als **Weergave volgt editor** uitstaat en verdwijnt vanzelf of zodra de editor zijn focus verliest.

In GMW bevat de toast binnen een peilbuis het buisnummer, bijvoorbeeld `monitoringTube[4]/screen/screenTopPosition`. In BHR-P bevat de toast bij een laag de boven- en ondergrens, bijvoorbeeld `soilLayer[0-0.25]/layerComponent/horizonCode`. Alle drie de documenttypen tonen de melding na 400 ms cursorstilstand.

De tweede regel van de toast meldt het resultaat in de Weergave, bijvoorbeeld **Gemarkeerd in de Weergave · Filter**. Ze gebruikt de bestaande XML-koppeling en controleert de markering op het gevonden SVG-element. Bij **Geen sleutel uit de XML-cursor** levert de resolver geen sleutel op. Bij **Sleutel gevonden, geen SVG-element** toont de toast ook de zoeksleutel. Een gevonden element zonder markering, een lopende bronvernieuwing en uitgeschakeld volgen hebben ook een eigen melding.

**Weergave volgt editor** staat bij het openen van BRO XML standaard aan. Als je de optie uitzet, behoudt het geopende document die keuze tijdens herladen van de Weergave en bronbewerking.

Selecteer XML over meerdere lagen, trajecten of peilbuizen om ze tegelijk in de Weergave te markeren. Losse Ace-selecties werken ook. De SVG toont een blauwe contour rond de gekoppelde onderdelen en scrollt naar het actieve onderdeel. Bij meerdere treffers vermeldt de toast het aantal gemarkeerde onderdelen.

## GMW en BHR-P volgen de XML-cursor

**Weergave volgt editor** markeert bij GMW de peilbuis, het filter, overige getekende buisonderdelen en het maaiveld wanneer de cursor op de bijbehorende XML staat. Voor BHR-P werkt dit voor bodemlagen, laagcomponenten, boortrajecten en grondwater- en bewortelingsdiepten. De Weergave toont het onderdeel in blauw en maakt het binnen het profielvenster zichtbaar, met behoud van editorfocus.

De SVG-elementen krijgen een `data-source-id` op basis van het XML-pad, met de lokale elementnaam en het volgnummer per gelijknamige sibling. Zo verwijst een cursor onder bijvoorbeeld een peilbuis of een boortraject naar het dichtstbijzijnde getekende onderdeel, ook bij herhaalde elementen zonder `gml:id`. De positie-index wordt per bronversie hergebruikt. Na een wijziging wordt de koppeling hervat zodra het nieuwe parserresultaat is getekend.

## BRO CPT-documenten

`veldapps-imbro/Tabs<Document.bro.cpt>` is het documentfacet voor
`bro-cpt/1.0`- en `bro-cpt/1.1`-inname- en uitgiftedocumenten. De Weergave-tab
decodeert de SWE-meetreeks en toont conusweerstand, plaatselijke wrijving,
wrijvingsgetal en waterspanning als diepteprofielen. Verwijderde lagen,
voorgeboorde diepte en dissipatietesten worden in hetzelfde profiel gemarkeerd.
De Data-tab bevat een compact overzicht van de metingen en parameters.

Het openblijvende **Opties**-menu bewaart per geopend document de keuze voor gecombineerde of enkelvoudige banen, diepte onder maaiveld of absolute NAP-hoogte, vaste BRO-referentieschalen of automatische schalen op basis van meetwaarden, en welke aanwezige curven zichtbaar zijn. NAP is alleen beschikbaar als de betrokken CPT-documenten een NAP-hoogte aanleveren. Een tweede geopend CPT-document kan als vergelijking worden gekozen: naast elkaar of gestreept over dezelfde grafiek. Beide grafieken delen daarbij de diepte-as en de horizontale schaal per curve. De vergelijking verdwijnt automatisch wanneer het tweede document wordt gesloten.

## BRO BHR-documenten

`veldapps-imbro/Tabs<Document.bro.bhr>` is het documentfacet voor
`bro-bhr/1.1`- en `bro-bhr/2.0`-inname- en uitgifteberichten. De Weergave-tab
toont een dieptegeschaald bodemprofiel met componentverhoudingen,
strooisel- en gesteentelagen, boor- en onderzoeksintervallen,
grondwaterstanden, bewortelbare diepte en registratiemetadata. Klikken op een
profielobject opent het bijbehorende geparseerde XML-object.

## BRO GMN-documenten

`veldapps-imbro/Tabs<Document.bro.gmn>` is het documentfacet voor
`bro-gmn/1.0`-inname- en uitgifteberichten. De Weergave-tab toont de
netwerkidentiteit en één regel per buisreferentie, zodat ook netten met
honderden `measuringPoint`-elementen overzichtelijk blijven. Meetpunten zijn
doorklikbaar naar het geparseerde XML-object; geldige GMN- en GMW-BRO-ID's
linken naar Broloket. De Data-tab bevat daarnaast het originele GMN-document.

## BRO GLD-StartRegistration

`veldapps-imbro/Tabs<Document.bro.gld.sr>` is het documentfacet voor GLD-XML met `GLD_StartRegistration` en type `bro-gld/sr/1.0`. Het erft de algemene BRO-documentbasis. Data toont de startregistratie met object-ID van de bronhouder, GMW-monitoringbuis, buisnummer, nul of meer GMN-monitoringnetten, aanlevergegevens en het originele brondocument. Weergave vat deze velden samen. Observaties en grondwaterstanden horen bij de algemene GLD-meetreeksweergave en worden voor een StartRegistration niet geprojecteerd. De specifieke facetroutering blijft ook bij herparse actief.

## Onderzochte intervallen in het BHR-GT-profiel

De BHR-GT-kolom **Onderzocht** heeft drie vaste subkolommen voor **BP** (basisparameter), **CG** (consistentiegrenzen) en **KV** (korrelgrootteverdeling). Alle balken gebruiken dezelfde blauwe kleur en volgen het diepte-interval. Voor een gecombineerde consistentie- en korrelanalyse loopt één balk over beide subkolommen, met één label **CG + KV**. Overige analyses blijven als gewone onderzochte intervallen beschikbaar. De labels krijgen per subkolom voldoende onderlinge afstand. Een verbindingslijn verwijst terug naar het interval wanneer een label verder opschuift.

## BRO-BHR-GT labanalyses

Het scanoverzicht gebruikt objectmetadata `$bhrgtOverview` met `format: "bro/bhrgt/labdata"` en `version: 1`. Het optionele veld `sources` bevat bestandsnamen, weergavelabels en resource-URI's. De optionele boolean `normalizeBoreholeCodes` bewaart de gekozen MB/HB-matchoptie van het scenario; afwezig betekent uit. Deze metadata is geen datatabel. Het optionele veld `export` bevat de opgeslagen selectie, analyse- en proefinvoer, exportblokkades en waar beschikbaar de voorbereide payload volgens het bestaande `veldoffice-bhrgt-labanalyses`-contract. De bronkeuze vergelijkt de opgeslagen exportsectie met de gemarkeerde monsterrijen. De zes bestaande datatabellen blijven op het eerste objectniveau staan. Het JSON-subfacet projecteert de zichtbare tabs in de volgorde **Documenten, Monsters, Bepalingen, Meldingen, Conflicten, Bronverschillen, Nog koppelen** en toont de formaatmetadata alleen in de JSON-bron. De opgeslagen sleutel `BRO-dekking` blijft behouden en heet in de weergave **Bepalingen**. **Meldingen** wordt telkens opnieuw uit de monsterrijen afgeleid en bundelt alle niet-groene bepalingsstatussen, ook `Geen bron` en uitsluitingen, met de exacte beschikbare reden, bronbestanden, monster, interval en exportselectie. Open intervalmeldingen krijgen een eigen regel. Groene bepalingen verschijnen hier niet en lege BRO-templaterijen worden vooraf verwijderd. Oranje meldingen staan eerst, daarna adaptermeldingen en overige statussen; `Geen bron` staat onderaan. De projectie wijzigt de bron en selectie niet. Een klik op een bepalingsnaam in Bepalingen opent de volledige bijbehorende collectie in de bestaande AlphaView-Hover, inclusief complete bepalingen en hun bronwaarden. Regels met Geen bron horen niet bij die collectie. De huidige monsterrijprojectie blijft de scope; nul, één of meerdere resultaten blijven steeds een array/list. Meldingen behoudt zijn eigen niet-groene selectie. De dekkingsteller kan ook ontbrekende intervalgegevens meenemen, zodat zijn aantal niet noodzakelijk overeenkomt met alleen de gekleurde bepalingscellen. Beschikbare documenten krijgen een bronlink zodra hun identiteit eenduidig in de lokale documentboom kan worden gekoppeld.

## BRO-validatieresultaten

`veldapps-imbro/BroValidationResult` herkent JSON-responses van de
BRO-validatieservice aan de `validatie-*.json`-naam en de combinatie van
`status` en `errors`. De classifier normaliseert het resultaat naar
`bro/validatieresultaat/1.0` en activeert het package-owned
`veldapps-imbro/Tabs<Document.bro>`-facet. De generieke JSON-component kent
hierdoor geen BRO-payloadvorm of naamconventie meer.

In **Data → errors** gebruiken de scalaire foutmeldingen het gedeelde blocks-prototype `Column.message`: rijen van 69 px, standaardbreedte 720 px en 12px tekst. Het tekstvenster toont drie regels; langere meldingen scrollen verticaal binnen de cel met behoud van de volledige oorspronkelijke tekst. Deze opmaak geldt ook na doorklikken naar een nieuwe Alphaview-lijst; gewone metadatakolommen worden niet aangepast.

## BRO GLD full CSV

`GldFullCsv` herkent en parseert `GLD…_full.csv`. Ook zonder passende
bestandsnaam wordt het formaat herkend aan de eerste CSV-regel met de
BRO-ID-, bronhouder-, kwaliteitsregime- en meetdatumsvelden. De
registratie-BRO-ID (GLD-ID), put-BRO-ID en buisnummer blijven afzonderlijk
beschikbaar. Grafiekpunten worden oplopend op meettijd gepresenteerd.

`veldoffice/UitleesrondeGldFull` verwerkt één of meer van deze bestanden in
een folder of zip via de gedeelde uitleesronde-UI. De koppeling loopt primair
via de GLD-ID naar `MeetpuntFilter.broId` en vervolgens naar de dekkende
`LoggerPlaatsing`. Put-BRO-ID en buisnummer worden alleen als contextcontrole
getoond. Het formaat levert geen ondubbelzinnige controlemetingen, dus de
controller maakt die niet aan.

This package contains resources which can assist applications of the various registration objects defined by  [BRO (Basisregistratie Ondergrond)](https://basisregistratieondergrond.nl). 

* dependency with veldapps-xml
* implements `js.nameOf`


**NB:** Note that a predecessor project [has been around for some time](https://www.npmjs.com/package/veldapps-codes-broservices) already

## Usage

* `window.require.config({paths:{ "bro": "../lib/node_modules/veldapps-imbro/src"}})`
* `req("bro/codes!Quality")`


## HOWTO Update to lastest version

### `2024/09/29` SAD not present

### Exportselectie bij een heropend labanalyse-overzicht

In Monsters werkt Acties op de exportvlag Geselecteerd: Selecteren en Deselecteren gebruiken de blauw gemarkeerde rijen; Alles selecteren en Alles deselecteren gebruiken de beschikbare intervalkandidaten. De document-source-API houdt de JSON-bron, Data-projectie en download gelijk. `$bhrgtOverview.export.selectionCandidates` bewaart beschikbare intervalgegevens, ook na deselectie. `selectionSourceLabanalyses` bewaart eventuele voorbereide proeven voor herselectie; `labanalyses` bevat uitsluitend de huidige gekozen set. Deze machinevelden blijven buiten de zes tabellen. Oudere bestanden zonder kandidaten kunnen hun oorspronkelijke geselecteerde intervallen opnieuw kiezen; onbekende intervalgrenzen worden nooit uit de zichtbare tekst gereconstrueerd. Een rij zonder opgeslagen exportinterval vraagt de levende scan. De gewone inhoudelijke servervalidatie blijft gelden.

Bij een selectiewijziging worden de oude opgeslagen velden `dump` en `selectionSourceDump` en de eerdere formaatcode `veldoffice-bhrgt-labdump` op de bewerkingskopie genormaliseerd naar `labanalyses`, `selectionSourceLabanalyses` en `veldoffice-bhrgt-labanalyses`. Bestaande canonieke velden gaan voor. De oorspronkelijke documentinhoud blijft intact; de gewijzigde bron bewaart uitsluitend de nieuwe namen.
