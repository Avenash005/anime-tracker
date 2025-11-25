// backend/test/api.test.js
const request = require('supertest');
const app = require('../index');

describe('API Endpoints', () => {
  it('should return 401 for /api/watchlist without auth', async () => {
    const res = await request(app).get('/api/watchlist');
    expect(res.status).toBe(401);
  });

  // Add more tests for auth, watchlist, progress, etc.
});
