# Portfolio redesign

This is a redesigned, bilingual (English / Spanish) static portfolio. It keeps the existing plain HTML/CSS/JS approach and builds the three Vite configurators into the same deployable output.

## Files

`index.html`, `styles.css`, `script.js` (i18n, reveal, menu), `fx.js` (WebGL particle field, no dependencies), `img/` (demo previews) and the three `*-source/` configurator projects. Their interfaces are in English. Russian strings left in `wardrobe-collections-source` are material and node names inside the 3D model; do not translate them.

## Local preview

Run from the repository root:

```bash
npm run build
```

Then serve the generated `dist` directory with a local static server. For example:

```bash
npx serve dist
```

The three demos will be available at:

- `/demos/kitchen/`
- `/demos/pergola/`
- `/demos/wardrobe/`

## Vercel

The included `vercel.json` configures Vercel to run the root build script and publish `dist`. In the Vercel project settings, use the repository root as the Root Directory and let the configuration file define the build command and output directory. The build script installs and builds each Vite configurator, then copies its single-file build into the portfolio output.

## Configurator structure and performance

- Kitchen: `src/model/` (pure layout logic with tests, `npm test`), `src/state/` (undo/redo, saving), `src/scene/` (three.js), `src/ui/` (panel).
- `npm run build` makes cacheable chunks; `npm run build:single` makes one standalone HTML file.
- Kitchen renders on demand (only when something changes). On touch or low-core devices all three demos drop ambient occlusion, cap pixel density and use smaller shadow maps.
- Requires WebGL 2: Safari 15+, current Chrome, Edge and Firefox.
