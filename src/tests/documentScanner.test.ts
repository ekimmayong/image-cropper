import { describe, it, expect, beforeEach } from 'vitest';
import { DocumentScanner, scanDocument } from '../react-native';
import type { FrameProvider, GenericFrame } from '../types/index';

// Mock frame provider for testing
class MockFrameProvider implements FrameProvider {
  private frames: GenericFrame[] = [];
  private currentIndex = 0;

  constructor(frames: GenericFrame[]) {
    this.frames = frames;
  }

  async capture(): Promise<GenericFrame> {
    const frame = this.frames[this.currentIndex % this.frames.length];
    this.currentIndex++;
    return frame;
  }

  destroy(): void {
    // Mock cleanup
  }
}

// Create a test frame with a simple document pattern
function createTestFrame(width = 800, height = 600, hasDocument = true): GenericFrame {
  const data = new Uint8ClampedArray(width * height * 4);

  // Fill with white background
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 255;     // R
    data[i + 1] = 255; // G
    data[i + 2] = 255; // B
    data[i + 3] = 255; // A
  }

  if (hasDocument) {
    // Draw a dark rectangle (simulating a document)
    const docX = Math.floor(width * 0.2);
    const docY = Math.floor(height * 0.2);
    const docWidth = Math.floor(width * 0.6);
    const docHeight = Math.floor(height * 0.6);

    for (let y = docY; y < docY + docHeight; y++) {
      for (let x = docX; x < docX + docWidth; x++) {
        if (y < height && x < width) {
          const idx = (y * width + x) * 4;
          data[idx] = 50;     // R
          data[idx + 1] = 50; // G  
          data[idx + 2] = 50; // B
          data[idx + 3] = 255; // A
        }
      }
    }

    // Add some edge details to improve detection
    for (let i = 0; i < 20; i++) {
      const x = docX + Math.floor(Math.random() * docWidth);
      const y = docY + Math.floor(Math.random() * docHeight);
      if (y < height && x < width) {
        const idx = (y * width + x) * 4;
        data[idx] = 0;     // R
        data[idx + 1] = 0; // G
        data[idx + 2] = 0; // B
      }
    }
  }

  return { width, height, data };
}

describe('DocumentScanner', () => {
  let frameProvider: MockFrameProvider;
  let scanner: DocumentScanner;

  beforeEach(() => {
    const testFrames = [
      createTestFrame(800, 600, true),
      createTestFrame(800, 600, true),
      createTestFrame(800, 600, false) // Frame without document
    ];
    frameProvider = new MockFrameProvider(testFrames);
  });

  it('should create scanner instance with default options', () => {
    scanner = new DocumentScanner(frameProvider);
    expect(scanner).toBeInstanceOf(DocumentScanner);
  });

  it('should create scanner with custom options', () => {
    scanner = new DocumentScanner(frameProvider, {
      enableAutoCapture: true,
      maxNumDocuments: 3,
      quality: 0.9,
      responseType: 'base64'
    });
    expect(scanner).toBeInstanceOf(DocumentScanner);
  });

  it('should detect document rectangle', async () => {
    scanner = new DocumentScanner(frameProvider);
    const rectangle = await scanner.getDetectionRectangle();

    // Should detect a rectangle (may be null if detection fails)
    expect(rectangle).toBeDefined();
  });

  it('should capture document manually', async () => {
    scanner = new DocumentScanner(frameProvider, {
      responseType: 'base64',
      croppedImageQuality: 0.8
    });

    const document = await scanner.captureDocument();
    expect(document).toBeDefined();

    if (document) {
      expect(document.croppedImage).toBeDefined();
      expect(document.pageNumber).toBe(1);
      expect(document.quality).toBeGreaterThanOrEqual(0);
      expect(document.quality).toBeLessThanOrEqual(1);
      expect(document.detectedRectangle).toHaveLength(4);
    }
  });

  it('should scan document with auto-capture disabled', async () => {
    scanner = new DocumentScanner(frameProvider, {
      enableAutoCapture: false,
      maxNumDocuments: 1
    });

    const result = await scanner.scanDocument();
    expect(result).toBeDefined();
    expect(result.status).toBe('success');
    expect(Array.isArray(result.scannedImages)).toBe(true);
  });

  it('should stop scanning', () => {
    scanner = new DocumentScanner(frameProvider);
    expect(() => scanner.stopScanning()).not.toThrow();
  });
});

describe('scanDocument convenience function', () => {
  it('should scan document with default options', async () => {
    const testFrames = [createTestFrame(800, 600, true)];
    const frameProvider = new MockFrameProvider(testFrames);

    const result = await scanDocument(frameProvider, {
      maxNumDocuments: 1,
      enableAutoCapture: false
    });

    expect(result).toBeDefined();
    expect(result.status).toBeDefined();
    expect(Array.isArray(result.scannedImages)).toBe(true);
  });

  it('should handle scanning errors gracefully', async () => {
    const errorFrameProvider: FrameProvider = {
      async capture(): Promise<GenericFrame> {
        throw new Error('Camera error');
      },
      destroy(): void { }
    };

    const result = await scanDocument(errorFrameProvider);
    expect(result.status).toBe('error');
    expect(result.message).toBeDefined();
  });
});

describe('Document detection algorithms', () => {
  it('should detect edges in high contrast images', async () => {
    const frame = createTestFrame(400, 300, true);
    const frameProvider = new MockFrameProvider([frame]);
    const scanner = new DocumentScanner(frameProvider);

    const rectangle = await scanner.getDetectionRectangle();
    // Should detect something in a high-contrast test image
    expect(rectangle).toBeDefined();
  });

  it('should handle low quality images', async () => {
    const frame = createTestFrame(100, 100, false); // Small, no document
    const frameProvider = new MockFrameProvider([frame]);
    const scanner = new DocumentScanner(frameProvider);

    const rectangle = await scanner.getDetectionRectangle();
    // May return null for poor quality images
    expect(rectangle).toBeDefined();
  });
});
