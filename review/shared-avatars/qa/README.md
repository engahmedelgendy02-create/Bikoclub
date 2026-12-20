# 2026-12-20 visual evidence
The three PNGs were rendered with Blender Cycles from the existing original
`public/biko/expressive-rig-v14.glb` (blob 29dd37258291c9ed5fe6bd7b5d33b6d7b342b0a3).
They are neutral mesh/texture inspection views, not generated character artwork,
not screenshots of the browser, and not evidence of final face or animation
approval. Neutral front, side and rear views were inspected. The existing mouth,
eyes and face still need owner comparison to the approved character reference.
No changes were made to the mesh, rig, or texture source.

Reproduce from repository root with Blender:
```bash
BIKO_QA_OUT="$PWD/review/shared-avatars/qa" \
BIKO_QA_GLB="$PWD/public/biko/expressive-rig-v14.glb" \
blender -b -t 6 -P review/shared-avatars/qa/render-neutral.py
```

The existing native-canvas game captures were re-rendered with the real current
game engines; Turbo coast.jpg and Castle pursuit.jpg produced byte-identical
files to those already in the respective review branches. These are native
Canvas fallback renderer captures, not device screenshots or the WebGL rig.
Turbo native Canvas render-only median 10.5 ms and p95 13.7 ms on this host;
not a phone/browser/device benchmark. The browser Chromium binary was not
available; actual touch, WebGL, GPU frame rate and clipping remain open.
