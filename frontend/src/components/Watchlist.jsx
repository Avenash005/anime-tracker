import React, { useEffect, useState } from 'react'
import EpisodeList from './EpisodeList'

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

export default function Watchlist(){
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [progressMap, setProgressMap] = useState({})
  const [openEpisodesFor, setOpenEpisodesFor] = useState(null)
  const [filter, setFilter] = useState('All')
  const [searchTerm, setSearchTerm] = useState('')


  async function load(){
    const uid = userId(); if(!uid) return;
    setLoading(true)
    try{
      const res = await fetch(`/api/watchlist/${uid}`, { headers: { Authorization: `Bearer ${token()}` } })
      if (res.ok){ const data = await res.json(); setItems(data) }
      else { console.error('watchlist load failed', await res.json()) }
    }catch(err){ 
      console.error('Failed to load watchlist:', err) 
    }
    setLoading(false)
  }

  // load progress counts for items
  async function loadProgress(){
    const uid = userId(); if(!uid) return;
    try{
      const res = await fetch(`http://localhost:4000/api/progress?userId=${uid}`, { headers: { Authorization: `Bearer ${token()}` } })
      if (!res.ok) {
        console.error('Progress fetch failed:', res.status, res.statusText);
        return;
      }
      const all = await res.json();
      console.log('Loaded progress:', all);
      // group by external_id
      const map = {};
      for (const p of all){ map[p.external_id] = (map[p.external_id] || []).concat(p) }
      console.log('Progress map:', map);
      setProgressMap(map);
    }catch(err){
      console.error('Failed to load progress:', err)
    }
  }

  useEffect(()=>{ load() },[])

  useEffect(()=>{ if (items.length > 0) loadProgress() },[items])

  async function changeStatus(id, status){
    try{
      const res = await fetch(`http://localhost:4000/api/watchlist/${id}`, { method:'PATCH', headers:{'content-type':'application/json', Authorization:`Bearer ${token()}`}, body: JSON.stringify({ status }) })
      if (res.ok) {
        load()
      } else {
        console.error('Failed to change status:', await res.json())
      }
    }catch(err){ 
      console.error('Failed to change status:', err) 
    }
  }

  async function markEpisode(external_id, ep){
    try{
      const tokenStr = token(); if(!tokenStr){ alert('Sign in first'); return }
      const res = await fetch('http://localhost:4000/api/progress', { method:'POST', headers:{'content-type':'application/json', Authorization:`Bearer ${tokenStr}`}, body: JSON.stringify({ external_id, episode_number: ep }) })
      if (res.ok) {
        await loadProgress()
        // Update the progress map immediately for better UX
        setProgressMap(prev => {
          const updated = { ...prev };
          if (!updated[external_id]) updated[external_id] = [];
          // Check if this episode is already marked
          const exists = updated[external_id].find(p => p.episode_number === ep);
          if (!exists) {
            updated[external_id].push({ episode_number: ep, external_id });
          }
          return updated;
        });
      } else {
        const errorData = await res.json();
        alert(`Failed to mark episode: ${errorData.error || 'Unknown error'}`);
      }
    }catch(err){
      console.error('Failed to mark episode:', err)
      alert('Network error. Please try again.')
    }
  }

  if (!localStorage.getItem('mf_token')) return (<div style={{marginTop:12}}>Sign in to view your watchlist.</div>)

  return (
    <div style={{marginTop:18}}>
      <h3>Your Watchlist</h3>

      {/* Filters */}
      <div style={{marginBottom:16, display:'flex', gap:12, alignItems:'center'}}>
        <div>
          <label style={{marginRight:8}}>Filter by status:</label>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option>All</option>
            <option>Plan to Watch</option>
            <option>Watching</option>
            <option>Completed</option>
            <option>On Hold</option>
            <option>Dropped</option>
          </select>
        </div>
        <div>
          <input
            type="text"
            placeholder="Search titles..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{padding:6, borderRadius:4, border:'1px solid #ccc'}}
          />
        </div>
      </div>

      {loading && <div>Loading...</div>}
      <div style={{display:'grid',gap:8}}>
        {filteredItems.map(it => (
          <div key={it.id} style={{display:'flex',alignItems:'center',gap:12,padding:8,border:'1px solid #eee',borderRadius:8,background:'#fff'}}>
            <img src={it.img||'https://via.placeholder.com/80x110?text=No+Image'} alt="poster" style={{width:64,height:88,objectFit:'cover',borderRadius:6}} />
            <div style={{flex:1}}>
              <div style={{fontWeight:600}}>{it.title}</div>
              <div style={{fontSize:13,color:'#6b7280'}}>{it.type} • {it.status}</div>
              <div style={{fontSize:13,color:'#6b7280',marginTop:6}}>
                Watched: { (progressMap[it.external_id] || []).length } episode(s)
              </div>
            </div>
            <select value={it.status} onChange={(e)=>changeStatus(it.id,e.target.value)}>
              <option>Plan to Watch</option>
              <option>Watching</option>
              <option>Completed</option>
              <option>On Hold</option>
              <option>Dropped</option>
            </select>
            <div>
              <button onClick={() => setOpenEpisodesFor(it.external_id)}>View episodes</button>
              <button style={{marginLeft:8}} onClick={() => {
                const existing = progressMap[it.external_id] || [];
                const max = existing.length ? Math.max(...existing.map(p=>p.episode_number)) : 0;
                const next = max + 1;
                if (confirm('Mark episode '+next+' as watched?')) markEpisode(it.external_id, next);
              }}>Mark next episode</button>
              
              <button style={{marginLeft:8}} onClick={() => {
                const ep = prompt('Enter episode number to mark as watched');
                const n = Number(ep);
                if (!n) return;
                markEpisode(it.external_id, n);
              }}>Mark specific</button>
            </div>
          </div>
        ))}
        {!items.length && !loading && <div style={{color:'#6b7280'}}>No items in your watchlist yet.</div>}
      </div>
      {openEpisodesFor && <EpisodeList externalId={openEpisodesFor} onClose={()=>{ setOpenEpisodesFor(null); loadProgress(); }} onProgressChanged={() => loadProgress()} />}
    </div>
  )
}
