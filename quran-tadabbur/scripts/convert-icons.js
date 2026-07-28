const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

const iconsDir = path.join(__dirname, "../public/icons");
const sizes = [72, 96, 128, 144, 152, 192, 384, 512];

async function convertIcons() {
  for (const size of sizes) {
    const svgPath = path.join(iconsDir, `icon-${size}x${size}.svg`);
    const pngPath = path.join(iconsDir, `icon-${size}x${size}.png`);

    if (fs.existsSync(svgPath)) {
      await sharp(svgPath).resize(size, size).png().toFile(pngPath);
      console.log(`✓ Created PNG: icon-${size}x${size}.png`);
    }
  }
  console.log("All PNG icons created!");
}

convertIcons().catch(console.error);
