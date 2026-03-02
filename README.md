# Typhoon Controller Emulator

Interactive web-based controller emulator built with React + Vite.

## Setup

1. **Add your controller image** — Place your controller picture as `public/controller.png`
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the dev server:
   ```bash
   npm run dev
   ```

## Adjusting Button Positions

The buttons are overlaid on your controller image using CSS percentage-based positioning.
Edit `src/components/Controller.css` and adjust the `top`, `left`, `right` values on:

| Button       | CSS class       | Default position              |
|--------------|-----------------|-------------------------------|
| Push button  | `.btn-push`     | `top: 40%; left: 15%`        |
| D-Pad        | `.dpad-wrapper`  | `top: 38%; left: 50%`        |
| Action (red) | `.btn-action`   | `top: 36%; right: 14%`       |
| Trigger      | `.trigger-area`  | Below the controller image    |
