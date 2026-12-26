# Archives: what works, and how

Tested in December 2026. Add each new archive here once one record has been read with it.

For American records, see `research/archives-usa.md`.

## Everywhere in France

- **Civil registers** start in 1792-93; parish registers (baptisms, marriages, burials) before that. Births and marriages are usually online up to about 1900-1925, depending on the department. `Tables décennales` are ten-year name indexes: use them first to find the date.
- **Marriage records** name both spouses' parents, birth dates and places: the fastest way up a generation. Birth records often carry margin notes of the later marriage and death.
- **Censuses** (1836-1936, some to 1946) group a household and often give birthplaces. Ages can be a year off.
- **1793 to 1805** dates are in the Republican calendar: convert them, and check against any other statement of the date.
- Jump by date (binary search). Do not page through a whole register.
- Recent births and marriages (roughly the last 75 to 100 years) are closed or not online. For those years, use the family's word, the death index, margin notes and graves.

### Death index (people who died since 1970)
`https://deces.matchid.io/deces/api/v1/search`, POST JSON with `lastName`, `firstName`, `sex`, `birthDepartment`; user agent `genealogy-research/1.0`. It gives birth date and place, death date and place, and the act number. A match by name, place and age is still only probable until the family confirms it. **Dead people only**: never use it to find out whether someone is alive.

### Graves
- Geneanet refuses scripts. Read it only in the browser, on the user's own sign-in and with their agreement, one page at a time. Lists: `https://www.geneanet.org/cimetieres/search/?go=1&nom=&prenom=&place__0__=<village>&size=100` (then `&page=2`); add `nom=` for a surname. Women are often under their married name. Typing into the form can fail: use the address.
- The photos do not load in the app's built-in browser, even signed in. Use Claude in Chrome and wait about 10 seconds.
- Photos there are under CC BY-NC-SA 2.0: ask the user before adding one, and credit the photographer and the licence.
- Town halls answer letters about burials and deaths. Draft them for the user to send.

### Wars
- Mémoire des hommes (`https://www.memoiredeshommes.defense.gouv.fr/`) has soldiers' death files and war graves. Its results take 10 to 15 seconds to appear.
- Civilians killed in Normandy in 1944: `https://mrsh.unicaen.fr/vc1944/`, one page per person.

### Closed to automated access
Geneanet, FamilySearch: never by script. Only in a browser, on the user's own sign-in and with their agreement.

## Eure (27): archives.eure.fr
Open to scripts, two requests at once, user agent `genealogy-research/1.0`. Searches are by village only.
1. Registers of a village:
   `https://archives.eure.fr/search/results?formUuid=a3b9883f-0939-449a-bcbf-9de4c2d49b89&sort=date_asc&mode=list&0-controlledAccessGeographicName[]=<Village> (Eure, France)&2-date_begin=1890&2-date_end=1902` (URL-encode it). `NMD` = births, marriages, deaths. Registers run from the 1500s to 1925.
   Censuses (up to 1946): `formUuid=6d94f35e-6f45-4f3b-8985-0f504d958266` with `1-date_begin` and `1-date_end`. Results are links like `/ark:/26335/<arkName>/<uuid>`.
2. Scans of a register: `https://archives.eure.fr/visualizer/api?arkName=<arkName>&uuid=<uuid>` returns JSON. `media[]` is in page order and `location.original` is the image address. It may return only part of a long register: compare `media.length` with `counts.media`, and ask again with a later uuid.
3. Read the scan in the built-in browser: open the image address, wait 2 s, take a screenshot. A click enlarges it around that point; scroll to move.

## Seine-Maritime (76): archivesdepartementales76.net
**Bot check (Anubis)**: built-in browser only, never curl, Python or WebFetch, and never try to get around the check. If a check page does not clear by itself in a few seconds, stop and say so. After a lot of pages it may refuse with "too many requests": stop, and go on another day.
- Open a results page in your own tab, decline optional cookies (click by coordinate; clicking by ref fails here), and set the tab to 1400 × 1000. Then stay on that page and work with in-page JavaScript and screenshots, two requests at once, each script under 45 s.
- Registers of a village: `/archive/resultats/etatcivil/n:113?RECH_commune=<village>&RECH_unitdate_debut=<Y1>&RECH_unitdate_fin=<Y2>&type=etatcivil`. Drop a leading article if nothing comes back ("Loges", not "Les Loges"). Results per page are limited: narrow the years.
- Censuses (1836-1936): `/archive/resultats/recensement/n:115?RECH_geogname=<village>&RECH_unitdate_debut=<Y1>&RECH_unitdate_fin=<Y2>&type=recensement`.
- Pages of a register:
  `window.man=async a=>{const s=await fetch('/ark:/50278/'+a+'/manifest').then(r=>r.text());return [...new Set(s.replace(/\\\//g,'/').match(/\/iiif\/[^"]+?\.JPE?G/gi)||[])]}` (retry once if empty).
- Show a page enlarged:
  `window.full=async(p,l,t,w=2900)=>{document.body.innerHTML='';document.body.style.cssText='margin:0;background:#000;display:block;overflow:hidden;height:1000px';const im=new Image();im.src=p+'/full/2400,/0/default.jpg';im.style.cssText='width:'+w+'px;max-width:none;margin-left:-'+l+'px;margin-top:-'+t+'px';document.body.appendChild(im);await im.decode();window.big=im;await new Promise(r=>setTimeout(r,400));return im.naturalWidth+'x'+im.naturalHeight}`
  Left page: `l` about 100. Right page: about 1450. Scroll with `big.style.marginTop='-900px'`. Overview: `w=1400`.
- Record the register's link (`https://www.archivesdepartementales76.net/ark:/50278/<ark>`) and the image name. Reuse is allowed (Licence ouverte Etalab 2.0) with the credit "Archives départementales de la Seine-Maritime" and the cote. Save scans only if the family asks for them, one page every 10 seconds or slower: about 150 pages in 15 minutes brought "too many requests".

## When several agents share the browser
Each one creates its own tab, passes its `tabId` on every call, never touches another tab, and closes its own when done. If screenshots fail because the pane is hidden, show it with `mcp__ccd_view__show_pane` (pane "preview").
