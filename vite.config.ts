import { defineConfig } from 'vite';
import { localBoard } from './server/local.js';
import worker from './server/worker.ts';
export default defineConfig({ base: './', plugins: [localBoard(worker)], build: { target: 'es2022', chunkSizeWarningLimit: 900 } });
