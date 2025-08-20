import type { GenericFrame } from './generic-frame';

export interface FrameProvider {
  capture(): Promise<GenericFrame> | GenericFrame;
  destroy(): void;
}
