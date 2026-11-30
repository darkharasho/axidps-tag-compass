# Tag Compass

An [axidps](https://github.com/darkharasho/axidps) plugin that always points to your commander,
and marks downed squad mates so you can find who needs a revive.

![Tag Compass: the arrow pointing to the commander, 2,227 units away and 354 above you](media/compass.png)

## What it does

- **Tag Compass** is a small dial whose arrow points to your squad's commander. Straight up means
  where your camera is looking. Under it:
  - the distance, in game range units (so 1,200 is a 1,200-range skill) or in metres;
  - ▲ or ▼ with the height difference when the tag is above or below you.

  Close to the tag it dims and says "On tag". When the commander moves out of range, the arrow
  greys and keeps pointing where they were last seen.
- **Downed markers:** a ring labelled "Down" over each downed squad mate, drawn in the game world
  up to 90 metres away. Dead squad mates can be marked too, and the markers can be limited to
  your own group.

### Settings

In the plugin's cog in the hub:
- **Point when farther than:** 0, 600, 1,200 or 2,500 range. Closer than this the compass rests.
- **Distance in:** game units or metres.
- **Mark downed squad mates:** on by default.
- **Mark dead squad mates:** off by default.
- **Markers only for my group:** off by default.
- **WvW only:** no arrow and no markers outside WvW.

## Why it needs `position` and `world`

- `position` gives the plugin your position, your camera and, with `squad`, where your squad
  mates are, so it can point to the commander. It never includes anyone outside your squad or
  party. Shown to you as "Reads your position and camera" and "Sees where your squad mates are".
- `world` lets the plugin ask axidps to draw the markers over the game world. The plugin names
  the squad mate; axidps draws the marker. Shown to you as "Draws over the game world".
- `squad` (basic) says who the commander is and who is downed. `game` (basic) says whether
  you're in WvW.

The plugin has no network access and stores nothing but its settings.

## Needs

axidps 1.0.12 or later keeps the downed markers up to date while the compass window is closed.
With an older axidps, keep the window open or a marker can stay after a revive.

## License

MIT
