# History
2026-12-10 v0.1.0: initial OBJ and sparse morph workspace, upstream asset audit. No automated image fitting, rig or bundled assets yet.
2026-12-10 v0.1.0: Cris reported PASS on the first live build.
2026-12-10 v0.1.1: one-tap pinned MakeHuman sample and matching body-shape target; failed loading leaves the previous mesh intact.
2026-12-10 v0.1.2: deduplicate preview edges, stroke in small batches, and coalesce slider redraws for the full MakeHuman mesh. No geometry or export changes.
2026-12-10 v0.1.2: Cris reported PASS on iPad.
2026-12-10 v0.1.3: show the HM08 body surface by default; a preview toggle restores the skirt, tights and other helper groups. Full mesh and OBJ export are unchanged.
2026-12-10 v0.1.3: Cris confirmed PASS.
2026-12-10 v0.1.4: manual crown-and-soles alignment for front and side images. References move, not the mesh.
2026-12-10 v0.1.4: Cris confirmed PASS.
2026-12-10 v0.1.5: draggable shoulder, hip and knee marks in both views, with draggable crown and soles when realigning. No mesh or export changes.
2026-12-10 v0.1.5: Cris confirmed PASS.
2026-12-10 v0.1.6: read-only front/side height comparison against verified HM08 joint groups; no fitting or mesh changes.
2026-12-10 v0.1.6: Cris confirmed PASS.
2026-12-10 v0.1.7: experimental knee-height fit preview on unmorphed HM08. Requires two standing knee marks within 2 pp; averages them, clamps the shift to ±3 pp, and tapers the vertical shift to zero at the soles and hip level. No changes to OBJ export or topology.
2026-12-10 v0.1.7: Cris confirmed PASS.
2026-12-10 v0.1.8: Apply and Remove for the knee-height fit. Apply freezes the preview on its own working base, separate from the Body shape slider and reference marks. Only applied fits enter OBJ export. The canonical HM08 sample and its landmark baseline stay unchanged.
2026-12-10 v0.1.8: Cris confirmed PASS.
2026-12-10 v0.1.9: did not load on iPad, so no in-app fit or export was tested. Separately, the supplied NOM file opened but distorted when the FIT slider moved. Restored v0.1.8 on main.
2026-12-10 v0.1.10 candidate: NOM loads only when requested. The replacement writer uses raw arrays, an explicit editable mesh, native triangle sentinel and no stored normals. Not approved for live deployment until the slider is checked in Nomad.
2026-12-10 v0.1.10 preview: Cris’s “Perfect! /nextbuild” accepted the standalone FIT slider. The isolated Pages preview adds an optional demo knee fit and separates asynchronous NOM preparation from the tap that downloads it. The stable root remains v0.1.8 until iPad startup and in-app export are accepted.
2026-12-10 v0.1.10 startup correction: both v0.1.9 and the staged recovery page lacked the closing script tag. A real browser skipped the entire module even though the Node replay ran the raw script. Restore the closing tags and guard against this in the replay.
2026-12-10 v0.1.10 preview: Cris reported PASS for iPad startup, in-app native NOM export and the FIT layer in Nomad.
2026-12-10 v0.1.11: promote the accepted exporter and two-tap NOM download to the main page. Keep the demo knee fit in the frozen preview only. OBJ export remains available.
2026-12-10 v0.1.11: Cris confirmed PASS on the main release.
2026-12-10 v0.1.12: add draggable front-view hip edge marks and a bounded, symmetric HM08 hip-width fit. Preview, apply and remove it independently of knee height. Both applied fits are combined into the existing NOM FIT layer; OBJ and the accepted knee-only export remain unchanged.
2026-12-10 v0.1.12: Cris confirmed the hip-width fit passed on iPad.
2026-12-10 v0.1.13: reuse the silhouette fitter for an independently removable, symmetric waist-width adjustment from two draggable front-reference marks. Hip width and knee height retain their existing behavior. All applied adjustments still export together on one editable NOM FIT layer.
2026-12-10 v0.1.13: Cris confirmed PASS on iPad.
2026-12-10 v0.1.14: guide front and side alignment/landmark placement through consecutive points, reuse existing marks, and preview/apply multiple ready fits together. The existing per-fit controls, geometry and NOM writer are unchanged.
2026-12-10 v0.1.14: Cris confirmed PASS on iPad.
2026-12-10 v0.1.15: eight additional draggable marks across front and side enable four bounded torso fits in one build: chest width and chest, waist and hip depth. Each is independently removable. Guided marking, combined fitting, OBJ and native NOM retain the same workflow.
2026-12-11 v0.1.15: Cris confirmed PASS on iPad.
2026-12-11 v0.1.16: twelve new marks enable thigh and calf width from two separate front leg outlines and depth from a single side leg outline. The four bounded fits compose with all accepted torso and knee fits on one NOM FIT layer. Leg-only guides skip unrelated points.
2026-12-11 v0.1.16: Cris confirmed PASS on iPad, but noted the small thigh and calf adjustment fell short of his giant reference.
2026-12-11 v0.1.17: default Realistic deformation is unchanged; opt-in Stylised thigh/calf fits allow up to +65% / −35%. A conservative gap constraint can limit width before the preset ceiling. Readouts separate reference targets from available, previewed and applied changes.
2026-12-11 v0.1.17: Cris confirmed PASS on iPad.
2026-12-11 v0.1.18: bundle twelve front-reference points for upper-arm, forearm and wrist width. The arm-only guide skips body/leg marks. Use local separated HM08 arm cross-sections with an arm-to-torso clearance guard; preserve the existing fits and one NOM FIT layer.
2026-12-11 v0.1.18: Cris confirmed PASS on iPad.
2026-12-11 v0.1.19: add opt-in local point suggestions. Plain/transparent standing references can draft editable Front and Side crown/soles. Front chest, waist and hip pairs are filled at existing guide heights only where both arms visibly separate from the torso. Do not overwrite partially or fully placed pairs. Side depths, joints, legs and arms remain manual. Fit preview, Apply and export behavior are unchanged.
2026-12-11 v0.1.19: Cris passed the workflow on iPad and reported partial automatic detection; crown and soles worked but a metallic reference suggested only the waist. Reproduced chest fragmentation and a hip guide at the leg split.
2026-12-11 v0.1.20: recover bounded internal shadow gaps only when nearby intact rows agree on both exterior edges and real air gaps stay visible. If a sustained leg split blocks the hip guide, sample the nearest clear pelvis section up to 4% of standing height above it, with the actual point location and offset shown. Preserve existing marks, fit guards and exports.
2026-12-11 v0.1.20: Cris passed the silver mannequin’s six-point detection on iPad, but the deformation was not convincing; on the Giant reference only the hips were detected. This is not whole-body fit acceptance.
2026-12-11 v0.1.21 proof: isolated a front-view, whole-body Giant Powerhouse fit using curated correspondences, a regularized planar warp and the existing topology-preserving NOM exporter. On the private reference, same-frame front silhouette IoU improved from 0.525 to 0.847. The proof case stays private; the viewer takes a local JSON file. Depth is unchanged and no automatic solve or full 3D match is claimed. Main point fitter remains 0.1.20.
2026-12-11 v0.1.22 proof: use the supplied Giant side view to calibrate a smoothly varying, positive depth map on the same front-fitted body. Side silhouette IoU rises from 0.530 to 0.843, with front positions unchanged (IoU 0.847). Retarget the MakeHuman CC0 default bones and normalize their skin weights for limited elbow/crouch presets. NOM always exports the standing front + side FIT, regardless of pose or preview strength. The private references and case stay outside Git. Main remains 0.1.20; 0.1.21 stays front-only.
