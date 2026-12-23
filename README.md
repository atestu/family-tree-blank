<div align="center">

# Family tree, blank copy

**Tell Claude what your family remembers. It reads the archives and builds a tree your grandparents can use.**

<img src="docs/computer.webp" alt="The tree on a computer: five generations in a half-circle, one colour per grandparent" width="860">

<sub>Everyone in these pictures is invented.</sub>

</div>

This is an empty family tree app with its research method written down. You make a copy, paste in what a family knows, and [Claude Code](https://claude.com/claude-code) searches the registers, one grandparent's line at a time. You end up with a single `.html` file that opens on a phone or a computer, without internet.

It was made for French families: the app is in French, and the archive notes cover France.

## What the family gets

<img src="docs/phones.webp" alt="Four phone screens: the closest family, one ancestor with parents and children, the records, and a map of the graves" width="860">

- A tree made for older relatives too. Phones show one person at a time, with parents above and children below, in large text with large buttons.
- The records behind it, copied out as they were written, with a link to the archive.
- Doubtful links marked in the tree. Each person's card says whether their parents come from a record, from the family, or are only probable.
- Villages, dates, graves and family stories, each in its own tab.
- A box that hides living relatives, for when the tree is on show.

## Start a tree

You need Python 3.9 or later, and [Claude Code in the Claude desktop app](https://claude.com/claude-code): the research reads archive pages in the app's built-in browser.

**1. Make a copy for the family.** Use one folder per family, and keep this one blank.

```bash
git clone https://github.com/atestu/family-tree-blank family-tree-martin
rm -rf family-tree-martin/.git
```

The second line cuts the link to GitHub, so the family's data can't be pushed here by mistake. Downloading the ZIP does the same.

**2. Send the family the questions below.**

**3. Open the new folder in Claude Code** and paste this, followed by their answers and any photos:

```text
Build the family tree for this family, following CLAUDE.md. Start with one grandparent's line
and show me the result before doing the others. Here is what they told me:
```

**4. Check the first line with the family** before going on. An older relative often settles in a minute what an archive can't.

**5. Send them the finished file.** It is the `.html` with the family's name, next to `CLAUDE.md`.

## Questions to send the family

> To build your family tree, I need:
>
> 1. Full names (with maiden names), birth, marriage and death dates, and towns for you, your parents and your grandparents. Add your great-grandparents if you know them. Rough dates are fine.
> 2. Which of them are still alive. They won't be looked up online.
> 3. Photos of anything you have: family record book, notebooks, letters, death notices, graves.
> 4. Family stories, and anything you've always wondered about.
> 5. An older relative who could confirm a few names.
> 6. The language you want it in, and anyone who should be left out.

## How the research works

1. The last hundred years come mostly from the family, because recent registers are closed. The death index, censuses and graves fill some gaps, up to the first person born around 1900.
2. From there it goes up one generation at a time, mostly through marriage records, which name both spouses' parents.
3. Records are read a second time before they are trusted. The tree shows which were read twice and which only once, and says when a mistake was corrected.
4. An unreadable word is marked `[?]`. If an ancestor can't be found, the tree says so and leaves the place empty. Open questions for the family are in the summary tab.

The full rules are in [CLAUDE.md](CLAUDE.md), which Claude reads at the start of each session.

## Privacy

- Claude is told never to search for living people, on any site, and to show them only as the family described them. The build warns when a record brings in someone who may still be alive: settle each warning before you send the file.
- The finished tree is a file on your computer, and nothing is published. What you paste into Claude goes to Anthropic, as in any Claude chat, and the names of dead relatives are typed into archive sites and the French death index.
- **Don't put a filled-in tree on GitHub, even in a private repo.** It holds the names and birth dates of living people. The [.gitignore](.gitignore) is not enough to protect them: git still picks up `app/data.js`, which holds the whole tree, and `research/core.json`.
- The box that hides living relatives replaces their names with "Proche vivant" on screen, and it is off each time the file is opened. Their details are still inside the file, so send it only to people you trust.

## Before you start

- **Archives.** Two French departments have been tested: Eure and Seine-Maritime. Elsewhere in France, Claude first works out how the local archive behaves and writes it down in [research/archives.md](research/archives.md).
- **Other languages.** The sentences follow French grammar, so translating the app is real work. Ask for it before the research starts. CLAUDE.md lists what to change.
- **Usage.** Reading registers uses far more of your Claude allowance than building the app. One line at a time keeps it in check.
- **Devices.** The finished tree opens in any recent browser. An iPhone or iPad needs iOS 16.4 or later. The testing tools and the "show it on my Wi-Fi" script were written for a Mac, and the tools also need Node and Playwright. Without them, Claude checks the pages in its built-in browser.

## What's in the folder

| | |
|---|---|
| [`CLAUDE.md`](CLAUDE.md) | How Claude should work: rules, first session, research, checks |
| [`app/`](app) | The app itself, with no libraries |
| [`research/`](research) | The family's data, the archive notes, and the script that builds the tree |
| [`research/FORMAT.md`](research/FORMAT.md) | How each data file is written |
| [`research/workflows/`](research/workflows) | Several agents at once, for long lines |
| [`tools/`](tools) | Checks at phone and computer sizes |

Village outlines on the maps come from [geo.api.gouv.fr](https://geo.api.gouv.fr), the French government's open geography service.
