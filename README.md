# Phosphene

Films made of code. A mobile first, single page showcase of creative coding videos written in Python and JavaScript, with the source in Monaco beside every film.

Stack: React 19, TypeScript (class based architecture), WebGL2 hero, Monaco, Vite, GitHub Actions to GitHub Pages.

## Run

```
npm install
npm run dev
```

## Add a film

1. Poster in `public/posters/<id>.webp`. For the video, either put it in `public/videos/<id>.mp4`, or stream it from the portfolio by setting `"video"` in `films.json` to `https://hassanireza.github.io/assets/creative/<id>/<id>.mp4` (no upload needed).
2. Put the source in `public/code/<id>/<file>`.
3. Add one entry to `public/data/films.json` (copy an existing one). `tile` sets the masonry shape: `wide`, `square`, `portrait` or `tall`.

`hadopsalm-promo` and `theory-gambit-editorial` ship with their mp4. The others show their poster and a short notice until their video file is added.

Film order is the order of entries in `films.json`: newest first. An optional `preview` field points to a small looping clip used on the tile, so the full video only loads in the theater.

## Deploy

Push to `main`. In the repo settings, set Pages source to GitHub Actions. The workflow in `.github/workflows/deploy.yml` type-checks, builds and publishes.

## Structure

- `src/core` Ticker, Store, ScrollMonitor, Env, math
- `src/engine` HeroRenderer (WebGL2), GlitchField, FlipAnimator, PreviewScheduler, Monaco setup
- `src/domain` Film, Catalog, FilmRoute
- `src/layout` MasonryLayout
- `src/player` PlayerController, FrameGestures
- `src/state` TheaterController
- `src/components` React views
