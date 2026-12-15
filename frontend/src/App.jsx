import { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Toaster } from '@/components/ui/toaster'
import './App.css'

// Components
import Header from './components/Header'
import Hero from './components/Hero'
import DataSubmission from './components/DataSubmission'
import Dashboard from './components/Dashboard'
import AIModels from './components/AIModels'
import Analytics from './components/Analytics'
import DocumentUploadStation from './components/DocumentUploadStation'
import TriggerDashboard from './components/TriggerDashboard'
import DnaGenerator from './components/DnaGenerator'
import AIChat from './components/AIChat'
import Footer from './components/Footer'
import EvidenceWorkbench from './components/EvidenceWorkbench'
import ModelManifest from './components/ModelManifest'
import ModelPassport from './components/ModelPassport'

function App() {
  const [darkMode, setDarkMode] = useState(false)

  useEffect(() => {
    // Check for saved theme preference or default to light mode
    const savedTheme = localStorage.getItem('theme')
    if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      setDarkMode(true)
      document.documentElement.classList.add('dark')
    }
  }, [])

  const toggleDarkMode = () => {
    setDarkMode(!darkMode)
    if (!darkMode) {
      document.documentElement.classList.add('dark')
      localStorage.setItem('theme', 'dark')
    } else {
      document.documentElement.classList.remove('dark')
      localStorage.setItem('theme', 'light')
    }
  }

  return (
    <Router>
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted">
        <Header darkMode={darkMode} toggleDarkMode={toggleDarkMode} />

        <main className="relative">
          <Routes>
            <Route path="/" element={
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.8 }}
              >
                <Hero />
                <div className="py-16">
                  <DocumentUploadStation />
                </div>
              </motion.div>
            } />

            <Route path="/dashboard" element={
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
              >
                <Dashboard />
              </motion.div>
            } />

            <Route path="/triggers" element={
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
              >
                <TriggerDashboard />
              </motion.div>
            } />

            <Route path="/dna" element={
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
              >
                <DnaGenerator />
              </motion.div>
            } />


            <Route path="/models" element={
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
              >
                <AIModels />
              </motion.div>
            } />

            <Route path="/evidence" element={<EvidenceWorkbench />} />
            <Route path="/model-manifest" element={<ModelManifest />} />
            <Route path="/model-passport" element={<ModelPassport />} />

            <Route path="/chat" element={
              <AIChat />
            } />

            <Route path="/analytics" element={
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
              >
                <Analytics />
              </motion.div>
            } />
          </Routes>
        </main>

        <Footer />
        <Toaster />
      </div>
    </Router>
  )
}

export default App
