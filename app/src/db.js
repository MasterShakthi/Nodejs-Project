const { Pool } = require('pg');
const { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager');

let pool;

async function getDbCredentials() {
  if (process.env.NODE_ENV === 'test') {
    return {
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      database: process.env.DB_NAME || 'testdb',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
    };
  }

  const client = new SecretsManagerClient({ region: process.env.AWS_REGION || 'ap-south-1' });
  const response = await client.send(
    new GetSecretValueCommand({ SecretId: process.env.DB_SECRET_ARN })
  );
  const secret = JSON.parse(response.SecretString);
  return {
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME || 'appdb',
    user: secret.username,
    password: secret.password,
  };
}

async function getPool() {
  if (!pool) {
    const credentials = await getDbCredentials();
    pool = new Pool({
      ...credentials,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });
    pool.on('error', (err) => {
      console.error('Unexpected DB pool error:', err);
    });
    console.log(`DB pool created for host: ${credentials.host}`);
  }
  return pool;
}

module.exports = {
  query: async (text, params) => {
    const p = await getPool();
    return p.query(text, params);
  },
  end: async () => {
    if (pool) await pool.end();
  },
};
