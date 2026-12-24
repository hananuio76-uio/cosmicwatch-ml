import type { RefObject } from "react";

export interface SimState {
  t: number;
  paused: boolean;
}

export type SimRef = RefObject<SimState>;
