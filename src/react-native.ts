import { createNativeImageCropper, type NativeImageCropperOptions, type NativeImageCropper } from './adapters/nativeCropper';
import type {
  FrameProvider,
  GenericFrame,
  CropRect,
  DocumentScannerOptions,
  DocumentCorner,
  ScannedDocument,
  DocumentScannerResult
} from './types/index';

export async function createImageCropper(options: NativeImageCropperOptions): Promise<NativeImageCropper> {
  if (!options || !options.frameProvider) {
    throw new Error('[image-cropper] createImageCropper (RN) requires a frameProvider');
  }
  return createNativeImageCropper(options);
}

export class DocumentScanner {
  private frameProvider: FrameProvider;
  private options: DocumentScannerOptions;
  private isScanning = false;
  private detectionCount = 0;
  private lastDetectedQuad: DocumentCorner[] | null = null;
  private scannedPages: ScannedDocument[] = [];

  constructor(frameProvider: FrameProvider, options: Partial<DocumentScannerOptions> = {}) {
    this.frameProvider = frameProvider;
    this.options = {
      frameProvider,
      enableTorch: false,
      quality: 0.8,
      letUserAdjustCrop: true,
      maxNumDocuments: 1,
      croppedImageQuality: 0.8,
      responseType: 'base64',
      detectionCountBeforeCapture: 15,
      enableAutoCapture: false,
      noGrayScale: false,
      ...options,
    };
  }

  /**
   * Start scanning for documents - mimics the main plugin method
   */
  async scanDocument(): Promise<DocumentScannerResult> {
    try {
      if (this.isScanning) {
        return { scannedImages: [], status: 'error', message: 'Already scanning' };
      }

      this.isScanning = true;
      this.scannedPages = [];
      this.detectionCount = 0;

      // Start the scanning process
      const result = await this.performScan();
      return result;

    } catch (error) {
      return {
        scannedImages: [],
        status: 'error',
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    } finally {
      this.isScanning = false;
    }
  }

  /**
   * Get real-time detection rectangle - for live preview
   */
  async getDetectionRectangle(): Promise<DocumentCorner[] | null> {
    if (!this.isScanning) return null;

    try {
      const frame = await this.frameProvider.capture();
      const detection = this.detectDocumentQuad(frame);
      return detection?.quad || null;
    } catch {
      return null;
    }
  }

  /**
   * Manually capture current frame
   */
  async captureDocument(userAdjustedCorners?: DocumentCorner[]): Promise<ScannedDocument | null> {
    try {
      const frame = await this.frameProvider.capture();
      let quad = userAdjustedCorners;

      if (!quad) {
        const detection = this.detectDocumentQuad(frame);
        quad = detection?.quad;
      }

      if (!quad) {
        // Fallback to full frame
        quad = [
          { x: 0, y: 0 },
          { x: frame.width, y: 0 },
          { x: frame.width, y: frame.height },
          { x: 0, y: frame.height }
        ];
      }

      return this.processScannedDocument(frame, quad);
    } catch (error) {
      console.error('Failed to capture document:', error);
      return null;
    }
  }

  /**
   * Stop scanning
   */
  stopScanning(): void {
    this.isScanning = false;
    this.frameProvider.destroy();
  }

  // Private methods  
  private async performScan(): Promise<DocumentScannerResult> {
    const maxPages = this.options.maxNumDocuments || 1;

    while (this.scannedPages.length < maxPages && this.isScanning) {
      try {
        const frame = await this.frameProvider.capture();
        const detection = this.detectDocumentQuad(frame);

        if (detection && detection.score > 0.7) {
          this.detectionCount++;
          this.lastDetectedQuad = detection.quad;

          // Auto-capture logic
          if (this.options.enableAutoCapture &&
            this.detectionCount >= (this.options.detectionCountBeforeCapture || 15)) {

            const document = await this.processScannedDocument(frame, detection.quad);
            if (document) {
              this.scannedPages.push(document);
              this.detectionCount = 0;

              if (this.scannedPages.length >= maxPages) {
                break;
              }
            }
          }
        } else {
          this.detectionCount = Math.max(0, this.detectionCount - 1);
        }

        // Simulate camera frame rate
        await new Promise(resolve => setTimeout(resolve, 33)); // ~30fps

      } catch (error) {
        console.error('Error during scanning:', error);
        break;
      }
    }

    return {
      scannedImages: this.scannedPages,
      status: this.scannedPages.length > 0 ? 'success' : 'cancelled'
    };
  }

  private async processScannedDocument(frame: GenericFrame, quad: DocumentCorner[]): Promise<ScannedDocument> {
    // Apply perspective correction and crop
    const croppedFrame = this.perspectiveTransform(frame, quad);

    // Apply image enhancements
    const enhancedFrame = this.enhanceDocument(croppedFrame);

    // Convert to output format
    const croppedImage = await this.frameToOutput(enhancedFrame);
    const initialImage = this.options.responseType === 'both' ?
      await this.frameToOutput(frame) : undefined;

    const document: ScannedDocument = {
      croppedImage,
      initialImage,
      detectedRectangle: quad,
      pageNumber: this.scannedPages.length + 1,
      quality: this.calculateQualityScore(quad, frame),
      originalImagePath: undefined // Would be set in real file-based implementation
    };

    return document;
  }

  private detectDocumentQuad(frame: GenericFrame, options = {}): {
    quad: DocumentCorner[];
    rect: CropRect;
    score: number
  } | null {
    // Use the enhanced quad detection from your original implementation
    const params = {
      maxDownscaleDim: 800,
      edgeThresholdFactor: 2.5,
      ...options
    };

    return this.detectQuadAdvanced(frame, params);
  }

  private detectQuadAdvanced(frame: GenericFrame, params: { maxDownscaleDim: number; edgeThresholdFactor: number }): {
    quad: DocumentCorner[];
    rect: CropRect;
    score: number
  } | null {
    const { width, height, data } = frame;
    const { maxDownscaleDim, edgeThresholdFactor } = params;
    const scale = Math.min(1, maxDownscaleDim / Math.max(width, height));
    const dw = Math.max(8, Math.round(width * scale));
    const dh = Math.max(8, Math.round(height * scale));

    // Grayscale downscale sampling (nearest)
    const gray = new Float32Array(dw * dh);
    for (let y = 0; y < dh; y++) {
      const sy = Math.min(height - 1, Math.round(y / scale));
      for (let x = 0; x < dw; x++) {
        const sx = Math.min(width - 1, Math.round(x / scale));
        const idx = (sy * width + sx) * 4;
        const r = data[idx], g = data[idx + 1], b = data[idx + 2];
        gray[y * dw + x] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      }
    }

    // Quick box blur 3x3 (in-place using temp)
    const blur = new Float32Array(dw * dh);
    for (let y = 1; y < dh - 1; y++) {
      for (let x = 1; x < dw - 1; x++) {
        let sum = 0;
        for (let yy = -1; yy <= 1; yy++) {
          for (let xx = -1; xx <= 1; xx++) {
            sum += gray[(y + yy) * dw + (x + xx)];
          }
        }
        blur[y * dw + x] = sum / 9;
      }
    }

    // Sobel gradient magnitude
    const gx = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
    const gy = [-1, -2, -1, 0, 0, 0, 1, 2, 1];
    const mag = new Float32Array(dw * dh);
    for (let y = 1; y < dh - 1; y++) {
      for (let x = 1; x < dw - 1; x++) {
        let sx = 0, sy = 0, k = 0;
        for (let yy = -1; yy <= 1; yy++) {
          for (let xx = -1; xx <= 1; xx++) {
            const val = blur[(y + yy) * dw + (x + xx)];
            sx += gx[k] * val;
            sy += gy[k] * val;
            k++;
          }
        }
        mag[y * dw + x] = Math.hypot(sx, sy);
      }
    }

    // Threshold selection
    let sum = 0;
    for (let i = 0; i < mag.length; i++) sum += mag[i];
    const mean = sum / mag.length;
    const thresh = mean * edgeThresholdFactor;
    const pts: { x: number; y: number }[] = [];
    for (let y = 1; y < dh - 1; y += 2) {
      for (let x = 1; x < dw - 1; x += 2) {
        if (mag[y * dw + x] > thresh) pts.push({ x, y });
      }
    }
    if (pts.length < 30) return null; // not enough signal

    // Convex hull (Graham scan)
    pts.sort((a, b) => a.y === b.y ? a.x - b.x : a.y - b.y);
    function cross(o: any, a: any, b: any) {
      return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    }

    const lower: any[] = [];
    for (const p of pts) {
      while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
        lower.pop();
      }
      lower.push(p);
    }

    const upper: any[] = [];
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i];
      while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
        upper.pop();
      }
      upper.push(p);
    }
    upper.pop();
    lower.pop();
    const hull = lower.concat(upper);
    if (hull.length < 4) return null;

    // Derive crude quad extremes
    let tl = hull[0], tr = hull[0], br = hull[0], bl = hull[0];
    for (const p of hull) {
      if (p.x + p.y < tl.x + tl.y) tl = p;
      if (p.x - p.y > tr.x - tr.y) tr = p;
      if (p.x + p.y > br.x + br.y) br = p;
      if (p.x - p.y < bl.x - bl.y) bl = p;
    }
    const quadSmall = [tl, tr, br, bl];
    const quad = quadSmall.map(p => ({ x: p.x / scale, y: p.y / scale }));

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const q of quad) {
      if (q.x < minX) minX = q.x;
      if (q.y < minY) minY = q.y;
      if (q.x > maxX) maxX = q.x;
      if (q.y > maxY) maxY = q.y;
    }
    const rect: CropRect = {
      x: Math.max(0, Math.round(minX)),
      y: Math.max(0, Math.round(minY)),
      width: Math.round(maxX - minX),
      height: Math.round(maxY - minY)
    };
    if (rect.width <= 0 || rect.height <= 0) return null;

    const coverage = (rect.width * rect.height) / (width * height);
    const score = Math.min(0.95, 0.4 + Math.min(0.4, coverage * 0.6) + 0.15);
    return { rect, quad, score };
  }

  private perspectiveTransform(frame: GenericFrame, quad: DocumentCorner[]): GenericFrame {
    // Calculate target dimensions for the perspective-corrected image
    // In a full implementation, this would apply proper perspective transformation
    // For now, use a simple crop to bounding box
    const minX = Math.min(...quad.map(p => p.x));
    const minY = Math.min(...quad.map(p => p.y));
    const maxX = Math.max(...quad.map(p => p.x));
    const maxY = Math.max(...quad.map(p => p.y));

    const rect: CropRect = {
      x: Math.max(0, Math.round(minX)),
      y: Math.max(0, Math.round(minY)),
      width: Math.round(maxX - minX),
      height: Math.round(maxY - minY)
    };

    return this.cropFrame(frame, rect);
  }

  private distance(p1: DocumentCorner, p2: DocumentCorner): number {
    return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
  }

  private cropFrame(frame: GenericFrame, rect: CropRect): GenericFrame {
    const croppedData = new Uint8ClampedArray(rect.width * rect.height * 4);
    let o = 0;

    for (let y = 0; y < rect.height; y++) {
      const srcY = rect.y + y;
      if (srcY >= 0 && srcY < frame.height) {
        const rowStart = (srcY * frame.width + Math.max(0, rect.x)) * 4;
        const rowEnd = Math.min(rowStart + rect.width * 4, (srcY * frame.width + frame.width) * 4);
        const copyWidth = Math.max(0, (rowEnd - rowStart) / 4);

        if (copyWidth > 0) {
          croppedData.set(frame.data.subarray(rowStart, rowEnd), o);
        }
      }
      o += rect.width * 4;
    }

    return {
      width: rect.width,
      height: rect.height,
      data: croppedData
    };
  }

  private enhanceDocument(frame: GenericFrame): GenericFrame {
    if (this.options.noGrayScale) {
      return this.applyBrightnessContrast(frame);
    }

    // Convert to grayscale and enhance
    const grayFrame = this.convertToGrayscale(frame);
    return this.applyBrightnessContrast(grayFrame);
  }

  private convertToGrayscale(frame: GenericFrame): GenericFrame {
    const { data, width, height } = frame;
    const grayData = new Uint8ClampedArray(width * height * 4);

    for (let i = 0; i < data.length; i += 4) {
      const gray = Math.round(0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]);
      grayData[i] = gray;     // R
      grayData[i + 1] = gray; // G
      grayData[i + 2] = gray; // B
      grayData[i + 3] = data[i + 3]; // A
    }

    return { width, height, data: grayData };
  }

  private applyBrightnessContrast(frame: GenericFrame, brightness = 10, contrast = 1.2): GenericFrame {
    const { data, width, height } = frame;
    const enhancedData = new Uint8ClampedArray(data.length);
    const factor = (259 * (contrast * 100 + 255)) / (255 * (259 - contrast * 100));

    for (let i = 0; i < data.length; i += 4) {
      // Apply brightness and contrast
      enhancedData[i] = Math.min(255, Math.max(0, factor * (data[i] - 128) + 128 + brightness));
      enhancedData[i + 1] = Math.min(255, Math.max(0, factor * (data[i + 1] - 128) + 128 + brightness));
      enhancedData[i + 2] = Math.min(255, Math.max(0, factor * (data[i + 2] - 128) + 128 + brightness));
      enhancedData[i + 3] = data[i + 3]; // Alpha unchanged
    }

    return { width, height, data: enhancedData };
  }

  private async frameToOutput(frame: GenericFrame): Promise<string> {
    // In a real implementation, this would save to file or convert to base64
    // For now, return a placeholder base64 string
    const canvas = this.createCanvas(frame);
    return canvas.toDataURL('image/jpeg', this.options.croppedImageQuality);
  }

  private createCanvas(frame: GenericFrame): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = frame.width;
    canvas.height = frame.height;
    const ctx = canvas.getContext('2d')!;

    const imageData = new ImageData(frame.data, frame.width, frame.height);
    ctx.putImageData(imageData, 0, 0);

    return canvas;
  }

  private calculateQualityScore(quad: DocumentCorner[], frame: GenericFrame): number {
    const area = this.calculateQuadArea(quad);
    const frameArea = frame.width * frame.height;
    const coverage = area / frameArea;

    // Quality based on coverage and quad regularity
    const regularity = this.calculateQuadRegularity(quad);
    return Math.min(1.0, coverage * 0.6 + regularity * 0.4);
  }

  private calculateQuadArea(quad: DocumentCorner[]): number {
    // Shoelace formula for polygon area
    let area = 0;
    for (let i = 0; i < quad.length; i++) {
      const j = (i + 1) % quad.length;
      area += quad[i].x * quad[j].y;
      area -= quad[j].x * quad[i].y;
    }
    return Math.abs(area) / 2;
  }

  private calculateQuadRegularity(quad: DocumentCorner[]): number {
    // Measure how close to a rectangle the quad is
    const sides = [
      this.distance(quad[0], quad[1]),
      this.distance(quad[1], quad[2]),
      this.distance(quad[2], quad[3]),
      this.distance(quad[3], quad[0])
    ];

    const avgSide = sides.reduce((a, b) => a + b) / sides.length;
    const variance = sides.reduce((acc, side) => acc + Math.pow(side - avgSide, 2), 0) / sides.length;

    return Math.max(0, 1 - variance / (avgSide * avgSide));
  }
}

// ============================================================================
// CONVENIENCE FUNCTIONS
// ============================================================================

/**
 * Quick document scan function - simplified API
 */
export async function scanDocument(
  frameProvider: FrameProvider,
  options: Partial<DocumentScannerOptions> = {}
): Promise<DocumentScannerResult> {
  const scanner = new DocumentScanner(frameProvider, options);
  return scanner.scanDocument();
}

/**
 * Create frame provider from camera (placeholder - implement based on your camera solution)
 */
export function createCameraFrameProvider(): FrameProvider {
  // This would integrate with expo-camera or react-native-camera
  return {
    async capture(): Promise<GenericFrame> {
      // Placeholder implementation
      throw new Error('Camera frame provider not implemented - integrate with your camera solution');
    },
    destroy(): void {
      // Cleanup camera resources
    }
  };
}

// Re-export types for external usage
export type {
  DocumentScannerOptions,
  DocumentCorner,
  ScannedDocument,
  DocumentScannerResult,
  DocumentScannerCameraOptions
} from './types/index';
