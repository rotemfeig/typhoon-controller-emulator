import sharp from 'sharp';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(__dirname, '..', 'app.png');
const dst = path.join(__dirname, '..', 'build', 'icon.png');

const meta = await sharp(src).metadata();
const w = meta.width;
const h = meta.height;
const r = Math.round(Math.min(w, h) * 0.18);

const mask = Buffer.from(
  `<svg width="${w}" height="${h}">
    <rect x="0" y="0" width="${w}" height="${h}" rx="${r}" ry="${r}" fill="white"/>
  </svg>`
);

await sharp(src)
  .composite([{ input: mask, blend: 'dest-in' }])
  .png()
  .toFile(dst);

console.log(`Rounded icon saved to ${dst} (${w}x${h}, radius=${r})`);
