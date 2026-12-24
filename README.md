# 1KCP-DB

Vue 3 and TypeScript frontend for the 1KCP database. The interface supports variant and eQTL searches, interactive plots, downloads and job submission.

This repository includes the browser application and a static server with an API proxy. The backend, research datasets and analysis pipelines are separate. Search, authentication and job submission require a compatible backend. Some links point to externally hosted resources.

## Run locally

Use Node.js 22, npm and Git.

```sh
npm ci --ignore-scripts
npm run dev
```

Open the URL printed by Vite. For local development, Vite forwards requests under `/1kcp/api` to the proxy on port 3000.

## Build and preview

```sh
npm run build
npm run preview
```

Open the preview URL under `/1kcp/`. The build output is in `dist/`. The preview serves static files only.

## Connect a backend

To serve the built application and proxy API requests, use Docker. Replace the example backend origin with one reachable from the container.

```sh
docker build -t 1kcp-db .
docker run --rm -p 127.0.0.1:3000:3000 -e API_TARGET=http://backend:8000 1kcp-db
```

Open <http://localhost:3000/1kcp/>. The server forwards `/1kcp/api/...` to `/api/...` at the configured origin. The default origin is `http://127.0.0.1:8000`. See [API clients](src/apis) for request and response types.

The backend must enforce authorization. The task maintenance flag controls the interface only. Keep private configuration out of public assets. Direct uploads require storage CORS settings that allow the frontend origin and expose the ETag header.

## License

See the [MIT license](LICENSE) and the [original copyright and license notice](LICENSE.original). Access to external datasets is subject to the terms of their providers.
