# Portline — media manifest

All photography is used under the [Unsplash License](https://unsplash.com/license) (free for commercial use, no attribution required — credited here anyway).

| File | Source | Notes |
| --- | --- | --- |
| `images/hero/cargo-ship.webp` (3200×2027) | images.unsplash.com/photo-1692969094159-c2941ce80c4e | Bottom 5% cropped (bystander) |
| `images/hero/cargo-ship-mobile.webp` (1600×1333) | same | Crop x 16–92% for portrait screens |
| `images/services/crane-container.webp` (3200×2133) | images.unsplash.com/photo-1784913104909-889905d83694 | |
| `images/infrastructure/shipping-yard-aerial.webp` (2624×3936) | images.unsplash.com/photo-1494412685616-a5d310fbb07d — CHUTTERSNAP | Rotated 90° so the road runs vertically |
| `images/transport/container-truck.webp` (2800×1866) | images.unsplash.com/photo-1601584115197-04ecc0da31d7 | Saturation −18% |

## Cinematic upgrades (future)

Every section renders its media through `components/portline/animation/CinematicMedia.tsx`.
Change the `media` entry in `data/content.ts` — no layout or animation changes needed.

- **Video** — `type: "video"`, `src: "/videos/<section>/<name>.mp4"`, `poster` = the current still.
  H.264 + AV1/WebM, 1920×1080 (hero 2560×1440), 8–12 s seamless loop, no audio, ≤ 6 MB.
- **Image sequence** — `type: "sequence"`, `src: "/sequences/<section>"`, `frameCount: N`.
  Frames `0001.webp … NNNN.webp`, 1920 px wide, 90–150 frames, scrubbed by scroll through the section.

Keep each shot's composition: hero ship right / sky left; services container right / clean left;
aerial road dead-centre and vertical; transport truck facing the text panel.

## Container Journey (3D) — models still required

The pinned scene (`components/container-journey/`) is real-time 3D. The **containers are final**: built to ISO 40′ dimensions with real corrugation and the project's scanned paint textures (`public/assets/textures/container_side`). The **reach stacker and truck are dimensionally accurate stand-ins**. They prove the mechanics (pivots, inverse kinematics, cylinder geometry, clearances, deck height) but are **not final art**.

Drop licensed GLBs into `public/models/` and set them to `true` in `public/models/manifest.json`; they replace the stand-ins with no code changes.

| File | Model | Orientation / units | Required node names |
| --- | --- | --- | --- |
| `models/reach-stacker.glb` | Container reach stacker (Kalmar DRG / Konecranes SMV / Hyster class), laden ~45 t, telescopic boom, 20–40′ top-lift spreader | Faces +X, metres, origin on the ground under the front (drive) axle | `Chassis`; `Wheel_Front_L_Outer`, `Wheel_Front_L_Inner`, `Wheel_Front_R_Inner`, `Wheel_Front_R_Outer`; `Wheel_Rear_L`, `Wheel_Rear_R`; `Steer_Rear_L`, `Steer_Rear_R`; `Boom_Pivot` (origin at the heel pin, boom along +X); `Boom_Extension` (slides along +X); `Boom_Head` (origin at the head pin); `LiftCylinder_Barrel` (origin at the lower pin, axis +X); `LiftCylinder_Rod` (origin at the upper pin, axis −X); `Spreader` (origin at the spreader centre, long axis Z) |
| `models/transport-truck.glb` | European cab-over 4×2 tractor (black) + empty 40′ skeletal tri-axle container chassis | Faces +X, metres, origin on the ground under the trailer's container centre | Every wheel named `Wheel_*` (spins about its local Z). Deck/twistlock top at 1.42 m. For the dock manoeuvre (chapter 04): `Tractor` (origin on the kingpin, 5.0 m ahead of the container centre; articulates about Y) with its wheels below it, and `Steer_L` / `Steer_R` steering pivots (rotate about Y) around the front wheels. Without them, the truck still drives but doesn't articulate. |

Requirements: PBR (metal/rough) materials, real-world scale, ≤ 150k triangles each, Draco-compressed (decoder served from `/draco/`), textures ≤ 2K. The pivot dimensions in `lib/journeyConfig.ts → STACKER` (heel pin, cylinder pins, boom min/max length) must be updated to match the purchased model.

Licensed candidates (paid; check that the licence allows web real-time use): CGTrader, TurboSquid and Fab, searching "reach stacker rigged" and "container chassis truck".
