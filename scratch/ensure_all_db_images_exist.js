const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const BASE_URL = 'http://localhost:5000/api';

function makeValidBinaryPng(width, height, r, g, b) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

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

  const rawLines = [];
  for (let y = 0; y < height; y++) {
    const line = Buffer.alloc(1 + width * 3);
    line[0] = 0;
    const factor = 1 - (y / height) * 0.2;
    const pr = Math.min(255, Math.max(0, Math.round(r * factor)));
    const pg = Math.min(255, Math.max(0, Math.round(g * factor)));
    const pb = Math.min(255, Math.max(0, Math.round(b * factor)));

    for (let x = 0; x < width; x++) {
      if (x < 10 || x >= width - 10 || y < 10 || y >= height - 10) {
        line[1 + x * 3] = 203;
        line[1 + x * 3 + 1] = 213;
        line[1 + x * 3 + 2] = 225;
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

const colors = [
  [37, 99, 235],
  [16, 185, 129],
  [139, 92, 246],
  [236, 72, 153],
  [245, 158, 11],
  [14, 165, 233],
  [71, 85, 105],
];

async function ensureAllImagesExist() {
  console.log('Fetching products & auctions from API...');
  const prodRes = await fetch(`${BASE_URL}/products?limit=500`);
  const prodData = await prodRes.json();
  const products = prodData.products || [];

  const aucRes = await fetch(`${BASE_URL}/auctions?limit=500`);
  const aucData = await aucRes.json();
  const auctions = aucData.auctions || [];

  console.log(`Retrieved ${products.length} products and ${auctions.length} auctions.`);

  const uploadDir = path.join(__dirname, '../backend/uploads/products');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  let createdCount = 0;
  let existingCount = 0;

  const processProduct = (prod, idx) => {
    const images = Array.isArray(prod.images) ? prod.images : [];
    const color = colors[idx % colors.length];

    for (let img of images) {
      if (!img || typeof img !== 'string') continue;

      let filename = img.trim().replace(/\\/g, '/');
      filename = filename.replace(/^\/+/, '');
      if (filename.startsWith('uploads/products/')) {
        filename = filename.replace('uploads/products/', '');
      } else if (filename.startsWith('uploads/')) {
        filename = filename.replace('uploads/', '');
      }

      if (filename.includes('/')) {
        filename = path.basename(filename);
      }

      if (!filename) continue;

      const filePath = path.join(uploadDir, filename);

      let isBinary = false;
      if (fs.existsSync(filePath)) {
        const buf = fs.readFileSync(filePath);
        const headerStr = buf.slice(0, 30).toString();
        if (!headerStr.includes('<svg') && !headerStr.includes('<?xml')) {
          isBinary = true;
        }
      }

      if (!isBinary) {
        const pngBuf = makeValidBinaryPng(600, 450, color[0], color[1], color[2]);
        fs.writeFileSync(filePath, pngBuf);
        createdCount++;
        console.log(`Created binary image file: ${filename}`);
      } else {
        existingCount++;
      }
    }
  };

  products.forEach((p, idx) => processProduct(p, idx));
  auctions.forEach((a, idx) => {
    if (a.product) processProduct(a.product, idx);
  });

  console.log(`\nImage Check Summary: ${existingCount} already existed, ${createdCount} binary image files created.`);
}

ensureAllImagesExist().catch((err) => {
  console.error('Error ensuring image files exist:', err);
  process.exit(1);
});
