---
name: Should I Run
description: A daily running briefing where the week is terrain, higher ground is a better hour, and the best time to run is the summit with the flag on it.
colors:
  mist: "#eef2f5"
  mist-raised: "#fbfcfd"
  mist-deep: "#dfe6ec"
  navy: "#16233f"
  navy-muted: "#4a5672"
  hairline: "#c9d2dc"
  field-edge: "#6b7891"
  paper: "#ffffff"
  magenta: "#a8126f"
  overprint: "#b80f77"
  pick: "#f6dcec"
  pick-ink: "#7f0b53"
  valley-teal: "#16635a"
  caution: "#f0b429"
  caution-ink: "#16181a"
  danger: "#b3261e"
  sky-top: "#8eb2ca"
  sky-horizon: "#fad0ac"
  ridge-back: "#a9b9b4"
  slope-top: "#b5835f"
  slope-high: "#b79a5f"
  slope-low: "#75935a"
  slope-foot: "#21665e"
  snow: "#f4f7fc"
  night-ground: "#111b35"
  night-raised: "#1a2746"
  night-deep: "#24335a"
  night-ink: "#edf1f8"
  night-ink-muted: "#b0bcd4"
  night-hairline: "#2f4069"
  night-field-edge: "#7485ab"
  night-magenta: "#ff8fce"
  night-pick: "#4a1f4c"
  night-pick-ink: "#ffc4e5"
  night-valley-teal: "#7fd3c3"
  night-error: "#ff9d94"
  night-sky-top: "#101a3a"
  night-sky-horizon: "#344270"
  night-ridge-back: "#2c3f68"
  night-slope-top: "#8c93b8"
  night-slope-high: "#5d6d88"
  night-slope-low: "#35596c"
  night-slope-foot: "#1b3f58"
  night-snow: "#b9c4e0"
typography:
  verdict:
    fontFamily: "Geologica, sans-serif"
    fontSize: "clamp(2.9rem, 13.6vw, 3.75rem)"
    fontWeight: 660
    lineHeight: 0.96
    letterSpacing: "-0.04em"
  verdict-long:
    fontFamily: "Geologica, sans-serif"
    fontSize: "clamp(2.2rem, 10.6vw, 3.1rem)"
    fontWeight: 660
    lineHeight: 0.96
    letterSpacing: "-0.04em"
  verdict-wide:
    fontFamily: "Geologica, sans-serif"
    fontSize: "5rem"
    fontWeight: 660
    lineHeight: 0.96
    letterSpacing: "-0.04em"
  page-title:
    fontFamily: "Geologica, sans-serif"
    fontSize: "clamp(2.25rem, 8.5vw, 3.5rem)"
    fontWeight: 660
    lineHeight: 1.02
    letterSpacing: "-0.035em"
  sheet-title:
    fontFamily: "Geologica, sans-serif"
    fontSize: "1.6rem"
    fontWeight: 640
    lineHeight: 1.1
    letterSpacing: "-0.03em"
  section-title:
    fontFamily: "Geologica, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 640
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  option-time:
    fontFamily: "Geologica, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  pace:
    fontFamily: "Geologica, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.03em"
    fontFeature: "tnum"
  advice:
    fontFamily: "Geologica, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.375
  body:
    fontFamily: "Geologica, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    fontFeature: "tnum"
  body-small:
    fontFamily: "Geologica, sans-serif"
    fontSize: "0.95rem"
    fontWeight: 400
    fontFeature: "tnum"
  label:
    fontFamily: "Geologica, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    fontFeature: "tnum"
  axis:
    fontFamily: "Geologica, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1
    fontFeature: "tnum"
rounded:
  row: "10px"
  field: "12px"
  block: "14px"
  option: "16px"
  sheet: "20px"
  pill: "9999px"
spacing:
  gutter: "16px"
  gutter-sm: "24px"
  sheet: "20px"
  section: "28px"
  row-gap: "40px"
  column-gap: "56px"
  target: "44px"
components:
  flag-best:
    backgroundColor: "{colors.overprint}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    padding: "6px 12px"
  flag-chosen:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    padding: "6px 12px"
  axis-best:
    backgroundColor: "{colors.magenta}"
    textColor: "{colors.paper}"
    typography: "{typography.axis}"
    rounded: "{rounded.pill}"
    padding: "4px 6px"
  axis-chosen:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.mist}"
    typography: "{typography.axis}"
    rounded: "{rounded.pill}"
    padding: "4px 6px"
  run-option:
    backgroundColor: "transparent"
    textColor: "{colors.navy}"
    rounded: "{rounded.option}"
    padding: "10px 12px"
  run-option-selected:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.mist}"
  effort-row:
    backgroundColor: "transparent"
    textColor: "{colors.navy}"
    rounded: "{rounded.option}"
    height: "56px"
  effort-row-selected:
    backgroundColor: "{colors.pick}"
    textColor: "{colors.pick-ink}"
  day-tab:
    backgroundColor: "transparent"
    textColor: "{colors.navy-muted}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "44px"
  day-tab-active:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.mist}"
  button-primary:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.mist}"
    rounded: "{rounded.pill}"
    padding: "0 24px"
    height: "48px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.navy}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "44px"
  button-text:
    backgroundColor: "transparent"
    textColor: "{colors.magenta}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 12px"
    height: "44px"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.navy}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "44px"
  chip-selected:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.mist}"
  input:
    backgroundColor: "{colors.mist-raised}"
    textColor: "{colors.navy}"
    rounded: "{rounded.field}"
    padding: "0 12px"
    height: "48px"
  pace-field:
    backgroundColor: "{colors.mist-raised}"
    textColor: "{colors.navy}"
    rounded: "{rounded.field}"
    height: "44px"
    width: "76px"
  switch-off:
    backgroundColor: "{colors.field-edge}"
    rounded: "{rounded.pill}"
    height: "32px"
    width: "56px"
  switch-on:
    backgroundColor: "{colors.navy}"
  location-chip:
    backgroundColor: "{colors.mist-raised}"
    textColor: "{colors.navy}"
    rounded: "{rounded.pill}"
    padding: "0 12px"
    height: "44px"
---

# Design System: Should I Run

## Overview

**Creative North Star: "Mountain Pass"**

The week is terrain. The better the hour, the higher the ground, and the best time to run is the summit with the flag on it. A runner reads the verdict ("Run 8 to 9 AM"), sees the peak it stands on, drags across the ridge to try another hour, and watches the sun, sky, paces and kit follow.

The look is Swiss shaded relief: teal valleys, meadow green, ochre slopes, pale summits and blue-violet shadow under the real sky of the chosen hour. Only the scene is rich. Below it the page is flat: a cool mist ground, navy ink, hairline rules and one typeface. Dark theme is the valley after sunset, with its own ground, ink and lifted magenta.

It is a running tool, not a weather app. There is no giant temperature and no stack of cards; weather appears as the reason behind the run. The terrain is data, not decoration: every crest passes exactly through the hourly scores.

**Key Characteristics:**
- Height means one thing: how good the hour is to run.
- One full-bleed lit scene; everything under it is flat and ruled.
- Magenta marks the best time. The chosen hour is navy or white.
- One horizontal scale shared by terrain, flag, hour labels and slider.
- Geologica throughout, in sentence case, with tabular figures.
- Fixed slots for changing text, so the ground never moves under a dragging finger.
- Content pages open on a still, script-free version of the same ridge.

## Colors

Cool mist and navy, a natural relief palette inside the scene, and a single magenta printed over the top. Names starting with `night-` are the dark theme.

### Primary
- **Overprint Magenta** (`magenta`, `night-magenta`): the best hour's pill on the axis, the "Best" tag in the hour list, links, text buttons ("Why this kit", "Hour by hour"), text selection and the input caret.
- **Flag Magenta** (`overprint`): the best-time flag in the scene, with white text day or night. The bare pennant and the logo's flag lift to `night-magenta` in a night scene.
- **Selected Effort** (`pick` with `pick-ink`, and the night pair): the wash behind the chosen effort row. It is the one selection that uses the magenta family.

### Secondary
- **Valley Teal** (`valley-teal`, `night-valley-teal`): the "No safety concerns" line in the hours sheet, and success and info in toasts.

### Tertiary (hazards)
- **Caution Amber** (`caution`): the diamond hazard mark, with a dark stroke and exclamation (`caution-ink`).
- **Danger Red** (`danger`): the octagon hazard mark and form errors. Dark theme error text uses `night-error`.

### Neutral
- **Mist** (`mist`, `night-ground`): the page ground.
- **Raised Mist** (`mist-raised`, `night-raised`): sheets, toasts, inputs, the location chip.
- **Deep Mist** (`mist-deep`, `night-deep`): hover fills, segmented tracks, the sheet close button, skeleton rows.
- **Navy** (`navy`, `night-ink`): text, primary buttons, and the fill of anything chosen except an effort.
- **Muted Navy** (`navy-muted`, `night-ink-muted`): secondary text.
- **Hairline** (`hairline`, `night-hairline`): dividers and chip outlines. **Field Edge** (`field-edge`, `night-field-edge`): borders of inputs, option buttons and radio marks, and the off state of switches.

### Scene
- **Terrain tints** run by height: teal valley, meadow, ochre slope, pale summit. The live scene mixes them in the shader; the still ridge uses `slope-foot`, `slope-low`, `slope-high` and `slope-top`, with `ridge-back` behind.
- **Sky** is computed for the chosen hour from the forecast's sunrise, sunset and cloud cover, moving between noon blue, low-sun peach, overcast grey and night navy. `sky-top` and `sky-horizon` are the still sky used on loading, error and content pages.
- **Snow** (`snow`) arrives with cold. In the live scene it starts below 36°F and the ground dries out above 68°F.

### Named Rules
**The Best Is Magenta Rule.** In the scene, axis and hour list, a magenta fill means the best time. The hour the runner has chosen is a navy pill with white text, or a white pill with navy text at night. If the chosen hour is the best hour, magenta wins.

**The Scene Has Its Own Light Rule.** The sky follows the chosen hour, not the theme. Text and markers on it switch between navy and white with day and night.

**The Never Colour Alone Rule.** Best and good times are named in words, hazards have a shape and a title, and height is repeated as text for screen readers.

## Typography

**Display Font:** Geologica (variable, 300 to 800)
**Body Font:** Geologica

**Character:** One sturdy, slightly wide sans does every job. Hierarchy comes from size, weight and tightening tracking, never from a second face or from capitals. Tabular figures are set on `body`.

### Hierarchy
- **Verdict** (660, 2.9 to 3.75rem on phones, 5rem from 1024px, 0.96, -0.04em): one line, never wrapping. Headlines over 12 characters use the smaller long size (2.2 to 3.1rem, 4.25rem on desktop) inside a box of the same height.
- **Page Title** (660, 2.25 to 3.5rem, 1.02, -0.035em): the heading of content pages.
- **Sheet Title** (640, 1.6rem, 1.1, -0.03em): sheets and drawers.
- **Section Title** (640, 1.25rem, 1.2, -0.02em): "What to wear", "Conditions at 8 AM". Content page sections use 1.5rem.
- **Option Time** (600, 1.125rem, 1.5rem from 640px): the hour on each suggested time.
- **Pace** (600, 1.25rem, 1): adjusted paces; ranges step down to 1rem.
- **Advice** (600, 1.125rem, 1.25rem on desktop): the line under the verdict.
- **Body** (400, 1rem, with 0.95rem for supporting lines): prose is held to 60 to 68 characters.
- **Label** (600, 0.875rem): tabs, flags and text buttons. Quiet labels such as "Legs" use the same size at 400.
- **Axis** (600, 0.75rem, 1): hour, icon and temperature under the scene. Nothing is smaller.

### Named Rules
**The One Face Rule.** Geologica is the only loaded typeface. Apply it with `font-(family-name:--face-display)` or `font-(family-name:--face-body)`; without `family-name:`, Tailwind v4 does not set a family.

**The Sentence Case Rule.** Headings, tabs, buttons and labels are sentence case. There are no uppercase kicker labels above headings.

## Layout

Mobile first with a 16px gutter, 24px from 640px. The app is capped at 1152px and content pages at 896px. The scene is always full-bleed.

On a phone the order is: wordmark, location and settings on the sky; verdict, the reason for it, one line of kit, conditions, then warnings with the daylight note; the terrain (208px tall, 176px on screens 740px high or less); a 76px hour axis; day tabs; suggested times; the 9 to 5 switch; paces. A fixed dock holds Hours, Kit and Log run.

From 1024px the verdict, reason and conditions sit left and the kit right (6:5 columns, 56px gap), the terrain grows to 336px and every hour is labelled. Below it, the 9 to 5 switch shares the day row, suggested times run full width, and paces sit beside conditions. The dock is hidden and a "Log run" row appears under the paces.

**The First View Rule.** The verdict, why, what to wear and the mountain all show without scrolling. The words use the sky the summit never reaches: they overlap the terrain by 72px on desktop and 16px on phones. Two warnings show by name, one per line, and the rest are counted. Every line has a fixed slot, so dragging or changing day never moves the scene.

A phone labels every third hour, and the chosen and best hours outrank those. Hour centres are inset 22px, half the slider thumb, on every layer.

### Named Rules
**The Still Ground Rule.** Nothing above the scene may change height while dragging. The verdict has a fixed height, the advice truncates, conditions always hold two lines, and warnings sit in one 44px row with "+2" for the rest. Below the scene, the reason holds three lines and the pace note holds one.

**The One Scale Rule.** Terrain, flag, hour labels and slider use the same hour-to-position mapping. A new layer must use it too.

## Elevation & Depth

Depth belongs to the landscape: sunlight, cast shadow, contour lines and haze. The interface is flat, separated by hairlines and tone, and `--shadow-card` is `none`. Sheets, drawers and toasts float, so they carry the one large shadow. Switch knobs and the selected segment have a small control shadow.

### Shadow Vocabulary
- **Raised** (`box-shadow: 0 2px 4px rgb(22 35 63 / 0.08), 0 18px 40px -16px rgb(22 35 63 / 0.35)`): sheets, drawers and toasts.
- **Raised, dark** (`box-shadow: 0 2px 4px rgb(4 8 20 / 0.4), 0 18px 40px -16px rgb(4 8 20 / 0.8)`): the same roles in the dark theme.

### Named Rules
**The Flat Below Rule.** Under the scene, use a hairline, a tone or space. Don't add shadows or nested cards.

## Shapes

The mountain is the only irregular form. Controls are simple: full pills for buttons, tabs, chips and switches; 16px for option buttons and effort rows; 14px for toasts and blocks inside sheets; 12px for fields; 10px for hour rows and temperature links; 20px for sheets.

Flags are flat on the pole side and rounded 12px on the far side, and fly toward the middle of the screen. The best-time pennant is a plain triangle. The logo is a two-peak ridge in the current text colour with a magenta pennant on the higher summit.

## Components

### Terrain Scene (signature)
The chosen day stands at full height as the nearest ridge, drawn in WebGL2.
- **Height:** the best hour still ahead is always the day's highest point. How tall it is depends on how good that hour really is, so a rough day is low hills. The hour under way can still be run but never tops 90% of the summit.
- **Hours that are over:** flat ground, faded and fogged. There is nothing left there to aim for.
- **Later days:** ridges behind at 42% height, pushed into haze, so only the chosen day has a skyline.
- **Contours:** thin lines at equal steps of height. They fade while the camera travels.
- **Light:** the sun crosses from sunrise to sunset as the hour changes. Night has moonlight.
- **Fallback:** without WebGL2, three flat silhouettes from the same heights.

### Flag and Scrubber (signature)
The scene is a real range input covering the terrain and axis, so touch, mouse, arrow keys and screen readers all work. Vertical swipes still scroll the page.
- **Chosen hour:** a pole and dot standing on the ground, with a pill naming the hour. Navy with white text by day, white with navy text at night.
- **Best hour chosen:** the pill turns magenta and reads "Best time, 8 AM".
- **Another hour chosen:** the summit keeps a small magenta pennant on its own pole.
- **Axis:** best is a magenta pill, chosen is a navy pill (light in the dark theme), other suggested times are ringed.
- **Focus:** a 3px outline inside the scene in the sky's text colour.

### Suggested Times
Up to a few options in day order: a label, the hour, and "Best" or what makes it worse. Outlined in Field Edge at 16px corners; the chosen one fills navy. The reason sits under the verdict, not here. The "Plan around a 9 to 5" switch shows on weekdays.

### Pace Rows
Five 56px rows: a radio mark and effort name, an editable pace field, and today's adjusted pace. The chosen row takes the magenta wash, a filled mark and `aria-pressed`, and re-dresses the kit. A bad entry gets an error border and a message in the reserved line.

### Buttons
- **Primary:** navy pill, mist text, 48px tall, 24px side padding; 90% opacity on hover; deep mist with muted text when disabled.
- **Secondary:** 1px navy outline, 44px tall, filling navy on hover.
- **Text:** magenta label with a 44px hit area; deep mist on hover where it has padding.
- **Press:** scales to 0.97 over 120ms.
- **Focus:** 3px outline in navy (`night-ink` in dark), 2px away; in the scene it takes the sky's text colour.

### Tabs, Chips and Switches
- **Day tabs:** a scrolling row of 44px pills; the active day is navy.
- **Chips:** hairline pills in the run log; selected chips fill navy.
- **Segmented control:** a deep mist track with a raised mist selected pill.
- **Switch:** 56 by 32px inside a 44px target; Field Edge when off, navy when on.

### Hazard Marks
Amber diamond for caution and warning, red octagon for danger, outlined circle for information. Each is followed by a title. When there is nothing to report the row says "No warnings" with a check.

### Inputs
48px tall in sheets and 44px in pace rows, 12px corners, Field Edge border, raised mist fill, 16px text. Focus turns the border to the outline colour.

### Sheets and Drawers
Bottom sheets with snap points on phones, right-side drawers from 1024px, both from halo-ui-react and loaded lazily. Raised mist, 20px corners, hairline edge, no blur or gradient coats. A 44px round close button sits beside the title. The hour list fills the chosen row navy, tags "Best" in magenta and "Good" with an outline, and draws a bar for how good each hour is.

### Kit and Conditions
Ruled definition lists with a quiet label and a bold value, no boxes. The kit sits on the sky beside the verdict; on phones it is one tappable line with a shirt icon that opens the kit sheet. "I run hot" sits under the efforts, since both change the kit.

### Navigation
The header sits on the sky and scrolls away with it. The wordmark's text hides below 400px. The location chip and settings button are 44px. The phone dock has three 56px icon and label buttons over a solid mist ground with a hairline top.

### Ridge Header (content pages)
Guides, How it works and the 404 page open on a still SVG ridge: sky, two back ranges, a contoured near slope and the page title above. It ships no scripts.
- **Snow line:** each temperature guide passes its temperature. Snow is absent at 40°F and above, covers the slope at 0°F, and creeps down in between.
- **Season:** in the light theme, 40°F and below gets a pale winter sky, and 70°F and above gets a warm sky and dry slopes.
- **Flag:** only the 404 page plants one on the summit.

### Loading and Error
Both keep the still sky. Loading shows quiet blocks where the verdict and rows will be. Errors name the problem at verdict size and offer "Try again".

### Motion
Sky colours ease over 420ms, the flag slides over 180ms and settles onto the ground over 420ms, and changing day glides the camera across the ridges at no more than four days a second. The scene stops drawing once it settles. Under `prefers-reduced-motion`, the scene, sky and flag jump straight to the new hour, and press and skeleton effects are off.

## Do's and Don'ts

### Do:
- **Do** keep higher ground meaning a better hour, with the best hour ahead as the summit.
- **Do** keep hours that are over flat, and later days low and in haze.
- **Do** mark the chosen hour with a navy or white pill, and the best hour in magenta.
- **Do** give any changing line above the scene a fixed slot, and test it by dragging across the whole day.
- **Do** make controls at least 44px, with a visible 3px `:focus-visible` outline.
- **Do** meet WCAG 2.2 AA: 4.5:1 for text and 3:1 for control edges, in both themes and against both day and night skies.
- **Do** say in words anything shown by colour or height.
- **Do** give every movement a reduced-motion path.
- **Do** write copy with commas, full stops and "to" for ranges, as in "Run 8 to 9 AM".

### Don't:
- **Don't** invert the terrain or use height for temperature, effort or anything else.
- **Don't** fill the chosen hour, tabs, chips or primary buttons with magenta.
- **Don't** let the verdict or other text overlap the peaks.
- **Don't** use middots or em dashes in copy.
- **Don't** use decorative glass, gradient text or uppercase kicker labels.
- **Don't** lead with a giant temperature or stack weather cards.
- **Don't** use amber or red outside hazard marks and errors.
- **Don't** add a second typeface.
