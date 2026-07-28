const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const sizes = [72, 96, 128, 144, 152, 192, 384, 512];
const iconsDir = path.join(__dirname, "..", "public", "icons");

if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

Promise.all(
  sizes.map((size) =>
    sharp({
      create: {
        width: size,
        height: size,
        channels: 4,
        background: { r: 27, g: 42, b: 74, alpha: 1 },
      },
    })
      .png()
      .toFile(path.join(iconsDir, `icon-${size}x${size}.png`))
      .then(() => console.log(`Created ${size}x${size}`))
  )
).catch((err) => {
  console.error(err);
  process.exit(1);
});
