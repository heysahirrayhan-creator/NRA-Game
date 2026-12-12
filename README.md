# NEON RIFT — Survival Arena

A browser-based top-down action survival game built with HTML, CSS, and vanilla JavaScript.

## CO2 — Interactive browser-based game
- Responsive interface and Canvas arena.
- WASD / arrow-key movement, mouse aiming and shooting, and Phase Dash.
- Collision detection, health, scoring, survival timer, waves, pause, and restart.
- Energy shards restore health and provide bonus points.

## CO3 — AI-based game logic
- Predictive pursuit: enemies estimate the player's near-future position from movement input.
- Interception: enemies steer toward the predicted player position.
- Orbit and ranged pressure: brute enemies orbit at range and fire projectiles.
- Separation steering: enemies avoid stacking directly on top of one another.
- Dynamic difficulty: waves increase enemy speed, spawn frequency, and stronger enemy probability.

## Controls
- Move: W A S D / Arrow keys
- Aim: Mouse
- Shoot: Hold left mouse button
- Phase Dash: Space
- Pause / Resume: P

## Run
Open index.html in a modern browser. No installation or build step is required.

## Files
- index.html — game layout and HUD
- style.css — visual styling and responsive layout
- script.js — game loop, controls, collision, scoring, and enemy AI
