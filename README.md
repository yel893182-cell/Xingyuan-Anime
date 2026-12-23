# XingYuan"Anime"

A bilingual, responsive anime discovery and player frontend for GitHub Pages.

## Features
- Anime search, trending, popular and top-rated lists via the AniList GraphQL API
- Anime detail modal with synopsis, genres, year and format
- Chinese / English interface
- Local watchlist and recently viewed history (browser localStorage)
- MP4 and HLS (.m3u8) playback using native video / HLS.js
- Responsive Japanese-anime-inspired dark visual theme

## Deploy to GitHub Pages
1. Create a public repository named `XingYuan-Anime`.
2. Upload `index.html`, `style.css`, `app.js`, `config.js`, `README.md` and the `assets` folder to the repository root.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, select **Deploy from a branch**.
5. Select branch `main` and folder `/ (root)`, then Save.
6. Your site will be available at `https://YOUR-USERNAME.github.io/XingYuan-Anime/`.

No build step or server is required.

## Video sources
AniList provides metadata, not video files. Add authorized sources in `config.js`:

```js
window.XY_CONFIG = {
  anilistEndpoint: "https://graphql.anilist.co",
  videoSources: [
    {
      animeId: 12345,
      episode: "01",
      label: "Official Episode 1",
      url: "https://your-authorized-host.example/video.m3u8"
    }
  ]
};
```

The video host must permit browser playback and CORS. Do not add unauthorized or pirated streams. Public GitHub Pages repositories expose their contents; never put private API keys or secrets in client-side files.

## Notes
- AniList API availability and rate limits are controlled by AniList.
- Watchlist and history are stored only in the current browser.
- This is a static frontend; it does not include a private backend, accounts, server-side scraping, or hosted video files.
