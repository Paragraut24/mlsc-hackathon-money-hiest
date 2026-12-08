# Mistake Log

### Sites helper missing in the build environment
**Problem:** The workspace did not contain the packaging helper referenced by the Sites skill.
**Context:** First build of Vault Protocol in the cloud workspace.
**Solution:** Use build.mjs to package the shared submission handler and public assets as a standalone Worker, copy the hosting manifest, and check the emitted module syntax before archiving.
**Date:** 2026-12-08

### Storage binding format
**Problem:** Sites rejected a nested binding object in the hosting manifest.
**Context:** First private deployment of the registration and contact storage handler.
**Solution:** Declare the R2 binding as the string BUCKET, matching env.BUCKET in the Worker. Rebuild the archive from the corrected manifest.
**Date:** 2026-12-08

### Timeline board stretched during scroll
**Problem:** Enlarging a single board image with its pinned cards made details soft and could move the board outside its visible area.
**Context:** First version of the Vault Protocol timeline.
**Solution:** Build a stationary board in HTML and CSS and animate the individual photo cards. Measure milestones on layout changes and ease scrolling with requestAnimationFrame.
**Date:** 2026-12-09
