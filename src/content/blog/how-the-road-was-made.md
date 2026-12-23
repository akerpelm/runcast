---
title: "How We Turned a Running Forecast Into a Road"
description: "Should I Run shows the weather as a real road seen from above, with the hour painted on it. Here's how the sun, rain, snow and runners get there."
publishDate: 2026-12-23
author: Should I Run Team
tags: ["behind the scenes", "design", "weather"]
draft: false
---

When you open [Should I Run](/), you're looking down at a road. The hour is painted on it in big white numbers. Next to it is what to wear. Below that is a crossing with 24 stripes, one for each hour of the day, and the yellow one is the best time to run.

It's a weather forecast, but we wanted it to look like the run you're about to do. Here's how it works.

## Why a Road?

One design we tried drew the day as a mountain. It was tidy, but it didn't make anyone want to go outside. We also tried big runners dressed for the hour, but the faces took over and the forecast got lost.

Looking down from above fixed both problems. You see caps, shoulders, strides and shadows. The road already has a way of telling people things quickly, too: paint. Road markings are large, short and white, which is just what you need when you're half awake and looking for your shoes.

That gave us a few rules. White paint is information. Yellow means best or chosen, and nothing else. The lettering is Overpass, a typeface based on American highway signs.

## The Shadows Follow the Sun

The light on the road comes from the hour you pick. We work out the sun's height from your latitude, the date, and that day's sunrise and sunset. Then we light the scene from that angle.

So the shadows are long at 7 AM and short at noon, and a December noon still has longer shadows than a June one. Clouds soften them. After dark, a street lamp takes over, and any runner who should be wearing a headlamp gets one that lights the road ahead.

## Rain, Puddles and Snow

If rain is forecast, the tarmac darkens and puddles form. They reflect the runners going past. Drops make rings, and shoes kick up water.

Snow stays on the ground after it stops falling, because real snow does. If it snowed in the last 24 hours and hasn't been above 34°F since, the road is still white. The paint would be buried, so we clear a patch around it, as if someone had been out with a shovel.

The surface itself starts from photographs of real asphalt and snow from Poly Haven, a free library. If you tile a photo like that, the eye spots the repeat right away. We mix three overlapping patches from random places in the photo, so the pattern never shows.

## The Runners Are Information Too

The runners wear what the page is telling you to wear, with some personal taste mixed in. They move at different paces, and bad weather slows them by the same share it slows you.

Their number means something as well. A great hour has a busy road. As the hour gets worse, people drop off, and in the worst hours the road is empty.

## Making It Quick

A 3D scene is a lot to load when all you want to know is whether to bring gloves. So the page doesn't wait for it. A still picture of the road shows first, with the hour and kit already painted on, and you can use everything straight away. The moving road fades in when it's ready.

After that, most of the work is avoiding work:

- The road surface is drawn once for each hour and saved. Each frame only has to light it.
- If your phone can't keep up, the picture gets slightly less sharp instead of stuttering.
- When you scroll past the road, it stops drawing.
- If your device asks for less motion, the runners hold still.

The paint is a picture, so screen readers can't read it. Everything painted on the road is also in the page as normal text.

## What Didn't Change

The road is new, but the advice underneath works the same way. The best hour still comes from temperature, dew point, wind, rain and daylight, and you can read how that affects your pace in our guides to [heat](/blog/running-pace-heat-adjustment/) and [wind](/blog/running-in-wind/).

[Pick an hour](/) and drag it from noon to night to watch the light change.
