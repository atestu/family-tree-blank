# American records: what they tell you, and where

For a family that starts in the United States, or passed through it. Every address was opened on 26 December 2026, and prices and rules were read on the official sites that day. What could not be checked says so. Add what you learn here once a record has been read with it.

**How to read the labels**
- **Script**: answers a script. Two requests at once at most, user agent `genealogy-research/1.0`.
- **Browser**: refuses scripts, opens in the built-in browser. One page at a time.
- **User**: needs the user's own sign-in, payment, letter or human check. Never create the account, pay or pass the check for them.

FamilySearch is free but needs an account; Ancestry and Fold3 are paid. All three are **User**, and never by script. The National Archives (NARA) offers Ancestry and Fold3 free on the computers in its reading rooms.

## Living people
American records open earlier than French ones, so living people are in them: children in the 1950 census, young men on 1940s draft cards, survivors named in obituaries, everyone in a 1970s city directory. The kit's rule does not change. Search only for people known to be dead, or by address. Do not note down anyone else born less than 100 years ago with no known death.

## Where to start
1. Start from the 1950 census and go back ten years at a time. This gives the household, the state or country of birth, and the year of arrival.
2. Get one record that names the parents: a death or marriage record, or the Social Security application.
3. For an immigrant, find the naturalization file, then the ship. One of them often names the **town** of birth. Without the town, the archives of the old country are no use.
4. Then go on in that country's archives.

**Births, marriages and deaths** are kept by the states, counties and towns. There is no national register. The page for each state gives the address, the years kept and the price: `https://www.cdc.gov/nchs/w2w/index.htm` (**Browser**; ordering is **User**).

## Censuses
Every ten years since 1790, closed for 72 years: 1950 is the latest one open. Most of 1890 was lost after a fire in 1921.

| Year | What it adds |
|---|---|
| 1790-1840 | Usually only the head of the household is named; the others are counted by age |
| 1850 on | Name, age, trade, and state or country of birth of everyone in the household. In 1850 and 1860 enslaved people are on separate lists, without names |
| 1850-1870 | Value of land and houses owned |
| 1880-1930 | Parents' birthplaces |
| 1900 | Month and year of birth |
| 1900, 1910 | Years married, children born and still living |
| 1900-1930 | Year of arrival; `Na` naturalized, `Pa` first papers, `Al` alien; home owned or rented |
| 1920 | Year of naturalization |

Details: `https://www.archives.gov/research/census/1850-1950` (**Script**).

- **1950**: `https://1950census.archives.gov/`, free, no account. **Script**, one request a second: `https://1950census.archives.gov/api/search?county=<County>&state=<ST>&page=1` lists the districts, and `&name=<surname>` finds pages. A computer read the names, so expect mistakes: try other spellings, then read the district page by page.
- **1940**: free, complete, no name index: `https://catalog.archives.gov/id/16660414` (**Browser**). Find the enumeration district from the address first: `https://www.archives.gov/research/census/1940/finding-aids`.
- **1910**: partly there, free: `https://catalog.archives.gov/id/2353588` (**Browser**).
- **Other years**: `https://www.archives.gov/research/census/online-resources` says which site has which year. The films are also on the Internet Archive (next section).

## Films on the Internet Archive
Free, no account, **Script**. NARA's microfilms were scanned roll by roll: censuses 1790 to 1930 except 1890 (`https://archive.org/details/us_census`), Soundex cards, New York arrivals, passport applications. There is no name search, so jump as you would in a French register.

1. **List the rolls** (keep the address encoded, or it returns nothing):
   `https://archive.org/advancedsearch.php?q=identifier%3Asoundex1910oh*&fl%5B%5D=identifier&fl%5B%5D=volume&rows=500&sort%5B%5D=identifier+asc&output=json`
   `volume` is the label of the roll, such as "OHIO - T1272 - H-246 Amanda--H-252 Mary C.".
2. **Count the pages**: `https://archive.org/metadata/<id>`, field `metadata.imagecount`.
3. **Open a page**: `https://archive.org/download/<id>/page/n<number>_w1200.jpg`.
4. **Jump**: open the middle, read the date or the code, halve, and again. Six or seven pages are usually enough.

**Soundex rolls: jump by letter.** These are index cards, one per household, sorted by the sound of the surname, then by first name. They find a family when you know only the state.
- The code is the first letter and three digits: 1 = B F P V, 2 = C G J K Q S X Z, 3 = D T, 4 = L, 5 = M N, 6 = R. Skip A E I O U H W Y. Neighbouring letters with the same digit count once, even with an H or W between them; with a vowel between them, they count twice. Fill up with zeros: Lee is L-000, Washington W-252. Try names in Van, De or La with and without it. Rules: `https://www.archives.gov/research/census/soundex`.
- Rolls are named `soundex<year><state><roll>`, for example `soundex1910oh150`.
- 1880 covers only households with a child of 10 or under. 1900 and 1920 cover everyone. 1910 covers 21 states, mostly in the South, with Ohio, Pennsylvania, Illinois, Michigan and California among them. 1930 covers 12 southern states, Kentucky and West Virginia only in part.
- The card gives the county, district and sheet (in 1910, sometimes the family number instead). Then read the census page itself: the card is only an index.

**Census rolls** are often labelled only "Reel 21". Find the roll of the county in NARA's lists first: `https://www.archives.gov/research/census/using-microfilm-catalogs`.

**Dated rolls: jump by date.** NARA's lists give the first date of each roll.
- New York arrivals, 1897-1957: list `https://www.archives.gov/files/research/microfilm/t715.pdf`; roll 4222 is `passengercrewlis4222unit`. Tested: the list says 5 March 1928, and so does the stamp on the page.
- Passport applications, 1795-1905: list `https://www.archives.gov/files/research/microfilm/m1372.pdf`; roll 278 is `passportapplicat278unit`. Tested: January 1886 in both.

## City directories
Residents by name, with address and often trade, in many towns every year. They fill the ten years between censuses, show when someone moves or dies ("widow of"), and give the address needed for the 1940 and 1950 censuses.
- Internet Archive, free, **Script**, thousands of volumes: `https://archive.org/advancedsearch.php?q=title%3A%28%22city+directory%22%29+AND+title%3A%28<town>%29&fl%5B%5D=identifier&fl%5B%5D=title&rows=100&output=json`. The text of a volume is at `https://archive.org/download/<id>/<id>_djvu.txt`, so you can search it by address as well as by name.
- What exists and where: `https://guides.loc.gov/united-states-city-telephone-directories` (**Script**).

## Ships
Lists run from about 1820 to 1982, by port, with gaps. Until about 1890 they give only name, age, sex, trade and country. For New York, the place of birth comes in 1906 and the nearest relative left behind in 1907. The relative they were joining is often a brother or an uncle: note the name and the address.
- By port: `https://www.archives.gov/research/immigration/ports` (**Script**).
- New York 1820-1892: `https://www.castlegarden.org/`, free (home page opened, search not checked).
- New York from 1892: `https://www.statueofliberty.org/arrival-search/` (**Browser**; whether results need an account was not checked). Without a name index, use the films above.
- NARA sends a copy for $20 (**User**): `https://www.archives.gov/research/order/fees`.

**Notes written in later.** Clerks went back to the lists when someone applied for citizenship, mostly from 1926 to 1943. Look at the **occupation column**.
- `2-666954 1/21/40` is the district, the application number and the date. The number does not find the file, but the district and date say roughly where the person lived, and when.
- `X` in place of the first dash means an arrival before the end of June 1906. `C/L` is a certificate of landing.
- A name crossed out usually means the person did not sail, or is listed elsewhere.
- All the codes: `https://www.jewishgen.org/infofiles/manifests/` and `https://www.archives.gov/research/immigration/passenger-manifest-annotations` (**Script**).

## Naturalization
**Before 27 September 1906**, any court of record could do it, there was no standard form, and the papers often give only the name and the old country. Wives and children are seldom named. Look in the county court, then the state archives. **After that date**, the petition gives the date and place of birth, the ship, and the names, dates and places of birth of the spouse and children, with two witnesses and their addresses. One copy stayed at the court, another went to the federal government. There is no national index.
- Guide: `https://www.archives.gov/research/immigration/naturalization` (**Script**). What the forms contain: `https://www.archives.gov/files/dc-metro/know-your-records/genealogy-fair/2012/handouts/naturalziation.pdf` (the misspelling is theirs). NARA holds mainly the federal courts; a copy costs $10 (**User**).
- Many petitions are scanned and free: search `naturalization petition <surname>` in `https://catalog.archives.gov/` (**Browser**).

**The federal copies** are at USCIS: `https://www.uscis.gov/records/genealogy` (pages: **Script**; orders: **User**).
- C-Files: naturalizations from 27 September 1906 to 31 March 1956.
- Visa files: arrivals from July 1924 to March 1944, usually with a **birth record** attached.
- Registry files: 1929 to 1944, for people who arrived before July 1924 and were not found on any list.
- A-Files numbered below 8 million.
- Two orders: the index search (form G-1041), then the file (G-1041A). Each costs $30 online or $80 on paper. Proof of death is needed for anyone born less than 100 years ago.

**A-Files at NARA**: files of immigrants born at least 100 years ago, with large gaps. Search the name in the Catalog; copies cost $27 or $40 (**User**): `https://www.archives.gov/research/immigration/aliens`.

## Social Security: dead people only
The application for a number (form SS-5, from November 1936) gives the full birth name, date and place of birth, and **both parents, with the mother's maiden name**. It is often the quickest way up a generation.
- **Free first**: NARA's Numident files, `https://aad.archives.gov/aad/series-description.jsp?s=5057` (**Browser**). Applications, claims and deaths up to 2007, with parents and changes of name. Not everyone is in it.
- **Claims index** on Ancestry, 1936-2007, much the same information: `https://www.ancestry.com/search/collections/60901/` (**User**, paid).
- **Copy of the form**: $23, `https://www.ssa.gov/foia/request.html` (page: **Browser**; order: **User**). Ask for the SS-5 copy, not the $22 extract, which often lacks the parents of people born before 1911. Send proof of death. The parents' names are blacked out unless they are proved dead too, or the person was born at least 100 years ago.

Never use any of these to find out whether someone is alive.

## Draft cards
These cover men who registered, most of whom never served.
- **First World War** (1917-1918): men born 1872 to 1900, about 24 million cards. Date of birth, address, trade, description, signature; often the place of birth and nearest relative. Filed by state, then draft board. `https://www.archives.gov/research/military/ww1/draft-registration` (**Script**); images `https://www.familysearch.org/en/search/collection/1968530` (**User**).
- **1942, the "old man's draft"**: men born from 28 April 1877 to 16 February 1897. Address, employer, place of birth, and a person who will always know where he lives, often a wife, child or brother. `https://www.archives.gov/st-louis/selective-service` (**Script**; copy $7); images for some states `https://www.familysearch.org/en/search/collection/1861144` (**User**).
- Younger men's cards from the 1940s exist too: see "Living people".

## Passports before 1925
Applications from 1795 to March 1925 usually give the exact date of birth, often the town, and for immigrants the ship and the court of naturalization. They list wives and children. Photos start in December 1914. Most travellers did not need a passport, so finding nothing proves nothing.
- Guide: `https://www.archives.gov/research/passport` (**Script**).
- To 1905: the films above. To 1925: `https://www.familysearch.org/en/search/collection/2185145` (**User**).

## Cemeteries, parishes, societies
- **Cemetery lot cards.** The office keeps a card for each lot: who bought it, who lies there, on what dates, sometimes who paid. It often shows married daughters and babies with no stone. Rarely online: draft a letter for the user, asking for the **whole lot**, not one person.
- **Graves**: `https://www.findagrave.com/` (**Browser**, free). Volunteers write the pages, so a family link there is a hint, not a proof. Ask before using a photo. Veterans: `https://gravelocator.cem.va.gov/` (**Browser**, free; search not checked).
- **Parish registers** often name the village in the old country, which the civil record does not. Find the parish from the address and the language of the community. The books of a closed parish are usually with the diocese or the church's own archive. Prices vary: Philadelphia's Catholic archive asks $20 for an hour's search, `https://chrc-phila.org/research/fee-schedule/`.
- **Mutual aid societies.** Immigrants from one town or region paid in together for sickness and burial. The society's name often **is** the town, and it may own a section of the cemetery. Look for it on the stone, in the obituary and in the directory. Jewish societies: `https://libguides.cjh.org/genealogyguides/landsmanshaftn/locating_records` (**Script**). Central, eastern and southern Europe: `https://www.lib.umn.edu/collections/special/ihrca` (**Browser**). Polish: `https://pgsa.org/` (**Script**).

## Wills, land and taxes
Kept by the county, or by the town in parts of New England. State archives often have the films: `https://www.archives.gov/research/alic/reference/state-archives.html` (**Script**).
- **Probate**: wills, inventories, accounts. They name children, married daughters and their husbands. The person who signs is often family.
- **Orphans' court**: the name in Pennsylvania and Maryland for the court that handles estates and guardians. A child could be an "orphan" with the mother still alive. It lists the children of a father who left no will.
- **Deeds**: a sale by several people at once is often heirs selling the family home. Read the witnesses and the neighbours.
- **Tax books**: year by year, they show a man arriving, coming of age, dying ("estate of") or leaving. They help most before 1850.
- **What a state archive holds**, two good examples: Maryland `https://guide.msa.maryland.gov/pages/viewer.aspx?page=probate-former`, Pennsylvania `https://www.phmc.state.pa.us/bah/dam/rg/rg47m.htm` (**Script**).
- **Search inside unindexed wills and deeds**: `https://www.familysearch.org/en/search/full-text` (**User**). Try it with a neighbour's name too.
- **Massachusetts deeds**: `https://www.masslandrecords.com/` (**Browser**, free).
- **First sales of federal land**: `https://glorecords.blm.gov/s/` (**Browser**, free). Not for the 13 original states, nor Hawaii, Kentucky, Maine, Tennessee, Texas, Vermont and West Virginia: ask their state archives.
- **Income tax, 1862-1866**: `https://www.archives.gov/publications/prologue/1986/winter/civil-war-tax-records.html` (**Script**).

## Newspapers
Papers misspell foreign names, and the scanning misreads them again. **Search for what is spelled right**: the street address ("412 Main street"), the employer, the church, the society, the undertaker, with narrow dates. Then try the first name with the street, and the names of in-laws. Read the obituaries of brothers and sisters too: one of them may name the village.
- **Library of Congress**, free, the largest: `https://www.loc.gov/collections/chronicling-america/`. On the day of the test it asked for a human check, in scripts and in the built-in browser: **User**.
- **North Carolina**: `https://newspapers.digitalnc.org/` (**Script**, one request a second): `/search/pages/results/?proxtext=%22Main+street%22+grocer&date1=1900&date2=1905&dateFilterType=yearRange`. The year filter let other years through: check the date of each result.
- **Georgia**: `https://gahistoricnewspapers.galileo.usg.edu/` (**Browser**), same form of address.
- **Oregon**: `https://oregonnews.uoregon.edu/` (**Browser**; search refused scripts, not checked in the browser).
- New York (nyshistoricnewspapers.org) and the Catholic papers (thecatholicnewsarchive.org) ask for a human check: **User**.
- For other states, look for the state library's own site.

## Neighbours, witnesses, godparents, boarders
This works in any country, and it is the best method when the name is common, misspelled or missing. People moved, married and lodged with people they already knew.
1. From each record, write down **everyone** named: witnesses, godparents, sponsors, the person who gave the news of a death, boarders, the relative joined, the buyer of the grave.
2. In a census, read at least one page before and one after. Note the same surname, the same birthplace, and older people who could be in-laws.
3. When a name comes back in two records, research that person as if they were family. Their papers may name the village yours leave out.
4. Compare groups, not single names. A couple with the same four neighbours in two towns is probably the same couple.
5. This finds the place to look. It does not prove a parent: the link stays `probable` until a record names them.

## Catalogues and APIs
| Site | What it has | Access |
|---|---|---|
| `https://archive.org/developers/index.html` | Films, directories, local histories | **Script**, no key |
| `https://catalog.archives.gov/` | NARA: petitions, A-File names, censuses | **Browser**, no account; its robots file refuses scripts. The API needs a key, asked for by email: **User** (`https://www.archives.gov/research/catalog/help/api`) |
| `https://www.loc.gov/apis/json-and-yaml/` | Library of Congress | No key, 20 requests a minute. On the day of the test every request got a human check: stop there |
| `https://www.nationalarchives.gov.uk/terms-and-conditions/discovery-for-developers-about-the-application-programming-interface-api/` | UK National Archives and 2,500 others: descriptions, not images | API opened by email: **User**. The catalogue was down on the day of the test: not checked |
| `https://dp.la/` | 53 million items from American libraries | **Browser**; the API needs a key: **User** |
| `https://api.europeana.eu/en` | European libraries and museums | Free key: **User** |
| `https://trove.nla.gov.au/about/create-something/using-api` | Australian newspapers and more | Account and key: **User** |

## DNA tests
A test is never needed for this tree. It also reveals things about **living relatives** who did not take it: an unknown father, a half-sister, a risk of illness. So it needs their agreement as well as that of the person tested, and nothing it shows goes into the tree without it. In France, **buying one for genealogy is illegal**, with a fine of €3,750: `https://www.cnil.fr/fr/tests-genetiques-sur-internet-la-cnil-appelle-la-vigilance`. Never suggest one to someone who lives there, nor a way around the law. Never order a test or upload a DNA file for the user.
