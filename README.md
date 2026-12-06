# innst — vefstofa

Vefur innst: vandaðar vefsíður fyrir íslensk fyrirtæki.

Þetta eru drög. Vefurinn er ein kyrrstæð HTML-síða án byggingarskrefs, svo hægt er að hýsa hann beint á Netlify, GitHub Pages eða Cloudflare Pages.

## Skrár

- `CLAUDE.md` — samhengi og vinnureglur fyrir Claude Code
- `index.html` — forsíðan
- `personuvernd.html` — persónuverndarstefna
- `skilmalar.html` — skilmálar fyrir áskrift, staðgreidda vefi, hýsingu og umsjón
- `takk.html` — síðan sem birtist eftir að fyrirspurn er send
- `assets/sidur.css` — sameiginlegt útlit fyrir undirsíðurnar
- `assets/letur/` — letrið (Manrope og Inter), hýst á vefnum sjálfum, aðeins latneskir og íslenskir stafir
- `og-image.png` — myndin sem birtist þegar vefnum er deilt á Facebook, LinkedIn o.fl.
- `robots.txt`, `sitemap.xml` — fyrir leitarvélar
- `_redirects` — stuttir hlekkir fyrir samfélagsmiðla: innst.is/ig og innst.is/fb senda á forsíðuna með UTM-merki
- `netlify/functions/vefgreining.mjs` — bakendi vefgreiningarinnar (slóðin `/api/vefgreining`)
- `_headers` — skyndiminni: letur í ár (nýtt skráarnafn ef letri er breytt), CSS í dag, myndir í viku
- `favicon.svg`, `favicon-32.png`, `apple-touch-icon.png` — tákn fyrir vafra og síma
- `assets/verkefni/` — skjámyndir af verkefnum
- `assets/merki/` — merki innst í öllum útgáfum (SVG og PNG)

## Hafðu-samband formið

Formið notar [Netlify Forms](https://docs.netlify.com/forms/setup/). Það virkar þegar vefurinn er hýstur á Netlify:

1. Tengja gagnageymsluna við Netlify (Add new site → Import from Git).
2. Í Netlify: Forms → kveikja á „Form detection“ og birta vefinn aftur.
3. Forms → Submission notifications: senda tilkynningar á hallo@innst.is og staðfesta úr tölvupóstinum sem Netlify sendir.
4. Senda prófunarfyrirspurn og athuga að hún berist.

Netfangsreiturinn heitir `email` (ekki `netfang`) svo Netlify setji netfang viðskiptavinarins sem Reply-To. Þá er hægt að svara beint úr tilkynningunni.

Ruslpóstsvörn: falinn reitur (`vefur-ruslpostur`) sem fólk sér ekki en vélmenni fylla út.

Uppruni: falinn reitur (`uppruni`) fyllist úr UTM-merkjum slóðarinnar, t.d. `facebook / prof1 / askrift`, eða úr vefnum sem vísaði á okkur. Án UTM-merkja og tilvísunar stendur `beint`. Notað til að bera saman auglýsingar í A/B-prófunum.

## Vefgreining

Kaflinn `#vefgreining` á forsíðunni er frí vefgreining. Gestur slær inn vefslóð og netfang og fær einkunn af 100 strax á skjáinn.

1. Vafrinn sendir vefslóðina á `/api/vefgreining` (Netlify Function í `netlify/functions/vefgreining.mjs`). Fallið sækir forsíðuna og athugar m.a. https, titil, lýsingu, h1, viewport, tungumál, deilimynd, sitemap, robots, myndir án alt-texta og samskiptaleiðir. Það hleypir ekki á innri vélar (einka-IP, localhost) og fylgir mest 5 tilvísunum.
2. Vafrinn keyrir svo Google PageSpeed Insights (sími) beint, því það tekur 20–30 sek., lengur en fallið má keyra.
3. Einkunnin er vegið meðaltal: hraði 30%, sýnileiki á Google 30%, sími og aðgengi 20%, öryggi og traust 20%. Ef PageSpeed svarar ekki er reiknað út frá eigin prófunum.
4. Vefslóð, netfang, einkunn, helstu atriði, uppruni og hvort gesturinn hakaði við tilboð eru send sem Netlify-formið `vefgreining`. Ef sjálfvirka greiningin bregst (en slóðin er gild) berst formið samt, svo hægt sé að greina handvirkt.
5. Hnappurinn „Hafa samband og fá tilboð“ fyllir netfang og skilaboð í hafðu-samband formið og færir gestinn þangað.

**Uppsetning á Netlify:**
- Bæta við umhverfisbreytunni `PAGESPEED_API_KEY` (Google Cloud → APIs → PageSpeed Insights API → API key, takmarkaður við HTTP referrer `innst.is/*` og `*.innst.is/*`). Án lykils virkar PageSpeed oft, en Google takmarkar fjölda fyrirspurna án lykils.
- Forms → Submission notifications: tilkynningar fyrir formið `vefgreining` á hallo@innst.is (ef þær eru stilltar á eitt form en ekki öll).
- Markaðssamþykki: reiturinn `tilbod` er valfrjáls og ekki forhakaður. Aðeins má senda tilboð þeim sem hökuðu við.

## Tímabundið falið

Fjórir hlutar eru í kóðanum en faldir með `hidden` þar til þeir eru tilbúnir:

- **Verkin** (`<section id="verkefni" hidden>`) og hlekkurinn „Verkin“ í valmyndinni
- **Vefverslun**, verðkortið með merkinu „Netverslun“
- **Smáforrit**, verðkortið með merkinu „Væntanlegt“
- **Hverjir eru á bak við innst**, teymishlutinn neðst í Kjarnanum

### Áskrift, hýsing og umsjón (falið þar til greiðslusíða er komin)

Allt sem fjallar um mánaðargreiðslur er falið með `hidden`, svo vefurinn sýnir bara staðgreiðslu:

- `index.html`: flipinn „Áskrift“ (`.g-tabs`) og `.g-pane-askrift`, línurnar „+ 3.990 kr. á mánuði fyrir hýsingu“, „Hýsing, umsjón og vinnustundir eftir þörfum“ í Sérlausn, Umsjón/Vöxtur (`<!-- CARE PLANS -->`), „eða 12.990 kr. á mánuði í áskrift“ efst, spurningin „Hvernig virkar áskriftin?“ og valmöguleikarnir Umsjón/Vöxtur í forminu
- Í „01 — Verð“ og í algengum spurningum er ný málsgrein sýnileg og gamla málsgreinin falin beint fyrir neðan (`<p hidden>`). Til að birta aftur: eyða nýju málsgreininni og fjarlægja `hidden` af þeirri gömlu
- `skilmalar.html`: kaflarnir „Áskrift“ og „Umsjón og Vöxtur“ (`<div hidden>`) og þrjú atriði merkt `<li hidden>`
- Schema: áskriftar- og umsjónartilboðin voru tekin út úr `makesOffer` og `priceRange`. Þau eru í git-sögunni frá því fyrir þessa breytingu

Til að birta hluta aftur: fjarlægja `hidden` af honum. Þegar Verkin koma aftur þarf líka að:

- setja „Vefverslun“ og „Smáforrit“ aftur í fellilistann í forminu þegar þau koma aftur
- bæta vefversluninni aftur við schema (`makesOffer`) og `priceRange`

## Eftir að klára

- Kennitala og heimilisfang eru falin með `<span hidden>` í fætinum á `index.html`, í `personuvernd.html` og `skilmalar.html`. Þegar fyrirtækið er skráð: fylla inn og fjarlægja `hidden`. Ef fyrirtækið skráir sig á VSK-skrá má bæta VSK-númerinu við á sömu staði.

- Láta lögfræðing eða endurskoðanda lesa yfir `skilmalar.html` áður en fyrsti samningur er gerður
- Setja inn myndir af Axel og Ólafi
- Staðfesta lénið: allar slóðir í `index.html`, `sitemap.xml` og `robots.txt` gera ráð fyrir `https://innst.is/`
