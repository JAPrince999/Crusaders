import express from 'express';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // DeepSeek Analysis Endpoint
  app.post('/api/analyze', async (req, res) => {
    const { prompt, logs, engine } = req.body;
    
    if (engine === 'deepseek') {
      const apiKey = process.env.DEEPSEEK_API_KEY;
      if (!apiKey) {
        return res.status(400).json({ error: 'DeepSeek API Key not configured' });
      }

      const openai = new OpenAI({
        apiKey: apiKey,
        baseURL: 'https://api.deepseek.com',
      });

      try {
        const response = await openai.chat.completions.create({
          model: 'deepseek-chat',
          messages: [
            { role: 'system', content: 'You are a professional security analyst.' },
            { role: 'user', content: prompt + '\n\nLogs:\n' + logs.join('\n') }
          ],
        });
        return res.json({ text: response.choices[0].message.content });
      } catch (error: any) {
        return res.status(500).json({ error: error.message });
      }
    }
    
    // Default to client-side Gemini if not deepseek (or handled here if preferred)
    res.status(400).json({ error: 'Invalid engine or engine handled client-side' });
  });

  // Genuine Web Recon Endpoint
  app.post('/api/recon/live', async (req, res) => {
    const { target } = req.body;
    if (!target) return res.status(400).json({ error: 'Target required' });

    const logs: string[] = [];
    const url = target.startsWith('http') ? target : `https://${target}`;

    try {
      logs.push(`[+] Initiating genuine web reconnaissance for ${url}`);
      const startTime = Date.now();
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Crusaders/1.0',
        },
      });

      const duration = Date.now() - startTime;
      logs.push(`[+] Connection established in ${duration}ms`);
      logs.push(`[+] Status: ${response.status} ${response.statusText}`);
      
      logs.push(`[+] Headers:`);
      response.headers.forEach((value, key) => {
        logs.push(`    ${key}: ${value}`);
      });

      const text = await response.text();
      logs.push(`[+] Page Size: ${text.length} bytes`);
      
      // Basic tech detection
      if (response.headers.get('server')) logs.push(`[!] Server identified: ${response.headers.get('server')}`);
      if (text.includes('wp-content')) logs.push(`[!] WordPress detected`);
      if (text.includes('react')) logs.push(`[!] React.js detected`);
      
      res.json({ logs });
    } catch (error: any) {
      logs.push(`[-] Error during reconnaissance: ${error.message}`);
      res.json({ logs, error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
