const fs = require("fs");
const path = require("path");

// Create icons directory
const iconsDir = path.join(__dirname, "../public/icons");
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

// Generate SVG icon
const generateSVG = (size) => `
<svg width="${size}" height="${size}" 
     xmlns="http://www.w3.org/2000/svg">
  <rect width="${size}" height="${size}" 
        fill="#1B2A4A" rx="${size * 0.2}"/>
  <text 
    x="50%" y="55%" 
    text-anchor="middle" 
    dominant-baseline="middle"
    font-size="${size * 0.45}"
    fill="#C9A84C"
    font-family="serif"
  >ت</text>
</svg>`;

const sizes = [72, 96, 128, 144, 152, 192, 384, 512];

// Save SVGs (we will convert below)
sizes.forEach((size) => {
  const svgPath = path.join(iconsDir, `icon-${size}x${size}.svg`);
  fs.writeFileSync(svgPath, generateSVG(size));
  console.log(`Created SVG: icon-${size}x${size}.svg`);
});

console.log("SVG icons created in public/icons/");
console.log("Now converting to PNG...");
