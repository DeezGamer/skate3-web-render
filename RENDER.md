# Render deployment

This repository hosts the unofficial Skate3Web browser build from Igu2012/skate3web. It is a community engine rewrite, not the complete retail console game.

- Service type: Static Site
- Branch: main
- Build command: `node tools/parks/build.mjs`
- Publish directory: `docs`
- Blueprint: `render.yaml`

The build uses Node.js 22.7+ and curl, with no npm dependencies. It keeps the prebuilt runtime, fixes the original Mega Park spawn, generates 27 original courses, and adapts the pinned upstream Feature Park for the browser. It writes previews, overhead maps, validated physics offsets, travel destinations and content hashes into the published catalog. See ATTRIBUTION.md for the sources.

To build offline, supply the pinned original Feature Park as the second argument to `node tools/parks/build.mjs docs path/to/blender_bake_showcase.skate`. The script checks the source digest in either mode.

## Playing
Use a desktop browser with WebGPU and an available graphics adapter. Choose a park and select **Start skating**. A keyboard or gamepad is required. Initial loading downloads approximately 155.6 MB for Start Park, including the shared game files.

- **WASD** steers and the **arrow keys** control trick flicks.
- **Space** pushes. **E**, **Left Shift** and **F** correspond to B, X and Y.
- **Z** and **C** operate the triggers. **Q** and **Y** operate the bumpers.
- **R** or the top-right **Restart** button reloads the current park at its start. The loader reuses cached files where available.
- **P** or **Escape** opens the session menu. **Enter** opens engine settings.
- **T** toggles Slow Motion at the selected speed in solo play.

Open **Mods** before skating or pause during a solo run. Select a preset or adjust individual sliders. Changing physics restarts the park. Slow Motion and Color Shift can be applied while resuming. Saved settings stay on this device, and online rooms use stock physics.

The park dropdown also offers **Open .skate file** in solo play. It reads a compatible SKATE14 or SKATE15 park locally. Console DLC packages are unsupported.

## Free skate and jump parks

Choose **Park map** for a top-down view of Metro Exchange, Pine Ridge, Carnival Pier, Dust Circuit, Crown Mega Park, Civic Square, Freight Harbor or Mirage Resort. Select a numbered pin or its matching spot name. Each park connects six starting spots on one continuous deck. In Crown Mega Park, the main drop and the west tower meet in the arena between the bowls, stairs and spine court. The previous Mega Park remains in the full park list.

Dragon Peaks, Sunset Keys, Rocket Works and Prism Falls each have four jump lines. On park select choose **Pick a line** and start from the top or the halfway deck. The chart shows elevation and the dot marks the midpoint. The jump counts cover the distance remaining from each start.

During a run press **P** and select **Teleport**. Switch between **Free skate** for 48 spots and **Jump lines** for 32 starts. Choosing one reloads the park, keeps saved settings and sets the **R** restart point. Press **Enter** and choose **Teleport** in the engine menu for instant travel inside the current park. This leaves the restart point unchanged.

The loader applies the spawn and the current park's destinations to in-memory session copies. The original downloads stay cached. After preparing a build, run `node --test tools/parks/test.mjs tools/parks/*.test.mjs`. Set `PARK_PACK_DIR` to test a different publish directory.

## Map maker

Select **Remix park** on Metro Exchange, Pine Ridge, Carnival Pier or Dust Circuit. You can also choose **Templates** in the editor. Each copy gets its own save when you edit it or press **Save**. The original park keeps its six teleport destinations. Each custom build uses your start flag.

Choose from 24 piece types and three lot sizes. The largest floor measures 310 × 350 m and the limit is 240 pieces. Legacy saves open on the classic floor. Downsizing requires the pieces and the start flag to fit.

- Search **Pieces** to add something. Use **In park** to select an object even when another object hides it.
- Shift-click several pieces or press **B** to drag a selection box. Press **F** to focus. Move, paint, duplicate, rotate and undo whole sections together.
- **Snap edges** lines up opposing edge centers. Hold **Alt** to bypass snapping. **Repeat placement** keeps the current piece ready until you press **Esc**.
- Use **Set on platform** when a platform or grind box is under the entire selected piece. The lift follows the support height at the time of the click.
- **My parks** exports editable project JSON and playable .skate files. Open .skate files through the game’s park list. Keep the project file for future edits.

## Provenance
Engine source is in `engine/`, park tooling is in `tools/parks/`, and the publish directory is `docs/`. See ATTRIBUTION.md for credits and the Feature Park license.
