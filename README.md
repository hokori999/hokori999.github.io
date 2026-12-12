# Tesla Station | Leyla

An English-language playable engineering portfolio by Leyla Babayeva, a first-year BSEEE student at ADA University. The station repairs are fictional. The graduation portrait, academic memories, project evidence, and first-person accounts describe Leyla’s experience.

## Visit or run the station

Open the [public station](https://hokori999.github.io/) in a desktop or mobile browser. Home takes you to the maintenance tram, [About](https://hokori999.github.io/about.html) opens Leyla’s personal archive, and [Projects](https://hokori999.github.io/projects.html) opens the SITE 1101 mission archive. **Read portfolio** gives instructors immediate access to the academic memories, five interests, and three projects.

For offline preview, open the repository’s `index.html` in a browser on Windows or macOS. The site bundles its scripts, images, and icons. Project videos open on YouTube. For a local HTTP preview, serve this folder with any static file server.

## Controls and objectives

| Input | Action |
| --- | --- |
| WASD, arrows, or touch arrows | Walk |
| Click or tap a floor tile or device | Walk there and use the selected device |
| E, Space, or Interact | Use the nearest marked object |
| Field journal | Revisit collected stories and rewards |
| Hint | Read a clue for the current room |
| Escape or close button | Return from a panel |

Restore three project circuits in any order. Set gate inputs in the Logic Relay to open the graduation darkroom. Arrange commands in Bug Arena to reach the participation certificate printer. Adjust a rover’s turn in the Motor Bay to deliver a part to the aquatics pump. Power travels along the cables after each repair.

Explore the chessboard, bookshelf, television, volleyball, and swimming medal for five keepsakes. Collecting them all awards **Beyond the Circuit**. In the upper central hall, the three repaired circuits unlock the coil lift. **The Final Current** asks you to align three project sources before the station can power up. The completion screen includes Leyla’s note, your mission and memory totals, and a downloadable **Master of the Current** badge.

The browser saves repairs, position, and memories in localStorage. Achievements derive from the saved discoveries and station power state, so replaying a repair cannot increase the count. Reset and Play Again require confirmation. With storage blocked, progress lasts for the current page visit. Reduced-motion preferences shorten transitions and suppress decorative motion.

## Implementation and credits

The site uses static HTML, CSS, JavaScript, Canvas 2D, and accessible HTML controls. GitHub Pages serves the root of the `main` branch. Relative assets also support project-subpath hosting.

| Files | Purpose |
| --- | --- |
| `index.html`, `about.html`, `projects.html` | Direct destinations and shared station controls |
| `js/layout.js`, `js/facilities.js`, `js/deck.js` | Floor geometry, powered routes, camera, original map art and character animation |
| `js/shift.js`, `js/click-walk.js` | Input, movement, navigation, panels, and persistence |
| `js/puzzles.js`, `js/final-current.js` | Three repairs, waveform synchronization and completion rewards |
| `js/portfolio.js`, `js/memories.js`, `js/missions.js` | Project evidence, Leyla’s memories, object interactions and reading views |
| `css/`, `assets/icons/`, `assets/rewards/` | Interface styles, tab and touch icons, and downloadable badge |

Leyla supplied her graduation portrait and personal details. The Logic Gates images are the team video thumbnail and an illustrative AND gate diagram. The Bug Arena screenshot comes from slide 11 of the Azerbaijani lesson deck. The robotics routes are a course reference from page 3 of the assignment. The shift uses the supplied station map and engineer sprite sheet.
