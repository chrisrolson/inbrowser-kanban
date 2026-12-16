# Cairn Log Lite

A small team wiki for notes, how-tos and running documentation. It is the **Cairn Log** part of Cairn on its own, without boards or cards, so it can be handed to a whole team.

- Runs in your browser, saved to one file on your computer or a shared drive
- Needs only **Python 3** (standard library). No installs, no extra packages, no licences
- Works offline; nothing is sent anywhere

![A page in Cairn Log Lite](docs/1-page.png)

## Start it

1. Unzip the folder anywhere you can write to (for example `Documents\Cairn Log`).
2. Double-click **Start Cairn Log.bat** (Windows) or **Start Cairn Log.command** (Mac).
3. Your browser opens at `http://127.0.0.1:8766`. Keep the small black window open while you use it.

No launcher? Open a Command Prompt in the folder and run `python server.py`.

## What it does

- **Spaces and pages**: a space per team, program or system; pages can sit inside other pages. Drag pages in the left-hand tree to reorder or nest them.
- **Markdown editor** with a live preview side by side, a toolbar, headings, lists, task boxes, tables, code blocks, callout boxes and a `[TOC]` table of contents. Paste a screenshot to add a picture.
- **Links between pages** with `[[Page title]]`. A link to a page that does not exist yet creates it when clicked.
- **Page history**: every editing session keeps the earlier version. Compare any version line by line and restore it.
- **Search** across every page (press `/` to jump to the search box), **templates** (meeting notes, how-to, or your own), **trash** with restore, archive spaces, print or save as PDF, light and dark mode.
- **Who changed what**: click **Add your name** at the top and pages show "Updated 5 minutes ago by Sam".

![The editor](docs/2-editor.png)

## Working as a team

Click the **people** button at the top right to open the **Team folder** page.

1. **One person** pastes the path of a folder everyone can reach, such as a mapped network drive (`S:\Team\Docs`) or `\\server\share\Team Docs`, and clicks **Use this folder**. Their pages are copied there to start the team's copy.
2. **Everyone else** unzips their own copy of Cairn Log Lite, starts it, opens the Team folder page and pastes **the same path**. They now see the team's pages.
3. Everyone can read and write at the same time. Each save is merged page by page with what teammates saved, and changes from others show up within about 15 seconds. If two people change the same page at the same moment, the newer one is kept on top and the other one is kept in the page history, so nothing is lost.

A mapped network drive works best. A folder that OneDrive or Teams syncs can work, but if two people save at the exact same moment the sync may make a "conflicted copy" of the file instead of merging.

![The Team folder page](docs/3-team.png)

## Sharing with people outside the team folder

**Share** on any page or space offers:

- **Web page (.html)**: one file anyone can open in a browser and read or print. Good for email or a shared drive.
- **Share file (.docs.json)**: for someone with their own Cairn Log or Cairn Log Lite. They use **Import shared docs** on the home page. Importing a newer copy later updates the same pages.
- **Markdown (.md)**: plain text for other tools.

Share files work in both directions between Cairn Log Lite and the full Cairn app, so pages can be moved from Cairn into the team wiki. Links to Cairn cards show as plain text in Lite.

## Where your pages are kept

- `cairn_log_data.json` next to `server.py`, or in the team folder once you set one.
- A `backups` folder next to the data file holds one copy per hour (the last 30). To go back, close Cairn Log, copy a backup over `cairn_log_data.json`, and start it again.
- The Team folder page shows the exact paths.

Options for the curious: `python server.py --port 9000 --no-browser --data "S:\Team\Docs\cairn_log_data.json"`. The app only listens on `127.0.0.1`, so other computers cannot reach it.

![Dark mode](docs/4-home-dark.png)
