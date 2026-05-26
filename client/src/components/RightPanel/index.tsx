import { memo } from 'react'
import * as fabric from 'fabric'
import type { CanvasSettings } from '../../pages/Editor'
import CanvasProps from './CanvasProps'
import TextProps from './TextProps'
import ShapeProps from './ShapeProps'
import ImageProps from './ImageProps'

interface Props {
  canvas: fabric.Canvas | null
  selectedObject: fabric.FabricObject | null
  settings: CanvasSettings
  setSettings: React.Dispatch<React.SetStateAction<CanvasSettings>>
  autoSave: () => void
}

const rootStyle: React.CSSProperties = {
  width: '256px',
  background: '#FAFBFF',
  borderLeft: '2px solid #E2E8F0',
  overflowY: 'auto',
  flexShrink: 0,
}

const innerStyle: React.CSSProperties = {
  padding: '14px',
}

const multiSelectStyle: React.CSSProperties = {
  padding: '20px',
  textAlign: 'center',
  color: '#64748B',
  fontSize: '0.85rem',
}

const multiSelectIconStyle: React.CSSProperties = {
  fontSize: '1.5rem',
  marginBottom: '8px',
}

const multiSelectTitleStyle: React.CSSProperties = {
  fontWeight: '600',
}

const multiSelectHintStyle: React.CSSProperties = {
  fontSize: '0.75rem',
  marginTop: '4px',
}

function RightPanel({ canvas, selectedObject, settings, setSettings, autoSave }: Props) {
  const getObjectType = (): 'text' | 'image' | 'shape' | 'multi' | null => {
    if (!selectedObject) return null
    if (selectedObject.type === 'activeSelection') return 'multi'
    if (selectedObject instanceof fabric.IText || selectedObject instanceof fabric.Textbox) return 'text'
    if (selectedObject instanceof fabric.FabricImage) return 'image'
    return 'shape'
  }

  const type = getObjectType()

  return (
    <div style={rootStyle}>
      <div style={innerStyle}>
        {!selectedObject && (
          <CanvasProps
            canvas={canvas}
            settings={settings}
            setSettings={setSettings}
            autoSave={autoSave}
          />
        )}
        {type === 'multi' && (
          <div style={multiSelectStyle}>
            <div style={multiSelectIconStyle}>🔲</div>
            <div style={multiSelectTitleStyle}>已选中多个元素</div>
            <div style={multiSelectHintStyle}>取消选择以编辑画布属性</div>
          </div>
        )}
        {type === 'text' && canvas && (
          <TextProps
            canvas={canvas}
            object={selectedObject as fabric.IText}
          />
        )}
        {type === 'shape' && canvas && (
          <ShapeProps
            canvas={canvas}
            object={selectedObject!}
          />
        )}
        {type === 'image' && canvas && (
          <ImageProps
            canvas={canvas}
            object={selectedObject as fabric.FabricImage}
          />
        )}
      </div>
    </div>
  )
}

export default memo(RightPanel)
