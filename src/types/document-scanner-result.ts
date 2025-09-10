import type { ScannedDocument } from './scanned-document';

export interface DocumentScannerResult {
  scannedImages: ScannedDocument[];
  status: 'success' | 'cancelled' | 'error';
  message?: string;
}
