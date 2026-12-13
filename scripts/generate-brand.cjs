// 从 icon.svg 生成网站图标，保留分享卡片中可独立编辑的文字和版式。需要 rsvg-convert。
const { execFileSync } = require('node:child_process');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const root = join(__dirname, '..');
const dir = join(root, 'assets/brand');
const logo = readFileSync(join(root, 'icon.svg'));
const uri = 'data:image/svg+xml;base64,' + logo.toString('base64');

function render(svg, width) {
  return execFileSync('rsvg-convert', ['--width', String(width)], { input: svg });
}

// ICO 中保留各自的原始尺寸，避免浏览器从大图缩放。
const sizes = [16, 32, 48];
const entries = Buffer.alloc(6 + sizes.length * 16);
entries.writeUInt16LE(1, 2);
entries.writeUInt16LE(sizes.length, 4);
let offset = entries.length;
const icons = sizes.map((size, index) => {
  const png = render(logo, size);
  if (size <= 32) writeFileSync(join(dir, `favicon-${size}.png`), png);
  const start = 6 + index * 16;
  entries[start] = entries[start + 1] = size;
  entries.writeUInt16LE(1, start + 4);
  entries.writeUInt16LE(32, start + 6);
  entries.writeUInt32LE(png.length, start + 8);
  entries.writeUInt32LE(offset, start + 12);
  offset += png.length;
  return png;
});
writeFileSync(join(root, 'favicon.ico'), Buffer.concat([entries, ...icons]));

// 主屏图标沿用原稿的渐变，圆角由系统裁切。可遮罩版仅将 M 绕画布中心缩至 80%。
const tile = logo.toString('utf8').replace(/(<rect\b[^>]*?) rx="[^"]+"/, '$1');
const maskable = tile.replace('<path ', '<path transform="translate(6.4 6.4) scale(.8)" ');
writeFileSync(join(dir, 'apple-touch-icon.png'), render(tile, 180));
writeFileSync(join(dir, 'icon-192.png'), render(tile, 192));
writeFileSync(join(dir, 'icon-512.png'), render(tile, 512));
writeFileSync(join(dir, 'icon-maskable-512.png'), render(maskable, 512));

const cardPath = join(dir, 'og-image.svg');
const card = readFileSync(cardPath, 'utf8').replace(/data:image\/svg\+xml;base64,[^"]+/, uri);
writeFileSync(cardPath, card);
writeFileSync(join(dir, 'og-image.png'), render(card, 1200));
