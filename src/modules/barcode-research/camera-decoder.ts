/** ブラウザー内蔵の読み取りを優先し、必要に応じてZXingで読み取る。 */
import type { BarcodeFormat as ZxingBarcodeFormat } from '@zxing/library';
import { normalizeScannedBarcode, retailBarcodeFormats } from './barcode';
import type { RetailBarcodeFormat } from './barcode';

type FrameReader = (video: HTMLVideoElement) => string | null | Promise<string | null>;
interface NativeDetector {
  detect: (video: HTMLVideoElement) => Promise<{ rawValue: string; format: string }[]>;
}
interface NativeDetectorClass {
  new (options: { formats: RetailBarcodeFormat[] }): NativeDetector;
  getSupportedFormats(): Promise<string[]>;
}

async function nativeReader(): Promise<{ read: FrameReader; allFormats: boolean } | undefined> {
  const Detector = (globalThis as typeof globalThis & { BarcodeDetector?: NativeDetectorClass }).BarcodeDetector;
  if (!Detector) return;
  try {
    const supported = await Detector.getSupportedFormats();
    const formats = retailBarcodeFormats.filter((format) => supported.includes(format));
    if (!formats.length) return;
    const detector = new Detector({ formats });
    const read: FrameReader = async (video) => {
      for (const { rawValue, format } of await detector.detect(video)) {
        const retailFormat = retailBarcodeFormats.find((value) => value === format);
        if (!retailFormat) continue;
        const code = normalizeScannedBarcode(rawValue, retailFormat);
        if (code) return code;
      }
      return null;
    };
    return { read, allFormats: formats.length === retailBarcodeFormats.length };
  } catch {
    return undefined;
  }
}

async function zxingReader(): Promise<FrameReader> {
  const [
    { BrowserCodeReader },
    { BarcodeFormat, DecodeHintType, NotFoundException, ChecksumException, FormatException },
    { RetailBarcodeReader },
  ] = await Promise.all([import('@zxing/browser'), import('@zxing/library'), import('./retail-reader')]);
  const formats = new Map<ZxingBarcodeFormat, RetailBarcodeFormat>([
    [BarcodeFormat.EAN_13, 'ean_13'], [BarcodeFormat.EAN_8, 'ean_8'],
    [BarcodeFormat.UPC_A, 'upc_a'], [BarcodeFormat.UPC_E, 'upc_e'],
  ] as const);
  // UPC-E は ZXing 0.21 の標準リーダーの代わりに RetailBarcodeReader で読む。
  const hints = new Map([[DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A]]]);
  const reader = new BrowserCodeReader(new RetailBarcodeReader(hints), hints);
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('カメラ映像を読み取れません。');

  return (video) => {
    const ratio = Math.min(1, 960 / Math.max(video.videoWidth, video.videoHeight));
    const width = Math.max(1, Math.round(video.videoWidth * ratio));
    const height = Math.max(1, Math.round(video.videoHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    context.drawImage(video, 0, 0, width, height);
    try {
      const result = reader.decodeFromCanvas(canvas);
      const format = formats.get(result.getBarcodeFormat());
      return format ? normalizeScannedBarcode(result.getText(), format) : null;
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ChecksumException || error instanceof FormatException) return null;
      throw error;
    }
  };
}

export async function createCameraDecoder(): Promise<FrameReader> {
  const native = await nativeReader();
  if (!native) return zxingReader();
  let readNative: FrameReader | undefined = native.read;
  let fallback: FrameReader | undefined;
  return async (video) => {
    if (readNative) {
      try {
        const code = await readNative(video);
        if (code || native.allFormats) return code;
      } catch {
        readNative = undefined;
      }
    }
    fallback ??= await zxingReader();
    return fallback(video);
  };
}
