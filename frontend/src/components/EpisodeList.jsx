import React, { useEffect, useState } from 'react'

// EpisodeList fetches episodes for an anime (Jikan) when externalId is like 'anime-<mal_id>'
// Props: externalId (string), onClose(), onProgressChanged() callback

function token() { 
  return localStorage.getItem('mf_token') 
}

function userId() { 
  try { 
    const t = token()
    if (!t) return null
    const p = JSON.parse(atob(t.split('.')[1]))
    return p.id 
  } catch (e) {
    console.error('Failed to extract user ID from token:', e)
    return null
  } 
}

export default function EpisodeList({ externalId, onClose, onProgressChanged }) {
  const [episodes, setEpisodes] = useState([])
  const [loading, setLoading] = useState(false)
  const [progressByEp, setProgressByEp] = useState({}) // episode_number -> progressEntry

  useEffect(()=>{
    if (!externalId) return;
    const parts = externalId.split('-');
    if (parts[0] !== 'anime') return;
    const mal = parts[1];
    loadEpisodes(mal);
    loadProgress();
  }, [externalId])

  async function loadEpisodes(mal){
    setLoading(true)
    try{
      const res = await fetch(`https://api.jikan.moe/v4/anime/${mal}/episodes`)
      const data = await res.json()
      // Jikan v4 episodes structure: data.data[] items with `mal_id`, `episode`, `title`, `aired`
      setEpisodes((data.data || []).map((e, idx) => ({ 
        number: e.mal_id || e.episode || (idx+1), 
        title: e.title || `Episode ${idx+1}`, 
        aired: e.aired 
      })))
    }catch(err){
      console.error('episodes load failed', err)
      setEpisodes([])
    }
    setLoading(false)
  }

  async function loadProgress(){
    try{
      const uid = userId()
      if(!uid) return
      const res = await fetch(`/api/progress?userId=${uid}&external_id=${encodeURIComponent(externalId)}`, { 
        headers: { Authorization: `Bearer ${token()}` } 
      })
      if (!res.ok) return
      const list = await res.json()
      const map = {}
      for (const p of list) map[p.episode_number] = p
      setProgressByEp(map)
    }catch(err){ 
      console.error('Failed to load progress:', err) 
    }
  }

  async function toggleEpisode(num){
    const uid = userId()
    if(!uid){ 
      alert('Sign in first')
      return 
    }
    const existing = progressByEp[num]
    if (existing){
      // unmark
      const ok = confirm(`Remove watched mark for episode ${num}?`)
      if (!ok) return
      try{
        const res = await fetch(`http://localhost:4000/api/progress/${existing.id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token()}` }
        })
        if (res.ok){ 
          await loadProgress()
          onProgressChanged?.()
        } else {
          alert('Failed to remove')
        }
      }catch(err){ 
        console.error('Failed to delete progress:', err)
        alert('Error') 
      }
    } else {
      // mark
      try{
        const res = await fetch('http://localhost:4000/api/progress', {
          method: 'POST',
          headers: {
            'content-type':'application/json',
            Authorization: `Bearer ${token()}`
          },
          body: JSON.stringify({ external_id: externalId, episode_number: num })
        })
        if (res.ok){ 
          await loadProgress()
          onProgressChanged?.()
        } else {
          alert('Failed to mark')
        }
      }catch(err){ 
        console.error('Failed to mark progress:', err)
        alert('Error') 
      }
    }
  }

  return (
    <div style={{position:'fixed',inset:0,display:'flex',alignItems:'center',justifyContent:'center',zIndex:9999}}>
      <button 
        style={{position:'absolute',inset:0,background:'rgba(0,0,0,0.5)',border:'none',cursor:'pointer',padding:0}} 
        onClick={onClose}
        aria-label="Close episode list"
      />
      <div style={{width:'90%',maxWidth:720,background:'#fff',borderRadius:12,padding:16,position:'relative',zIndex:10000,maxHeight:'80%',overflow:'auto'}}>
        <button style={{position:'absolute',right:12,top:8}} onClick={onClose}>Close</button>
        <h3 style={{marginTop:0}}>Episodes</h3>
        {loading && <div>Loading episodes…</div>}
        {!loading && !episodes.length && <div style={{color:'#666'}}>No episode data available for this show.</div>}
        <ul style={{listStyle:'none',padding:0,margin:0}}>
          {episodes.map((ep, idx) => {
            const num = ep.number || (idx+1)
            const watched = !!progressByEp[num]
            return (
              <li key={num} style={{display:'flex',alignItems:'center',gap:12,padding:'8px 6px',borderBottom:'1px solid #eee'}}>
                <input type="checkbox" checked={watched} onChange={()=>toggleEpisode(num)} />
                <div style={{flex:1}}>
                  <div style={{fontWeight:600}}>{`Episode ${num}`}{ep.title ? `: ${ep.title}` : ''}</div>
                  <div style={{fontSize:13,color:'#666'}}>{ep.aired ? ep.aired : ''}</div>
                </div>
                {watched && <div style={{fontSize:12,color:'#0b6623'}}>Watched</div>}
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
