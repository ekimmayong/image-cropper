import type { CropRect } from './crop-rect';

export interface CandidateRect {
  rect: CropRect;
  score: number;
  source: string;
}
