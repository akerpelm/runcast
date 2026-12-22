---
version: 1
slug: "src-pages-index-astro"
primary_target: "src/pages/index.astro"
related_targets: ["src/pages/embed.astro", "src/components/layout/RidgeHead.astro"]
---

# Surface: Today (home briefing), `/` and `/embed`

Mode: Operate. Audience: training runners first, casual runners second, on a phone at the door or the night before. Job: decide when to run, how fast, and what to wear in seconds; dig into hours, kit and pace on demand. Constraints: formulas, data layer, Worker and D1 untouched; no feature removed; WCAG 2.2 AA; halo-ui-react drawers and toasts loaded lazily; no middots in UI copy.

## Direction contract

THESIS: The week is terrain. The better the hour, the higher the ground, and the best time to run is the summit with the flag on it. This refuses the weather app's giant temperature over stacked cards.

OWN-WORLD: Swiss shaded relief: teal valleys, meadow green, ochre slopes, pale summits, blue-violet shadow. Cool mist page ground, navy ink, one magenta overprint colour kept for the best time, links and the selected effort. Geologica, sentence case, tabular figures. Below the scene everything is flat and ruled.

STORY: The runner reads "Run 8 to 9 AM", sees the summit it stands on, drags to try another hour while the light and every number follow, checks their pace, and leaves.

FIRST VIEWPORT (390x844): wordmark and location on the hour's sky; verdict at 48 to 58px; why; one line of kit; one conditions line; any hazard; the lit terrain full-bleed with a flag planted at the chosen hour; hour axis; day tabs; the suggested times. Desktop: verdict and why at left, kit at right, over the same full-bleed scene with a 24-hour axis, then day tabs, suggested times, and paces beside conditions.

FORM: Mountain pass (pick card, #1 of the grounded list; kept from declined challengers: one overprint colour for selection, one hour-to-x mapping for scene, axis and marker). seed:00dc39a804de3364

SIGNATURE INTERACTION: Dragging across the terrain moves the sun through the real day (sunrise and sunset from the forecast) and re-paces everything below. Choosing a day walks the camera to that day's ridge.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Departures from the picked sketch
- The owner found "the best time is the low pass" confusing, so height was flipped: high ground is good. Hours that are over are flat, and later days sit low in haze so only the chosen day has a skyline.
- The route line is gone; it crossed ground the runner could not use.
- Selection colour is magenta, not the sketch's red, because red is reserved for danger marks.
- The verdict never overlaps the peaks; the sketch's second line did.
