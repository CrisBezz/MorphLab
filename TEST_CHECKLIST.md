# v0.1.22 isolated pose separation proof
1. Open `/proof/0.1.22/` and choose the private Giant Powerhouse two-view JSON. Both panes start with the same fitted physique, standing on the left and crouch + elbow bend on the right. Side view rotates the mesh to inspect the fitted depth. Opening a 0.1.21 case still gives its front-only fit.
2. Change Pose, Bend and View; turn on Show joints. With pose Standing both panes must show the same mesh. Physique FIT should affect both panes without changing any pose control.
3. Prepare and download NOM while crouched. Exported positions and FIT offsets must match the standing export; no crouch or elbow rotations belong to FIT.
4. Run `node pose-proof.test.mjs <base.obj> <default.mhskel> <default_weights.mhw> [private-case.json]` and the existing 0.1.21 and native NOM tests. Keep all private assets outside the repository.

# v0.1.21 isolated front proof
1. Open the supplied private comparison and NOM. Sweep the single FIT layer from 0% (same MakeHuman skin) to 100% (curated front fit). Expect broader shoulders, larger arms and legs, and lowered arms. Judge likeness from the front only; depth and muscle relief were not reconstructed.
2. In `/proof/0.1.21/`, open the supplied private JSON case, sweep FIT and prepare/download NOM. The main app and ordinary fits are unchanged. Never commit the reference image, case file, or generated exports.
3. Run `node front-proof.test.mjs <base.obj>` for affine precision, unchanged depth/topology, invalid case rejection and fold rejection. Verify the supplied NOM raw positions and FIT offsets at the original, intermediate and fitted states.

# v0.1.20 front silhouette fixes
1. Load MakeHuman and the same metallic reference that previously suggested only waist. Tap **Suggest Front points**, check the blue crown/soles, then **Apply Front alignment**. Look for six torso dots. If the hip guide hits the leg split, the hip dots should be on the continuous outline just above it; the status gives the offset.
2. Drag a point and tap Suggest again. Existing marks should be kept. An actual arm overlap still stays manual; no suggested points should change the mesh or exports until a fit is applied.
3. Preview and apply ready fits, export NOM once and sweep FIT. Side alignment and manual marks are unchanged. Run `node silhouette.test.mjs`, the existing landmark/mesh/NOM suite, and the actual reference through the browser without committing the image.

# v0.1.19 editable silhouette suggestions
1. Load MakeHuman. Pick full-length upright references on a plain or transparent background, cropped to one figure but with space all around. Tap **Suggest Front points** and **Suggest Side points**. Check or drag the blue crown and soles dots, then apply that view’s alignment.
2. In Front, look for chest, waist and hip dots where there are visible gaps at both arms. Drag a dot, tap Suggest again and confirm it stays put. Clipped shoes, a cluttered backdrop and joined arm rows should not be guessed. Side torso depths and other regions remain manual.
3. Preview and apply ready fits, then export a NOM and sweep **FIT**. Reference suggestion alone does not change exported geometry.
4. Automated: `node silhouette.test.mjs` covers ordinary and giant-like outlines, transparency, overlap, clutter and cropped soles; run existing landmark and NOM replays as well.

# v0.1.18 arm-width bundle
1. Load MakeHuman and choose a straight-on Front reference with both arms clear of the torso. Tap **Guide Front arm points**. At each dashed guide (upper arm, forearm, wrist), mark image-left outer, left inner, right inner, right outer. Skip a level if an arm overlaps the body.
2. **Preview ready fits → Apply ready fits**. The three new fits alter arm width only (±25%); arm centres, torso and standing height should not shift. **Individual arm fits** can remove one adjustment independently.
3. Export NOM and sweep the single **FIT** layer. Existing torso and leg fits can be combined. Automated: `node arm-fit.test.mjs <base.obj>`, the NOM format tests and the protected landmark replays. Batch and individual exports of the same marks must remain byte-identical.

# v0.1.17 Realistic vs Stylised legs
1. Mark the same exaggerated standing leg reference once. Under **Fit together → Thigh and calf range**, preview **Realistic**, then switch to **Stylised** without moving any marks. Read **reference** versus **preview** for each valid leg fit. The thigh gap may cap widening before the preset limit.
2. Apply Stylised and export NOM. FIT at 0% is the unfitted shape, and 100% is the applied shape. Check the calves and thighs through the slider sweep: soles and knee height stay fixed without a knee fit, and the inner thighs do not merge.
3. Switch the range back once applied: it should not change the mesh. Remove and reapply the leg fits to commit a different range. Torso, knee height, default Realistic exports and local-only image handling remain unchanged.
4. Run `node stylised-leg.test.mjs <base.obj>`, the NOM tests, and both browser-module interaction replays. Exercise narrower and substantially wider legs, combined width/depth, unchanged topology and monotonic clearance with an applied hip fit.

# v0.1.16 grouped leg fits
1. Load MakeHuman and use standing references with both legs separated in Front and one clear leg outline in Side. With **Guide Front leg points**, mark each thigh and calf from image left to right: left outer, left inner, right inner, right outer. Each set must be level on the guide. The leg gap is not part of the width.
2. With **Guide Side leg points**, mark the two silhouette edges of the same visible leg at thigh and calf level. Skip previously tested or obscured points.
3. **Preview ready fits → Apply ready fits**. Check all four new fits. Width changes across the front and depth from the side, without changing stance at the marks, knee height, or soles. The adjustment is capped at ±12%; **Individual thigh and calf fits** can remove one change without touching the others.
4. Export NOM once and sweep **FIT**. The automated leg, landmark and native-NOM tests cover eleven compatible fits and verify unchanged vertex order, topology, UVs, and matching batch/individual OBJ and NOM exports.

# v0.1.15 grouped torso fits
1. Run **Guide Front points** and place the two chest-width edges on the dashed line, then continue or skip remaining marks. Run **Guide Side points** and mark both torso edges at chest, waist and hips. Use the image’s left and right edges, regardless of the facing direction. Mark torso, not arms/clothing. Points too skewed, reversed or off the dashed level must not enable that fit.
2. **Preview ready fits → Apply ready fits**. Check the list for chest width, chest depth, waist depth and hip depth. If the test reference nearly matches HM08, move the corresponding pair slightly in or out to see a clear adjustment. Knee height and the waist/hip front-width controls can still be combined.
3. Under **Individual chest and depth fits**, remove one fit and check the others stay applied. Width should change across the front; depth should change from the side without altering front width or standing height. Chest width is capped at ±10%; depth at ±15%.
4. Export NOM once and scrub **FIT** from 0% to 100%. Keep the mesh intact through the sweep. Automated: `node torso-fit.test.mjs <base.obj>`, the NOM format regression, and both startup/landmark replays. Batch and individual exports of the same marks must match byte-for-byte.

# v0.1.14 guided points and batch fits
1. Load MakeHuman and choose fresh Front and Side references. Tap **Guide Front points** or **Guide Side points** once. Mark crown and soles to align; keep tapping the requested landmarks without reselecting tools. Front includes both waist and hip outlines; Side covers the joints.
2. Skip a point or stop and restart: placed marks and finished alignment should be kept; skipped/unplaced points can be filled later. After stopping, drag individual points as before.
3. With two or more new eligible fits, tap **Preview ready fits → Apply ready fits**. The status lists the included fits, and preview alone cannot change an export. Removing one fit must leave the others intact.
4. Export NOM and verify the applied edits blend on the single FIT layer. Automated check: the same marks applied together or individually produce identical mesh and NOM data.

# v0.1.13 waist-width fit
1. Load MakeHuman and align an upright **Front** reference. Use **Left waist edge** and **Right waist edge** under **Silhouette marks**; set both on the waist outline along the dashed guide.
2. **Preview waist width → Apply waist width**. The waist should narrow or widen within ±15% of the base width. The hip-width line and knee height stay fixed. Add or remove the waist fit over an applied hip fit without changing the hip adjustment.
3. **Prepare NOM with FIT layer → Download NOM**. The existing Nomad FIT slider blends all applied waist, hip and knee edits. OBJ still excludes unapplied previews.
4. Run `node waist-fit.test.mjs <base.obj>`, the hip and NOM format tests, and the protected startup/knee replay with and without the exporter.

# v0.1.12 hip-width fit
1. Load MakeHuman and align an upright **Front** reference. Tap **Left hip edge**, then **Right hip edge**, and place the marks on the image’s outer hip edges along the dashed guide (not the arms). Drag to refine. Marks too far from hip level, too uneven or reversed do not enable fit.
2. **Preview hip width → Apply hip width**. The pelvis should widen or narrow symmetrically (max ±15% relative to the base hip width); depth, knee height and soles stay put. Remove it to restore width. Body shape must be at zero to calculate a new fit, but changing it after applying should keep the applied fit.
3. Add a knee fit from the standing front and side references, then **Prepare NOM with FIT layer → Download NOM**. A single FIT slider should vary both edits together. Remove either fit and confirm the other stays applied. Preview-only changes are not exported.
4. Run `node hip-fit.test.mjs <base.obj>`, the NOM format test and the protected startup/knee replay. Confirm knee-only NOM is byte-identical to the approved fixture.

# v0.1.11 main release
1. Cold-open the main page: the cube appears, followed by all three views. Load the MakeHuman sample.
2. Align matching standing front and side references, mark the knees in both views, then **Preview knee fit → Apply knee fit**. The demo shortcut stays on the frozen 0.1.10 preview, not the main page.
3. **Prepare NOM with FIT layer → Download NOM**. Open the downloaded file as a Nomad project. FIT at 0% is the shape before applying the fit; 100% is the fitted shape. Between them the knees should move smoothly and the soles stay fixed. Other Body shape settings are held constant.
4. **Export OBJ** still works. Changing morph weights or removing the fit makes any prepared NOM download invalid. The NOM module is not fetched on startup.
5. Run the Node replay both with and without `--missing-exporter` and run the NOM format test with the pinned assets.

# v0.1.10 iPad export preview
1. Open `/preview/0.1.10/` in Safari and confirm the startup cube.
2. Tap **Load MakeHuman sample**, then **Apply demo knee fit** (or apply your own aligned knee fit).
3. Tap **Prepare NOM with FIT layer**, then **Download NOM**. Open the new file as a project in Nomad and sweep FIT **100% → 0% → 100%**: the knees move smoothly, soles stay fixed, and no vertices jump. This in-app round trip is separate from the standalone NOM test.
4. Removing the fit or changing morph weights invalidates the prepared download. Stage the manual flow separately; OBJ still works if the optional NOM module is unavailable.
5. Run `node landmark.test.mjs <base.obj> <sample.target>` with and without `--missing-exporter`, and `node nomad-export.test.mjs <base.obj>`.

# v0.1.8
1. Mark matched knees around 29% and tap **Preview knee fit**. Export before applying; the OBJ should still match the original.
2. Tap **Apply knee fit**. The mesh keeps the previewed shape and the status says that export includes it. Editing/clearing marks must not change the applied shape.
3. Export and reimport the OBJ. Its fitted shape, topology, group labels and UV indices should be retained. An imported OBJ does not carry editable fit history.
4. Before reimporting, try **Remove knee fit**: it must restore the original at zero slider weight, or preserve the Body shape slider if it was moved. **Reset morphs** resets those sliders, not the applied fit.
5. Run `node landmark.test.mjs <base.obj> <sample.target>` for interactions and the OBJ round-trip.

## Protected v0.1.7 checks
1. Load the MakeHuman sample and align matching standing front/side references. Mark both knees. Try around 29% in both views for a clear shift (HM08 is about 26.8%).
2. Tap **Preview knee fit**. The amber mesh should move at the knees while the soles and hip level stay put. Exit preview to restore the teal original.
3. Move one knee mark more than 2 pp away from the other. Preview should switch off and explain why. With both marks at 35%, the shift should be limited to +3 pp.
4. Export before and during an unapplied preview: the OBJ contents must match. Changing the Body shape slider must end preview; reset morphs to make it available again.
5. Run `node knee-fit.test.mjs <base.obj>` and the interactive replay below.

## Protected v0.1.6 checks
1. Load the MakeHuman sample. **Landmark comparison** shows shoulder, hip and knee values in **HM08 base**.
2. Align front and side references. Mark the same joint in both. The row shows heights above the soles and the signed front–side difference. Drag one mark up: only its height and the dependent differences should change.
3. **Avg − base** appears only once both views are marked. Clearing one view removes its measurements and the paired differences. The base values must not move with the Body shape slider.
4. Check the pure calculations and the shipped HM08 mesh: `node comparison.test.mjs <base.obj>`.

## Protected v0.1.5 checks
1. Align either upright front or side reference. Select **Shoulder**, **Hip** or **Knee**, then tap the joint height in the image. Drag the dot to refine it.
2. **Realign** exposes blue crown and soles handles. Drag a handle, then **Apply**. **Cancel** should keep the previous alignment.
3. Dragging marks must not change the mesh or the other view. Rotation/resize should keep marks attached to the image; replacing the image clears its marks. Touch scrolling should still work away from handles.

Automated interaction replay: `node landmark.test.mjs <base.obj> <sample.target>`.

## Protected v0.1.4 checks
1. Load the MakeHuman sample. Pick upright front and side images of the same pose.
2. For each image, tap **Align**, then the crown and the midpoint at floor level. The image should translate and scale uniformly to match the mesh height. Front and side are independent.
3. **Realign** then **Cancel** should preserve the previous alignment. **Clear** returns just that view to a centred image. Replacing a reference resets its marks.
4. Rotate your iPad and move the Body shape slider. The reference should stay aligned to the base mesh, and the existing morph/reset and helper toggle should still work.
5. Test mathematics with `node alignment.test.mjs`. Existing topology checks below.

## Protected v0.1.3 checks
1. Open the live build: the cube still appears in Front, Side, and Rear.
2. Tap **Load MakeHuman sample**. Expect 19,158 vertices, 18,486 polygons, and one target. In Front and Rear, the helper skirt and tights should no longer bridge the legs.
3. Turn **Show helper geometry** on and off. The helpers should come and go without changing the mesh count, morph value, or framing.
4. Move **Body shape (sample target)** toward +1. The shape changes. **Reset morphs** returns it to the original shape.
5. Export the OBJ and reimport it. Counts stay the same; the manually imported OBJ should have no active targets.
6. A failed sample load must leave the previous mesh and targets intact. Replacing a manual mesh or a changed sample asks first, and preserves references.

Automated: run `node test.mjs` for the existing OBJ and target checks. Run `node sample.test.mjs <base.obj> <sample.target>` with the pinned originals to check identity, deformation, reset, round-trip, body-only preview, network failure and tampering.
