import type * as fabric from 'fabric'

/** Fire object:modified so Editor's unified history listener records one state. */
export function notifyObjectModified(canvas: fabric.Canvas, target: fabric.FabricObject) {
  canvas.fire('object:modified', { target })
}
