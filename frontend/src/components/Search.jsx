import React, { useState, useEffect } from 'react'

export default function Search(){
  const [q, setQ] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [me] = useState(null)
  const [selectedType, setSelectedType] = useState('all')
  const [recommendations, setRecommendations] = useState([])
  const [userHistory, setUserHistory] = useState([])

  async function doSearch(term){
    if (!term) { setResults([]); return }
    setLoading(true)
    try{
      const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`)
      const data = await res.json()
      setResults(data)
    }catch(err){
      console.error(err)
    }finally{ setLoading(false) }
  }

  let tmr = null
  function onChange(e){
    const v = e.target.value
    setQ(v)
    clearTimeout(tmr)
    tmr = setTimeout(()=>doSearch(v), 300)
  }

  // Filter results by type
  const filteredResults = results.filter(r =>
    selectedType === 'all' || r.type.toLowerCase() === selectedType
  )

  // AI recommendation text generator
  function getRecommendationText(item) {
    const recommendations = {
      anime: [
        "Popular among fans of action-packed stories",
        "Highly rated for its animation quality",
        "Trending in the romance genre",
        "Perfect for fans of mystery and suspense"
      ],
      movie: [
        "Critically acclaimed blockbuster",
        "Award-winning cinematography",
        "Based on bestselling novels",
        "Directed by renowned filmmakers"
      ]
    }

    const typeRecs = recommendations[item.type.toLowerCase()] || ["Worth checking out!"]
    return typeRecs[Math.floor(Math.random() * typeRecs.length)]
  }

  return (
    <div className="search-component">
      <div style={{display:'flex',gap:8,justifyContent:'space-between',marginBottom:10}}>
        <div style={{fontSize:14}}>{me ? `Signed in: ${me.email}` : 'Not signed in'}</div>
        <div>
          <button onClick={()=>{ globalThis.location.href='/frontend/auth.html' }}>Sign in / Sign up</button>
        </div>
      </div>

      {/* Type Filter */}
      <div className="types-filter">
        <button className={selectedType === 'all' ? 'active' : ''} onClick={() => setSelectedType('all')}>All</button>
        <button className={selectedType === 'anime' ? 'active' : ''} onClick={() => setSelectedType('anime')}>Anime</button>
        <button className={selectedType === 'movie' ? 'active' : ''} onClick={() => setSelectedType('movie')}>Movies</button>
      </div>

      <input placeholder="Search anime or movies..." value={q} onChange={onChange} />
      {loading && <div className="loading">Searching...</div>}

      <ul className="results">
        {filteredResults.map(r => (
          <li key={r.id} className="result">
            <img src={r.img || 'https://via.placeholder.com/80x110?text=No+Image'} alt={r.title} />
            <div className="meta">
              <div className="title">{r.title}</div>
              <div className="sub">{r.type}</div>
              <div className="description">{r.desc || 'No description available'}</div>
              <div className="types">
                <span className="type-tag">{r.type}</span>
              </div>
              <div className="ai-recommendation">
                🤖 {getRecommendationText(r)}
              </div>
            </div>
            <div>
              <button onClick={async ()=>{
                const token = localStorage.getItem('mf_token');
                if (!token){ alert('Sign in first'); return }
                try{
                  const body = { external_id: r.id, title: r.title, type: r.type, img: r.img };
                  const res = await fetch('http://localhost:4000/api/watchlist', { method:'POST', headers:{'content-type':'application/json', Authorization:`Bearer ${token}`}, body: JSON.stringify(body) });
                  if (res.ok){ alert('Added to watchlist') } else { alert('Failed: '+JSON.stringify(await res.json())) }
                }catch(err){ console.error(err); alert('Error') }
              }}>Add to Watchlist</button>
            </div>
          </li>
        ))}
      </ul>

      {/* AI Recommendations Section */}
      {recommendations.length > 0 && (
        <div className="recommendations">
          <h3>AI Recommendations for You</h3>
          {recommendations.map((rec, idx) => (
            <div key={idx} className="rec-item">
              <div>
                <strong>{rec.title}</strong>
                <p>{rec.description}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
