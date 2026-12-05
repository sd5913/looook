# Final submission and public release review

**Deadline:** Sunday 6 December 2026, 23:59 Hong Kong time.  
**Canvas Website URL:** https://github.com/sd5913/looook  
**Netlify live demo:** https://jazzy-dasik-206a6c.netlify.app/  
**Course showcase request:** https://github.com/sd5913/projects-2026/pull/30

This is a verification checklist. **Checked** items reflect a specific supplied screenshot, developer log or first-hand report; they are not proof of testing on every device. Unchecked items must not be silently represented as complete.

## Team and documentation

- [x] Three members and their GitHub identities recorded in the README and credits, with balanced descriptions of A gaze/integration, B gameplay and C visual/audio work.
- [x] Concept, audience, gameplay and full local/browser requirements described.
- [x] C identified ChatGPT as the AI tool for the artwork/audio workflow; AI assistance disclosed in Credits.
- [x] Tutor formative *static* review (15 November) and peer feedback documented with evidence limits.
- [x] Team confirmed C used ChatGPT for visual and audio assets, without third-party images, music tracks, samples or recordings incorporated. Provider terms and independent library licences still apply.
- [ ] Team verifies that the README, development log and test notes accurately represent everyone's responsibilities and activities.

## Code and deployment

- [x] A/B/C integrated build pushed to `feature/abc-audio-integration`; recorded commits include `391d3e9`, `019ec63`, `fca0863`.
- [x] Netlify site created and production visibility changed to **Public** in the screenshots.
- [x] Instructor showcase PR #30 contains the online Play URL; `Validate cards and build` passed in the supplied screenshot.
- [ ] Open a new browser/private session and verify the public site loads without authentication.
- [ ] Verify public-site camera permission, nine→five calibration, manual calibration and paused-cursor input safety.
- [ ] Verify all three chapters, intro/completion screens, 3-second flower dwell, right-side decorations, FINISH and mouse mode.
- [ ] Verify actual background music and sound effects in the public version and check for missing assets/console errors.
- [ ] Review an integration-branch → `main` PR with the team; merge without overwriting latest gameplay or media. Check `main` afterward.
- [ ] If any game code or asset changed since the manual Netlify upload, re-upload the game folder and re-test the public URL.
- [ ] Wait for instructor approval/merge of showcase PR #30; do not assume an open PR means the course site is already updated.

## Course submission

- [ ] Confirm Canvas shows **Submitted** for the correct group and the repository URL `https://github.com/sd5913/looook`. A screenshot of a filled form alone is not a submission receipt.
- [ ] Ensure the finished source, README and documentation on the evaluation branch (ideally `main`) are publicly accessible **before the deadline**.
- [ ] Keep any weekly tutor notes and playtest evidence actually collected in a shared accessible record; link it from the README if separate.
- [ ] Do not add backup ZIPs, patch scripts, `.bak` assets, passwords, tokens, identifiable participant webcam images, or confidential participant information unintentionally.

## Safe commands (run from `looook/`)

```bash
git branch --show-current
git status -sb
# Stage only the documentation files you actually reviewed:
git add README.md docs/DEVELOPMENT_LOG.md docs/PLAYTEST_AND_DESIGN_DECISIONS.md docs/CREDITS_AND_AI_DISCLOSURE.md docs/FINAL_RELEASE_CHECKLIST.md
git diff --cached --stat
# Only after checking the staged content:
git commit -m "Document team, tutor review, playtests, and AI credits"
git push origin feature/abc-audio-integration
```

A documentation commit on the integration branch is **not** the same thing as merging to `main` or deploying a new Netlify build.
