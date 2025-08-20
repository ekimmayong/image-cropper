import type { DocumentCorner } from './document-corner';

export interface ScannedDocument {
  croppedImage: string;              // base64 or file path
  initialImage?: string;             // original uncropped image
  detectedRectangle: DocumentCorner[]; // [topLeft, topRight, bottomRight, bottomLeft]
  pageNumber: number;
  quality: number;
  originalImagePath?: string;
}
