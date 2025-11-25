import React, { useState } from 'react'
import Search from './components/Search'
import Watchlist from './components/Watchlist'
import Clubs from './components/Clubs'
import Reviews from './components/Reviews'
import { useTheme } from './ThemeContext'

export default function App(){
  const [currentView, setCurrentView] = useState('search')
  const { isDark, toggleTheme } = useTheme()

  return (
    <div className="app-root">
      <header className="app-header">
        <h1>Media Finder (Frontend)</h1>
        <div style={{marginTop:10}}>
          <nav style={{display:'flex', alignItems:'center', gap:10}}>
            <button className="theme-toggle" onClick={toggleTheme}>
              {isDark ? '☀️ Light' : '🌙 Dark'} Mode
            </button>
            <button className={currentView === 'search' ? 'active' : ''} onClick={() => setCurrentView('search')}>Search</button>
            <button className={currentView === 'watchlist' ? 'active' : ''} onClick={() => setCurrentView('watchlist')}>Watchlist</button>
            <button className={currentView === 'clubs' ? 'active' : ''} onClick={() => setCurrentView('clubs')}>Clubs</button>
            <button className={currentView === 'reviews' ? 'active' : ''} onClick={() => setCurrentView('reviews')}>Reviews</button>
          </nav>
        </div>
      </header>
      <main className="app-main">
        {currentView === 'search' && <Search />}
        {currentView === 'watchlist' && <Watchlist />}
        {currentView === 'clubs' && <Clubs />}
        {currentView === 'reviews' && <Reviews />}
      </main>
    </div>
  )
}
