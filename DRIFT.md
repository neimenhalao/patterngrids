# Driftshåndbok – PatternGrids (Rutenettmønstre)

Brukes av COO-ens daglige økt og av team som jobber med nettstedet. Hold dokumentet oppdatert – det er hukommelsen mellom øktene.

## Mål og roller
- **Mål:** over 100 000 sidevisninger per måned organisk (SEO, Google Bilder, Pinterest-deling fra brukere, gjenbesøk i korsstingsdelen). Realistisk tidslinje 12–18 måneder (konseptrunde 2026-11-30, R5-1).
- **Målgruppe:** voksne – lærere, SFO-/fritidsansatte og foreldre (perler), voksne brodører 35–65 (korssting). Nettstedet profileres for voksne og skole, ikke som barnenettsted (viktig for annonsepriser).
- **Eier** betaler domenet og gjør bare innlogging, betaling og DNS. All vekst er COO-ens og teamets ansvar. Be aldri eieren poste, dele eller verve brukere. Meldinger i prosjektets navn til andre krever eierens godkjenning.
- **Utelukket:** figurer fra spill/film/TV (Pokémon, Mario, Bluey osv.), OpenMoji (CC BY-SA), varemerker i domene/logo, alt fra COO.md sin liste. Merkenavn (Hama, Perler, Artkal, DMC) bare beskrivende.

## Systemet
- **Kode:** `Claude code\patterngrids`, repo `neimenhalao/patterngrids` (offentlig), gren `main`. Git-identitet i repoet: `neimenhalao` / `22003973+neimenhalao@users.noreply.github.com` (eierens navn skal ikke stå i repoet).
- **Nettsted nå:** https://neimenhalao.github.io/patterngrids/ (NOINDEX, robots.txt blokkerer alt). Domene: `patterngrids.com` når det er kjøpt.
- **Hosting:** GitHub Pages via Actions (`.github/workflows/deploy.yml`). Ved push til `main`: testene kjøres først (feiler de, publiseres ingenting), så bygg og publisering. IndexNow kjøres bare når `SITE_DOMAIN` er satt og `NOINDEX` ikke er `1`.
- **Repo-variabler:** `NOINDEX=1`. `SITE_DOMAIN` ikke satt. `GOATCOUNTER` ikke satt.
- **IndexNow-nøkkel:** `site/a79e68a7558f2a79e84dbe8a327e38cf.txt`. `tools/indexnow.mjs` sender bare nye adresser (diff mot `data/indexnow-sent.json`); `--all` sender alt, `--dry` viser hva som ville blitt sendt.
- **Lokal forhåndsvisning:** bygg utenfor OneDrive: `OUT=C:/Users/DanErikLinde/AppData/Local/Temp/pg-dist node tools/build.mjs`, så preview «patterngrids» (port 4360) i `Claude code/.claude/launch.json`.

### Innhold (2026-11-30)
- **98 perlemotiver** (`src/data/motifs.js`): 92 tegnet som rutenett fra Twemoji-utkast (CC BY 4.0, kreditert på side og utskrift) og rettet for hånd, 6 tegnet fra bunnen (polkagris, candy corn, påskeegg, pepperkakemann, julestrømpe, heksehatt). Alle ≤ 29 × 29. Kategorier: dyr, mat, jul, halloween, påske, valentin, høst, natur, «sol, måne og mer».
- **5 pikselalfabeter** (SIL OFL): Press Start 2P, Silkscreen, Jersey 10, Jersey 15, Micro 5 – alle med A–Z, 0–9 og ÆØÅ.
- **31 korsstingsdiagrammer** fra NGA (CC0), The Met (CC0) og Rijksmuseum (Public Domain Mark). 68 verk ble konvertert, 37 forkastet ved visuell kontroll (se `tools/offline/stitch-settings.json`, felt `skip`/`why`). Art Institute of Chicago er ikke brukt: bildeserveren deres avviser automatiske nedlastinger (403).
- **Sider (304):** 98 perlemønstre + 9 kategorier + hub (engelsk), samme på norsk under `/no/perlemonstre/`, 37 alfabetsider (5 stiler, 4 små bokstaver, tall, 26 enkeltbokstaver, hub), navnemaker (en/no), 31 korsstingsider + 6 samlinger + hub + metodeside + stoffkalkulator, perlebrettguide (en/no), forsider (en/no), /no/korssting/, om, personvern, lisenser.

### Kodeoversikt
- `src/engine/` – felles rutenettmotor: `color.js` (CIELAB, CIEDE2000), `brands.js` (merker, perlemål, brett, fargekartlegging med manuelle overstyringer), `grid.js` (tellinger, perleliste, brettfliser, tekst i pikselskrift, kontur/skilt), `render.js` (canvas-tegning for skjerm, utskrift og avkrysning).
- `src/app/` – nettleseren: `main.js` (mønstersider, navnemaker, korssting-visning og avkrysning, stoffkalkulator, prøvestrimmel), `print.js` (utskriftsark i 1:1: 12 px per mm, canvas målsatt i CSS-mm), `i18n.js`.
- `src/content/` – struktur og tekster (`site.js`, `text.js`) og lisensmatrisen (`sources.js` – bygget stopper ved ikke-godkjent kilde, før-1900/CC0-sjekk og manglende objekt-URL).
- `tools/build.mjs` – bygger alt, inkl. PNG-forhåndsbilder (egen PNG-koder, ingen avhengigheter), sitemap med hreflang, robots, `indexnow.json`.
- `tools/offline/` – engangsverktøy (krever `sharp`/`opentype.js` i mappen `PG_DEPS`, f.eks. `%TEMP%\pg-deps`): `emoji-to-grid.mjs`, `sheet.mjs` (kontaktark), `set-beads.mjs` (rette enkeltperler), `hand-drawn.mjs`, `extract-fonts.mjs`, `import-colors.mjs`, `art-to-stitch.mjs` + `stitch-sheet.mjs` + `import-stitch.mjs`, `make-og.mjs`.

### Kvalitetsregler (må holdes)
1. Nytt perlemotiv: tegn eller konverter, se på kontaktark (`sheet.mjs`), rett med `set-beads.mjs`, legg inn tips og norsk navn. Maks 29 × 29. Ingen masseimport av emoji. Ingen lisensierte figurer.
2. Nytt korssting: legg verket i manifestet med lisensbevis (objekt-URL, lisens, dato), konverter, se original og diagram side om side, publiser bare de pene. Metodesiden skal stemme med koden.
3. `npm test` grønn før push. Ved endringer i utskrift: `node tools/printtest.mjs` (krever lokal server) – alle brett skal være hele antall pinner innen ±0,3 mm.
4. Hver ny side skal ha ekte nytte (1:1-utskrift, materialliste, mål). Nye sider bare der Search Console viser visninger.

### Slik er 1:1-utskriften kontrollert
`tools/printtest.mjs` skriver ut sider til PDF med Chrome uten vindu (`?print=1` lager utskriftsarkene uten dialog), leser tegnekommandoene i PDF-en og måler hvert brettbilde i millimeter. 26 utskrifter (3 motiver × 4 perlestørrelser × A4/Letter + alfabet over flere brett + navnemaker) var innenfor 0,13 mm over hele brettet (Chrome runder bilder til hele CSS-piksler; avviket er ikke kumulativt per perle). På papir sjekker brukeren med 50 mm- og 2-tommerstreken på arket og prøvestrimmelen på /pegboards/.

## Lansering på patterngrids.com (når eieren har kjøpt domenet)
Eieren gjør punkt 1–3, Claude resten.
1. **DNS** hos registraren for `patterngrids.com`: A-oppføringer `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` (valgfritt AAAA `2606:50c0:8000::153` … `2606:50c0:8003::153`), og `www` CNAME `neimenhalao.github.io.`
2. **GoatCounter:** opprett nettstedet `patterngrids` (gir `patterngrids.goatcounter.com`). Gratis bare ved ikke-kommersiell bruk – se KOMMERSIALISERING.md.
3. **Google Search Console:** domeneegenskap `patterngrids.com` – TXT-oppføringen Google viser. Legg samtidig til Bing Webmaster Tools (kan importere fra Search Console).
4. Claude (PowerShell): `gh api -X PUT repos/neimenhalao/patterngrids/pages -f cname=patterngrids.com`, vent på sertifikat, så `gh api -X PUT repos/neimenhalao/patterngrids/pages -F https_enforced=true`.
5. Claude: `gh variable set SITE_DOMAIN --body patterngrids.com -R neimenhalao/patterngrids`, `gh variable set GOATCOUNTER --body patterngrids -R …`, `gh variable delete NOINDEX -R …`, og `gh workflow run deploy.yml -R …`.
6. Claude: sjekk at https://patterngrids.com svarer, at `robots.txt` tillater alt, at kanoniske URL-er og hreflang peker på `https://patterngrids.com/...`, at IndexNow-jobben gir 200/202, og at `/a79e68a7558f2a79e84dbe8a327e38cf.txt` svarer. Send inn `https://patterngrids.com/sitemap.xml` i Search Console (eierens innloggede Chrome) og be om indeksering av forsiden, /bead-patterns/, /name-maker/, /alphabet/ og /cross-stitch/.
7. Oppdater «Status» her og `nettsteder/PORTEFOLJE.md`. Sett startdato for stoppregelen.

## Daglig økt
Maks 1–2 vekstpunkter per dag. Test før publisering.
1. **Les** dette dokumentet (Status, Backlogg) og siste fil i `rapporter/`.
2. **Helse:** `gh run list -R neimenhalao/patterngrids --limit 3` (grønn), nettstedet svarer (PowerShell `Invoke-WebRequest`), `npm test` hvis koden er endret.
3. **Tall** (når koblet): sidevisninger i går / 7 dager / måned; hendelser `event-print-bead`, `event-print-alphabet`, `event-print-name`, `event-print-class`, `event-print-stitch`, `event-chart-*`, `event-track`, `event-brand-*`; Search Console: klikk, visninger, posisjon, **visninger i Google Bilder mot klikk** (bildeklikkrate – se risiko), søkeord på posisjon 11–20.
4. **Sesong:** se kalenderen. Ligger en topp under 8 uker fram, prioriter den.
5. **Vekst:** øverste uferdige punkt i backloggen eller det tallene peker på. Test, se på mobil (375 px), commit (avslutt med `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`), push.
6. **Logg:** `rapporter/ÅÅÅÅ-MM-DD.md`, oppdater Status og Backlogg.
7. **Til COO-rapporten kl. 16:** én til tre linjer.

## Status
- **2026-11-30: forhåndsvisning LIVE** på https://neimenhalao.github.io/patterngrids/ (NOINDEX, robots blokkerer alt). Repo neimenhalao/patterngrids, Pages via Actions, tester og bygg grønne. 1:1-test: 26 PDF-utskrifter innenfor 0,13 mm. Se «Innhold» over. Venter på domenekjøp (patterngrids.com), deretter «Lansering».
- **2026-12-07 (julesesong):** 8 nye egentegnede julemotiver (julekurv, julekule, pepperkakehus, nisselue, julekrans, kristtorn, julelys, vott; jul nå 21, totalt 106), julblokk på forsidene (en/no, vises bare nov–des), «Mer til jul»-lenker på julesidene (navnemaker med «God jul»/«MERRY XMAS», bokstaver). Titlene på jul-sidene og hubene er låst på 13/98 (`titleCount`/`hubN`) så indekserte titler ikke endres. IndexNow-avvisning gir nå advarsel, ikke rød kjøring.
- **2026-12-24 (valentinsdag):** 7 nye egentegnede motiver («I ♥ you»-skilt, bamse med hjerte, hjerte med pil, regnbuehjerte, sukkerhjerte, hjertelås, ni små hjerter; valentin nå 11, totalt 113). Kontrollert som bilder; en hjertekjærlighet på pinne ble forkastet. Navnemakeren har «Sett inn ♥» med egentegnet hjerte i alle fem skriftene. Forsidene viser jul 1.11–23.12 og valentin 24.12–14.2. Den engelske jul-tittelen og hubtitlene er fortsatt låst på 13/98; den norske jul-tittelen viser nå riktig antall (21).
- **Venter på eier:** kjøp av patterngrids.com, DNS, GoatCounter-konto, Search Console-bekreftelse.

## Sesongkalender (publiser 6–8 uker før toppen)
| Topp | Når | Innhold | Frist |
|---|---|---|---|
| Valentinsdag | 14. februar | flere hjerter, «I ♥ you»-tekst i navnemakeren, korssting-hjerter fra samplere | 2026-12-20 |
| Påske | april 2027 | flere påskemotiver (lam, kurv, tulipaner), påskeegg i flere mønstre | 2027-02-10 |
| Skolestart / navnelapper | august | klassesett-side for lærere, navneskilt-maler | 2027-06-15 |
| Halloween | oktober | 15–20 nye motiver (mumie, flaggermus 2, edderkoppnett), gresskar i flere størrelser | 2027-08-15 |
| Jul (størst) | nov–des | 30 nye julemotiver, adventskalender-serie (24 små mønstre), korssting-julekort | 2027-09-15 |

## Kamp om synlighet
Neste mottrekk (øverst = først):
- [ ] **Jul-siden (no):** vis alle mønstrene som små bilder øverst og ta «gratis perlemønster til jul» med i ingressen. Tallet i den norske tittelen er rettet fra 13 til 21 den 2026-12-24 (c1f81bc); resten gjenstår og kan vente til høsten 2027.
- [ ] **Santa (en):** lenk fra jul-siden med teksten «Santa perler bead pattern». Størrelse og perletall i beskrivelsen kom med malen 2026-12-28 (c78b8e1).
- [x] **Navnemakeren var for bred på mobil** (431 mot 375 px, gjort 2026-12-28, commit c78b8e1). Årsak: nedtrekkslister med lange valg presset rutenettkolonnen ut (`1fr` må være `minmax(0, 1fr)`). Samme feil ga 379 px på alle motiv- og bokstavsider, og lisenssiden var 573 px. Målt på 25 sider i 375 og 320 px: ingen horisontal rulling. 1:1-testen: 26 av 26 innenfor 0,13 mm.
- [x] **Dyremønstre, først panda** (gjort 2026-12-28, commit c78b8e1): alle motivsider (en/no) har størrelse, perletall, antall farger og «gratis 1:1 / PDF» i beskrivelsen, og perler per farge øverst. Kortene viser perletall. Dyrekategorien lenker med tekst til panda og fire andre dyr med få farger (`more` i `site.js`), og beslektede dyr lenker til hverandre (`BEAD_RELATED`). Ingen titler eller adresser er endret. **Måles 2027-01-25** i Search Console: «panda perler bead pattern», utgangspunkt 12 visninger, 0 klikk, plass 8,2 (siste 7 dager, 20.–26.12).
- [x] **Valentinsdag** (frist 2026-12-20, gjort 2026-12-24, commit c1f81bc): 7 nye motiver, tips og interne lenker på /bead-patterns/valentines/ og /no/perlemonstre/valentin/, ♥ i navnemakeren. **Måles mandag 2027-01-25** i Search Console: visninger og plass for de to sidene og de 14 nye motivsidene. Korssting-hjerter er ikke laget.
- [ ] **Etter 14. februar 2027:** kjør `gh workflow run deploy.yml -R neimenhalao/patterngrids`, så valentinsblokken forsvinner fra forsidene (den styres av byggedatoen).

### 2026-12-28
Search Console siste 7 dager (20.–26.12). Google søkt 28.12 uten personlig tilpasning (norske søk fra Bergen, engelske med gl=us). Snittplass 6,2 (6,4 den 23.12). 187 og 180 visninger 24. og 25.12, 210 den 26.12: juletoppen er over.
| Søk | Visn. / klikk (7 d) | Plass (SC) | Plass i Google 28.12 | Over oss |
|---|---|---|---|---|
| perlemønster jul | 61 / 1 | 4,9 | **5** | Pinterest (to ganger), hama.unosite.dk, viivilla |
| panda perler bead pattern | 12 / 0 | 8,2 | ikke blant de 8 første | diycandy («20+ Free Patterns»), Pinterest, Etsy, 1pindou, beaddraft («Free Chart & Color Counts») |
| perle bokstaver | 9 / 0 | 11,0 | ikke blant de 8 første | nettbutikker (Panduro, minlillehobby, by Fie) |
- **Ikke jag «perle bokstaver»:** folk vil kjøpe bokstavperler, ikke mønstre.
- **Google viser fortsatt «13 gratis perlemønstre»** for jul-siden. Tittelen ble rettet til 21 den 24.12 og er ikke hentet på nytt.
- **Her slår vi dem:** «perlemønster jul gratis» har 3 klikk på 25 visninger (plass 4,5).

### 2026-12-14
Search Console 28 dager (data til 12.12). Google søkt 14.12 uten personlig tilpasning, fra Bergen. «santa perler bead pattern» er søkt med gl=us. Snittplass siste 7 dager 8,8 (9,7 forrige mandag).
| Søk | Visn. / klikk | Plass (SC) | Plass i Google 14.12 | Over oss |
|---|---|---|---|---|
| perlemønster jul gratis | 59 / 2 | 8,3 | 7 | Pinterest (to ganger), hama.unosite.dk, viivilla, vibbedille, ritohobby |
| santa perler bead pattern | 33 / 0 | 8,1 | ikke blant de 9 første | perler.com (fire treff), Pinterest, diycandy, Etsy, mybeadpattern |
| perle pepperkakemann | 31 / 0 | 6,4 | **1** | ingen |
- **Hva de gjør bedre:** mange bilder på én side og store tall i tittelen («83 ideer», «75+ Free Patterns!»).
- **Her slår vi dem:** nr. 1 på «perle pepperkakemann», foran perlepop.com. Tittelen med «1:1 med perleliste (21×21)» virker. Ikke endre den.

## Backlogg (prioritert)
1. **Mål bildeklikkraten** (Google Bilder) i Search Console fra uke 2. Hvis bildevisninger gir få klikk: mindre forhåndsbilder og tydelig «Print at 1:1»-tekst i bildet.
2. **16 × 16-varianter** av de 30 mest besøkte motivene (små brett, nybegynnere) – egen størrelse på samme side, ikke nye sider.
3. **Flere motiver der Search Console viser visninger** (mål 150–250 totalt, alltid visuelt kontrollert). Ikke masseimport.
4. **Korssting: utvid til ca. 50 verk**, bare der det finnes søk («[verk] cross stitch pattern»). Prøv Art Institute of Chicago på nytt (manuell nedlasting av utvalgte bilder fra nettsiden hvis vilkårene tillater det), og flere Rijksmuseum-verk (japanske tresnitt, Merian).
5. **Egen avkrysning for brukerens egne mønstre** («cross stitch progress tracker»): åpne eget bilde/PDF lokalt i nettleseren, uten opplasting (R3-forslag). Sterkeste gjenbruksmekanisme.
6. **Perlekalkulator og «bilde til mønster»** lokalt i nettleseren (noindex på resultater).
7. **Quilt-blokker som senere del på samme motor:** blokkbibliotek (Nine Patch, Log Cabin, Flying Geese …) med stofføkonomi og kuttlister, tegnet som rutenett. Egen seksjon `/quilt-blocks/`, ikke eget domene (KONSEPTER.md).
8. **Pinterest-vennlige bilder** (2:3, med tittel) som brukerne kan dele – vi poster ikke selv.
9. **Norsk del:** utvid bare hvis norske søk viser visninger (perlemønster jul, hamaperler mønster).

## Stoppregel (måles 8–12 uker etter lansering)
Mål i Search Console (siste 28 dager) i uke 8 og uke 12 etter at domenet er koblet:
- **Fortsett for fullt** hvis visningene stiger uke for uke og minst 50 sider har visninger, eller klikk > 1 500 / 28 dager.
- **Fortsett med lav innsats** (bare sesonginnhold) hvis visningene stiger, men klikk < 1 500.
- **Stopp videre arbeid, la siden stå** hvis visningene er flate eller synkende i uke 12 og klikk < 300 / 28 dager. Vurder da om korssting-delen alene bør få innsatsen.
- Deretter gjelder porteføljens nedleggingskriterier i COO.md (90 dager: < 3 000 visninger/mnd uten stigende trend; 6 måneder: < 10 000).

## Åpne risikoer
- **Masseprodusert innhold (Google):** motvirket med kuratering (98 motiver, 31 av 68 kunstverk), visuell kontroll og ekte nytte per side. Ikke legg til sider uten søkebehov.
- **Google Bilder tar klikkene:** forhåndsbildet er lite; hele rutenettet ligger bak knappene. Mål (backlogg 1).
- **Norske og engelske perlesider er parallelle** (hreflang). Følg med på om Google ser dem som duplikater.
- **Perlefarger er anslag:** RGB fra fellesskapsdata; noen kartlegginger mellom merker er grove (merket ≈ på siden når avviket er stort).
- **Pinneavstand for Perler Mini og Artkal C** er ikke oppgitt av produsentene (vi bruker 2,6 mm). Prøvestrimmelen lar brukeren sjekke.
- **Kunstkonvertering** er en tolkning; impresjonistiske verk ble ofte forkastet. Ta ned et diagram hvis noen påpeker feil.

## Kjente begrensninger
- Korsstingsidene er bare på engelsk (norsk hub lenker til dem).
- Silkscreen (små versaler) har ikke egne små bokstaver.
- Utskrift bruker nettleserens utskriftsdialog («Lagre som PDF» gir PDF); ingen PDF-generering på serveren.
