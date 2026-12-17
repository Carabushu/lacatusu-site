# three.js (r187, versiunea npm 0.187.0)

Biblioteca pentru modelele 3D din laboratoare. Licență MIT (vezi `LICENSE`), © three.js authors, https://threejs.org

- `three.module.min.js` + `three.core.min.js`: build-urile oficiale din pachetul npm `three@0.187.0`
  (`build/three.module.js`, `build/three.core.js`), doar micșorate cu esbuild (`--minify --format=esm`);
  importul din `three.module.min.js` a fost îndreptat spre `./three.core.min.js`.
- Nu se modifică de mână. Nu se încarcă direct din lecții: se folosește prin `invata-altfel/lab3d.js`,
  care aduce biblioteca abia când laboratorul 3D ajunge pe ecran.
- Actualizare (rar, doar dacă e nevoie): `npm pack three@<versiune>`, aceleași două comenzi esbuild,
  aceeași corectură a importului, apoi verifică `continut/chimie-7/atomul.atom3d.html` în browser.
