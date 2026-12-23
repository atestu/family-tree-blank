# File formats

The people below are invented. Dates are `YYYY-MM-DD`, `YYYY-MM`, `YYYY`, or one of those after `about `, `before ` or `after ` (`after 1840` means last seen alive in 1840). A ten-year table takes `1903-1912`. Never write a month in words, and convert Republican dates.

Places: the town alone, `Quimper`. Unknown: leave it empty. Roughly known: `near Quimper`. Only the country known: `en Italie`. If two places share a name, write the second as `Westport (Minnesota)` and add `"Westport (Minnesota)": "Westport, Minnesota"` to `placeAliases`. Marriages: `1888-10-16, Quimper`, with `; ` between two.

Ids: plain letters, digits, dots and hyphens.

## settings.json

| Field | Meaning |
|---|---|
| `family` | Family name shown in the title and the file name |
| `region` | Ends the summary's title, for example `en Bretagne` |
| `area` | Follows "12 ancêtres sur 5 générations", for example `dans des villages situés autour de Quimper` |
| `title` | Optional: replaces "Arbre de la famille …" as the page title and file name, for example in another language |
| `language` | `fr`, or another code once the app has been translated |
| `departments` | Department codes for the map, for example `["29", "22"]`. If two share a village name, the first one listed wins |
| `centre` | Main town, with `lat` and `lon`. Distances to far graves are counted from it. Set it before drawing the map |
| `towns` | Three or four towns to name on the graves map |
| `merged` | Old village → today's commune, for example `{"Ergué-Armel": "Quimper"}` |
| `events` | Bands on the timeline: `[from, to, sentence]`. Add local events. The four given are about France and in French: replace them for a family from elsewhere or an app in another language |

## core.json: what the family told, and what the app shows around the records

```json
{
  "root": "martin-paul-1990",
  "lines": [{ "key": "martin", "name": "Martin", "root": "martin-louis-1932", "color": "#3f6fc0" }],
  "people": [
    { "id": "martin-paul-1990", "given": "Paul", "surname": "Martin", "sex": "M", "living": true, "birthDate": "1990", "birthPlace": "Quimper",
      "fatherId": "martin-jean-1961", "motherId": "riou-anne-1963", "parentStatus": "family" },
    { "id": "martin-jean-1961", "given": "Jean", "surname": "Martin", "sex": "M", "living": true, "spouseIds": ["riou-anne-1963"], "fatherId": "martin-louis-1932", "parentStatus": "family" },
    { "id": "riou-anne-1963", "given": "Anne", "surname": "Riou", "sex": "F", "living": true, "spouseIds": ["martin-jean-1961"] },
    { "id": "martin-louis-1932", "given": "Louis", "surname": "Martin", "sex": "M", "birthDate": "1932", "deathDate": "2004", "burial": "Cimetière Saint-Marc, Quimper" }
  ],
  "placeAliases": { "Old spelling": "Usual spelling" },
  "evidence": [{ "id": "home:notebook", "docType": "family", "date": "1985", "commune": "Quimper", "registerTitle": "Family notebook, page 1", "proves": "…", "transcriptionFr": "…",
      "photo": "photos/notebook-1.jpg", "photoAlt": "…", "photoCredit": "", "people": ["martin-louis-1932"] },
    { "id": "home:grave-louis", "docType": "grave", "date": "2004", "commune": "Quimper", "registerTitle": "Photo taken by the family", "proves": "…",
      "photo": "photos/grave-louis.jpg", "photoAlt": "…", "photoCredit": "", "people": ["martin-louis-1932"] }],
  "stories": [{ "title": "…", "text": "…", "people": ["…"], "records": [["home:notebook", "Lire la page"]] }],
  "open": ["A question the family might answer"],
  "graves": [{ "place": "Quimper", "name": "Cimetière Saint-Marc", "area": "Finistère", "map": "Cimetière Saint-Marc, 29000 Quimper",
      "tombs": [{ "people": ["martin-louis-1932"], "record": "home:grave-louis", "spot": "Allée 4", "note": "" }] }],
  "lost": [{ "people": ["…"], "note": "Why their grave is not known" }]
}
```

- `lines`: one per grandparent, father's side first. Colours that work together: `#3f6fc0`, `#3a9466`, `#d39a12`, `#b9475a`.
- Living people and anyone known only from the family go here. Everyone found in records goes in `lines/`. The same id in both places is the same person: every field filled in `core.json` replaces what the records say, so give only the fields the family is the source for and leave the others out. The build prints a `CHECK` when the two disagree.
- `parentStatus`: confirmed, family, probable, uncertain; every person with a parent needs one. It covers both parents. If two files disagree, the weaker level is shown.
- `living`: anyone born less than 100 years ago with no known death is treated as living. For someone known to be dead, give a rough date: `"deathDate": "before 2000"`.
- `spouseIds`: only for couples the family or a record calls married. Without it, two people are shown as the parents of their child, not as husband and wife.
- Name unknown: `"surname": ""` shows "(nom inconnu)". Name there but unreadable: `"[?]"` shows "(nom illisible)". A line whose surname is unknown takes the grandparent's first name if they are dead, and otherwise a label such as "Grand-mère maternelle", since the name of a line is never hidden.
- `graves`: add `"old": true` for a burial before 1800 whose grave is gone, `"at": [lat, lon]` for a place outside the map, and `"title"` on a tomb that is a memorial and not a grave. Everyone with a `burial` text must be in this list. If only the town is known, leave `name` empty and say so in the tomb's `note`. `record` shows its photo as the photo of the tomb only if its `docType` is `grave` or `memorial`. `map` is what the directions button looks up.
- Written in the app's language, as they are shown untranslated: the link labels in `records`, and the `place`, `name`, `area`, `spot` and `title` of graves, plus `photoAlt` and `photoCredit`. Other texts are written in English, with their French in `fr.json`.
- Photos: JPEG files in `app/photos/`, named in plain letters, digits and hyphens, ending in `.jpg` or `.jpeg`. The build leaves out anything else and says so. They are built into the finished file, so keep each under about 250 KB.

## lines/<line>.json: what the records say

```json
{
  "people": [{ "id": "martin-yves-1861", "given": "Yves", "surname": "Martin", "sex": "M", "birthDate": "1861-04-02", "birthPlace": "Quimper", "deathDate": "", "deathPlace": "",
      "occupation": "cultivateur", "marriage": "1888-10-16, Quimper", "spouseIds": [], "fatherId": "", "motherId": "", "parentStatus": "unknown",
      "evidenceIds": ["b1861"], "isDirectAncestor": true, "burial": "", "notes": "" }],
  "evidence": [{ "id": "b1861", "docType": "birth", "date": "1861-04-02", "commune": "Quimper", "registerTitle": "Quimper, births 1861", "recordUrl": "https://…", "imageUrl": "",
      "imageName": "image 18 of 329", "positionOnImage": "left page, act 12", "transcriptionFr": "…", "translationEn": "…", "proves": "…", "legibility": "clear" }],
  "openEnds": [], "blockers": [], "summary": ""
}
```

- `docType`: birth, marriage, death, baptism, burial, grave, notice, census, decennial table, military, migration, land, will, memorial, family, press, other.
- `legibility`: clear, partly, poor. Record ids only need to be unique inside a line. In `core.json` they are written `<line>:<id>`; here and in `verify/` use the plain id.
- `imageUrl`: only when the archive gives a direct link to the scan. Otherwise `recordUrl` and `imageName`.

## verify/<line>.json: the second reading

```json
{
  "checks": [{ "evidenceId": "b1861", "verdict": "confirmed", "whatIRead": "…", "correction": "" }],
  "links": [{ "personId": "martin-yves-1861", "parentStatus": "confirmed", "reason": "…" }]
}
```

- `verdict`: confirmed, misread, not_found, unsure. `correction` is shown to the family.
- After a `misread`, correct `lines/<line>.json` itself: the transcription, `proves`, and the dates or names of the people. Then add `"fixed": true` to the check. The build asks for it until then, because the app says "Corrigé après une seconde lecture".
- `parentStatus` here overrides the first reading; `wrong` removes the parents. When it changes the first reading, `reason` is shown to the family on that person's card: write it for them.

## fr.json

`{"English text exactly as in the files": "Texte français"}`. In `notes`, `burial` and `reason` only, `{e}` in the French becomes `e` for a woman and nothing for a man.

It needs a line for every `notes`, `burial`, `proves`, `correction`, `reason` that is shown, story, open question and grave note, and for the `registerTitle` of family documents. So does a place written `near …`, and a marriage that contains one: `"near Quimper": "près de Quimper"`. A French trade the build does not know, or a text already in French, is written the same on both sides: `"mulquinier": "mulquinier"`.
