import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import * as fabric from 'fabric'
import { AuthProvider } from './contexts/AuthContext'
import App from './App'
import './index.css'
import { CANVAS_CUSTOM_PROPS } from './utils/canvasOss'

for (const prop of CANVAS_CUSTOM_PROPS) {
  if (!fabric.FabricObject.customProperties.includes(prop)) {
    fabric.FabricObject.customProperties.push(prop)
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
