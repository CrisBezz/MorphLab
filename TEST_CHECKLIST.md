# v0.1.3
1. Open the live build: the cube still appears in Front, Side, and Rear.
2. Tap **Load MakeHuman sample**. Expect 19,158 vertices, 18,486 polygons, and one target. In Front and Rear, the helper skirt and tights should no longer bridge the legs.
3. Turn **Show helper geometry** on and off. The helpers should come and go without changing the mesh count, morph value, or framing.
4. Move **Body shape (sample target)** toward +1. The shape changes. **Reset morphs** returns it to the original shape.
5. Export the OBJ and reimport it. Counts stay the same; the manually imported OBJ should have no active targets.
6. A failed sample load must leave the previous mesh and targets intact. Replacing a manual mesh or a changed sample asks first, and preserves references.

Automated: run `node test.mjs` for the existing OBJ and target checks. Run `node sample.test.mjs <base.obj> <sample.target>` with the pinned originals to check identity, deformation, reset, round-trip, body-only preview, network failure and tampering.
