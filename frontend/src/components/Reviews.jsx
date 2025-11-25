import React, { useEffect, useState } from 'react'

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

export default function Reviews(){
  const [reviews, setReviews] = useState([])
  const [myReviews, setMyReviews] = useState([])
  const [loading, setLoading] = useState(false)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [selectedShow, setSelectedShow] = useState(null)
  const [newReview, setNewReview] = useState({ rating: 5, content: '' })

  async function loadReviews(){
    setLoading(true)
    try{
      const res = await fetch('/api/reviews', { headers: { Authorization: `Bearer ${token()}` } })
      if (res.ok){ const data = await res.json(); setReviews(data) }
      else { console.error('reviews load failed', await res.json()) }
    }catch(err){
      console.error('Failed to load reviews:', err)
    }
    setLoading(false)
  }

  async function loadMyReviews(){
    const uid = userId(); if(!uid) return;
    try{
      const res = await fetch(`/api/reviews/my`, { headers: { Authorization: `Bearer ${token()}` } })
      if (res.ok){ const data = await res.json(); setMyReviews(data) }
      else { console.error('my reviews load failed', await res.json()) }
    }catch(err){
      console.error('Failed to load my reviews:', err)
    }
  }

  useEffect(()=>{ loadReviews(); loadMyReviews() },[])

  async function createReview(e){
    e.preventDefault()
    if (!selectedShow || !newReview.content.trim()) return

    try{
      const res = await fetch('/api/reviews', {
        method:'POST',
        headers:{'content-type':'application/json', Authorization:`Bearer ${token()}`},
        body: JSON.stringify({
          show_id: selectedShow.id,
          rating: newReview.rating,
          content: newReview.content
        })
      })
      if (res.ok) {
        loadReviews()
        loadMyReviews()
        setShowCreateForm(false)
        setNewReview({ rating: 5, content: '' })
        setSelectedShow(null)
      } else {
        console.error('Failed to create review:', await res.json())
      }
    }catch(err){
      console.error('Failed to create review:', err)
    }
  }

  async function deleteReview(reviewId){
    try{
      const res = await fetch(`/api/reviews/${reviewId}`, {
        method:'DELETE',
        headers:{ Authorization:`Bearer ${token()}`}
      })
      if (res.ok) {
        loadReviews()
        loadMyReviews()
      } else {
        console.error('Failed to delete review:', await res.json())
      }
    }catch(err){
      console.error('Failed to delete review:', err)
    }
  }

  function renderStars(rating) {
    return '★'.repeat(rating) + '☆'.repeat(5 - rating)
  }

  if (!localStorage.getItem('mf_token')) return (<div style={{marginTop:12}}>Sign in to view reviews.</div>)

  return (
    <div style={{marginTop:18}}>
      <h3>Reviews & Ratings</h3>
      {loading && <div>Loading...</div>}

      <div style={{marginBottom:20}}>
        <button onClick={() => setShowCreateForm(!showCreateForm)}>
          {showCreateForm ? 'Cancel' : 'Write Review'}
        </button>
      </div>

      {showCreateForm && (
        <form onSubmit={createReview} style={{marginBottom:20, padding:16, border:'1px solid #eee', borderRadius:8}}>
          <h4>Write a Review</h4>
          <div style={{marginBottom:8}}>
            <input
              placeholder="Show ID (e.g., anime-12345)"
              value={selectedShow?.external_id || ''}
              onChange={(e) => setSelectedShow({ external_id: e.target.value })}
              required
              style={{width:'100%', padding:8}}
            />
          </div>
          <div style={{marginBottom:8}}>
            <label>Rating: {newReview.rating}/5 {renderStars(newReview.rating)}</label>
            <input
              type="range"
              min="1"
              max="5"
              value={newReview.rating}
              onChange={(e) => setNewReview({...newReview, rating: Number(e.target.value)})}
              style={{width:'100%'}}
            />
          </div>
          <div style={{marginBottom:8}}>
            <textarea
              placeholder="Your review..."
              value={newReview.content}
              onChange={(e) => setNewReview({...newReview, content: e.target.value})}
              required
              style={{width:'100%', padding:8, minHeight:100}}
            />
          </div>
          <button type="submit">Submit Review</button>
        </form>
      )}

      <div style={{display:'grid', gap:16, gridTemplateColumns:'1fr 1fr'}}>
        <div>
          <h4>All Reviews</h4>
          <div style={{display:'grid', gap:8}}>
            {reviews.map(review => (
              <div key={review.id} style={{padding:12, border:'1px solid #eee', borderRadius:8, background:'#fff'}}>
                <div style={{fontSize:13, color:'#6b7280', marginBottom:4}}>
                  Show ID: {review.show_id} • User {review.user_id} • {new Date(review.created_at).toLocaleDateString()}
                </div>
                <div style={{marginBottom:4}}>
                  {renderStars(review.rating)} ({review.rating}/5)
                </div>
                <div>{review.content}</div>
              </div>
            ))}
            {!reviews.length && <div style={{color:'#6b7280'}}>No reviews yet.</div>}
          </div>
        </div>

        <div>
          <h4>My Reviews</h4>
          <div style={{display:'grid', gap:8}}>
            {myReviews.map(review => (
              <div key={review.id} style={{padding:12, border:'1px solid #eee', borderRadius:8, background:'#fff'}}>
                <div style={{fontSize:13, color:'#6b7280', marginBottom:4}}>
                  Show ID: {review.show_id} • {new Date(review.created_at).toLocaleDateString()}
                </div>
                <div style={{marginBottom:4}}>
                  {renderStars(review.rating)} ({review.rating}/5)
                </div>
                <div>{review.content}</div>
                <div style={{marginTop:8}}>
                  <button onClick={() => deleteReview(review.id)} style={{fontSize:12, color:'red'}}>Delete</button>
                </div>
              </div>
            ))}
            {!myReviews.length && <div style={{color:'#6b7280'}}>You haven't written any reviews yet.</div>}
          </div>
        </div>
      </div>
    </div>
  )
}
