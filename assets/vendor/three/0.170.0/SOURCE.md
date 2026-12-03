# three.js 0.170.0 (vendored subset, do not edit in place)

The site loads no external scripts, so the flow3d board's three.js dependency is served
from here. Obtained on 2026-12-02 with `npm pack three@0.170.0`.

- Package: `three@0.170.0` (MIT, see `LICENSE`)
- Tarball `three-0.170.0.tgz` sha1 `6087f97aab79e9e9312f9c89fcef6808642dfbb7` (matches the npm registry's `dist.shasum`),
  sha256 `4a608a355dcaba72e0e5383cdc814303f5b6060b43c238cdf6932dceb699238d`.

Only the files the flow3d engine needs are kept, at their package-relative paths:

| File | sha256 |
| --- | --- |
| `LICENSE` | `4c40a1ef62450b857c3b2aaf294936304cd552d965fbcd9d32d4c5bcf4ba4454` |
| `build/three.module.min.js` | `08fd7545d13d2c7fb65ab691530a802dafefd638596501854f267d0fb13c39e7` |
| `examples/jsm/controls/OrbitControls.js` | `80efaadea4f8a636a65fb0bd08bfef62f3d93a0bb94e2e7500f23176c5c07f4e` |
| `examples/jsm/geometries/RoundedBoxGeometry.js` | `d20aeaf7077c459a8d952d215738d7b44fba028440bb862d84b622a34f0c80bb` |
| `examples/jsm/environments/RoomEnvironment.js` | `85869bdd22f7cf0b22e68dcefe6cb710480af0f5c901a76f7a7764fd07fc8014` |

## Import resolution

- `build/three.module.min.js` has no imports in 0.170.0 (it is a single module).
- The three addons import only the bare specifier `three`; none imports another addon.
- Pages do not inline the import map. They load `assets/js/flow3d-importmap.js` as a classic
  script in `<head>`; it inserts `<script type="importmap">` mapping `three` to
  `build/three.module.min.js` and `three/addons/` to `examples/jsm/` in this folder, resolved
  from its own URL. This keeps the version pinned in one file and keeps every inline
  `<script>` on lesson pages plain JavaScript (`tests/test_week1_currency.py` compiles them).

`tests/test_flow3d_boards.py` pins the hashes above.
