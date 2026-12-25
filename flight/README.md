# Lance Spearman · Flight Edition 0.6.0

[Open the hangar](https://malten-global.github.io/-Lance-Spearman-Demo/flight/) or start with the [Cessna 172](https://malten-global.github.io/-Lance-Spearman-Demo/flight/?aircraft=cessna) or the [helicopter](https://malten-global.github.io/-Lance-Spearman-Demo/flight/?aircraft=helicopter) selected.

Pick a destination and choose **Enter aircraft**. Press **E** for assisted takeoff and landing. On a local free flight, you take control after liftoff. Press **E** again to return. Longer routes skip the cruise between airfields. The hangar remembers your last landing when browser storage is available.

- **W/S** controls speed, **A/D** turns and **↑/↓** changes altitude.
- **C** cycles camera views. Drag to orbit. **P** pauses, **R** retries and **M** toggles audio.
- **G** cycles pilot assist, gunner view and automatic gunner in the helicopter. **Y** selects a drone. Hold **U** to fire above three metres. Let the gun cool between bursts.
- In gunner view, the helicopter holds a hover. Drag to aim or use **A/D** and **↑/↓**. Press **C** to return to piloting.

This GitHub Pages entry uses the original Chapter 1 assets, sound effects and campaign modules from the adjacent chapter1 folder. Serve the repository root with `python3 -m http.server 8123 --bind 127.0.0.1`, then open [the local hangar](http://127.0.0.1:8123/flight/). Run `node tests/flight-edition.mjs` with Node.js 22.13 or newer to check flights and gunner controls.
