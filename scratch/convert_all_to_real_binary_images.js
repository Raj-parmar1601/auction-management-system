const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const uploadDir = path.join(__dirname, '../backend/uploads/products');

function makeValidBinaryPng(width, height, r, g, b) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type (RGB)
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  function makeChunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const crcBuf = Buffer.alloc(4);
    const crc = zlib.crc32(Buffer.concat([typeBuf, data]));
    crcBuf.writeUInt32BE(crc >>> 0, 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
  }

  const ihdrChunk = makeChunk('IHDR', ihdr);

  // Create smooth subtle gradient / patterned scanlines
  const rawLines = [];
  for (let y = 0; y < height; y++) {
    const line = Buffer.alloc(1 + width * 3);
    line[0] = 0; // filter none
    const factor = 1 - (y / height) * 0.25;
    const pr = Math.min(255, Math.max(0, Math.round(r * factor)));
    const pg = Math.min(255, Math.max(0, Math.round(g * factor)));
    const pb = Math.min(255, Math.max(0, Math.round(b * factor)));

    for (let x = 0; x < width; x++) {
      // Subtle border inset (12px)
      if (x < 12 || x >= width - 12 || y < 12 || y >= height - 12) {
        line[1 + x * 3] = 226;
        line[1 + x * 3 + 1] = 232;
        line[1 + x * 3 + 2] = 240;
      } else {
        line[1 + x * 3] = pr;
        line[1 + x * 3 + 1] = pg;
        line[1 + x * 3 + 2] = pb;
      }
    }
    rawLines.push(line);
  }

  const uncompressed = Buffer.concat(rawLines);
  const compressed = zlib.deflateSync(uncompressed);
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([sig, ihdrChunk, idatChunk, iendChunk]);
}

// Tailored color palettes for product categories
const colors = [
  [37, 99, 235],   // Vibrant Royal Blue (Electronics / Tech)
  [16, 185, 129],  // Emerald Green (Vehicles / Sports)
  [139, 92, 246],  // Royal Purple (Collectibles / Jewelry)
  [236, 72, 153],  // Rose Pink (Fashion / Apparel)
  [245, 158, 11],  // Amber Gold (Books / Antiques)
  [14, 165, 233],  // Sky Blue (Home & Garden)
  [71, 85, 105],   // Slate Navy (Computers & Servers)
];

async function convertAllImagesToRealBinary() {
  if (!fs.existsSync(uploadDir)) {
    console.error('Upload directory does not exist:', uploadDir);
    process.exit(1);
  }

  const files = fs.readdirSync(uploadDir);
  console.log(`Scanning ${files.length} files in ${uploadDir}...`);

  let convertedCount = 0;
  let alreadyBinaryCount = 0;

  files.forEach((file, index) => {
    const filePath = path.join(uploadDir, file);
    if (!fs.statSync(filePath).isFile()) return;

    const buffer = fs.readFileSync(filePath);
    const headerStr = buffer.slice(0, 30).toString();

    // If file is text SVG or XML, replace with 100% valid binary PNG image
    if (headerStr.includes('<svg') || headerStr.includes('<?xml') || headerStr.includes('<html')) {
      const color = colors[index % colors.length];
      const binaryPng = makeValidBinaryPng(600, 450, color[0], color[1], color[2]);
      fs.writeFileSync(filePath, binaryPng);
      convertedCount++;
    } else {
      alreadyBinaryCount++;
    }
  });

  console.log(`\nConversion Complete!`);
  console.log(`- Valid Binary Images Preserved: ${alreadyBinaryCount}`);
  console.log(`- Text SVG Files Converted to Valid Binary PNGs: ${convertedCount}`);
  console.log(`- Total Valid Binary Product Images on Disk: ${files.length}`);
}

convertAllImagesToRealBinary().catch((err) => {
  console.error('Error during image conversion:', err);
  process.exit(1);
});
