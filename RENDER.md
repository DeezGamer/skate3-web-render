# Render deployment

This repository hosts the unofficial Skate3Web browser build from Igu2012/skate3web. It is a community engine rewrite, not the complete retail console game.

- Service type: Static Site
- Branch: main
- Build command: `node tools/parks/build.mjs`
- Publish directory: `docs`
- Blueprint: `render.yaml`

The build uses Node.js 22.7+ and curl, with no npm dependencies. It unpacks the browser engine, verifies its size and SHA-256 prefix, fixes the original Mega Park spawn, generates 32 original courses, and adapts the pinned upstream Feature Park for the browser. It writes previews, overhead maps, validated physics offsets, travel destinations and content hashes into the published catalog. See ATTRIBUTION.md for the sources.

To build offline, supply the pinned original Feature Park as the second argument to `node tools/parks/build.mjs docs path/to/blender_bake_showcase.skate`. The script checks the source digest in either mode.

The engine build uses the Rust source under `engine/` and wasm-bindgen 0.2.127. To regenerate it, run `cargo build -p skate-game --bin skate3rust --profile web --target wasm32-unknown-unknown --no-default-features --locked` in that directory. Run `wasm-bindgen --target web --no-typescript --out-dir ../docs --out-name skate3rust target/wasm32-unknown-unknown/web/skate3rust.wasm` there. From the repository root, run `gzip -n -6c docs/skate3rust_bg.wasm | split -b 3145728 -d - engine/web-runtime/skate3rust.wasm.gz.` and update the engine size and first 16 SHA-256 characters in `docs/pack.json`. The build currently expects four chunks. Run the park build before serving the site.

## Playing
Use a desktop browser with WebGPU and an available graphics adapter. Choose a park and select **Start skating**. A keyboard or gamepad is required. Initial loading downloads approximately 155.6 MB for Start Park, including the shared game files.

- **WASD** steers and the **arrow keys** control trick flicks.
- **Space** pushes. **E**, **Left Shift** and **F** correspond to B, X and Y.
- **Z** and **C** operate the triggers. **Q** and **Y** operate the bumpers.
- **R** or **Back to start** teleports your skater to the selected start, keeping the loaded world, mods and session in place.
- **P** or **Escape** opens the session menu. **Enter** opens engine settings.
- **T** toggles Slow Motion at the selected speed in solo play.

Open **Mods** before skating or pause during a solo run. Select a preset or adjust individual sliders. Changing physics restarts the park. Slow Motion and Color Shift can be applied while resuming. Saved settings stay on this device, and online rooms use stock physics.

The park dropdown also offers **Open .skate file** in solo play. It reads a compatible SKATE14 or SKATE15 park locally. Console DLC packages are unsupported.

## Finding parks and practicing

**Browse parks** or **/** opens the gallery. Search park names, jump lines, terrain features and spots. Use the star on any card to keep a favorite. Recent parks, preferences and personal bests are saved on this device when storage is available.

- **M** sets the session marker on clear ground. **G** goes to it. These share the controller marker and leave **R** unchanged.
- **N** advances to the next start on the selected jump line and loops to the top after the last one.
- **H** toggles the speed and progress display. Switch speed units or review session goals in the pause menu. On free-skate maps the white arrow shows where you are and the yellow dot shows the marker.
- **P → Teleport** moves between starts in the current park without loading the page again. Changing parks still loads the new course.

Jump-line timing starts when you ride forward across the start five metres past the selected drop-in. Ride over the checkered finish on your board. You can switch lines across the connecting decks. Using your marker or taking a shortcut by teleporting ends the attempt. Press **R** to try again. Times use the simulation clock. Personal bests and splits are tracked separately for each start, park version and physics setup.

## Long mega parks

- **Fireline Ridge** runs for 16 km down a 2,299 m drop. Its 262 launch tables are spread across four lines with additional side channels and skate islands. Start at the top or at 4, 8 or 12 km.

- **Atlas Mega Park** spans 12 km with a 1,612 m descent and 191 jumps across four lines. Pick **Altitude** for big air, **Switchback** for slaloms, **Rim Runner** for halfpipes or **Iron Trail** for grinds. You can also branch out into either side valley. The starts are at the top and 3, 6 and 9 km.
- **Neon Divide** spans 8 km with a 1,100 m descent through a night skyline. Its four lines offer 128 jumps. Start at the top or at 2, 4 or 6 km.

Select **Pick a line** on the park card or use **P → Teleport → Jump lines**. Each button shows the remaining jump count for that line. Ride across a shared flat deck every kilometre to switch lines without loading another park. Press **R** to return to your chosen marker.

## Sunstone Mesa

The 3 km × 3 km world includes 25 starts. Explore the high rim, wind farm, old town, quarry and oasis. Start at **Sun Gate** for the 96 m roll-in or select **The Chute** to ride the 120 m full pipe.

## Skybreak Coast

Open **Skybreak Coast** from the park list and choose **Start skating** for the 382 m summit. Follow the gold markings down the 2.28 km main route and turn onto a side avenue to explore. The five terraces share one continuous 2.4 km × 2.4 km map. Each has five starts.

Use **World map** before dropping in or **P → Teleport → World** during a run. Select a district or hover over a pin to see its spot names. **R** teleports you back to the selected start. For instant travel on the same map, open **Enter → Teleport**. Skybreak Coast is a built-in world beyond the dimensions of the map maker.

## Free skate and jump parks

Choose **Park map** for a top-down view of Metro Exchange, Pine Ridge, Carnival Pier, Dust Circuit, Crown Mega Park, Civic Square, Freight Harbor or Mirage Resort. Select a numbered pin or its matching spot name. Each park connects six starting spots on one continuous deck. In Crown Mega Park, the main drop and the west tower meet in the arena between the bowls, stairs and spine court. The previous Mega Park remains in the full park list.

Dragon Peaks, Sunset Keys, Rocket Works and Prism Falls each have four jump lines. On park select choose **Pick a line** and start from the top or the halfway deck. The chart shows elevation and the dot marks the midpoint. The jump counts cover the distance remaining from each start.

During a run press **P** and select **Teleport**. Choose **World** for 50 starts, **Free skate** for 48 spots, or **Jump lines** for 80 starts. Choosing a different start updates the **R** destination. Choosing your current start teleports you directly. Press **Enter** and choose **Teleport** in the engine menu for instant travel inside the current park. This leaves your chosen start unchanged.

The loader applies the spawn and the current park's destinations to in-memory session copies. The original downloads stay cached. After preparing a build, run `node --test tools/parks/test.mjs tools/parks/*.test.mjs`. Set `PARK_PACK_DIR` to test a different publish directory.

## Map maker

Select **Remix park** on Metro Exchange, Pine Ridge, Carnival Pier or Dust Circuit. You can also choose **Templates** in the editor. Each copy gets its own save when you edit it or press **Save**. The original park keeps its six teleport destinations. Each custom build uses your start flag unless you pick another clear drop-in.

**Generate a line park** creates a new editable park on the 1.2 km lot. Pick one to four lines, a terrain style, environment, layout number and drop height. The preview updates before you create a park. Reuse the same settings and layout number for an identical design. Each run starts with a double mega ramp. All generated pieces can be selected, moved and resized like any other piece.

Use **P → Teleport** while playtesting to switch between clear roll-ins, mega jumps and double mega ramps. Up to 12 destinations, including the start flag, appear on the local plan. **R** uses the most recently chosen drop-in. The editable project keeps its original flag. A standalone .skate download uses the flag.

Choose from 30 piece types and four lot sizes. The Mega lot measures 420 × 1,200 m and the limit is 240 pieces. Legacy saves open on the classic floor. Downsizing requires the pieces and the start flag to fit.

- Search **Pieces** to add something. Use **In park** to select an object even when another object hides it.
- Shift-click several pieces or press **B** to drag a selection box. Press **F** to focus. Move, paint, duplicate, rotate and undo whole sections together.
- **Snap edges** lines up opposing edge centers. Hold **Alt** to bypass snapping. **Repeat placement** keeps the current piece ready until you press **Esc**.
- Use **Set on platform** when a platform or grind box is under the entire selected piece. The lift follows the support height at the time of the click.
- **My parks** exports editable project JSON and playable .skate files. Open .skate files through the game’s park list. Keep the project file for future edits.

## Provenance
Engine source is in `engine/`, park tooling is in `tools/parks/`, and the publish directory is `docs/`. See ATTRIBUTION.md for credits and the Feature Park license.
