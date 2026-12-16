# Desert Kings — ملوك الصحراء

A browser-based 1v1 desert castle strategy prototype inspired by classic medieval RTS games.

## Features in this first prototype
- Private room creation and six-character invitation code
- Two-player lobby and ready-up flow
- Server-authoritative resources, building purchases, guard training and castle attacks
- Responsive Arabic interface
- Health endpoint for hosting platforms

## Run locally
Requires Node.js 20 or newer.

```bash
npm install
npm start
```

Open http://localhost:3000 in two browser windows. For two people on different networks, deploy the Node.js service and share its public URL.

## Deploy on Render
1. Push this repository to GitHub.
2. In Render, choose **New > Blueprint** and connect this repository.
3. Render detects `render.yaml`, installs dependencies and starts the server.
4. Share the resulting HTTPS URL with your friend.

## Prototype limitations
This is an early playable networking prototype, not a finished Stronghold-like game. The current battlefield is an abstract board; it does not yet include a scrolling tile map, pathfinding, animated soldiers, save games, or reconnection recovery. Do not treat it as a finished release.

## Project structure
- `server.js`: authoritative room and match state
- `public/index.html`: game interface
- `public/style.css`: responsive visual design
- `public/game.js`: browser client
- `render.yaml`: deployment blueprint
