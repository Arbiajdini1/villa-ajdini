# Photo-quality stills
1. Start `tools/light/recv.mjs <work folder>`, open `index.html?debug` on localhost:8731, run `tools/light/export.js` and `export-glb.js` in the page.
2. `blender -b -P foto.py -- <work folder> <site folder> <view> <out.png> <width> <samples>`; views are listed at the top of foto.py. THREADS=n limits the processor; CROP=x0,y0,x1,y1 renders a cut-out.
A sharper sky (Poly Haven kloofendal_48d_partly_cloudy_puresky, 4k, CC0) is used when saved as foto-sky.hdr next to the site folder.
