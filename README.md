<div align="center">

# Cairn

**Boards, docs, a calendar, tables and a to-do dashboard that run entirely on your own computer.**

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
- **Trail:** the route ahead. Every date and event laid out by day, week, month or timeline.
- **Cache:** supplies stored somewhere safe. Your backups, ready when you need them.
- **Pack:** what you carry. Simple tables for inventories, contacts and lists.
- **Trailhead:** where every trip starts. A request form co-workers fill in that becomes cards.
- **Ranger:** looks after the trail. Small board rules that tidy up on their own.

## The Cairn suite at a glance

| | Product | What it's for | Where to find it |
|---|---|---|---|
| 🗂️ | **[Cairn Stack](#cairn-stack--boards)** | Boards, lists and cards for tracking work | **Stack** in the top bar |
| 📝 | **[Cairn Log](#cairn-log--notes-and-documentation)** | A Markdown wiki for notes, procedures and meeting minutes | **Log** in the top bar |
| ✅ | **[Cairn Camp](#cairn-camp--my-work)** | Everything due, overdue or assigned to you, across every board | **Camp** in the top bar |
| 📅 | **[Cairn Trail](#cairn-trail--calendar-and-timeline)** | Day, week and month calendars and a timeline of every due date, plus your own events (repeating if you like) and Outlook meetings | **Trail** in the top bar |
| 🎒 | **[Cairn Pack](#cairn-pack--tables)** | Light tables for inventories, contacts and lists, that open in Excel | **Pack** in the top bar |
| 🪧 | **[Cairn Trailhead](#cairn-trailhead--request-form)** | A request form for co-workers that turns into cards | Board `...` menu |
| 🧭 | **[Cairn Ranger](#cairn-ranger--board-rules)** | Board rules: move finished cards, tick due dates, archive old done cards | Board `...` menu |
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

1. Double-click **`Start Cairn.command`**. A Terminal window opens and your browser opens Cairn.
2. Keep the Terminal window open while you work. Close it (or press `Ctrl+C`) when you are done.

**The first time**, macOS may say it can't verify the file. Right-click **`Start Cairn.command`**,
choose **Open**, then **Open** again. If it says you don't have permission, open Terminal in the Cairn
folder and run `chmod +x "Start Cairn.command"` once, or just run `python3 server.py`.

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

### Board templates

Set up a board once for work that repeats, like a monthly report or a new-hire checklist, then start
new boards from it.

- **Save as template** (board `...` menu) copies the board as a template, without comments, dates or ticks.
  Templates sit in their own row on the home page and stay out of Camp and Trail.
- **Create new board** offers your templates under **Start from**, or click **Use template** on the template itself.
- **Share this template (file)** saves it as a small file. Your co-worker adds it with
  **Import boards or templates from JSON**.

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

### Cairn Ranger · board rules

Small rules that keep a board tidy without you thinking about it. Open them from the board `...` menu >
**Rules**. Once a board has rules, a **Rules** button shows in its header.

![Cairn Ranger rules on a board](docs/screenshots/stack-rules.png)

- **When every task on a card is ticked, move it to** a list you choose (usually Done).
- **When a card reaches a done list, mark its due date complete.**
- **Archive cards that have been in a done list for** 7 days (or any number you like). Archived cards
  can be brought back from **Archive**.

A done list is any list with *Done*, *Complete*, *Closed* or *Finished* in its name. Rules run after
every change and once an hour while Cairn is open. Rules are saved with the board, so a template's
rules come along to every board made from it.

### Cairn Trailhead · request form

Let co-workers ask for things without a new app or an account. Board `...` menu > **Request form**.

| Your side | Their side |
|---|---|
| ![The Trailhead request form settings](docs/screenshots/trailhead.png) | ![The request form a co-worker fills in](docs/screenshots/trailhead-form.png) |

1. Pick the list new requests go to, type the email address they should come to, and click
   **Download the form**. You get one small `.html` file. Put it on a shared drive or send it around.
2. A co-worker opens it in their browser, fills it in and clicks **Email request**, which opens a
   ready-to-send email in Outlook. **Copy request** copies the same text for a Teams chat.
3. Paste one or more of those emails into **Add requests you received**. Each becomes a card with
   the details, who asked, the needed-by date as the due date, and your *Urgent* label when they marked it urgent.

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

> **Cairn Log Lite.** Want the wiki on its own for a whole team, without boards? The [`log-lite`](log-lite/) folder is a standalone
> version with a shared team folder, so several people can edit the same pages at once. See its [README](log-lite/README.md).

- **Spaces** group pages, for example one per team or project.
- **Pages inside pages.** The tree on the left shows them. Drag a page onto another to nest it,
  or onto an edge to reorder.
- **Linked cards** show at the top of a page, and a card shows the pages linked to it.
- **Search** looks through every page *and* every card.
- **History** keeps the last 50 versions of each page, so you can compare and restore.
- **Trash** keeps deleted pages until you empty it.

![A Log page with linked cards and a table of contents](docs/screenshots/log-page.png)

### Templates and meeting notes to cards

**From template** (on a space's overview, or in the sidebar) starts a page from a template.
A built-in **Meeting notes** template is always there. To make your own, open any page and choose
`...` > **Use as a template**. `{date}` in a template becomes today's date. Template pages travel with
**Share** like any other page, so a co-worker gets them as templates too.

![Creating a page from a template](docs/screenshots/log-templates.png)

Every open action item on a page (a `- [ ] ` line) can become a card. Click **Make cards**, pick the
board and list, and each item becomes a card linked back to the page. Add `@2026-01-31` to an item
for a due date and `@me` to assign it to yourself in Cairn Camp. Items already turned into cards are
not offered again.

![Turning meeting action items into cards](docs/screenshots/log-meeting-cards.png)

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

Switch between **Day**, **Week**, **Month** and **Timeline** at the top right. **Today** jumps
straight to today in whichever view you are on, and clicking the date title opens a picker: months
in Month view, a small calendar everywhere else (click its title to change month or year).
Trail remembers the view you used last.

### Week and Day

An hour grid with an **All day** strip on top. Meetings from Outlook and cards with a set time sit
at their hour; tasks, all-day events and cards due "any time" (the default 5 PM) sit in the strip.
A red line marks the current time.

![Cairn Trail week view](docs/screenshots/trail-week.png)

- **Drag** a card onto the grid to set its day and time, or onto the strip to change only the day.
- **Double-click** an empty slot to add a card due at that time.
- Click a day's name in Week view (or a date number in Month view) to open it in Day view.

![The date picker](docs/screenshots/trail-jump.png)

### Events (no card needed)

Not everything on a calendar is work to track. Add an **event** for meetings, deadlines you only
need to see, payroll days or time off: double-click a day or time slot (or click `+`) and pick
**Event** instead of **Card**.

![Adding an event in Cairn Trail](docs/screenshots/trail-event.png)

- Give it a time, or tick **All day** (with an **Until** date for things that span several days).
- **Repeat** every week, every 2 weeks or every month, with an optional end date.
- Pick a colour and add notes. Click an event to edit it, turn it into a card, or delete it.
- **Drag** an event to another day or time. Dragging one day of a repeating event moves only that day;
  **Delete this one** removes a single day and keeps the rest.
- Events are saved in your Cairn data file, so backups include them.

### Month

Every card and task due date, by day, coloured by board. Overdue items are red.

![Cairn Trail month calendar](docs/screenshots/trail-month.png)

- **Drag** an item to another day to change its date.
- **Double-click** a day (or its `+`) to add a card due that day.
- **Keyboard:** `T` today, `←` `→` previous and next, `D` `W` `M` `L` for Day, Week, Month and Timeline.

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

## Cairn Pack · tables

Not everything is a card. Pack is for lists you keep in rows: equipment, keys and badges, contacts,
licenses. Click **Pack** in the top bar.

![A Cairn Pack inventory table](docs/screenshots/pack.png)

- **Create table** starts blank, from a ready-made **Inventory** or **Contacts** layout, or from a
  **CSV file** saved from Excel.
- **Type straight into the cells.** Enter moves down a row and adds a new one at the bottom.
  Changes save on their own.
- **Columns** can be text, number, date or checkbox. Click a column heading to rename it, change
  its type, sort by it, move it or delete it. **+** adds a column.
- **Search** filters the rows. The `...` menu downloads the table as **CSV for Excel**, or adds rows from a CSV file.

| Dark mode |
|---|
| ![Cairn Pack in dark mode](docs/screenshots/pack-dark.png) |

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

- **Download backup** saves one file with everything: boards and templates, cards, Log pages and their
  history, Pack tables, pictures and settings.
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
| `Start Cairn.command` | Mac launcher |
| `server.py` | The small local web server (Python standard library only) |
| `static/` | The app itself: plain HTML, CSS and JavaScript, no outside libraries |
| `cairn_data.json` | Your data (created on first run, not in this repository) |
| `backups/` | Automatic hourly copies (created on first run) |

Cairn Camp, Trail, Cache, Pack and Trailhead live in their own small files (`planner.js`, `ics.js`,
`backup.js`, `pack.js`, `trailhead.js`) that only load the first time you open them, and they read the same data as the boards, so they add nothing to
memory or storage until you use them.
