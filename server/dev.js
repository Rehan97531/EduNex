import { createServer } from 'vite';
import { start } from './app.js';
import mongoose from 'mongoose';
let api;
try {
  api = await start();
  const vite = await createServer({ configLoader: 'runner' });
  await vite.listen();
  vite.printUrls();
} catch (error) {
  if (api) await new Promise(resolve => api.close(resolve));
  await mongoose.disconnect();
  if (error.code === 'EADDRINUSE') {
    console.error('EduNex could not start because port ' + (error.port || process.env.PORT || 5000) + ' is already in use. Close the existing development server before restarting.');
  } else console.error(error.message);
  process.exitCode = 1;
}
