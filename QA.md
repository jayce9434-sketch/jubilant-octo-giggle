# KodeAI test report

## Verified in Chromium

| Test | Result |
| --- | --- |
| Desktop 1440 x 960, touch 1024 x 768, portrait 820 x 1180, phone 390 x 844 | App loaded at all four sizes. Checked responsive layouts and touch navigation. |
| Project backup and restore | Renamed a project, saved instructions, exported JSON, edited code and restored the saved version. |
| Local inference | Loaded official Qwen2.5-Coder Instruct Q4_K_M 0.5B and 1.5B files and obtained real code completions. A plain Luau doubling example printed 42 for input 21. |
| Offline | After cache activation, blocked the network, reloaded, reopened the project and compiled a new starter. Saved Lite weights reloaded and answered offline using the compatibility build. |
| Script starters | All eight compiled using Luau. Door, health and sprint also passed their mocked event cases. |
| Error handling | Deliberate syntax error detected. Plain Luau assertion and output capture passed. An endless loop stopped at the worker timeout. Missing print and assert calls and duplicate function names produced review hints. |
| UI | Health mock changed to red at 19 percent. Inventory mock equipped a sample item. |
| Mesh lab | All twelve designs at three detail levels exported. The glTF validator reported zero errors and zero warnings for all 36 GLBs. Triangle totals matched the preview geometry. Largest individual group had 18,720 triangles. |
| Downloads | Browser downloaded a GLB, a transparent PNG and project JSON. Also tested custom shape data and Undo. |
| AI mesh experiment | Generated a part plan with Lite, converted it to solid shapes and exported a GLB. A model can misinterpret commands or repeat parts. |
| Package | Flat root. Five screenshots captured from the running build. No model files in the archive. |

## What still needs device or game testing

- Tested touch viewports in Chromium. This is not a physical iPad or a Safari performance benchmark. The compatibility engine was exercised with the main browser's JSPI detection disabled.
- Tested with downloaded weights using the file picker and a local HTTP copy of the official model bytes for streaming and cache tests. A public Pages deployment, cross-origin model hosting in the user's browser, WebGPU and the 3B option were not tested.
- A successful compile does not prove correct behavior. In one run Lite returned valid Luau but omitted a requested print call. The app flags some such omissions. Its automatic repair attempt targets syntax errors. It cannot guarantee that every command is followed.
- The browser does not contain Roblox Studio. Live replication, physics, real Studio imports, mobile performance and interactions in a published experience have not been verified.
- Custom meshes are procedural drafts from model-selected parts. They can be rough. Review mesh scale, normals, intersections, materials and detail before use. The previews show actual generated geometry.

## Included screenshots

1. 01-KodeAI.png shows the desktop workspace and rendered beetle.
2. 02-Luau.png shows the editor and generated door starter.
3. 03-Health.png shows the interactive health mockup.
4. 04-Checks.png shows the local checks and simulations.
5. 05-Tablet.png shows the portrait touch layout and high detail UFO.

