---
name: Should I Run
description: A road seen from above at the chosen hour. The time, the kit and the day are painted on it, in that hour's real light and weather.
colors:
  tar: "#1d1e22"
  tar-raised: "#2a2b30"
  paint: "#f4f2ea"
  yellow: "#ffc417"
  amber-link: "#6b4a00"
typography:
  all:
    fontFamily: "Overpass, sans-serif"
    fontWeight: "500 to 900"
---

# Design System: Long Shadows

A road seen from above. Whatever matters is painted on the tarmac: the hour, what to wear, and a crossing whose stripes are the 24 hours. Longer stripes are better hours and the best one is yellow. Runners pass wearing what the page recommends, and their number falls as the hour gets worse.

## Rules
- **Yellow means best or chosen.** The best hour, the selected effort, warnings and the kerb lines. Never decoration.
- **White paint is information, tar is ground.** The Today screen is always tar. The guides follow the light or dark theme.
- **Square corners.** Road markings have no radius. Drawers keep the shape of the drawer library.
- **One typeface.** Overpass, drawn from highway signs, 500 to 900. Sentence case.
- **The sky is real.** Sun height, cloud, rain, wind and snow come from the chosen hour's forecast.
- **Text is never only painted.** The canvas is hidden from screen readers; the hour, kit and conditions are also in the page.

## How the road works
- `src/lib/road/view.ts` turns the forecast into what the road needs. Tested.
- `src/lib/road/paint.js` letters the canvas, to fit the boxes placed by `src/styles/road.css`.
- `src/lib/road/engine.js` draws the 3D road (three.js). It loads after the page is usable.
- `src/components/today/still-road.tsx` is the simple road: a photograph of the 3D road in the hour's light, with the lettering shaded by a second photograph of the same road painted white. Everyone sees it first. `scripts/shoot-road.mjs` takes the photographs; retake them when the road's look changes.
- `src/components/today/road.tsx` fades the 3D in over it. The simple road stays without WebGL2 or a graphics card (`can-draw.ts`), if the graphics chip drops out, or if 3D stays under 25 frames a second (`keep-up.ts`), which is remembered for a week.
- Add `?check` to the address to see shader errors, which are otherwise off because reading them back stalls the page.

## Speed
- The road surface is drawn once per change into saved pictures. Tree shadows are drawn only when the sun moves.
- If a device can't hold its frame rate, the canvas drops sharpness, never below 0.7.
- Drawing stops when the road is scrolled away. With reduced motion, runners hold still and hours change without a fade.

## Credits
Road, snow and street photos: Poly Haven (CC0). Leaves: ambientCG (CC0). Runner bodies: based on Blender Studio meshes (CC0).
