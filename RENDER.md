# Render deployment

This repository hosts the unofficial Skate3Web browser build from Igu2012/skate3web. It is a community engine rewrite, not the complete retail console game.

- Service type: Static Site
- Branch: main
- Build command: `cp ATTRIBUTION.md docs/ATTRIBUTION.md`
- Publish directory: `docs`
- Blueprint: `render.yaml`

The prebuilt WebAssembly runtime and nine park files are included, so deployment does not require compiling Rust.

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
The upstream README and ATTRIBUTION.md are retained unchanged. Engine source is in `engine/`; the deployed files are in `docs/`. See those files for project credits, asset provenance, build instructions and limitations.
