# Sarintanin'ny Diosezy: lisitra hojerena (map data to check)

The map on /mombamomba/diosezy is built from `lisitra_mpanabe.xlsx` (Fivondronana, Faritra, Diosezy columns only).
Please check the points below and send corrections; the data lives in `src/assets/map/`.

## 1. Which districts belong to which diocese (draft)

Diocese borders do not follow district borders exactly. This is a first draft by district, from public knowledge of each diocese's territory. Please correct any district that is in the wrong diocese.

- **Ambanja**: Ambanja, Nosy-Be, Analalava, Antsohihy, Bealanana, Befandriana Nord
- **Ambatondrazaka**: Ambatondrazaka, Amparafaravola, Andilamena
- **Ambositra**: Ambositra, Fandriana, Manandriana, Ambatofinandrahana
- **Antananarivo**: 1er Arrondissement, 2e Arrondissement, 3e Arrondissement, 4e Arrondissement, 5e Arrondissement, 6e Arrondissement, Antananarivo Atsimondrano, Antananarivo Avaradrano, Ambohidratrimo, Anjozorobe, Manjakandriana, Andramasina, Ankazobe
- **Antsirabe**: Antsirabe I, Antsirabe II, Betafo, Faratsiho, Antanifotsy, Ambatolampy, Mandoto
- **Antsiranana**: Antsiranana I, Antsiranana II, Ambilobe, Vohemar, Sambava, Andapa, Antalaha
- **Farafangana**: Farafangana, Vangaindrano, Vondrozo, Midongy-Atsimo, Befotaka, Vohipeno
- **Fenoarivo Atsinanana**: Fenerive Est, Vavatenina, Soanierana Ivongo, Mananara-Avaratra, Maroantsetra, Sainte Marie
- **Fianarantsoa**: Fianarantsoa I, Lalangina, Vohibato, Isandra, Ambalavao, Ambohimahasoa, Ikalamavony
- **Ihosy**: Ihosy, Ivohibe, Iakora, Betroka
- **Mahajanga**: Mahajanga I, Mahajanga II, Marovoay, Ambato Boeni, Mitsinjo, Soalala, Maevatanana, Kandreho, Tsaratanana
- **Maintirano**: Maintirano, Besalampy, Antsalova, Morafenobe, Ambatomainty
- **Mananjary**: Mananjary, Ifanadiana, Nosy-Varika, Ikongo, Manakara Atsimo
- **Miarinarivo**: Miarinarivo, Arivonimamo, Soavinandriana
- **Moramanga**: Moramanga, Anosibe-An'ala
- **Morombe**: Morombe, Manja, Beroroha
- **Morondava**: Morondava, Mahabo, Belo Sur Tsiribihina, Miandrivazo
- **Port-Bergé**: Port-Berge (Boriziny-Vaovao), Mandritsara, Mampikony
- **Taolagnaro**: Taolagnaro, Amboasary-Atsimo, Ambovombe-Androy, Tsihombe, Beloha, Bekily
- **Toamasina**: Toamasina I, Toamasina II, Brickaville, Vatomandry, Mahanoro, Marolambo, Antanambao Manampontsy
- **Toliara**: Toliary-I, Toliary-II, Sakaraha, Betioky Atsimo, Ampanihy Ouest, Benenitra, Ankazoabo
- **Tsiroanomandidy**: Tsiroanomandidy, Fenoarivobe

Known mismatch: **Imerintsiatosika** is listed under Antananarivo (Vikaria Andrefana / Manodidina Andrefana) but lies in Arivonimamo district, which the draft gives to Miarinarivo. The pin stays with Antananarivo.

## 2. Updates from the list of 16 December 2026

The 15 dioceses in that list (Ambanja, Ambositra, Antananarivo, Antsirabe, Antsiranana, Fenoarivo Atsinanana, Fianarantsoa, Mahajanga, Mananjary, Miarinarivo, Moramanga, Morondava, Port-Bergé, Taolagnaro, Toliara) were replaced with it, names kept as written. Entries marked "(fivondronana)" are shown as "Fivondronana mahaleo tena" (independent fivondronana). Antananarivo is no longer grouped by vikaria, as the list has no vikaria.

Changes made:

- Names written in capitals are shown in normal case (e.g. MANDRITSARA → Mandritsara), and "_" as a space.
- The same fivondronana written twice in one faritra is shown once.
- Antananarivo: faritra "Fifa Itaosy" is a team or code with no fivondronana, so it is not shown.
- Antananarivo: faritra "Filoha Vikaria" is a team or code with no fivondronana, so it is not shown.
- Antananarivo / Mahamasina: "Ashley Kutcher - Love You From A Distance" is not a fivondronana name, so it is not shown.
- Antsiranana: faritra "Diego01" is a team or code with no fivondronana, so it is not shown.
- Antsiranana: faritra "Secteur Nord" is a team or code with no fivondronana, so it is not shown.

Please check:

- Antsiranana has several faritra for the same town: Antsiranana, Diego, Diego I and Diego-Suarez. They share one pin. If they are one faritra, merge them in your list.
- Ambositra lists faritra "Isotry" and "Mahamasina" (with Ilanivato and Anosibe), which are Antananarivo names.
- Ambanja has "NE" (pinned at Maherivaratra) and "Diana" (a region, no pin).

## 3. Faritra listed without a pin

- Ambanja: Diana
- Ambositra: Isotry
- Ambositra: Mahamasina
- Antananarivo: Avaratra
- Fianarantsoa: Atsimo
- Fianarantsoa: Avaratra
- Miarinarivo: Ankazofotsy
- Miarinarivo: Antsahatanteraka
- Taolagnaro: Anosy

(areas or sectors such as Atsimo, Avaratra, Anosy, Diana; names I could not place with certainty near the diocese; or names listed under an unexpected diocese)

Approximate pins: Itaosy Atsimo and Itaosy Avaratra are just south and north of Itaosy. Antalaha was placed by hand on the town.

## 4. Dioceses with nothing in the list yet

- Ambatondrazaka
- Farafangana
- Ihosy
- Maintirano
- Morombe
- Toamasina
- Tsiroanomandidy

## Sources

- Fanilo list: lisitra_mpanabe.xlsx (place names only).
- District borders: geoBoundaries, Madagascar ADM2 (BNGRC, OCHA ROSA), CC BY 3.0 IGO — credited on the map.
- Pin positions: OpenStreetMap (Nominatim search).
