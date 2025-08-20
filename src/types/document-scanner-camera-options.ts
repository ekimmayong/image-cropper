export interface DocumentScannerCameraOptions {
  overlayColor?: string;           // Overlay color for detection UI
  overlayWidth?: number;           // Line width for overlay
  documentAnimation?: boolean;     // Animate detection overlay
  enableTorch?: boolean;
  captureButtonColor?: string;
  captureButtonText?: string;
  cancelButtonColor?: string;
  cancelButtonText?: string;
  brightness?: number;             // -50 to 50
  contrast?: number;               // 0.0 to 3.0
}
