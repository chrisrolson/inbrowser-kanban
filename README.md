<div align="center">

# Cairn

**Boards, docs, a calendar and a to-do dashboard that run entirely on your own computer.**

No installs. No accounts. No internet. No licenses. Just Python 3 and a web browser.

![Cairn Stack: a board with lists and cards](docs/screenshots/stack-board.png)

</div>

---

## Why Cairn?

- **Nothing to install.** Cairn uses only Python 3's standard library, which is already on county
  machines. There are no packages, plug-ins or add-ons to approve.
- **Your data stays with you.** Everything is saved in one file on your computer. Cairn only listens
  on `127.0.0.1`, so nobody else on the network can reach it, and it never calls out to the internet.
- **One place for the work and the notes about the work.** Cards on a board link to documentation
  pages, and every due date shows up on one calendar and one "what do I owe today" list.
- **Familiar.** If you have used a card-and-list board before, you already know how to use Cairn:
  drag cards between lists, click a card to open it.

## Why "Cairn"?

A **cairn** is a small stack of stones that hikers build to mark the trail. Each person who passes
adds a stone, and together they show everyone who comes after which way to go. That's the idea behind
this app: small pieces of work and know-how, stacked up in one place, so you and your teammates can
always find the path.

Each part of the suite follows the trail theme:

- **Stack:** the stones themselves. Your work, stacked card by card into lists and boards.
- **Log:** the trail log, where you write down what you learned so the next person doesn't have to
  figure it out again.
- **Camp:** where you are right now. Your own base camp, showing what needs you today.
- **Trail:** the route ahead. Every date laid out on a calendar and timeline.
- **Cache:** supplies stored somewhere safe. Your backups, ready when you need them.

## The Cairn suite at a glance

| | Product | What it's for | Where to find it |
|---|---|---|---|
| 🗂️ | **[Cairn Stack](#cairn-stack--boards)** | Boards, lists and cards for tracking work | **Stack** in the top bar |
| 📝 | **[Cairn Log](#cairn-log--notes-and-documentation)** | A Markdown wiki for notes, procedures and meeting minutes | **Log** in the top bar |
| ✅ | **[Cairn Camp](#cairn-camp--my-work)** | Everything due, overdue or assigned to you, across every board | **Camp** in the top bar |
| 📅 | **[Cairn Trail](#cairn-trail--calendar-and-timeline)** | A month calendar and a timeline of every due date, with your Outlook meetings alongside | **Trail** in the top bar |
| 🛡️ | **[Cairn Cache](#cairn-cache--backup-and-restore)** | Backups, restores and moving to a new laptop | Shield button, top right |

---

## Quick start

### Windows

1. Download or copy the Cairn folder to your computer (for example `Documents\Cairn`).
2. Double-click **`Start Cairn.bat`**.
3. A black window opens and your browser opens Cairn at **http://127.0.0.1:8765**.
4. Keep the black window open while you work. Close it when you are done.

**If .bat files are blocked**, open a Command Prompt in the Cairn folder and run:

```
python server.py
```

(or `py server.py`), then open http://127.0.0.1:8765 in Edge or Chrome.

### Mac

Open Terminal in the Cairn folder and run:

```
python3 server.py
```

Your browser opens Cairn at http://127.0.0.1:8765. Press `Ctrl+C` in Terminal to stop it.

### Options

| Option | What it does |
|---|---|
| `--port 9000` | Use a different port if 8765 is taken (Cairn also tries the next ports on its own) |
| `--no-browser` | Start the server without opening a browser window |
| `--data "H:\Cairn\cairn_data.json"` | Keep the data file somewhere else, such as a backed-up network drive |

**Requirements:** Python 3 and a modern browser (Edge, Chrome or Firefox). That's it.

---

## Cairn Stack · boards

Your home page shows every board, with starred boards at the top. Click one to open it.

![Boards home page](docs/screenshots/stack-home.png)

### Boards, lists and cards

- **Add a list** with "Add another list" on the right. Click a list title to rename it, or drag a list
  by its header to move it. The `...` on a list lets you copy it, sort it, move all its cards, or archive it.
- **Add a card** with "+ Add a card" at the bottom of a list. Enter adds it and keeps the box open
  for the next one.
- **Drag cards** within a list or between lists.
- **Filter** with the "Filter cards..." box to show only matching cards.
- **Archive** shows archived cards and lists, so you can restore them or delete them for good.

### Inside a card

Click any card to open it.

![An open card with tasks, labels, a due date and a comment](docs/screenshots/stack-card.png)

- **Description** with Markdown formatting and clickable links.
- **Labels**, a **due date** with a "complete" checkbox, and an optional **start date** (Dates).
- **Tasks:** checklists with a progress bar. Paste several lines to add several tasks at once.
  Each task can have its own due date and notes. The card on the board turns **red** when a task is
  overdue and **yellow** when one is due within a day.
- **Assign to me** puts a "Me" badge on the card and lists it in Cairn Camp.
- **Link card** connects any two cards, even on different boards: *relates to*, *blocks / is blocked by*,
  *duplicates*. A card blocked by unfinished work shows a red **Blocked** badge.
- **Log page** links the card to a documentation page in Cairn Log.
- **Comments**, a colour **cover**, and **move**, **copy** and **archive**.

### Make it yours: picture backgrounds and dark mode

Pick a colour for each board, or **Upload a picture…** from your computer (board `...` menu >
Change background). Pictures are shrunk to screen size and saved with your data, so they are
included in backups too.

![A board with a picture background](docs/screenshots/stack-picture-background.png)

The moon / sun button at the top right switches the whole app between light and dark mode.

| Dark mode: boards | Dark mode: Log |
|---|---|
| ![Dark mode board](docs/screenshots/stack-dark.png) | ![Dark mode Log page](docs/screenshots/log-dark.png) |

---

## Cairn Log · notes and documentation

A wiki for procedures, how-tos, meeting notes and project documentation, written in Markdown and
saved right alongside your boards. Click **Log** in the top bar, or the **Log** button on any board.

![Cairn Log home](docs/screenshots/log-home.png)

- **Spaces** group pages, for example one per team or project.
- **Pages inside pages.** The tree on the left shows them. Drag a page onto another to nest it,
  or onto an edge to reorder.
- **Linked cards** show at the top of a page, and a card shows the pages linked to it.
- **Search** looks through every page *and* every card.
- **History** keeps the last 50 versions of each page, so you can compare and restore.
- **Trash** keeps deleted pages until you empty it.

![A Log page with linked cards and a table of contents](docs/screenshots/log-page.png)

### Writing

Click **Edit** (or press `E`). You type Markdown on the left and see the result on the right, or
switch to Write only or Preview only. It saves as you type.

![The Log editor, side by side](docs/screenshots/log-editor.png)

- The toolbar adds headings, lists, task boxes, tables, code blocks, callout boxes, a table of
  contents and links, so you don't need to remember Markdown.
- **Paste a screenshot** straight into the editor, or drag a picture in.
- `[[Page title]]` links to another page. A red link offers to create the page.
- The card button in the toolbar links to a card. The link shows which list the card is in and is
  crossed out when the card is done.

<details>
<summary><b>Supported Markdown</b></summary>

`#` headings, `**bold**`, `*italic*`, `~~strike~~`, `` `code` ``, links, bare web addresses,
pictures, bulleted / numbered / nested lists, `- [ ]` task lists, `>` quotes, callouts
(`> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`), tables, fenced code blocks,
`---` dividers and `[TOC]`. The **Markdown guide** page in *Getting started* shows each one.

Raw HTML is shown as text, never run.

</details>

---

## Cairn Camp · My Work

One page with everything that needs you, across all boards: **overdue**, **due today**, **next 7 days**,
**later**, and cards **assigned to you** with no date. Tasks with their own due dates are listed too.

![Cairn Camp: everything due or assigned to you](docs/screenshots/camp.png)

- Tick a box to complete a card or task right from this page (Undo is offered).
- Switch between **Everything** and **Assigned to me**, or narrow it to one board.
- To assign a card to yourself, open it and click **Assign to me**.

---

## Cairn Trail · calendar and timeline

### Month

Every card and task due date, by day, coloured by board. Overdue items are red.

![Cairn Trail month calendar](docs/screenshots/trail-month.png)

- **Drag** an item to another day to change its date.
- **Double-click** a day (or its `+`) to add a card due that day.

### Timeline

Six weeks of cards across all boards, grouped by board. Give a card a start date (card > **Dates**)
to draw a bar from start to due.

![Cairn Trail timeline](docs/screenshots/trail-timeline.png)

- **Drag a bar** to move it, or drag either end to change the start or due date.
- **All boards** chooses which boards appear and whether tasks show.

### Outlook calendars

See your meetings, training and time off next to your due dates. Cairn reads a calendar file that
Outlook saves (`.ics`); nothing connects to your mailbox, so there is nothing for IT to approve.

![An Outlook meeting on the Cairn Trail calendar](docs/screenshots/trail-outlook-event.png)

1. In Outlook (classic), open Calendar and choose **File > Save Calendar**.
2. Click **More Options**, pick a date range (for example the next 3 months) and **Full details**, then **Save**.
3. In Cairn Trail, click **Add Outlook calendar** (or **Calendars**) > **Import a calendar file**, or just drag the file onto the page.

![Managing Outlook calendars in Cairn Trail](docs/screenshots/trail-outlook-calendars.png)

- Repeating meetings, moved or cancelled occurrences, all-day events and time zones (including daylight saving) come through as Outlook shows them.
- **Click an event** for its time, place, notes and Teams link, or **Make a card** from it.
- **To refresh**, save the file from Outlook again and click **Update** (importing a file with the same calendar name does the same). Changed meetings update and deleted ones disappear; nothing is doubled up.
- **Hide** a calendar with its tick box (or under **All boards**), change its colour, rename it, or remove it from Cairn. Outlook itself is never changed.
- On the timeline, Outlook events show under the boards. All-day events (training, time off) show by default; tick **Show meetings on the timeline** under **All boards** to add the rest.
- Imported calendars are part of your data, so Cairn Cache backups include them.

---

## Sharing docs with co-workers

Each person runs their own copy of Cairn, so sharing works by passing a file. Click **Share** on any
Log page (or on a space's overview):

![The Share menu on a Log page](docs/screenshots/log-share.png)

| Choice | Best for | How the other person opens it |
|---|---|---|
| **Share file** (`.docs.json`) | A co-worker who also runs Cairn. Holds the page, the page and its sub-pages, or a whole space, with pictures. | Cairn Log home > **Import shared docs**, then pick where the pages go |
| **Web page** (`.html`) | Anyone at all: a manager, another department. One file, read-only, printable. | Double-click it. No app needed. |
| **Markdown** (`.md`) | Other tools that read Markdown | Any text editor |

**Sending an update later:** when you share a newer copy of the same pages, your co-worker can
**update** their pages (the old text stays in each page's history and new pages are added) or keep a
**separate copy**. Links to cards travel as `[[card:Title]]` and find a card with the same title in
their boards, if there is one.

To print a page or save it as a PDF, use the page `...` menu > **Print or save as PDF** and choose *Save as PDF*.

---

## Cairn Cache · backup and restore

Click the **shield button** at the top right.

![Cairn Cache backup and restore](docs/screenshots/cache.png)

- **Download backup** saves one file with everything: boards, cards, Log pages and their history,
  pictures and settings.
- **Restore** opens a backup file and shows what is in it first. Then you choose to **replace
  everything** or **add** its boards and docs to what you have. Before a replace, Cairn keeps a copy
  of your current data, so a restore can be undone.
- **Automatic backups** lists the hourly copies Cairn makes on its own (the last 20), so you can roll back.
- **Keep a copy in another folder:** type a folder such as your OneDrive or a network drive, and Cairn
  copies your data there a few minutes after each change (one file per day, 14 days kept).
  This is the best protection against a lost or replaced laptop.
- **What's using space** shows how big your data is and whether pictures are most of it.

### Moving to a new laptop

1. On the old laptop, open Cairn Cache and click **Download backup** (or use the copy in your other folder).
2. Copy the Cairn folder to the new laptop and start it.
3. Open Cairn Cache, choose the backup file and click **Replace everything**.

---

## Your data and privacy

| | |
|---|---|
| **Where it lives** | One file, `cairn_data.json`, in the Cairn folder (or wherever `--data` points) |
| **Who can reach it** | Only your computer. The server listens on `127.0.0.1`, not the network. |
| **Internet use** | None. No accounts, no tracking, no outside fonts or scripts. |
| **Automatic copies** | Hourly copies in the `backups` folder (last 20 kept), plus your optional "another folder" copy |
| **Settings** | The "another folder" setting is kept in `cairn_settings.json`. Light / dark choice is remembered by your browser. |
| **Saving** | Automatic. The top bar says "All changes saved". |

Upgrading from the old InBrowser Kanban? On first start Cairn renames `kanban_data.json` to
`cairn_data.json` for you, and your boards, docs and settings carry over.

---

## Tips and shortcuts

| Key / action | What it does |
|---|---|
| `Esc` | Close a window or menu |
| `Ctrl+Enter` | Save a description or comment |
| `E` | Edit the Log page you're reading |
| Click a label on a card | Show or hide label names on all cards |
| `[[Page title]]` in a card description | Link to a Log page |

## What's in the folder

| File | Purpose |
|---|---|
| `Start Cairn.bat` | Windows launcher |
| `server.py` | The small local web server (Python standard library only) |
| `static/` | The app itself: plain HTML, CSS and JavaScript, no outside libraries |
| `cairn_data.json` | Your data (created on first run, not in this repository) |
| `backups/` | Automatic hourly copies (created on first run) |

Cairn Camp, Trail and Cache live in their own small files (`planner.js`, `ics.js`, `backup.js`) that only load
the first time you open them, and they read the same data as the boards, so they add nothing to
memory or storage until you use them.
