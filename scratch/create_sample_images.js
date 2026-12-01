const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const uploadDir = path.join(__dirname, '../backend/uploads/products');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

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

const samples = [
  { name: 'sample1.jpg', rgb: [37, 99, 235] },
  { name: 'sample2.jpg', rgb: [139, 92, 246] },
  { name: 'macbook.jpg', rgb: [71, 85, 105] },
  { name: 'camera.jpg', rgb: [16, 185, 129] },
  { name: 'drone.jpg', rgb: [14, 165, 233] },
  { name: 'chassis.jpg', rgb: [71, 85, 105] },
  { name: 'rig.jpg', rgb: [236, 72, 153] },
  { name: 'watch.jpg', rgb: [245, 158, 11] },
  { name: 'ipad.jpg', rgb: [37, 99, 235] },
  { name: 'headphones.jpg', rgb: [16, 185, 129] },
  { name: 'item.jpg', rgb: [139, 92, 246] },
  { name: 'bmw.jpg', rgb: [16, 185, 129] },
  { name: 'draft.jpg', rgb: [71, 85, 105] },
  { name: 'default.jpg', rgb: [37, 99, 235] },
];

samples.forEach((s) => {
  const filePath = path.join(uploadDir, s.name);
  const png = makeValidBinaryPng(600, 450, s.rgb[0], s.rgb[1], s.rgb[2]);
  fs.writeFileSync(filePath, png);
  console.log(`Created sample binary image: ${filePath}`);
});

console.log('Sample binary images generated successfully.');
