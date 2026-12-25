declare module 'gifenc' {
  type Palette = number[][]
  type Frame = { palette?: Palette; transparent?: boolean; transparentIndex?: number; delay?: number; dispose?: number; repeat?: number }
  export function GIFEncoder(): { writeFrame(index: Uint8Array, w: number, h: number, o: Frame): void; finish(): void; bytes(): Uint8Array }
  export function quantize(rgba: Uint8ClampedArray, max: number, o?: { format?: 'rgb565' | 'rgb444' }): Palette
  export function nearestColorIndex(palette: Palette, pixel: number[]): number
}
