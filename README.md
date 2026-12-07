# Cairn (runs in your browser)

Cairn is two tools that run entirely on your own computer:

- **Cairn Stack**: Kanban boards, lists and cards.
- **Cairn Log**: a notes and documentation wiki written in Markdown, linked to your cards.

Cairn It uses only Python 3's
standard library: nothing to install, no internet, no licenses.

## Start it

**Windows:** double-click **`Start Cairn.bat`**. A black window opens and your browser
opens the board at http://127.0.0.1:8765. Keep the black window open while you work;
close it when you're done.

**If .bat files are blocked**, open a Command Prompt in this folder and run:

    python server.py

(or `py server.py`). Then open http://127.0.0.1:8765 in Edge or Chrome.

Options: `--port 9000` to use another port, `--no-browser` to skip opening the browser,
`--data "H:\Cairn\cairn_data.json"` to keep the data file somewhere else (for example a
network drive that gets backed up).

## Where your data lives

- Everything saves automatically to **`cairn_data.json`** in this folder.
- Upgrading from the old InBrowser Kanban? On first start Cairn renames `kanban_data.json` to
  `cairn_data.json` for you. Your boards, docs and settings carry over.
- An hourly copy goes into the **`backups`** folder (the last 20 are kept).
- Board menu (`...` at top right) > **Export everything (backup)** downloads a backup file
  with all boards and docs; **Import boards** loads one back.

The board is only reachable from this computer (it listens on 127.0.0.1).

## Cairn Stack (boards)

- **Boards:** home page shows all boards. Create, star, rename (click the title), change
  background, copy or close a board from the `...` menu.
- **Backgrounds:** pick a colour, or **Upload a picture…** from your computer. Pictures are
  shrunk to screen size and saved inside your board data (so they are in backups and exports too).
- **Dark mode:** the moon / sun button at the top right switches between light and dark.
  Your choice is remembered in that browser.
- **Lists:** "Add another list" on the right. Click a list title to rename it. Drag a list
  by its header to move it. The `...` on a list lets you copy, sort, move all cards, or archive.
- **Cards:** "+ Add a card" at the bottom of a list (Enter adds, keeps the box open for the
  next one). Drag cards within and between lists. Click a card to open it.
- **Card window:** title, description (links are clickable), labels, due date with a
  complete checkbox, task lists with progress bar, comments, colour cover, move, copy,
  archive / delete.
- **Tasks:** click **Tasks** on a card to add a task list (paste several lines to add several
  tasks at once). Each task can have its own due date (clock icon) and notes (lines icon).
  The card on the board shows tasks done, and turns red when a task is overdue or yellow
  when one is due within a day.
- **Linked cards:** **Link card** connects any two cards, even on different boards: relates to,
  blocks / is blocked by, duplicates / is duplicated by. A card blocked by an unfinished card
  shows a red "Blocked" badge.
- **Filter:** type in "Filter cards..." to show only matching cards.
- **Archive:** the Archive button on the board shows archived cards and lists to restore
  or delete for good.
- `Esc` closes windows and menus. `Ctrl+Enter` saves a description or comment.
- Click the coloured labels on any card to show or hide their names.
- Card descriptions understand Markdown too (**bold**, lists, `- [ ]` tasks, `[[Page title]]` links).

## Cairn Log (notes and documentation)

Click **Log** in the top bar (or the **Log** button on any board) to switch from boards to docs.
Click **Stack** to go back to your boards.

- **Spaces** group pages, for example one per team or project. Create one from **All spaces**.
- **Pages** can sit inside other pages. The tree on the left shows them; drag a page onto the
  middle of another page to put it inside, or onto the top/bottom edge to reorder.
- **Edit** (or press `E`) opens the editor: Markdown on the left, live preview on the right
  (switch to Write only or Preview only at the top). It saves as you type. The toolbar adds
  headings, lists, task boxes, tables, code blocks, callout boxes, a table of contents and links.
- **Pictures:** paste a screenshot straight into the editor, drag one in, or use the picture
  button. Pictures are shrunk and saved inside your data file.
- **Links:** `[[Page title]]` links to another page (a red link offers to create the page).
  The card button in the toolbar links to a card; the link shows the card's list and is
  crossed out when the card is done.
- **Pages and cards:** **Link card** on a page, or **Log page** on a card, connects them. A card
  shows its pages (and a page count badge on the board); a page shows its cards.
- **History:** every editing session keeps the previous version (the last 50). Open
  *earlier versions* under the page title to compare a version with the current text and restore it.
- **Search** (left-hand box or the Cairn Log home page) looks through all pages and cards.
- **Trash:** deleted pages go to the space's Trash, where you can restore them.
- **Share:** the **Share** button on a page (or on a space's overview) offers:
  - **Share file** for a co-worker who also runs this app: one `.docs.json` file holding the
    page, the page and the pages inside it, or the whole space, with its pictures. Send it by
    email or Teams. They click **Import shared docs** on the Cairn Log home page (or in a space's `...`
    menu) and pick where the pages go. If they import a newer share file of the same pages later,
    they can **update** their pages (the old text stays in each page's history, and new pages
    are added) or keep a **separate copy**. Links to cards become `[[card:Title]]`, which
    finds a card with the same title in their boards, if there is one.
  - **Web page (.html)**: one file anyone can open in a browser to read or print, with a page list
    on the left. No app needed.
  - **Markdown (.md)** for other tools.
- **Print:** the page `...` menu prints a page (choose *Save as PDF* in the print window).
  **Export everything (backup)** on a board menu includes all docs.

Supported Markdown: `#` headings, `**bold**`, `*italic*`, `~~strike~~`, `` `code` ``, links, bare
web addresses, pictures, bulleted / numbered / nested lists, `- [ ]` task lists, `>` quotes,
callouts (`> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`), tables, fenced
code blocks, `---` dividers and `[TOC]`. The **Markdown guide** page in *Getting started* shows each one.
Raw HTML is shown as text, never run.
