import { useState, useCallback, useRef, useEffect } from 'react'
import type * as fabric from 'fabric'
import { serializeCanvas } from '../utils/canvasSnapshot'

const MAX_HISTORY = 50
const PUSH_DEBOUNCE_MS = 300

export function useHistory(canvas: fabric.Canvas | null) {
  const [canUndo, setCanUndo] = useState(false)
  const [canRedo, setCanRedo] = useState(false)
  const undoStack = useRef<string[]>([])
  const redoStack = useRef<string[]>([])
  const isRestoringRef = useRef(false)
  const isBusyRef = useRef(false)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const pushStateImmediate = useCallback(() => {
    if (!canvas || isRestoringRef.current) return
    const json = serializeCanvas(canvas)
    const top = undoStack.current[undoStack.current.length - 1]
    if (top === json) return
    undoStack.current.push(json)
    if (undoStack.current.length > MAX_HISTORY) undoStack.current.shift()
    redoStack.current = []
    setCanUndo(undoStack.current.length > 1)
    setCanRedo(false)
  }, [canvas])

  const pushState = useCallback(() => {
    if (!canvas || isRestoringRef.current) return
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
    debounceTimerRef.current = setTimeout(() => {
      debounceTimerRef.current = null
      pushStateImmediate()
    }, PUSH_DEBOUNCE_MS)
  }, [canvas, pushStateImmediate])

  const flushPushState = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }
    pushStateImmediate()
  }, [pushStateImmediate])

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
    }
  }, [])

  const undo = useCallback(async (transformJson?: (json: string) => Promise<string>) => {
    if (!canvas || undoStack.current.length <= 1 || isBusyRef.current) return
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }
    isBusyRef.current = true
    isRestoringRef.current = true
    try {
      const current = undoStack.current.pop()!
      redoStack.current.push(current)
      let prev = undoStack.current[undoStack.current.length - 1]
      if (transformJson) {
        prev = await transformJson(prev)
      }
      await canvas.loadFromJSON(prev)
      canvas.renderAll()
      setCanUndo(undoStack.current.length > 1)
      setCanRedo(true)
    } finally {
      isRestoringRef.current = false
      isBusyRef.current = false
    }
  }, [canvas])

  const redo = useCallback(async (transformJson?: (json: string) => Promise<string>) => {
    if (!canvas || redoStack.current.length === 0 || isBusyRef.current) return
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }
    isBusyRef.current = true
    isRestoringRef.current = true
    try {
      const next = redoStack.current.pop()!
      let json = next
      if (transformJson) {
        json = await transformJson(next)
      }
      undoStack.current.push(json)
      await canvas.loadFromJSON(json)
      canvas.renderAll()
      setCanUndo(true)
      setCanRedo(redoStack.current.length > 0)
    } finally {
      isRestoringRef.current = false
      isBusyRef.current = false
    }
  }, [canvas])

  const resetHistory = useCallback(() => {
    if (!canvas) return
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }
    undoStack.current = [serializeCanvas(canvas)]
    redoStack.current = []
    setCanUndo(false)
    setCanRedo(false)
  }, [canvas])

  return { pushState, flushPushState, undo, redo, resetHistory, isRestoringRef, canUndo, canRedo }
}
