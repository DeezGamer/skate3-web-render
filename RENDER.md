# Render deployment

This repository hosts the unofficial Skate3Web browser build from Igu2012/skate3web. It is a community engine rewrite, not the complete retail console game.

- Service type: Static Site
- Branch: main
- Build command: `node tools/parks/build.mjs`
- Publish directory: `docs`
- Blueprint: `render.yaml`

The build uses Node.js 20+ and curl, with no npm dependencies. It keeps the prebuilt runtime, fixes the original Mega Park spawn, generates three new courses, and adapts the pinned upstream Feature Park for the browser. It writes previews and content hashes into the published catalog. See ATTRIBUTION.md for the sources.

To build offline, supply the pinned original Feature Park as the second argument to `node tools/parks/build.mjs docs path/to/blender_bake_showcase.skate`. The script checks the source digest in either mode.

## Playing
Use a desktop browser with WebGPU and an available graphics adapter. Choose a park and select **Start skating**. A keyboard or gamepad is required. Initial loading downloads approximately 155.6 MB for Start Park, including the shared game files.

- WASD: left stick / movement
- Arrow keys: right stick / trick flicks
- Space: push
- E / Left Shift / F: B / X / Y
- Z / C: triggers
- Q / R: bumpers
- Enter / Escape: game menu

## Provenance
Engine source is in `engine/`, park tooling is in `tools/parks/`, and the publish directory is `docs/`. See ATTRIBUTION.md for credits and the Feature Park license.
