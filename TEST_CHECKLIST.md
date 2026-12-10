# v0.1.2
1. Open the live build: the cube still appears in Front, Side, and Rear.
2. Tap **Load MakeHuman sample**. Expect 19,158 vertices, 18,486 polygons, and one target.
3. Move **Body shape (sample target)** toward +1. The shape changes. **Reset morphs** returns it to the original shape.
4. Export the OBJ and reimport it. Counts stay the same; the manually imported OBJ should have no active targets.
5. A failed sample load must leave the previous mesh and targets intact. Replacing a manual mesh or a changed sample asks first, and preserves references.

Automated: run `node test.mjs` for the existing OBJ and target checks. Run `node sample.test.mjs <base.obj> <sample.target>` with the pinned originals to check identity, deformation, reset, round-trip, network failure and tampering.
