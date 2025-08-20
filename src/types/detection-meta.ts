export interface DetectionMeta {
  detectorChain: string[];
  timings: Record<string, number>;
  scores: Record<string, number>;
}
