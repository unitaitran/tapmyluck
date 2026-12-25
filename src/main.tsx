import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/phudu/800.css'
import '@fontsource/phudu/900.css'
import '@fontsource/archivo/400.css'
import '@fontsource/archivo/600.css'
import '@fontsource/charm/700.css'
import '@fontsource/lexend/600.css'
import './styles.css'
import './motion/motion.css'
import { startTapLoc } from './motion/tapLoc'
import { App } from './App'

startTapLoc()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
