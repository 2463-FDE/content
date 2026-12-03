# Excalidraw 0.17.6 (vendored, do not edit in place)

The drawing canvas of the System design simulator on `next/ai-interview.html`. The site loads no
external scripts, so it is served from here. Obtained on 2026-12-03 with
`npm pack @excalidraw/excalidraw@0.17.6`. `next/practice.js` loads it, after React and ReactDOM
18.2.0 from `../../react/18.2.0/` and `../../react-dom/18.2.0/`, only when a design session opens.
It sets `window.EXCALIDRAW_ASSET_PATH` to this folder first, so the canvas takes its fonts and
language files from `excalidraw-assets/` here and never from a CDN.

- Package: `@excalidraw/excalidraw@0.17.6` (`"license": "MIT"` in its package.json)
- Tarball `excalidraw-excalidraw-0.17.6.tgz` sha1 `5fd208ce69d33ca712d1804b50d7d06d5c46ac4d`
  (matches the npm registry's `dist.shasum`), sha256
  `480dd1ea12156d84acd8af0605fcec894326c07f152f7ed2212145b9864ed4e7`.
- Kept: `dist/excalidraw.production.min.js`, its `.LICENSE.txt` (the notices of the libraries
  bundled inside it) and `dist/excalidraw-assets/` (fonts, one lazy vendor chunk with its own
  `.LICENSE.txt`, and 53 language files), each byte for byte as in the tarball.

**License file:** the npm package itself ships no `LICENSE` file for Excalidraw; it declares MIT
only in package.json. `LICENSE` here is the MIT notice from Excalidraw's official GitHub repository at
the `v0.17.6` tag (`LICENSE` at the repository root, "Copyright (c) 2020 Excalidraw"), taken on
2026-12-03, sha256 `1352d204fdb90d5e482c13139d848bc2c9300a9a7de358a0a558a23e72d0d8be`. It is not
listed in `SHA256SUMS`, which covers only the npm package's files.

| File | sha256 |
| --- | --- |
| `excalidraw.production.min.js` | `27b133f845543f091aa518924b5b2fdd7eb52a9e490de100b9bc3bfd2ae2f314` |
| `excalidraw.production.min.js.LICENSE.txt` | `04747400c12afff7134dea61f0b417976d7ec3d1453425923acb697255fde548` |
| `excalidraw-assets/Assistant-Bold.woff2` | `e0cdd332ce039770e93ec44336b6db65f931940f42b0342aad35a06e7f991d29` |
| `excalidraw-assets/Assistant-Medium.woff2` | `81a9f280ce6a790f20ca8cd521183caa430f1f7fdc0752c36ef1cc6dc828ac57` |
| `excalidraw-assets/Assistant-Regular.woff2` | `76945f09225aae65bdbd204cb4ac40d4caa4ff67150e5074bab1a04d1b778fc3` |
| `excalidraw-assets/Assistant-SemiBold.woff2` | `bba47a7d1b185a4a2e0d265ec82aeac5dbc2dc9cb0f482a2ff57cbdfe4e5045d` |
| `excalidraw-assets/Cascadia.woff2` | `6d27c0474bb6c7922911f90ae811918f6be943005f1c4a6ec0e5b70a2bfddf16` |
| `excalidraw-assets/Virgil.woff2` | `9976295bfe709bdea64839a4d4e9a1d436dd6eb67538399a5a0e8b8fadbcf1cf` |
| `excalidraw-assets/vendor-677e88ca78c86bddf13d.js` | `8e496e2d4d71d85c73c114ed5473d34c27c83a2344b6f036327b955e5ab0f260` |
| `excalidraw-assets/vendor-677e88ca78c86bddf13d.js.LICENSE.txt` | `3078cf9d0ec3d74a5b12ac96733ae6295c824e140eb1a5a36774a09b38523a10` |

`SHA256SUMS` lists every file kept, the 53 language files included. Its own sha256 is
`106179c176cc4e47d75d4c2ff8840d5f730b48974590b821f701fd8b0828a705`.
`tests/next-resources.test.cjs` pins the hashes of the three scripts and checks `SHA256SUMS`.
