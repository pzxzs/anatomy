const fs = require('fs');
const path = require('path');
const { createCanvas } = require('@napi-rs/canvas');
const { PDFDocument } = require('pdf-lib');
const { createWorker, PSM } = require('tesseract.js');
const eng = require('@tesseract.js-data/eng');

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

const KEY_SINGLE_OCR_LABELS = new Set(['A', 'D', 'P']);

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

function isImportantToken(token, source) {
  const raw = rawCore(token.raw);
  const key = token.key;
  if (!key) return false;
  if (KEY_WORDS.has(key)) return true;
  if (source === 'ocr' && KEY_SINGLE_OCR_LABELS.has(raw)) return true;
  if (/^(CN|TN|LN|SN|CV|TV|LV|SV)\d+/i.test(raw)) return true;
  if (/^R\d+/i.test(raw)) return true;
  if (/^XI$/i.test(raw)) return true;
  if (/^PAD$/i.test(raw)) return true;
  return false;
}

function selectImportantBoxes(tokens, source) {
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
    if (isImportantToken(tokens[i], source)) selected[i] = true;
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

function splitPdfTextItem(item, viewport, canvasWidth, canvasHeight, scale, pad) {
  const text = item.str || '';
  const pageHeight = viewport.height / scale;
  const x = item.transform[4] * scale;
  const y = (pageHeight - item.transform[5] - item.height) * scale;
  const w = item.width * scale;
  const h = item.height * scale;
  const tokens = [];

  if (!text.trim() || w <= 0 || h <= 0 || item.height > 14) return tokens;

  const matches = [...text.matchAll(/\S+/g)];
  for (const match of matches) {
    const raw = match[0];
    const start = match.index || 0;
    const tokenWidth = (raw.length / Math.max(1, text.length)) * w;
    const tokenX = x + (start / Math.max(1, text.length)) * w;
    const box = normalizeBox({ x: tokenX, y, w: tokenWidth, h }, canvasWidth, canvasHeight, pad);
    tokens.push({ raw, key: canonicalKey(raw), box });
  }

  return tokens;
}

function parseTsvTokens(tsv, width, height, pad, excludeBoxes = []) {
  const rows = String(tsv || '').split(/\r?\n/).slice(1)
    .map((line) => line.split('\t'))
    .filter((cols) => cols.length >= 12);

  const tokens = [];

  for (const cols of rows) {
    const level = Number(cols[0]);
    const box = {
      x: Number(cols[6]),
      y: Number(cols[7]),
      w: Number(cols[8]),
      h: Number(cols[9]),
    };
    const text = cols.slice(11).join('\t').trim();

    if (!Number.isFinite(box.x + box.y + box.w + box.h) || box.w <= 0 || box.h <= 0) continue;

    if (level === 5 && text) {
      const cleanText = text.replace(/[^\p{L}\p{N}]+/gu, '');
      if (cleanText || text.length > 1) {
        const normalized = normalizeBox(box, width, height, pad);
        if (!overlapsAny(normalized, excludeBoxes)) {
          tokens.push({ raw: text, key: canonicalKey(text), box: normalized });
        }
      }
    }
  }

  return tokens;
}

function parseBoxOutputTokens(boxOutput, width, height, pad, scale, excludeBoxes = []) {
  const tokens = [];
  const maxCharWidth = 12 * scale;
  const maxCharHeight = 13 * scale;
  for (const line of String(boxOutput || '').split(/\r?\n/)) {
    const cols = line.trim().split(/\s+/);
    if (cols.length < 6) continue;
    const text = cols[0];
    if (!/^[A-Za-z0-9]$/.test(text)) continue;

    const left = Number(cols[1]);
    const bottom = Number(cols[2]);
    const right = Number(cols[3]);
    const top = Number(cols[4]);
    if (!Number.isFinite(left + bottom + right + top)) continue;

    const w = right - left;
    const h = top - bottom;
    if (w <= 0 || h <= 0 || w > maxCharWidth || h > maxCharHeight) continue;

    const normalized = normalizeBox({ x: left, y: height - top, w, h }, width, height, pad);
    if (!overlapsAny(normalized, excludeBoxes)) {
      tokens.push({ raw: text, key: canonicalKey(text), box: normalized });
    }
  }
  return tokens;
}

async function getPdfTextBoxes(page, viewport, canvasWidth, canvasHeight, scale, pad) {
  const textContent = await page.getTextContent();
  const tokens = [];
  for (const item of textContent.items) {
    tokens.push(...splitPdfTextItem(item, viewport, canvasWidth, canvasHeight, scale, pad));
  }
  return {
    allBoxes: tokens.map((token) => token.box),
    selectedBoxes: selectImportantBoxes(tokens, 'pdf'),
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

function findFigureBoxes(canvas, maskBoxes, scale) {
  const width = canvas.width;
  const height = canvas.height;
  const components = findGraphicComponents(canvas, scale);
  const filtered = components.filter((component) => {
    if (component.w < 18 * scale && component.h < 18 * scale) return false;
    if (component.w * component.h < 130 * scale * scale) return false;
    return true;
  });

  let groups = mergeNearbyBoxes(filtered, width, height, 82 * scale);
  groups = groups.map((group) => {
    let box = group;
    for (const maskBox of maskBoxes) {
      const near = boxDistance(box, maskBox) <= 24 * scale;
      const smallEnough = maskBox.w < 190 * scale || maskBox.h < 20 * scale;
      if (near && smallEnough) {
        box = unionBox(box, maskBox);
      }
    }
    return expandBox(box, 10 * scale, width, height);
  });

  groups = mergeNearbyBoxes(groups, width, height, 10 * scale);
  groups = groups.filter((box) => {
    if (box.w < 45 * scale || box.h < 35 * scale) return false;
    if (box.w < 8 * scale && box.h > 120 * scale) return false;
    if (box.h < 8 * scale && box.w > 120 * scale) return false;
    return true;
  });

  groups.sort((a, b) => (a.y - b.y) || (a.x - b.x));
  return groups;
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

async function recognizeBoxes(worker, pngBuffer, width, height, scale, excludeBoxes = []) {
  const boxes = [];
  const pad = Math.ceil(3 * scale);
  for (const psm of [PSM.AUTO, PSM.SPARSE_TEXT]) {
    await worker.setParameters({ tessedit_pageseg_mode: psm });
    const result = await worker.recognize(pngBuffer, {}, { tsv: true, box: true });
    const tokens = parseTsvTokens(result.data.tsv, width, height, pad, excludeBoxes);
    boxes.push(...selectImportantBoxes(tokens, 'ocr'));
  }
  return mergeNearbyBoxes(boxes, width, height, Math.ceil(1.5 * scale));
}

async function main() {
  const args = parseArgs(process.argv);
  const chapter = CHAPTERS[args.chapter];
  const input = path.resolve(args.input);
  if (!fs.existsSync(input)) throw new Error(`Source PDF not found: ${input}`);

  ensureDir(args.outDir);
  const previewDir = path.join(args.outDir, 'previews');
  if (args.previews) ensureDir(previewDir);

  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const data = new Uint8Array(fs.readFileSync(input));
  const source = await pdfjs.getDocument({ data, disableWorker: true }).promise;
  const chapterPdf = await PDFDocument.create();
  const figuresPdf = await PDFDocument.create();

  const worker = await createWorker('eng', 1, {
    langPath: eng.langPath,
    cachePath: path.resolve('.tesseract-cache'),
    gzip: true,
  });

  let figureCount = 0;
  console.log(`Input: ${input}`);
  console.log(`Chapter: ${chapter.title} (PDF pages ${chapter.startPage}-${chapter.endPage})`);

  try {
    for (let pdfPage = chapter.startPage; pdfPage <= chapter.endPage; pdfPage += 1) {
      const page = await source.getPage(pdfPage);
      const viewport = page.getViewport({ scale: args.scale });
      const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport }).promise;

      const rendered = canvas.toBuffer('image/png');
      const ocrBoxes = await recognizeBoxes(
        worker,
        rendered,
        canvas.width,
        canvas.height,
        args.scale,
        [],
      );
      const maskBoxes = mergeNearbyBoxes(ocrBoxes, canvas.width, canvas.height, Math.ceil(2 * args.scale));
      applyMasks(ctx, maskBoxes);

      const pageWidth = viewport.width / args.scale;
      const pageHeight = viewport.height / args.scale;
      await addCanvasPage(chapterPdf, canvas, pageWidth, pageHeight);

      const figureBoxes = findFigureBoxes(canvas, maskBoxes, args.scale);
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

      console.log(`Page ${pdfPage}: masked ${maskBoxes.length} key regions, extracted ${figureBoxes.length} figure regions`);
    }
  } finally {
    await worker.terminate();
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
