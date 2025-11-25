const path = require('node:path');
const fs = require('node:fs');

const CACHE_FILE = path.join(__dirname, 'episodes_cache.json');
const CACHE_TTL = 7 * 24 * 60 * 60 * 1000; // 7 days

let cache = {};

function loadCache() {
  try {
    if (fs.existsSync(CACHE_FILE)) {
      const raw = fs.readFileSync(CACHE_FILE, 'utf8');
      cache = JSON.parse(raw || '{}');
    }
  } catch (err) {
    console.error('Error loading episodes cache', err);
    cache = {};
  }
}

function saveCache() {
  try {
    fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2));
  } catch (err) {
    console.error('Error saving episodes cache', err);
  }
}

function isCacheValid(externalId) {
  const entry = cache[externalId];
  if (!entry) return false;
  const age = Date.now() - entry.cachedAt;
  return age < CACHE_TTL;
}

function getEpisodes(externalId) {
  if (isCacheValid(externalId)) {
    return cache[externalId].episodes;
  }
  return null;
}

function setEpisodes(externalId, episodes) {
  cache[externalId] = {
    episodes,
    cachedAt: Date.now()
  };
  saveCache();
}

loadCache();

module.exports = {
  getEpisodes,
  setEpisodes
};
