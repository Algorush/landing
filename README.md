# Portfolio redesign

This is a redesigned, bilingual (English / Spanish) static portfolio. It keeps the existing plain HTML/CSS/JS approach and builds the three Vite configurators into the same deployable output.

## Files to replace / add in the repository root

Replace: `index.html`, `styles.css`, `script.js`.
Add: `package.json`, `build.mjs`, `vercel.json`.
Keep the three existing source folders in the repository root:

- `kitchen-configurator-source/`
- `pergola-configurator-source/`
- `wardrobe-collections-source/`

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

The build was not run here because the execution environment does not have network access to download npm dependencies. Verify it locally or in Vercel after committing these files.
