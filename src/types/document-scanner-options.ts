import type { FrameProvider } from './frame-provider';

export interface DocumentScannerOptions {
  frameProvider: FrameProvider;
  enableTorch?: boolean;                    // Flash/torch control
  quality?: number;                         // 0.1 to 1.0, default 0.8
  letUserAdjustCrop?: boolean;             // Allow manual corner adjustment
  maxNumDocuments?: number;                // Max pages to scan, default 1
  croppedImageQuality?: number;            // Final image quality 0.1-1.0
  responseType?: 'imageFilePath' | 'base64' | 'both'; // Output format
  detectionCountBeforeCapture?: number;    // Frames to detect before auto-capture
  enableAutoCapture?: boolean;             // Auto capture when document detected
  noGrayScale?: boolean;                   // Keep color, don't convert to grayscale
}
