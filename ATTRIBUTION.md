# Attribution and provenance

- Engine: [andrewnakas/skate-3-rust-engine, `cleanroom-web` branch](https://github.com/andrewnakas/skate-3-rust-engine/tree/cleanroom-web).
- Data and assets: the [Clean pack 2026-10-11 release](https://github.com/andrewnakas/skate3-cleanroom/releases/tag/clean-pack-2026-10-11) from [andrewnakas/skate3-cleanroom](https://github.com/andrewnakas/skate3-cleanroom). The release states that visual and audio assets were regenerated and do not include files identical to the retail data.
- The project README credits the KenneyPark skatepark to Kenney's Mini Skate Kit (CC0) and the Freestyle MX bike to mx-3d's KTM 450 EXC model (CC BY 4.0).
- The non-photo park-card illustrations in `engine/web/map-art.js` are original SVG artwork for navigation only. They are illustrative previews, not screenshots or exact renders of the game maps.
- The Start Park card photo is a frame from BenedictPlays’ original Skate 3 gameplay video [Skate 3: Basic Training/Getting Started (PS3 Gameplay)](https://www.youtube.com/watch?v=YRXfuF291_k&t=55s), at 00:55.
- The Black Box Park card photo is from [Skate 3: Black Box Park DLC - All Challenges! (PS3 Gameplay)](https://www.youtube.com/watch?v=LlPcuxB5-0A). The Maloof Money Cup card photo is from [Skate 3: Own the Lot - Maloof Money Cup (PS3 Gameplay)](https://www.youtube.com/watch?v=lJIMvnZ-b1o).
- The Mega Park card photo is from [Super Ultra Mega Park on Skate Wiki](https://skate.fandom.com/wiki/Super_Ultra_Mega_Park). The wiki describes community content as CC BY-SA unless otherwise noted; the individual image’s license was not identified.
- These are reference captures from the retail game, not screenshots of this clean-room web build. The YouTube sources did not state a reuse license or permission; all rights to the game footage remain with their respective owners, and attribution does not grant a license.
- The project describes itself as unofficial and not affiliated with EA. Skate 3 and related marks belong to their respective owners.

The repositories do not expose an SPDX license in the GitHub metadata consulted. This file is attribution only and grants no additional license; consult the terms and notices in the source repositories and pack.

## Browser park expansion

- Feature Park is the original first-party [Blender Feature Park](https://github.com/SK8-ENGINE/SK8-Engine/blob/311cd40e8a8f2c824586e4485f79d8aee8dcde8b/maps/blender_bake_showcase.skate) from the SK8-Engine project. This build omits its unsupported moving return door and turns the starting view toward the course. Its project license appears below.
- Summit Run, Switchyard Plaza and Riverpipe are original layouts. Their references were the big air course at Woodward West, the [Glenhaven Park street area](https://www.portland.gov/parks/glenhaven-park), and the [David Armstrong Extreme Park full pipe](https://louisvilleky.gov/government/parks/park-list/david-armstrong-extreme-park). None of the three is a scale replica.
- Canyon Rush, Neon Basin, Skyline Gap and Snake Run are original layouts made for this site.
- Cloudbreaker, Glacier Run, Tidal Loop and Voltage City are original mega parks. The map maker includes an editable original starter layout called Breakwater.
- Orbit Station, Ember Crater, Market Steps and Hangar Eleven are original fan parks created for this site. They contain no retail DLC maps.
- Dragon Peaks, Sunset Keys, Rocket Works and Prism Falls are original jump parks. Each has four routes with top and midpoint starts. Each elevation graph uses the points that define the rideable ramps.
- Crown Mega Park, Civic Square, Freight Harbor and Mirage Resort are original free skate parks. Their overhead maps project the playable geometry and the six authored start positions in each park. Crown Mega Park has its own stadium layout and leaves the previous Mega Park available separately.
- All 24 expansion previews use the playable meshes and simplified lighting.
- The corrected Mega Park start uses the [documented stadium locator](https://github.com/JohnUzoka/skate-3-rust-engine-nx/blob/HEAD/docs/hails-additions/04-map-spawns.md), checked against the collision data in this build.

### Feature Park project license

MIT License

Copyright (c) 2026 Skate 3 Custom Engine Layer contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of the original Custom Engine Layer software and associated documentation
files (the "Software"), to deal in the Software without restriction,
including without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to permit
persons to whom the Software is furnished to do so, subject to the following
conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

This license applies only to original project-owned additions. It does not
relicense Skate3Recomp, rexglue, third-party dependencies, Electronic Arts
game data, or assets embedded by map authors.
