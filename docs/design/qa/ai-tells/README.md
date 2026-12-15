# Chrome review, 14 December 2026

[Findings and decisions](../../ai-tells-audit.md) · [Build](logs/build-after.txt) · [Unit tests](logs/unit.txt) · [Browser tests](logs/playwright.txt)

Playwright used system Chrome 158 with device scale factor 1, touch at 1024 and 390, and mobile emulation at 390. The pages came from the local production preview. Motion was enabled. Clip frames and the sphere angle can differ between captures.

| Page | 1440 × 900 | 1024 × 768 | 390 × 844 |
| --- | --- | --- | --- |
| Home, first screen | [before](before/home-first-1440x900.png) · [after](after/home-first-1440x900.png) | [before](before/home-first-1024x768.png) · [after](after/home-first-1024x768.png) | [before](before/home-first-390x844.png) · [after](after/home-first-390x844.png) |
| Home, package highlighted | [before](before/home-focus-1440x900.png) · [after](after/home-focus-1440x900.png) | [before](before/home-focus-1024x768.png) · [after](after/home-focus-1024x768.png) | No sphere |
| Home, full page | [before](before/home-1440x900.png) · [after](after/home-1440x900.png) | [before](before/home-1024x768.png) · [after](after/home-1024x768.png) | [before](before/home-390x844.png) · [after](after/home-390x844.png) |
| Research | [before](before/research-1440x900.png) · [after](after/research-1440x900.png) | [before](before/research-1024x768.png) · [after](after/research-1024x768.png) | [before](before/research-390x844.png) · [after](after/research-390x844.png) |
| Specola | [before](before/specola-1440x900.png) · [after](after/specola-1440x900.png) | [before](before/specola-1024x768.png) · [after](after/specola-1024x768.png) | [before](before/specola-390x844.png) · [after](after/specola-390x844.png) |
| Specola, example open | [after](after/specola-example-1440x900.png) | [after](after/specola-example-1024x768.png) | [after](after/specola-example-390x844.png) |
| rtamt4ros2 | [before](before/rtamt4ros2-1440x900.png) · [after](after/rtamt4ros2-1440x900.png) | [before](before/rtamt4ros2-1024x768.png) · [after](after/rtamt4ros2-1024x768.png) | [before](before/rtamt4ros2-390x844.png) · [after](after/rtamt4ros2-390x844.png) |
| Soft origami robots | [before](before/soft-origami-robots-1440x900.png) · [after](after/soft-origami-robots-1440x900.png) | [before](before/soft-origami-robots-1024x768.png) · [after](after/soft-origami-robots-1024x768.png) | [before](before/soft-origami-robots-390x844.png) · [after](after/soft-origami-robots-390x844.png) |
| Measurement selection | [before](before/measurement-selection-1440x900.png) · [after](after/measurement-selection-1440x900.png) | [before](before/measurement-selection-1024x768.png) · [after](after/measurement-selection-1024x768.png) | [before](before/measurement-selection-390x844.png) · [after](after/measurement-selection-390x844.png) |
| Pickup and delivery | [before](before/formal-methods-1440x900.png) · [after](after/formal-methods-1440x900.png) | [before](before/formal-methods-1024x768.png) · [after](after/formal-methods-1024x768.png) | [before](before/formal-methods-390x844.png) · [after](after/formal-methods-390x844.png) |
| Drone racing | [before](before/drone-racing-1440x900.png) · [after](after/drone-racing-1440x900.png) | [before](before/drone-racing-1024x768.png) · [after](after/drone-racing-1024x768.png) | [before](before/drone-racing-390x844.png) · [after](after/drone-racing-390x844.png) |
| Continuum arm | [before](before/inverse-kinematics-origami-trunk-1440x900.png) · [after](after/inverse-kinematics-origami-trunk-1440x900.png) | [before](before/inverse-kinematics-origami-trunk-1024x768.png) · [after](after/inverse-kinematics-origami-trunk-1024x768.png) | [before](before/inverse-kinematics-origami-trunk-390x844.png) · [after](after/inverse-kinematics-origami-trunk-390x844.png) |
| Car racing | [before](before/autonomous-car-racing-1440x900.png) · [after](after/autonomous-car-racing-1440x900.png) | [before](before/autonomous-car-racing-1024x768.png) · [after](after/autonomous-car-racing-1024x768.png) | [before](before/autonomous-car-racing-390x844.png) · [after](after/autonomous-car-racing-390x844.png) |
| Publications | [before](before/publications-1440x900.png) · [after](after/publications-1440x900.png) | [before](before/publications-1024x768.png) · [after](after/publications-1024x768.png) | [before](before/publications-390x844.png) · [after](after/publications-390x844.png) |
| Teaching | [before](before/teaching-1440x900.png) · [after](after/teaching-1440x900.png) | [before](before/teaching-1024x768.png) · [after](after/teaching-1024x768.png) | [before](before/teaching-390x844.png) · [after](after/teaching-390x844.png) |
| 404 | [before](before/404-1440x900.png) · [after](after/404-1440x900.png) | [before](before/404-1024x768.png) · [after](after/404-1024x768.png) | [before](before/404-390x844.png) · [after](after/404-390x844.png) |

The full-page capture paints the sticky pane once. The first-screen images show its real viewport. The interaction captures use mouse hover at 1440 and keyboard focus at 1024. In the original Specola page the synthetic example is already visible in the full-page capture.

## Media checks

The Specola source was `bowls7_dashboard.mp4` in the case-study videos. FFmpeg took the camera, seven live readings and plot from the same frames. It removed the unused panel space and embedded player controls. The crop keeps all 800 frames at 25 fps (32 seconds), without audio. The poster comes from 21.4 seconds. The new file is 896 × 504 and 1,139,659 bytes. The original was 726,691 bytes. The small row previews show the action and changing verdicts. Use the project player at full screen for the numeric readings.

The continuum arm detail page uses the existing 1000 × 800 PNG, so the base and both axes remain visible. The other four video files are unchanged.
