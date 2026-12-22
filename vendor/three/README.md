Three.js 0.184.0, copied unmodified from the `three` npm package (MIT, see LICENSE).

- `three.webgpu.min.js`, `three.core.min.js`, `three.tsl.min.js` from `build/`
- `OrbitControls.js` from `examples/jsm/controls/`

Served from this folder so the reef works offline and does not wait on a CDN.
To upgrade, replace the four files together; the import maps in `index.html`, `garden.html` and `workshop.html` point here.
