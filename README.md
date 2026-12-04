# Kanban Board (runs in your browser)

A Trello-style board that runs entirely on your own computer. It uses only Python 3's
standard library: nothing to install, no internet, no licenses.

## Start it

**Windows:** double-click **`Start Kanban.bat`**. A black window opens and your browser
opens the board at http://127.0.0.1:8765. Keep the black window open while you work;
close it when you're done.

**If .bat files are blocked**, open a Command Prompt in this folder and run:

    python server.py

(or `py server.py`). Then open http://127.0.0.1:8765 in Edge or Chrome.

Options: `--port 9000` to use another port, `--no-browser` to skip opening the browser,
`--data "H:\My Kanban\boards.json"` to keep the data file somewhere else (for example a
network drive that gets backed up).

## Where your data lives

- Everything saves automatically to **`kanban_data.json`** in this folder.
- An hourly copy goes into the **`backups`** folder (the last 20 are kept).
- Board menu (`...` at top right) > **Export all boards** downloads a backup file;
  **Import boards** loads one back.

The board is only reachable from this computer (it listens on 127.0.0.1).

## How to use it

- **Boards:** home page shows all boards. Create, star, rename (click the title), change
  background, copy or close a board from the `...` menu.
- **Lists:** "Add another list" on the right. Click a list title to rename it. Drag a list
  by its header to move it. The `...` on a list lets you copy, sort, move all cards, or archive.
- **Cards:** "+ Add a card" at the bottom of a list (Enter adds, keeps the box open for the
  next one). Drag cards within and between lists. Click a card to open it.
- **Card window:** title, description (links are clickable), labels, due date with a
  complete checkbox, checklists with progress bar, comments, colour cover, move, copy,
  archive / delete.
- **Epics (child cards):** open a card and click **Child cards** to add new child cards or
  attach existing ones. The epic shows a progress bar; a child counts as done when it is in a
  list whose name contains "Done" / "Complete" / "Closed" / "Finished", or its due date is ticked
  complete. Child cards show their epic's name on the board. **Set parent** works from the
  child's side, and a checklist item can be turned into a child card with its epic icon.
- **Linked cards:** **Link card** connects any two cards, even on different boards: relates to,
  blocks / is blocked by, duplicates / is duplicated by. A card blocked by an unfinished card
  shows a red "Blocked" badge.
- **Filter:** type in "Filter cards..." to show only matching cards.
- **Archive:** the Archive button on the board shows archived cards and lists to restore
  or delete for good.
- `Esc` closes windows and menus. `Ctrl+Enter` saves a description or comment.
- Click the coloured labels on any card to show or hide their names.
