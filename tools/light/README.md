# Calculated light
Run again whenever walls, furniture or the main colours change (otherwise the browser console warns "the house changed").
1. `node recv.mjs <work folder>`; open `index.html?debug` on localhost:8731 and run `export.js` in the page.
2. `blender -b -P bake.py -- <work folder> "<full path>/assets/tex/sky_1k.hdr" 96 2048` (about 30 minutes; or one part at a time with ONLY=probe, lm or site and THREADS=n, side by side)
3. `blender -b -P pack.py -- <work folder> assets/light`
