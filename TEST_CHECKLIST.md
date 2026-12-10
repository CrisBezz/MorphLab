# v0.1.9
1. Load the MakeHuman sample, mark matching knee heights (try 29%), preview and apply. **Export NOM with FIT layer** is only enabled after Apply.
2. Open `MorphLab-FIT.nom` as a new project in Nomad Sculpt. Select **MorphLab**, then **Layers > FIT**. At 100% the knees are fitted, at 0% the original knee height returns, and 50% is halfway. The slider is one sculpt layer on one mesh, not an object visibility toggle.
3. Save and reopen in Nomad; check the FIT slider still works. If the Body shape slider was moved in MorphLab, that shape is held constant at both ends; FIT controls only the applied fit. OBJ still exports the applied mesh without an editable layer.
4. Automated: `node nomad-export.test.mjs <base.obj>` and `node landmark.test.mjs <base.obj> <sample.target>`.

## Protected v0.1.8 checks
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
