import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import Groq from 'groq-sdk';
import 'dotenv/config';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route: Wikipedia Web Research Webhook / helper
  app.get('/api/search', async (req, res) => {
    try {
      const q = req.query.q as string;
      if (!q) {
         return res.status(400).json({ error: 'Query parameter "q" is required' });
      }
      const response = await fetch(`https://id.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&utf8=&format=json`);
      const data = await response.json();
      res.json(data.query.search);
    } catch (err: any) {
      console.error('Search error:', err);
      res.status(500).json({ error: 'Failed to perform web search' });
    }
  });

  // API Route: News Webhook from CNN
  app.get('/api/news', async (req, res) => {
    try {
      const response = await fetch(`https://api.siputzx.my.id/api/berita/cnn`);
      const data = await response.json();
      res.json(data);
    } catch (err: any) {
      console.error('News error:', err);
      res.status(500).json({ error: 'Failed to fetch news' });
    }
  });

  // API Route: AI Chat Proxy
  app.post('/api/chat', async (req, res) => {
    try {
      const { messages } = req.body;
      const apiKey = process.env.GROQ_API_KEY;
      
      if (!apiKey) {
        return res.status(400).json({ 
          error: 'GROQ_API_KEY is not configured in the environment variables. Please add it to your setup.' 
        });
      }

      const groq = new Groq({ apiKey });

      let chatCompletion;
      try {
        chatCompletion = await groq.chat.completions.create({
          messages: messages,
          model: 'llama-3.3-70b-versatile', // Default to llama-3.3 for higher rate limits
          temperature: 0.7,
          max_tokens: 1024,
          top_p: 1,
          stream: true
        });
      } catch (err: any) {
        throw err;
      }

      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      for await (const chunk of chatCompletion) {
        const delta = chunk.choices[0]?.delta;
        let content = delta?.content || (delta as any)?.reasoning_content || '';

        if (content) {
          res.write(`data: ${JSON.stringify({ content })}\n\n`);
        }
      }
      res.write('data: [DONE]\n\n');
      res.end();
    } catch (error: any) {
      console.error('Groq API Error:', error);
      if (!res.headersSent) {
         res.status(500).json({ error: error.message || 'Error communicating with Groq API' });
      } else {
         res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
         res.end();
      }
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
