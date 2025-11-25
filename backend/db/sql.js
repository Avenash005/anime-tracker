const path = require('node:path');
const fs = require('node:fs');

// Simple in-memory DB with file persistence using lowdb-like pattern
class SimpleDB {
  constructor(filePath) {
    this.filePath = filePath;
    this.data = {
      users: [],
      watchlists: [],
      progress: [],
      clubs: [],
      club_members: [],
      posts: [],
      reviews: [],
      shows: []
    };
    this.load();
  }

  load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        this.data = JSON.parse(raw || '{}');
      }
    } catch (err) {
      console.error('DB load error', err);
      this.data = { users: [], watchlists: [], progress: [] };
    }
  }

  save() {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2));
    } catch (err) {
      console.error('DB save error', err);
    }
  }

  getNextId(table) {
    const arr = this.data[table] || [];
    return arr.length ? Math.max(...arr.map(x => x.id || 0)) + 1 : 1;
  }
}

const DB_PATH = path.join(__dirname, 'data.json');
let db = new SimpleDB(DB_PATH);

function init() {
  // Attempt to migrate from old JSON files
  try {
    const usersFile = path.join(__dirname, '..', 'users.json');
    if (fs.existsSync(usersFile)) {
      const raw = fs.readFileSync(usersFile, 'utf8');
      const users = JSON.parse(raw || '[]');
      if (users.length && !db.data.users.length) {
        db.data.users = users;
      }
    }

    const watchFile = path.join(__dirname, '..', 'watchlists.json');
    if (fs.existsSync(watchFile)) {
      const raw = fs.readFileSync(watchFile, 'utf8');
      const rows = JSON.parse(raw || '[]');
      if (rows.length && !db.data.watchlists.length) {
        db.data.watchlists = rows;
      }
    }

    const progFile = path.join(__dirname, '..', 'progress.json');
    if (fs.existsSync(progFile)) {
      const raw = fs.readFileSync(progFile, 'utf8');
      const rows = JSON.parse(raw || '[]');
      if (rows.length && !db.data.progress.length) {
        db.data.progress = rows;
      }
    }

    db.save();
  } catch (err) {
    console.error('Migration error', err);
  }
}

// Users
function getAllUsers() {
  return db.data.users.map(u => ({ id: u.id, email: u.email, name: u.name, role: u.role, created_at: u.created_at }));
}

function findUserByEmail(email) {
  return db.data.users.find(u => u.email === email) || null;
}

function createUser({ email, name, password_hash, role, created_at }) {
  const id = db.getNextId('users');
  const user = { id, email, name: name || '', password_hash, role: role || 'user', created_at: created_at || new Date().toISOString() };
  db.data.users.push(user);
  db.save();
  return { id: user.id, email: user.email, name: user.name, role: user.role, created_at: user.created_at };
}

// Watchlist
function getWatchByUser(userId) {
  return db.data.watchlists.filter(w => w.user_id === userId);
}

function addWatch({ user_id, external_id, title, type, img, status }) {
  const id = db.getNextId('watchlists');
  const entry = { id, user_id, external_id, title, type: type || 'anime', img: img || null, status: status || 'Plan to Watch', created_at: new Date().toISOString() };
  db.data.watchlists.push(entry);
  db.save();
  return entry;
}

function updateWatch(id, fields) {
  const idx = db.data.watchlists.findIndex(w => w.id === id);
  if (idx === -1) return null;
  const entry = db.data.watchlists[idx];
  if (fields.status !== undefined) entry.status = fields.status;
  db.data.watchlists[idx] = entry;
  db.save();
  return entry;
}

// Progress
function getProgressByUser(userId, external) {
  let list = db.data.progress.filter(p => p.user_id === userId);
  if (external) list = list.filter(p => p.external_id === external);
  return list;
}

function addProgress({ user_id, external_id, episode_number }) {
  const id = db.getNextId('progress');
  const entry = { id, user_id, external_id, episode_number: Number(episode_number), watched_at: new Date().toISOString() };
  db.data.progress.push(entry);
  db.save();
  return entry;
}

function deleteProgress(id) {
  const idx = db.data.progress.findIndex(p => p.id === id);
  if (idx === -1) return null;
  const entry = db.data.progress[idx];
  db.data.progress.splice(idx, 1);
  db.save();
  return entry;
}

// Shows
function getOrCreateShow({ external_id, type, title, total_episodes, poster_url, metadata }) {
  let show = db.data.shows.find(s => s.external_id === external_id);
  if (show) return show;
  const id = db.getNextId('shows');
  show = { id, external_id, type, title, total_episodes, poster_url, metadata: metadata || {}, created_at: new Date().toISOString() };
  db.data.shows.push(show);
  db.save();
  return show;
}

function getShowByExternalId(external_id) {
  return db.data.shows.find(s => s.external_id === external_id) || null;
}

// Clubs
function getAllClubs() {
  return db.data.clubs;
}

function getClubById(id) {
  return db.data.clubs.find(c => c.id === id) || null;
}

function getClubsByUser(userId) {
  const memberships = db.data.club_members.filter(m => m.user_id === userId);
  return memberships.map(m => db.data.clubs.find(c => c.id === m.club_id)).filter(Boolean);
}

function createClub({ name, description, owner_id, is_private }) {
  const id = db.getNextId('clubs');
  const club = { id, name, description: description || '', owner_id, is_private: is_private || false, created_at: new Date().toISOString() };
  db.data.clubs.push(club);
  // Add owner as member
  db.data.club_members.push({ club_id: id, user_id: owner_id, role: 'owner', joined_at: new Date().toISOString() });
  db.save();
  return club;
}

function joinClub(club_id, user_id) {
  const existing = db.data.club_members.find(m => m.club_id === club_id && m.user_id === user_id);
  if (existing) return existing;
  const membership = { club_id, user_id, role: 'member', joined_at: new Date().toISOString() };
  db.data.club_members.push(membership);
  db.save();
  return membership;
}

function leaveClub(club_id, user_id) {
  const idx = db.data.club_members.findIndex(m => m.club_id === club_id && m.user_id === user_id);
  if (idx === -1) return null;
  const membership = db.data.club_members[idx];
  db.data.club_members.splice(idx, 1);
  db.save();
  return membership;
}

// Posts
function getPostsByClub(club_id) {
  return db.data.posts.filter(p => p.club_id === club_id).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

function createPost({ club_id, user_id, content, spoiler }) {
  const id = db.getNextId('posts');
  const post = { id, club_id, user_id, content, spoiler: spoiler || false, created_at: new Date().toISOString() };
  db.data.posts.push(post);
  db.save();
  return post;
}

// Reviews
function getReviewsByShow(show_id) {
  return db.data.reviews.filter(r => r.show_id === show_id).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

function getReviewsByUser(user_id) {
  return db.data.reviews.filter(r => r.user_id === user_id);
}

function createReview({ show_id, user_id, rating, content }) {
  const id = db.getNextId('reviews');
  const review = { id, show_id, user_id, rating: Number(rating), content: content || '', created_at: new Date().toISOString() };
  db.data.reviews.push(review);
  db.save();
  return review;
}

function updateReview(id, { rating, content }) {
  const idx = db.data.reviews.findIndex(r => r.id === id);
  if (idx === -1) return null;
  const review = db.data.reviews[idx];
  if (rating !== undefined) review.rating = Number(rating);
  if (content !== undefined) review.content = content;
  db.save();
  return review;
}

function deleteReview(id) {
  const idx = db.data.reviews.findIndex(r => r.id === id);
  if (idx === -1) return null;
  const review = db.data.reviews[idx];
  db.data.reviews.splice(idx, 1);
  db.save();
  return review;
}

module.exports = {
  init,
  getAllUsers,
  findUserByEmail,
  createUser,
  getWatchByUser,
  addWatch,
  updateWatch,
  getProgressByUser,
  addProgress,
  deleteProgress,
  getOrCreateShow,
  getShowByExternalId,
  getAllClubs,
  getClubById,
  getClubsByUser,
  createClub,
  joinClub,
  leaveClub,
  getPostsByClub,
  createPost,
  getReviewsByShow,
  getReviewsByUser,
  createReview,
  updateReview,
  deleteReview,
};
