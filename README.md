# KodeAI

A browser workspace for Roblox Luau and 3D assets. Write scripts, keep project instructions, inspect compiler results and export geometry without a paid inference service.

## Start

The ZIP is a flat static site. Extract the files together. For a GitHub Pages deployment, the files sit directly at the root of the publishing branch with index.html at the top. In Pages, use **Deploy from a branch**, the chosen branch and **/(root)**. Open the published HTTPS page. On a computer, a local static server also works. From the extracted directory with Python installed, run `python -m http.server 8080 --bind 127.0.0.1` and open [localhost](http://127.0.0.1:8080/). Opening the HTML directly from a file manager won't load the modules correctly.

No build, account inside the app, API key, runtime CDN or AI backend is required. The app and inference engines are included. The model weights are separate.

1. To try it immediately, select **Script a sliding door**, **Design a health bar** or **Model a lunar scout**. The eight built-in Luau starters and twelve mesh designs work before loading a model.
2. For open-ended requests, choose **Set up AI** and a model. Try **Lite** on iPad or **Balanced** on a computer. Use **Download and load** on Wi-Fi. The first download can take a few minutes. Keep the tab open. For manual loading, use the model link in setup and open the trusted GGUF file from Files.
3. Send a request. Use **Auto** for starters, edits to a mesh, or a general request. Choose **Luau** to explicitly request code from the model, **Mesh** to focus on shapes or **Ask AI** for an explanation. The arrow sends on touch screens. On desktop, Enter sends and Shift+Enter adds a line.
4. Open the folder button in the header for persistent project instructions. Use **Export backup** before moving devices, resetting or clearing browser data. **Import** replaces the current project after confirmation.

## Model choices

| Qwen2.5-Coder Instruct Q4_K_M | Download | Suggested use |
| --- | --- | --- |
| 0.5B Lite | 491 MB | Short tasks, lower-memory devices |
| 1.5B Balanced | 1.12 GB | Everyday edits on PCs |
| 3B Large | 2.10 GB | More capable computers with RAM to spare |

KodeAI is a custom app with its own Roblox instructions, tools, project memory and checks. Qwen is an existing model family. Its weights are unchanged. The models can be slow, repeat themselves, miss instructions or invent Roblox APIs. Review the result. The app adds no subscription, credit meter or daily message limit. Download bandwidth, RAM, disk space and the model context window still matter. Lite uses a 4,096-token context. Larger models use 6,144. The most recent turns that fit are included. If the input is too big, include only the relevant file or section.

The CPU path is the default. WebGPU is optional and depends on browser and device support. Turn it off if loading fails. On iPad, close other heavy tabs or switch to Lite if the browser reloads. Larger iPads can try Balanced. Device testing is essential before relying on a particular model size.

## Scripts and checks

- Attach a Lua or Luau file with the paperclip, or choose **Use in chat** in the editor. Attachments go to the local model. Generated revisions get a separate filename. Select a script in the file picker, then copy or download it.
- The **Check** button compiles Luau in a worker. Each recognized generated code block is checked. The app tries one automatic repair of a model syntax failure if space permits. **Checks** shows actual results, review hints and appropriate next steps.
- **Run** can execute trusted plain Luau and assertions for up to eight seconds. It cannot provide Roblox services. The unmodified door, sprint and health starters run scripted simulations with stand-in services instead. Any code changes invalidate those simulations. Other Studio scripts should be compiled and then play-tested in Studio.
- **Preview** on unmodified inventory and health starters opens a browser design mockup. The inventory uses sample items here. In Roblox it uses Backpack Tools.
- Use Script for server code and LocalScript for client code. Follow the placement guidance, create named objects, then test with multiple clients. A successful compile only establishes valid syntax. Studio still determines whether the APIs, permissions, objects, assets and replication behave correctly.

## Mesh lab

Drag to orbit, scroll or pinch to zoom. Switch to wireframe, recenter the camera or download a transparent PNG of the current view. Select a design, level of detail and colors. **Advanced** changes scale and lets you supply a custom list of solids. **Undo** retrieves the previous mesh settings.

Try "Make a high detail purple stag beetle with gold trim" or "Make a blue UFO with mint lights". The built-in designs are procedural. Their supported edits include colors, scale and detail. For other subjects, the model plans parts and the app positions them. Free-form results are experimental, especially on Lite. A custom request can produce only a rough blockout. The tool does not create rigged characters, production UV layouts or detailed painted textures.

Advanced custom data uses a list of rows. Supply the shape, hex color, X/Y/Z position, width/height/depth and optional X/Y/Z rotation in degrees. Up is positive Y. Use up to 40 solids. A small example follows.

```json
[
  ["box","#15273a",0,0,0,2,0.35,2],
  ["orb","#218adb",0,0.92,0,1.6,1.6,1.6],
  ["ring","#ffd291",0,0.9,0,2,2,0.13,90,0,0]
]
```

**Export GLB** serializes the preview geometry. A design can have several mesh groups. The exporter groups solids by material and part and caps each group below 20,000 triangles. Open the file in Roblox Studio's 3D Importer and inspect scale, surface appearance, collisions and any warnings before publishing. Studio may render materials differently. The geometry is static. Avatar items have additional requirements.

## Saving and privacy

The app caches its static files on a supported HTTPS origin or localhost after first load. Local storage holds one project, including chats, notes, scripts and mesh settings. Model downloads use origin-private storage where supported. Choose **Load saved model** when reopening. If browser storage is unavailable or has been cleared, select the GGUF again. A manually opened model is loaded for this session. Backups omit weights. No automatic cloud sync.

Only share an origin with sites you trust. Keep passwords, access tokens and private keys out of prompts, code and backups. Hosting and model downloads involve ordinary network requests. Prompts and scripts are processed in the browser. Review all code before running it.

## Files and modification

- Edit ai.js for the Roblox instructions and generation settings, kits.js for script starters and checks.js for test cases.
- geometry.js and view.js contain the modeling and rendering logic. main.js connects the workspace, local model and autosave. runner.js isolates the Luau checks.
- engine.js, graphics.js and luau.js are locally bundled libraries. The two WASM files support different browser capabilities. See THIRD_PARTY.txt for notices.
- On deployment changes, update the CACHE version in sw.js so returning devices receive new static files.
- The included screenshots show the actual running app. See QA.md for tested behavior and limitations.

[Pages configuration](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [Roblox geometry specifications](https://create.roblox.com/docs/art/modeling/specifications) · [Qwen models](https://huggingface.co/Qwen/Qwen2.5-Coder-1.5B-Instruct-GGUF)

