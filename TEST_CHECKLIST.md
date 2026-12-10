# v0.1.5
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
