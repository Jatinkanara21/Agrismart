import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Load root .env then backend/.env if present (skip during isolated unit tests)
if (process.env.NODE_ENV !== 'test' && !process.env.VITEST) {
  dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
  dotenv.config({ path: path.resolve(__dirname, '../../.env') });
}

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendOrigin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  firebaseProjectId: process.env.FIREBASE_PROJECT_ID || '',
  firebaseServiceAccountJson: process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '',
  adminEmails: (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
  dataGovInApiKey: process.env.DATA_GOV_IN_API_KEY || '',
  dataGovInResourceId:
    process.env.DATA_GOV_IN_RESOURCE_ID || '9ef84268-d588-465a-a308-a864a43d0070',
  ollamaApiKey: process.env.OLLAMA_API_KEY || '',
  ollamaBaseUrl: (process.env.OLLAMA_BASE_URL || 'https://ollama.com/api').replace(/\/+$/, ''),
  ollamaTextModel: process.env.OLLAMA_TEXT_MODEL || 'llama3.2',
  ollamaVisionModel: process.env.OLLAMA_VISION_MODEL || 'llama3.2-vision',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  groqApiKey: process.env.GROQ_API_KEY || '',
} as const;
