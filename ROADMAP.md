# Roadmap
ML1: canonical MakeHuman asset acquisition and native morph engine; reference overlays and OBJ export. ML2: calibrated image landmarks and silhouette fitting. ML3: regularized local deformation. ML4: approved dataset and synthetic renders. ML5: train local predictor. ML6: hybrid generation. ML7: BoxLab integration.

ML1 foundation, the MakeHuman sample and body-only preview are accepted. ML2 manual reference alignment and draggable reference landmarks (v0.1.5) are accepted. Cris accepted the v0.1.6 front/side landmark comparison. Cris accepted the v0.1.7 knee-height preview. v0.1.8 can apply or remove that same bounded fit and round-trip coordinates through OBJ; the HM08 base and reference measurements stay independent. Cris confirmed that round-trip. Cris accepted the v0.1.10 preview on iPad, including the in-app export and the editable FIT layer in Nomad. v0.1.11 promotes that workflow to the main app. Cris accepted v0.1.11 on iPad. v0.1.12 adds front-reference hip-width fit, independently stackable with knee height, inside the same editable FIT layer. Cris accepted the v0.1.12 hip fit on iPad. v0.1.13 adds waist width from the same front reference; waist, hip, and knee fits compose but can be removed independently. Side-view depth, asymmetry, and automated tracing remain separate.

Cris accepted waist width in v0.1.13. v0.1.14 batches guided placement and the existing fits rather than introducing another deformation. Next, expand silhouette coverage in grouped increments.

Cris accepted the guided/batch workflow in v0.1.14. v0.1.15 bundles chest width and side depth at chest, waist, and hips. The next goal remains automatic-first marking with editable corrections; do not require the full guided pass for every fit.

Cris accepted v0.1.15. v0.1.16 adds independent thigh and calf width and depth as a single guided bundle. These measure limb thickness, not stance or pose. Keep the manual fit paths as a correction option when automatic placement is introduced.

Cris accepted v0.1.16 and asked for stronger giant proportions. v0.1.17 preserves the Realistic range and adds bounded Stylised leg fits with transparent limits. Strength applies only to the legs. Exact stance changes, asymmetric fitting and automatic reference detection are separate.

Cris accepted v0.1.17. v0.1.18 adds a front-only arm width bundle at upper arm, forearm and wrist. These fits do not change pose or attempt to infer outlines where the arms overlap the body. Automatic marking remains the end goal.

Cris accepted v0.1.18. v0.1.19 begins automatic-first marking with local silhouette suggestions and a review step. Extend reliable anatomical coverage only after clean and ambiguous silhouettes are checked. Keep guided manual placement for unsupported or unclear points.

Cris accepted the v0.1.19 workflow with a partial-detection caveat. v0.1.20 improves Front shadow and pelvis handling and reports which torso rows still need manual marks. Keep uncertain silhouette cases manual.

Before expanding automatic markers, prove a whole-body match to Giant Powerhouse. The isolated 0.1.21 front proof measures silhouette agreement and exports a body-only FIT layer, without estimating depth or doing automatic registration. Treat a matching side view and a viable two-view fit as the next evidence gate, not more point-by-point passes.

v0.1.22 isolates a curated two-view silhouette proof with an independent rig. The supplied Giant profile adds measured depth, without disturbing the front XY fit. Standing and posed previews share one physique. Next proof should target 3D surface quality or another character before claiming general photo fitting. The main app does not yet contain the fitter or a full poser.
