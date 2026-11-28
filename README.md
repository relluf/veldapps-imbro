# veldapps-imbro

## BRO-id als XML openen

Alt/Option+klik op een BRO-id-link in de BRO-Weergave haalt het geregistreerde XML-document op en opent en onthult het in de Documenten-sectie. De geselecteerde documentboomnode bij het klikken blijft de ouder voor het geopende document. De gedeelde route werkt voor HTML- en SVG-links; de aangeklikte ID bepaalt het object, ook bij een GMW-verwijzing in een GMN-netwerk. Voor BHR wordt het huidige facet gebruikt om BHR-GT en BHR-P van elkaar te onderscheiden. Een mislukte aanvraag opent geen leeg document en toont een foutmelding.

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
