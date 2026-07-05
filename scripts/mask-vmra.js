const fs = require('fs');
const path = require('path');
const { createCanvas } = require('@napi-rs/canvas');
const { PDFDocument } = require('pdf-lib');

const DEFAULT_INPUT = 'C:/Users/Jeong/Desktop/25. 01. VMRA (2025).pdf';
const CHAPTERS = {
  back: {
    title: '1. Back',
    slug: '1_Back',
    startPage: 12,
    endPage: 24,
  },
};

const A4 = { width: 595.32, height: 841.92 };
const KEY_PHRASES = [
  'anterior cutaneous branch',
  'anterior cutaneous branches',
  'anterior longitudinal ligament',
  'anterior ramus',
  'anterior rami',
  'anterior root',
  'anterior sacral foramina',
  'anterior spinal artery',
  'arachnoid mater',
  'auscultatory triangle',
  'blood vessel',
  'brachial plexus',
  'cauda equina',
  'cerebrospinal fluid',
  'cervical curvature',
  'cervical enlargement',
  'cervical vertebrae',
  'conus medullaris',
  'cutaneous branch',
  'cutaneous branches',
  'cutaneous nerve',
  'cutaneous nerves',
  'cutaneous vein',
  'cutaneous veins',
  'deep back muscles',
  'denticulate ligament',
  'denticulate ligaments',
  'dorsal root',
  'dorsal scapular nerve',
  'dura mater',
  'erector spinae',
  'external oblique muscle',
  'foramen magnum',
  'hyaline cartilage',
  'iliac crest',
  'inferior nuchal line',
  'intercostal muscle',
  'intercostal muscles',
  'intercostal nerve',
  'intercostal nerves',
  'interspinous ligament',
  'intervertebral disc',
  'intervertebral discs',
  'intervertebral foramen',
  'intervertebral foramina',
  'lateral cutaneous branch',
  'lateral cutaneous branches',
  'latissimus dorsi',
  'levator scapulae',
  'ligamentum flavum',
  'lumbar curvature',
  'lumbar puncture',
  'lumbar triangle',
  'lumbar vertebrae',
  'lumbosacral enlargement',
  'lumbosacral plexus',
  'medial border',
  'nuchal ligament',
  'nucleus pulposus',
  'obliquus capitis inferior',
  'obliquus capitis superior',
  'occipital artery',
  'occipital bone',
  'pia mater',
  'posterior cervical triangle',
  'posterior cutaneous branch',
  'posterior longitudinal ligament',
  'posterior ramus',
  'posterior rami',
  'posterior root',
  'posterior sacral foramina',
  'posterior spinal arteries',
  'radicular arteries',
  'rectus capitis posterior major',
  'rectus capitis posterior minor',
  'rhomboid major',
  'rhomboid minor',
  'sacral canal',
  'sacral curvature',
  'sacral vertebrae',
  'secondary curvatures',
  'serratus posterior inferior',
  'serratus posterior superior',
  'smooth muscles',
  'somatic sensory nerve',
  'spinal cord',
  'spinal ganglion',
  'spinal meninges',
  'spinal nerve',
  'spinal nerves',
  'spinal root',
  'spinous process',
  'spinous processes',
  'subarachnoid space',
  'subclavian artery',
  'subdural space',
  'suboccipital nerve',
  'suboccipital triangle',
  'subcutaneous tissue',
  'superficial back muscles',
  'supraspinous ligament',
  'sweat gland',
  'terminal filum',
  'thoracic curvature',
  'thoracic vertebrae',
  'thoracolumbar fascia',
  'thoracodorsal nerve',
  'transverse process',
  'transversospinalis',
  'trunk of spinal nerve',
  'vertebral artery',
  'vertebral bodies',
  'vertebral column',
  'visceral motor nerve',
];

const KEY_WORDS = new Set([
  'abduction',
  'adduction',
  'anulus',
  'anterior',
  'aponeurosis',
  'arachnoid',
  'artery',
  'branch',
  'capitis',
  'caudal',
  'cervicis',
  'cervical',
  'coccyx',
  'cord',
  'cranial',
  'cutaneous',
  'curvature',
  'dermatome',
  'depressed',
  'depression',
  'dorsal',
  'epidural',
  'elevated',
  'elevation',
  'embryology',
  'extension',
  'flexion',
  'ganglion',
  'herniate',
  'herniated',
  'herniation',
  'hyperextension',
  'iliocostalis',
  'inferior',
  'innervated',
  'innervates',
  'insertion',
  'intercostal',
  'interspinous',
  'intervertebral',
  'kyphotic',
  'lateral',
  'ligament',
  'lordosis',
  'lordotic',
  'longissimus',
  'lumborum',
  'mater',
  'medial',
  'medulla',
  'medullaris',
  'multifidus',
  'nerve',
  'nuchal',
  'origin',
  'posterior',
  'protraction',
  'rami',
  'ramus',
  'root',
  'retraction',
  'rotatores',
  'rotation',
  'scapula',
  'scapulae',
  'semispinalis',
  'spinal',
  'spinalis',
  'splenius',
  'symphysis',
  'synchondrosis',
  'thoracis',
  'thoracic',
  'trapezius',
  'trunk',
  'vein',
  'vertebra',
  'vertebral',
  'ventral',
]);

const MEASURE_CTX = createCanvas(1, 1).getContext('2d');

function measureTextWidth(text, fontPx) {
  MEASURE_CTX.font = `${Math.max(1, fontPx)}px Arial`;
  return MEASURE_CTX.measureText(text).width || String(text || '').length || 1;
}

function canonicalWord(value) {
  let word = String(value || '')
    .replace(/[’']/g, '')
    .replace(/[–—]/g, '-')
    .toLowerCase()
    .replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '');

  if (word.endsWith('ies') && word.length > 4) word = `${word.slice(0, -3)}y`;
  if (word.endsWith('ae') && word.length > 4) word = word.slice(0, -1);
  word = word.replace(/s$/, (suffix, offset, full) => {
    if (full.endsWith('ss') || full.length <= 3) return suffix;
    return '';
  });
  return word;
}

function canonicalKey(value) {
  let word = String(value || '')
    .replace(/[\u2018\u2019']/g, '')
    .replace(/[\u2013\u2014]/g, '-')
    .toLowerCase()
    .replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '');

  if (word.endsWith('ies') && word.length > 4) word = `${word.slice(0, -3)}y`;
  if (word.endsWith('ae') && word.length > 4) word = word.slice(0, -1);
  if ((word.endsWith('ches') || word.endsWith('shes') || word.endsWith('xes')) && word.length > 5) {
    word = word.slice(0, -2);
  }
  word = word.replace(/s$/, (suffix, offset, full) => {
    if (full.endsWith('ss') || full.endsWith('us') || full.endsWith('is') || full.length <= 3) return suffix;
    return '';
  });
  return word;
}

function phraseToKeys(phrase) {
  return phrase.split(/\s+/).map(canonicalKey).filter(Boolean);
}

const KEY_PHRASE_KEYS = KEY_PHRASES.map(phraseToKeys).filter((phrase) => phrase.length);

function rawCore(value) {
  return String(value || '').replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '');
}

function isImportantToken(token) {
  const raw = rawCore(token.raw);
  const key = token.key;
  if (!key) return false;
  if (KEY_WORDS.has(key)) return true;
  if (/^(CN|TN|LN|SN|CV|TV|LV|SV)\d+/i.test(raw)) return true;
  if (/^R\d+/i.test(raw)) return true;
  if (/^XI$/i.test(raw)) return true;
  if (/^PAD$/i.test(raw)) return true;
  return false;
}

function selectImportantBoxes(tokens) {
  const selected = new Array(tokens.length).fill(false);

  for (let i = 0; i < tokens.length; i += 1) {
    for (const phrase of KEY_PHRASE_KEYS) {
      if (i + phrase.length > tokens.length) continue;
      let ok = true;
      for (let j = 0; j < phrase.length; j += 1) {
        if (tokens[i + j].key !== phrase[j]) {
          ok = false;
          break;
        }
      }
      if (ok) {
        for (let j = 0; j < phrase.length; j += 1) selected[i + j] = true;
      }
    }
  }

  for (let i = 0; i < tokens.length; i += 1) {
    if (isImportantToken(tokens[i])) selected[i] = true;
  }

  return tokens.filter((_, index) => selected[index]).map((token) => token.box);
}

function parseArgs(argv) {
  const args = {
    input: DEFAULT_INPUT,
    chapter: 'back',
    outDir: path.resolve('output/back'),
    scale: 2,
    previews: false,
  };

  for (let i = 2; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--input') args.input = argv[++i];
    else if (arg === '--chapter') args.chapter = argv[++i];
    else if (arg === '--out') args.outDir = path.resolve(argv[++i]);
    else if (arg === '--scale') args.scale = Number(argv[++i]);
    else if (arg === '--previews') args.previews = true;
    else if (arg === '--help') {
      console.log([
        'Usage: node scripts/mask-vmra.js [options]',
        '',
        'Options:',
        `  --input <pdf>       Source PDF. Default: ${DEFAULT_INPUT}`,
        '  --chapter <name>    Chapter key. Currently: back',
        '  --out <dir>         Output directory. Default: output/back',
        '  --scale <number>    Render scale. Default: 2',
        '  --previews          Save masked page and figure crop PNG previews',
      ].join('\n'));
      process.exit(0);
    }
  }

  if (!Number.isFinite(args.scale) || args.scale < 1 || args.scale > 4) {
    throw new Error('--scale must be a number between 1 and 4');
  }

  if (!CHAPTERS[args.chapter]) {
    throw new Error(`Unknown chapter "${args.chapter}". Known chapters: ${Object.keys(CHAPTERS).join(', ')}`);
  }

  return args;
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function clearPngFiles(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir)) {
    if (entry.toLowerCase().endsWith('.png')) {
      fs.unlinkSync(path.join(dir, entry));
    }
  }
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function normalizeBox(box, maxWidth, maxHeight, pad = 0) {
  const x1 = clamp(Math.floor(box.x - pad), 0, maxWidth);
  const y1 = clamp(Math.floor(box.y - pad), 0, maxHeight);
  const x2 = clamp(Math.ceil(box.x + box.w + pad), 0, maxWidth);
  const y2 = clamp(Math.ceil(box.y + box.h + pad), 0, maxHeight);
  return {
    x: x1,
    y: y1,
    w: Math.max(0, x2 - x1),
    h: Math.max(0, y2 - y1),
  };
}

function unionBox(a, b) {
  const x1 = Math.min(a.x, b.x);
  const y1 = Math.min(a.y, b.y);
  const x2 = Math.max(a.x + a.w, b.x + b.w);
  const y2 = Math.max(a.y + a.h, b.y + b.h);
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}

function intersects(a, b) {
  return a.x < b.x + b.w
    && a.x + a.w > b.x
    && a.y < b.y + b.h
    && a.y + a.h > b.y;
}

function expandBox(box, pad, maxWidth = Infinity, maxHeight = Infinity) {
  return normalizeBox(box, maxWidth, maxHeight, pad);
}

function expandBoxXY(box, xPad, yPad, maxWidth = Infinity, maxHeight = Infinity) {
  return normalizeBox({
    x: box.x - xPad,
    y: box.y - yPad,
    w: box.w + xPad * 2,
    h: box.h + yPad * 2,
  }, maxWidth, maxHeight);
}

function constrainBoxToPageColumn(box, maxWidth, maxHeight, scale) {
  const midpoint = maxWidth / 2;
  const gutter = 10 * scale;
  const center = boxCenter(box);
  if (center.x < midpoint) {
    const right = Math.min(box.x + box.w, midpoint - gutter);
    return normalizeBox({ x: box.x, y: box.y, w: right - box.x, h: box.h }, maxWidth, maxHeight);
  }
  const left = Math.max(box.x, midpoint + gutter);
  return normalizeBox({ x: left, y: box.y, w: box.x + box.w - left, h: box.h }, maxWidth, maxHeight);
}

function boxDistance(a, b) {
  const dx = Math.max(0, Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w)));
  const dy = Math.max(0, Math.max(a.y - (b.y + b.h), b.y - (a.y + a.h)));
  return Math.hypot(dx, dy);
}

function overlapRatio(a, b) {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.w, b.x + b.w);
  const y2 = Math.min(a.y + a.h, b.y + b.h);
  const area = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  const denom = Math.max(1, a.w * a.h);
  return area / denom;
}

function overlapsAny(box, boxes, threshold = 0.35) {
  return boxes.some((other) => overlapRatio(box, other) >= threshold);
}

function boxCenter(box) {
  return {
    x: box.x + box.w / 2,
    y: box.y + box.h / 2,
  };
}

function containsPoint(box, point) {
  return point.x >= box.x
    && point.x <= box.x + box.w
    && point.y >= box.y
    && point.y <= box.y + box.h;
}

function centerInsideAny(box, boxes) {
  const center = boxCenter(box);
  return boxes.some((other) => containsPoint(other, center));
}

function intersectsAny(box, boxes) {
  return boxes.some((other) => intersects(box, other));
}

function splitPdfTextItem(item, viewport, canvasWidth, canvasHeight, scale, pad) {
  const text = item.str || '';
  const pageHeight = viewport.height / scale;
  const x = item.transform[4] * scale;
  const y = (pageHeight - item.transform[5] - item.height) * scale;
  const w = item.width * scale;
  const h = item.height * scale;
  const tokens = [];

  if (!text.trim() || w <= 0 || h <= 0 || item.height >= 13) return tokens;

  const matches = [...text.matchAll(/\S+/g)];
  const measuredLineWidth = measureTextWidth(text, h);
  const widthScale = w / Math.max(1, measuredLineWidth);
  for (const match of matches) {
    const raw = match[0];
    const start = match.index || 0;
    const tokenX = x + measureTextWidth(text.slice(0, start), h) * widthScale;
    const tokenWidth = measureTextWidth(raw, h) * widthScale;
    const box = normalizeBox({ x: tokenX, y, w: tokenWidth, h }, canvasWidth, canvasHeight, pad);
    tokens.push({ raw, key: canonicalKey(raw), box });
  }

  return tokens;
}

function pdfTextItemBox(item, viewport, canvasWidth, canvasHeight, scale, pad) {
  const text = item.str || '';
  const pageHeight = viewport.height / scale;
  const x = item.transform[4] * scale;
  const y = (pageHeight - item.transform[5] - item.height) * scale;
  const w = item.width * scale;
  const h = item.height * scale;

  if (!text.trim() || w <= 0 || h <= 0 || item.height >= 13) return null;
  return normalizeBox({ x, y, w, h }, canvasWidth, canvasHeight, pad);
}

async function getPdfTextBoxes(page, viewport, canvasWidth, canvasHeight, scale, pad) {
  const textContent = await page.getTextContent();
  const tokens = [];
  const lineBoxes = [];
  for (const item of textContent.items) {
    const itemBox = pdfTextItemBox(item, viewport, canvasWidth, canvasHeight, scale, pad);
    if (itemBox) lineBoxes.push(itemBox);
    tokens.push(...splitPdfTextItem(item, viewport, canvasWidth, canvasHeight, scale, pad));
  }
  return {
    allBoxes: tokens.map((token) => token.box),
    lineBoxes,
    selectedBoxes: selectImportantBoxes(tokens),
  };
}

function mergeNearbyBoxes(boxes, maxWidth, maxHeight, gap) {
  const groups = boxes
    .filter((box) => box.w > 0 && box.h > 0)
    .map((box) => ({ box: { ...box } }));

  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < groups.length && !changed; i += 1) {
      for (let j = i + 1; j < groups.length; j += 1) {
        const a = expandBox(groups[i].box, gap, maxWidth, maxHeight);
        const b = groups[j].box;
        if (intersects(a, b)) {
          groups[i].box = unionBox(groups[i].box, groups[j].box);
          groups.splice(j, 1);
          changed = true;
          break;
        }
      }
    }
  }

  return groups.map((group) => group.box);
}

function applyMasks(ctx, boxes) {
  ctx.save();
  ctx.fillStyle = 'white';
  for (const box of boxes) {
    ctx.fillRect(box.x, box.y, box.w, box.h);
  }
  ctx.restore();
}

function cloneCanvas(source) {
  const canvas = createCanvas(source.width, source.height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0);
  return canvas;
}

function isInk(data, offset) {
  const r = data[offset];
  const g = data[offset + 1];
  const b = data[offset + 2];
  const a = data[offset + 3];
  if (a < 32) return false;
  const min = Math.min(r, g, b);
  const max = Math.max(r, g, b);
  return min < 242 || max - min > 22;
}

function findGraphicComponents(canvas, scale) {
  const width = canvas.width;
  const height = canvas.height;
  const data = canvas.getContext('2d').getImageData(0, 0, width, height).data;
  const visited = new Uint8Array(width * height);
  const components = [];
  const stack = [];
  const minPixels = Math.max(16, Math.round(8 * scale * scale));

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const start = y * width + x;
      if (visited[start] || !isInk(data, start * 4)) continue;

      visited[start] = 1;
      stack.length = 0;
      stack.push(start);
      let count = 0;
      let minX = x;
      let minY = y;
      let maxX = x;
      let maxY = y;

      while (stack.length) {
        const idx = stack.pop();
        const px = idx % width;
        const py = Math.floor(idx / width);
        count += 1;
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;

        for (let yy = py - 1; yy <= py + 1; yy += 1) {
          if (yy < 0 || yy >= height) continue;
          for (let xx = px - 1; xx <= px + 1; xx += 1) {
            if (xx < 0 || xx >= width) continue;
            const next = yy * width + xx;
            if (visited[next] || !isInk(data, next * 4)) continue;
            visited[next] = 1;
            stack.push(next);
          }
        }
      }

      const w = maxX - minX + 1;
      const h = maxY - minY + 1;
      if (count < minPixels) continue;
      if (w < 2 * scale && h < 2 * scale) continue;
      if (w < 4 * scale && h > 180 * scale) continue;
      if (h < 4 * scale && w > 250 * scale) continue;
      components.push({ x: minX, y: minY, w, h, count });
    }
  }

  return components;
}

function isColorInk(data, offset) {
  const r = data[offset];
  const g = data[offset + 1];
  const b = data[offset + 2];
  const a = data[offset + 3];
  if (a < 32) return false;
  const min = Math.min(r, g, b);
  const max = Math.max(r, g, b);
  return max - min > 34 && max < 248 && min < 246;
}

function findColorComponents(canvas, scale) {
  const width = canvas.width;
  const height = canvas.height;
  const data = canvas.getContext('2d').getImageData(0, 0, width, height).data;
  const visited = new Uint8Array(width * height);
  const components = [];
  const stack = [];
  const minPixels = Math.max(18, Math.round(12 * scale * scale));

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const start = y * width + x;
      if (visited[start] || !isColorInk(data, start * 4)) continue;

      visited[start] = 1;
      stack.length = 0;
      stack.push(start);
      let count = 0;
      let minX = x;
      let minY = y;
      let maxX = x;
      let maxY = y;

      while (stack.length) {
        const idx = stack.pop();
        const px = idx % width;
        const py = Math.floor(idx / width);
        count += 1;
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;

        for (let yy = py - 1; yy <= py + 1; yy += 1) {
          if (yy < 0 || yy >= height) continue;
          for (let xx = px - 1; xx <= px + 1; xx += 1) {
            if (xx < 0 || xx >= width) continue;
            const next = yy * width + xx;
            if (visited[next] || !isColorInk(data, next * 4)) continue;
            visited[next] = 1;
            stack.push(next);
          }
        }
      }

      const w = maxX - minX + 1;
      const h = maxY - minY + 1;
      if (count < minPixels) continue;
      if (w < 3 * scale && h < 3 * scale) continue;
      components.push({ x: minX, y: minY, w, h, count });
    }
  }

  return components;
}

function findColorBoxes(canvas, scale) {
  const boxes = findColorComponents(canvas, scale)
    .map((component) => expandBox(component, 4 * scale, canvas.width, canvas.height));
  return mergeNearbyBoxes(boxes, canvas.width, canvas.height, 22 * scale);
}

function findTinyGlyphBoxes(canvas, scale) {
  const components = findGraphicComponents(canvas, scale);
  const boxes = [];
  for (const component of components) {
    const density = component.count / (component.w * component.h);
    const ratio = component.h / component.w;
    const plausibleHeight = component.h >= 5 * scale && component.h <= 13 * scale;
    const plausibleWidth = component.w >= 2 * scale && component.w <= 11 * scale;
    const plausibleDensity = density >= 0.18 && density <= 0.78;
    const plausibleRatio = ratio >= 0.55 && ratio <= 4.0;
    if (plausibleHeight && plausibleWidth && plausibleDensity && plausibleRatio) {
      boxes.push(expandBox(component, 2.2 * scale, canvas.width, canvas.height));
    }
  }
  return boxes;
}

function findFigureBoxes(canvas, maskBoxes, scale, options = {}) {
  const width = canvas.width;
  const height = canvas.height;
  const mergeGap = (options.mergeGap ?? 82) * scale;
  const textAttachGap = (options.textAttachGap ?? 24) * scale;
  const textMaxWidth = (options.textMaxWidth ?? 190) * scale;
  const textMaxHeight = (options.textMaxHeight ?? 20) * scale;
  const boxPad = (options.pad ?? 10) * scale;
  const components = findGraphicComponents(canvas, scale);
  const filtered = components.filter((component) => {
    if (component.w < 10 * scale && component.h > 400 * scale) return false;
    if (component.h < 10 * scale && component.w > 400 * scale) return false;
    if (component.w < 18 * scale && component.h < 18 * scale) return false;
    if (component.w * component.h < 130 * scale * scale) return false;
    return true;
  });

  let groups = mergeNearbyBoxes(filtered, width, height, mergeGap);
  groups = groups.map((group) => {
    let box = group;
    for (const maskBox of maskBoxes) {
      const near = boxDistance(box, maskBox) <= textAttachGap;
      const smallEnough = maskBox.w < textMaxWidth || maskBox.h < textMaxHeight;
      if (near && smallEnough) {
        box = unionBox(box, maskBox);
      }
    }
    return expandBox(box, boxPad, width, height);
  });

  groups = mergeNearbyBoxes(groups, width, height, 10 * scale);
  groups = groups.filter((box) => {
    if (box.w < 22 * scale || box.h < 24 * scale) return false;
    if (box.w * box.h < 900 * scale * scale) return false;
    if (box.w < 8 * scale && box.h > 120 * scale) return false;
    if (box.h < 8 * scale && box.w > 120 * scale) return false;
    return true;
  });

  groups.sort((a, b) => (a.y - b.y) || (a.x - b.x));
  return groups;
}

function findStudyRegions(canvas, pdfTextBoxes, scale) {
  const detectionCanvas = cloneCanvas(canvas);
  applyMasks(detectionCanvas.getContext('2d'), pdfTextBoxes);
  const visualBoxes = findFigureBoxes(detectionCanvas, [], scale, {
    mergeGap: 30,
    textAttachGap: 0,
    pad: 8,
  });
  const colorBoxes = findColorBoxes(canvas, scale);
  const comicBoxes = visualBoxes.filter((box) => intersectsAny(box, colorBoxes));
  const diagramBoxes = visualBoxes.filter((box) => !comicBoxes.includes(box));
  return { diagramBoxes, comicBoxes, colorBoxes, visualBoxes };
}

function selectBoxesInRegions(boxes, includeBoxes, excludeBoxes = []) {
  return boxes
    .filter((box) => centerInsideAny(box, includeBoxes))
    .filter((box) => !centerInsideAny(box, excludeBoxes))
    .filter((box) => !overlapsAny(box, excludeBoxes, 0.12));
}

function isPlausibleTextGlyph(component, scale) {
  const density = component.count / Math.max(1, component.w * component.h);
  const ratio = component.h / Math.max(1, component.w);
  const plausibleHeight = component.h >= 4 * scale && component.h <= 12 * scale;
  const plausibleWidth = component.w >= 1 * scale && component.w <= 42 * scale;
  const plausibleDensity = density >= 0.24 && density <= 1.0;
  const plausibleRatio = ratio >= 0.22 && ratio <= 7.8;
  if (!plausibleHeight || !plausibleWidth || !plausibleDensity || !plausibleRatio) return false;
  if (component.h < 2 * scale && component.w > 9 * scale) return false;
  return true;
}

function mergeGlyphBoxes(boxes, maxWidth, maxHeight, scale) {
  let merged = mergeNearbyBoxes(boxes, maxWidth, maxHeight, Math.ceil(1.2 * scale));
  merged = mergeNearbyBoxes(merged, maxWidth, maxHeight, Math.ceil(2.2 * scale));
  return merged;
}

function findTextGlyphBoxesInRegions(canvas, includeBoxes, excludeBoxes, scale) {
  const components = findGraphicComponents(canvas, scale);
  const boxes = [];
  for (const component of components) {
    const box = normalizeBox(component, canvas.width, canvas.height);
    if (!centerInsideAny(box, includeBoxes)) continue;
    if (centerInsideAny(box, excludeBoxes) || overlapsAny(box, excludeBoxes, 0.12)) continue;
    if (!isPlausibleTextGlyph(component, scale)) continue;
    boxes.push(expandBox(component, 1.7 * scale, canvas.width, canvas.height));
  }
  return mergeGlyphBoxes(boxes, canvas.width, canvas.height, scale);
}

function cropCanvas(source, box) {
  const crop = createCanvas(box.w, box.h);
  const ctx = crop.getContext('2d');
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, crop.width, crop.height);
  ctx.drawImage(source, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
  return crop;
}

async function addCanvasPage(pdfDoc, canvas, pageWidth, pageHeight) {
  const image = await pdfDoc.embedPng(canvas.toBuffer('image/png'));
  const page = pdfDoc.addPage([pageWidth, pageHeight]);
  page.drawImage(image, { x: 0, y: 0, width: pageWidth, height: pageHeight });
}

async function addFigurePage(pdfDoc, canvas, scale) {
  const image = await pdfDoc.embedPng(canvas.toBuffer('image/png'));
  const page = pdfDoc.addPage([A4.width, A4.height]);
  const naturalWidth = canvas.width / scale;
  const naturalHeight = canvas.height / scale;
  const margin = 36;
  const fit = Math.min((A4.width - margin * 2) / naturalWidth, (A4.height - margin * 2) / naturalHeight);
  const drawWidth = naturalWidth * fit;
  const drawHeight = naturalHeight * fit;
  page.drawImage(image, {
    x: (A4.width - drawWidth) / 2,
    y: (A4.height - drawHeight) / 2,
    width: drawWidth,
    height: drawHeight,
  });
}

async function main() {
  const args = parseArgs(process.argv);
  const chapter = CHAPTERS[args.chapter];
  const input = path.resolve(args.input);
  if (!fs.existsSync(input)) throw new Error(`Source PDF not found: ${input}`);

  ensureDir(args.outDir);
  const previewDir = path.join(args.outDir, 'previews');
  if (args.previews) {
    ensureDir(previewDir);
    clearPngFiles(previewDir);
  }

  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const data = new Uint8Array(fs.readFileSync(input));
  const source = await pdfjs.getDocument({ data, disableWorker: true }).promise;
  const chapterPdf = await PDFDocument.create();
  const figuresPdf = await PDFDocument.create();

  let figureCount = 0;
  console.log(`Input: ${input}`);
  console.log(`Chapter: ${chapter.title} (PDF pages ${chapter.startPage}-${chapter.endPage})`);

  for (let pdfPage = chapter.startPage; pdfPage <= chapter.endPage; pdfPage += 1) {
    const page = await source.getPage(pdfPage);
    const viewport = page.getViewport({ scale: args.scale });
    const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;

    const pdfTextBoxes = await getPdfTextBoxes(
      page,
      viewport,
      canvas.width,
      canvas.height,
      args.scale,
      Math.ceil(2.4 * args.scale),
    );
    const { diagramBoxes, comicBoxes } = findStudyRegions(canvas, pdfTextBoxes.lineBoxes, args.scale);
    const diagramTextRegions = diagramBoxes.map((box) => constrainBoxToPageColumn(
      expandBoxXY(
        box,
        125 * args.scale,
        30 * args.scale,
        canvas.width,
        canvas.height,
      ),
      canvas.width,
      canvas.height,
      args.scale,
    ));
    const bodyBoxes = pdfTextBoxes.selectedBoxes
      .filter((box) => !centerInsideAny(box, comicBoxes))
      .filter((box) => !overlapsAny(box, comicBoxes, 0.12));
    const diagramGlyphBoxes = findTextGlyphBoxesInRegions(canvas, diagramTextRegions, comicBoxes, args.scale);
    const diagramPdfBoxes = selectBoxesInRegions(pdfTextBoxes.allBoxes, diagramTextRegions, comicBoxes);
    const maskBoxes = mergeNearbyBoxes(
      [...bodyBoxes, ...diagramGlyphBoxes, ...diagramPdfBoxes],
      canvas.width,
      canvas.height,
      Math.ceil(0.9 * args.scale),
    );
    applyMasks(ctx, maskBoxes);

    const pageWidth = viewport.width / args.scale;
    const pageHeight = viewport.height / args.scale;
    await addCanvasPage(chapterPdf, canvas, pageWidth, pageHeight);

    const figureBoxes = diagramTextRegions;
    for (const box of figureBoxes) {
      figureCount += 1;
      const crop = cropCanvas(canvas, box);
      await addFigurePage(figuresPdf, crop, args.scale);
      if (args.previews) {
        const previewName = `figure-${String(figureCount).padStart(2, '0')}-pdf-page-${pdfPage}.png`;
        fs.writeFileSync(path.join(previewDir, previewName), crop.toBuffer('image/png'));
      }
    }

    if (args.previews) {
      fs.writeFileSync(path.join(previewDir, `page-${pdfPage}-masked.png`), canvas.toBuffer('image/png'));
    }

    console.log(
      `Page ${pdfPage}: masked ${bodyBoxes.length} body key regions + `
      + `${diagramGlyphBoxes.length + diagramPdfBoxes.length} diagram text regions, `
      + `protected ${comicBoxes.length} comic regions, extracted ${figureBoxes.length} figure regions`,
    );
  }

  const chapterOut = path.join(args.outDir, `VMRA_2025_${chapter.slug}_selective_blanks_chapter.pdf`);
  const figuresOut = path.join(args.outDir, `VMRA_2025_${chapter.slug}_selective_blanks_figures.pdf`);
  fs.writeFileSync(chapterOut, await chapterPdf.save());
  fs.writeFileSync(figuresOut, await figuresPdf.save());

  console.log(`Wrote ${chapterOut}`);
  console.log(`Wrote ${figuresOut}`);
  console.log(`Figure regions: ${figureCount}`);
}

main().catch((error) => {
  console.error(error && error.stack ? error.stack : error);
  process.exit(1);
});
