# MakeHuman asset audit
Verified upstream directory: https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data
Base OBJ: makehuman/data/3dobjs/base.obj, blob d26635e9326e3cca30778fd7b9c00062b03cce09, 1749303 bytes. Targets: makehuman/data/targets, including macrodetails, bodyshapes, armslegs, torso, head and facial groups. Rigs, poses, modifiers and proxies also present. Upstream LICENSE.md explicitly assigns bundled graphical assets CC0 1.0 and program logic AGPL. Do not copy program logic. Preserve helper vertices and exact vertex ordering; verify face masks and macro interpolation before use. Third-party assets need separate license checks. No asset binaries bundled yet.

## v0.1.1 sample
The sample button fetches the original HM08 base and one matching raw target from a pinned MakeHuman revision, verifies both byte hashes, and parses them locally. The assets are not stored in this repository; the first load requires a connection. No reference images or user geometry are sent. The single raw target is a shape demonstration, not MakeHuman's blended weight control. Helper vertices and their indices remain untouched.

The v0.1.3 sample preview displays the pinned OBJ's body group only by default, with a helper overlay toggle. The mask is never applied to morph geometry or OBJ export, and generic mesh imports remain unfiltered.

## v0.1.22 pose proof
The isolated proof loads the official CC0 `data/rigs/default.mhskel` and `data/rigs/default_weights.mhw` from the same pinned MakeHuman revision as HM08 and checks both SHA-256 values before use. The app reuses authored bone anchors and skin weights; no upstream program logic or asset files were copied into MorphLab.
