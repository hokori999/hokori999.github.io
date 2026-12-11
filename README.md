# Tesla Station

Tesla Station is Leyla Babayeva’s English-language engineering portfolio for SITE 1101 at ADA University. Its six connected rooms house three fictional station repairs based on real course projects and an explorable résumé.

## Open on macOS

In Finder, open the `tesla-station` folder and double-click `index.html`. You can also open it from Terminal.

```sh
open "$HOME/Downloads/tesla-station/index.html"
```

Select **Start Shift**. The station works by opening the HTML file directly. A browser connection to YouTube is needed to watch the project videos. Open `about.html` to start in Crew Quarters, or `projects.html` for the project archive.

## Play

| Control | Action |
| --- | --- |
| WASD or arrow keys | Walk through the station |
| E, Space, or **Interact** | Use the marked object nearby |
| Touch arrows and **Interact** | Hold an arrow to walk and tap Interact by an object |
| Esc or the close button | Return from a panel |
| **Room directory** | Travel directly to any room |
| **Hint** and **Reset** | Get a room-specific clue or clear the shift after confirmation |

Repair the Logic Relay, Teaching Deck, and Motor Bay in any order. Build a Bug Arena program by selecting command blocks in order or dragging them into the slots. When the three circuits are online, return to the Tesla Core and use the master switch. In Crew Quarters, discover Leyla’s graduation photo, swimming medal, and chessboard. About also includes a reading view of all five personal logs.

Repairs, discoveries, and position are stored locally when the browser permits. The shift stays playable in memory if storage is unavailable. Progress can differ between a direct file, a local server, and the published site. **Room directory** is available alongside the walkable corridors.

## Source and media

- Root-level `index.html`, `about.html`, and `projects.html` contain the portfolio pages. `css/site.css` styles the site and game controls.
- `js/deck.js` draws the deck and defines its interactable objects. `js/shift.js` handles movement, panels, progress, and saving. `js/puzzles.js` implements the three repairs. `js/missions.js` connects puzzles with the room logs and project rewards.
- `js/layout.js` mirrors the supplied `assets/game/station-layout.json` so the map geometry loads under `file://`. The station floor plan and engineer sheet are supplied original pixel art.
- Leyla supplied the graduation portrait and portfolio passages. The Logic Gates video thumbnail comes from the team video. The adjacent local AND-gate diagram illustrates the game example. The Bug Arena image is from slide 11 of the Azerbaijani lesson deck. The robotics image is a course reference from page 3 of the assignment.
- The game uses local assets and system fonts.

## GitHub Pages and submission

To preview the project path from this folder, serve its parent locally.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory ..
```

Open `http://127.0.0.1:8000/tesla-station/`. The direct About and Projects paths end in `/tesla-station/about.html` and `/tesla-station/projects.html`.

When ready to publish, create a public repository for this project and push these local commits. In **Settings → Pages**, choose **Deploy from a branch**, select **main** and **/ (root)**, and save. [GitHub Pages publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

Check the live site and footer repository link. On a `github.io` project URL, the footer derives the source link from the owner and repository path. The local preview links to Leyla’s GitHub profile. The fresh local repository has no remote set.

For the assignment, submit the working Pages URL, the public repository URL, and the full development conversation exported as Markdown. The original briefs and exported conversation are kept out of the public files by `.gitignore`.
