Version: none

## Every picture is half the size, with the same pixels (Dec 30 2026)

From Jacob, Dec 30 2026 ("audit this project. I want improved efficiency and reduced redundancies"): nothing looks different.

- Every art script saves through one helper, `save_png` in tools/art-src/pixelkit.py. It lists a picture's colours once and then writes a number a pixel, where the old files spelled out the full colour at every pixel. Five scripts had a copy of the old save step.
- All 916 pictures in art/ and the 371 inside the five generated files in src/v21 (unit figures, effects, Field of Play skins, UI icons, frames) were compared with the old ones: every pixel is the same. Sarah's title banner stays the file she saved.
- art/ goes from 2.78 to 1.50 MB. The unit figures' file goes from 575 to 265 KB as the browser downloads it.
- tests/art.js fails when a drawn picture in art/ is saved the old way.
