// --- Clubs & Discussion Center ---
const {
  getAllClubs,
  getClubById,
  getClubsByUser,
  createClub,
  joinClub,
  leaveClub,
  getPostsByClub,
  createPost
} = require('./db/sql');

// List all clubs
app.get('/api/clubs', authMiddleware, (req, res) => {
  res.json(getAllClubs());
});

// Create a club
app.post('/api/clubs', authMiddleware, (req, res) => {
  const { name, description, is_private } = req.body || {};
  if (!name) return res.status(400).json({ error: 'missing_name' });
  const club = createClub({ name, description, owner_id: req.user.id, is_private });
  res.status(201).json(club);
});

// Join a club
app.post('/api/clubs/:id/join', authMiddleware, (req, res) => {
  const clubId = Number(req.params.id);
  const membership = joinClub(clubId, req.user.id);
  res.json(membership);
});

// Leave a club
app.post('/api/clubs/:id/leave', authMiddleware, (req, res) => {
  const clubId = Number(req.params.id);
  const membership = leaveClub(clubId, req.user.id);
  if (!membership) return res.status(404).json({ error: 'not_member' });
  res.json({ ok: true });
});

// List user's clubs
app.get('/api/myclubs', authMiddleware, (req, res) => {
  res.json(getClubsByUser(req.user.id));
});

// List posts in a club
app.get('/api/clubs/:id/posts', authMiddleware, (req, res) => {
  const clubId = Number(req.params.id);
  res.json(getPostsByClub(clubId));
});

// Create a post in a club
app.post('/api/clubs/:id/posts', authMiddleware, (req, res) => {
  const clubId = Number(req.params.id);
  const { content, spoiler } = req.body || {};
  if (!content) return res.status(400).json({ error: 'missing_content' });
  const post = createPost({ club_id: clubId, user_id: req.user.id, content, spoiler });
  res.status(201).json(post);
});
const path = require('node:path');
const express = require('express');
const cors = require('cors');
const db = require('./db/sql');
const episodeCache = require('./db/episodes_cache');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';

const app = express();
app.use(cors());
app.use(express.json());

function generateToken(user) {
  return jwt.sign({ id: user.id, email: user.email, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
}

function authMiddleware(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) return res.status(401).json({ error: 'missing_token' });
  const token = auth.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    next();
  } catch (err) {
    console.error('Token validation error:', err);
    return res.status(401).json({ error: 'invalid_token' });
  }
}

// Auth endpoints: simple file-based users store for demo
app.post('/auth/signup', (req, res) => {
  const { email, password, name } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'missing_fields' });
  const existing = db.findUserByEmail(email);
  if (existing) return res.status(409).json({ error: 'user_exists' });
  const hashed = bcrypt.hashSync(password, 10);
  const created = db.createUser({ email, name: name || '', password_hash: hashed, role: 'user' });
  const token = generateToken(created);
  res.status(201).json({ token, user: { id: created.id, email: created.email, name: created.name } });
});

app.post('/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'missing_fields' });
  const user = db.findUserByEmail(email);
  if (!user) return res.status(401).json({ error: 'invalid_credentials' });
  const ok = bcrypt.compareSync(password, user.password_hash);
  if (!ok) return res.status(401).json({ error: 'invalid_credentials' });
  const token = generateToken(user);
  res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
});

// Example protected route
app.get('/api/me', authMiddleware, (req, res) => {
  res.json({ user: req.user });
});

// Watchlist backed by SQLite via db helper
// Get a user's watchlist (protected; only owner can fetch)
app.get('/api/watchlist/:userId', authMiddleware, (req, res) => {
  const userId = Number(req.params.userId);
  if (req.user.id !== userId) return res.status(403).json({ error: 'forbidden' });
  const list = db.getWatchByUser(userId);
  res.json(list);
});

// Add to watchlist (protected, uses token user id)
app.post('/api/watchlist', authMiddleware, (req, res) => {
  const userId = req.user.id;
  const { external_id, title, type, img, status, total_episodes } = req.body || {};
  if (!external_id || !title) return res.status(400).json({ error: 'missing_fields' });

  // Create or update show record
  db.getOrCreateShow({
    external_id,
    type: type || 'anime',
    title,
    total_episodes,
    poster_url: img
  });

  const entry = db.addWatch({ user_id: userId, external_id, title, type, img, status });
  res.status(201).json(entry);
});

// Update watchlist entry (status, etc.)
app.patch('/api/watchlist/:id', authMiddleware, (req, res) => {
  const id = Number(req.params.id);
  const cur = db.getWatchByUser(req.user.id).find(x => x.id === id);
  if (!cur) return res.status(404).json({ error: 'not_found' });
  if (cur.user_id !== req.user.id) return res.status(403).json({ error: 'forbidden' });
  const { status } = req.body || {};
  const updated = db.updateWatch(id, { status });
  res.json(updated);
});

// Progress backed by SQLite via db helper
// Get progress entries. Supports query by userId (required) and optional external_id to filter a show.
app.get('/api/progress', authMiddleware, (req, res) => {
  const userId = Number(req.query.userId || req.user.id);
  if (req.user.id !== userId) return res.status(403).json({ error: 'forbidden' });
  const external = req.query.external_id;
  const list = db.getProgressByUser(userId, external);
  res.json(list);
});

// Create a progress entry (mark episode watched)
app.post('/api/progress', authMiddleware, (req, res) => {
  const userId = req.user.id;
  const { external_id, episode_number } = req.body || {};
  if (!external_id || !episode_number) return res.status(400).json({ error: 'missing_fields' });
  const entry = db.addProgress({ user_id: userId, external_id, episode_number: Number(episode_number) });
  res.status(201).json(entry);
});

// Delete a progress entry (unmark watched)
app.delete('/api/progress/:id', authMiddleware, (req, res) => {
  const id = Number(req.params.id);
  const entry = db.deleteProgress(id);
  if (!entry) return res.status(404).json({ error: 'not_found' });
  if (entry.user_id !== req.user.id) return res.status(403).json({ error: 'forbidden' });
  res.json({ ok: true });
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

// Episodes proxy with caching
app.get('/api/shows/:externalId/episodes', async (req, res) => {
  const { externalId } = req.params;
  if (!externalId) return res.status(400).json({ error: 'missing_externalId' });

  // Check cache first
  const cached = episodeCache.getEpisodes(externalId);
  if (cached) {
    return res.json(cached);
  }

  // Fetch from Jikan if anime
  if (externalId.startsWith('anime-')) {
    const malId = externalId.replace('anime-', '');
    try {
      const url = `https://api.jikan.moe/v4/anime/${malId}/full`;
      const apiRes = await fetch(url);
      if (!apiRes.ok) {
        return res.status(404).json({ error: 'anime_not_found' });
      }
      const data = await apiRes.json();
      const anime = data.data;
      const episodes = anime.episodes || 0;

      // Try to fetch episode list if available
      let episodeList = [];
      try {
        const episodesUrl = `https://api.jikan.moe/v4/anime/${malId}/episodes`;
        const epRes = await fetch(episodesUrl);
        if (epRes.ok) {
          const epData = await epRes.json();
          episodeList = (epData.data || []).map(e => ({
            episode_number: e.mal_id,
            title: e.title || '',
            aired: e.aired || null
          }));
        }
      } catch (err) {
        console.error(`Error fetching episodes for ${externalId}:`, err);
        // Fallback: return generic episode placeholders
        episodeList = Array.from({ length: episodes }, (_, i) => ({
          episode_number: i + 1,
          title: `Episode ${i + 1}`,
          aired: null
        }));
      }

      const result = { episodes, list: episodeList };
      episodeCache.setEpisodes(externalId, result);
      res.json(result);
    } catch (err) {
      console.error('Error fetching anime episodes', err);
      res.status(500).json({ error: 'fetch_failed' });
    }
  } else {
    // TMDB movie support (optional)
    res.status(501).json({ error: 'not_implemented_for_movies' });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

app.get('/api/search', async (req, res) => {
  const q = (req.query.q || '').trim();
  if (!q) return res.json([]);
  try {
    // Jikan anime search
    const jikanUrl = `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(q)}&limit=6`;
    const jikanResp = await fetch(jikanUrl);
    const jikanData = await jikanResp.json();
    const anime = (jikanData.data || []).map(a => ({
      id: `anime-${a.mal_id}`,
      title: a.title,
      type: 'anime',
      img: a.images?.jpg?.image_url || null,
      desc: a.synopsis || ''
    }));

    let movies = [];
    if (TMDB_API_KEY) {
      const tmdbUrl = `https://api.themoviedb.org/3/search/movie?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(q)}&page=1`;
      const tmdbResp = await fetch(tmdbUrl);
      const tmdbData = await tmdbResp.json();
      movies = (tmdbData.results || []).slice(0, 6).map(m => ({
        id: `movie-${m.id}`,
        title: m.title,
        type: 'movie',
        img: m.poster_path ? `https://image.tmdb.org/t/p/w300${m.poster_path}` : null,
        desc: m.overview || ''
      }));
    }

    const combined = [...anime, ...movies].slice(0, 10);
    res.json(combined);
  } catch (err) {
    console.error('Search error', err);
    res.status(500).json({ error: 'search_failed' });
  }
});

const PORT = process.env.PORT || 4001;
// Initialize DB (creates file + tables and attempts migration)
try {
  db.init();
} catch (err) {
  console.error('DB init failed', err);
}

app.listen(PORT, () => console.log(`Backend listening on port ${PORT}`));
