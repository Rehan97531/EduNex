// Build the client in production mode even when the API .env uses development.
process.env.NODE_ENV = 'production';
const { build } = await import('vite');
await build();
