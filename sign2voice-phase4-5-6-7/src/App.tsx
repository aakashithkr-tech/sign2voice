import { Routes, Route } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import { Home } from './pages/Home'
import { Translate } from './pages/Translate'
import { History } from './pages/History'
import { Verify } from './pages/Verify'
import { NotFound } from './pages/NotFound'
import { VisionLab } from './dev/VisionLab'

function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/translate" element={<Translate />} />
        <Route path="/history" element={<History />} />
        <Route path="/verify" element={<Verify />} />
        {/* Internal tool for building/testing the Phase 5 CV pipeline. Not linked from the nav. */}
        <Route path="/dev/vision" element={<VisionLab />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default App
