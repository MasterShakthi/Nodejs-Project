const request = require('supertest');
const app = require('../src/index');

jest.mock('../src/db', () => ({
  query: jest.fn(),
  end: jest.fn(),
}));

const db = require('../src/db');

describe('Health & Readiness endpoints', () => {
  test('GET /health returns 200 with status healthy', async () => {
    const res = await request(app).get('/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('healthy');
    expect(res.body).toHaveProperty('timestamp');
    expect(res.body).toHaveProperty('uptime');
  });

  test('GET /ready returns 200 when DB is reachable', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ '?column?': 1 }] });
    const res = await request(app).get('/ready');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ready');
  });

  test('GET /ready returns 503 when DB is down', async () => {
    db.query.mockRejectedValueOnce(new Error('Connection refused'));
    const res = await request(app).get('/ready');
    expect(res.statusCode).toBe(503);
    expect(res.body.status).toBe('not ready');
  });
});

describe('GET /api/items', () => {
  test('returns list of items', async () => {
    db.query.mockResolvedValueOnce({
      rows: [
        { id: 1, name: 'Item A', description: 'Desc A', created_at: new Date() },
        { id: 2, name: 'Item B', description: 'Desc B', created_at: new Date() },
      ],
    });
    const res = await request(app).get('/api/items');
    expect(res.statusCode).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.count).toBe(2);
  });

  test('returns 500 on DB error', async () => {
    db.query.mockRejectedValueOnce(new Error('DB error'));
    const res = await request(app).get('/api/items');
    expect(res.statusCode).toBe(500);
  });
});

describe('POST /api/items', () => {
  test('creates item and returns 201', async () => {
    const newItem = { id: 1, name: 'Test Item', description: 'A test', created_at: new Date() };
    db.query.mockResolvedValueOnce({ rows: [newItem] });
    const res = await request(app)
      .post('/api/items')
      .send({ name: 'Test Item', description: 'A test' });
    expect(res.statusCode).toBe(201);
    expect(res.body.data.name).toBe('Test Item');
  });

  test('returns 400 when name is missing', async () => {
    const res = await request(app).post('/api/items').send({ description: 'No name' });
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe('name is required');
  });
});

describe('DELETE /api/items/:id', () => {
  test('deletes item and returns 204', async () => {
    db.query.mockResolvedValueOnce({ rowCount: 1 });
    const res = await request(app).delete('/api/items/1');
    expect(res.statusCode).toBe(204);
  });

  test('returns 404 when item not found', async () => {
    db.query.mockResolvedValueOnce({ rowCount: 0 });
    const res = await request(app).delete('/api/items/999');
    expect(res.statusCode).toBe(404);
  });
});

describe('GET /metrics', () => {
  test('returns prometheus metrics text', async () => {
    const res = await request(app).get('/metrics');
    expect(res.statusCode).toBe(200);
    expect(res.text).toContain('http_requests_total');
  });
});

afterAll(async () => {
  await new Promise((resolve) => setTimeout(resolve, 500));
});
