import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function localApiProxyPlugin(): Plugin {
  return {
    name: 'senin-tuvalin-local-api',
    configureServer(server) {
      server.middlewares.use('/api/intent', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: 'Yalnızca POST desteklenir.' }));
          return;
        }

        const env = loadEnv(server.config.mode, process.cwd(), '');
        const geminiKey = env.GEMINI_API_KEY || process.env.GEMINI_API_KEY || '';
        const openrouterKey = env.OPENROUTER_API_KEY || process.env.OPENROUTER_API_KEY || '';
        const groqKey = env.GROQ_API_KEY || process.env.GROQ_API_KEY || '';

        if (!geminiKey && !openrouterKey && !groqKey) {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              ok: false,
              noServerKey: true,
              error: '.env içinde anahtar tanımlı değil; arayüzden anahtar bağlayabilirsiniz.',
            })
          );
          return;
        }

        let rawBody = '';
        for await (const chunk of req) {
          rawBody += chunk;
        }

        try {
          const body = JSON.parse(rawBody || '{}');
          const { systemPrompt, userPayload } = body;

          if (geminiKey) {
            const model = env.GEMINI_MODEL || 'gemini-2.5-flash';
            const upstream = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
                model
              )}:generateContent?key=${encodeURIComponent(geminiKey)}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  systemInstruction: { parts: [{ text: systemPrompt }] },
                  contents: [{ role: 'user', parts: [{ text: userPayload }] }],
                  generationConfig: { temperature: 0, responseMimeType: 'application/json' },
                }),
              }
            );
            const data = (await upstream.json()) as {
              candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
              error?: { message?: string };
            };
            if (!upstream.ok) {
              res.statusCode = upstream.status;
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  ok: false,
                  error: data?.error?.message || `Gemini HTTP ${upstream.status}`,
                })
              );
              return;
            }
            const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                ok: true,
                provider: `Gemini (${model} · .env)`,
                rawText: text,
              })
            );
            return;
          }

          const isGroq = Boolean(groqKey);
          const apiUrl = isGroq
            ? 'https://api.groq.com/openai/v1/chat/completions'
            : 'https://openrouter.ai/api/v1/chat/completions';
          const key = isGroq ? groqKey : openrouterKey;
          const model = isGroq
            ? env.GROQ_MODEL || 'llama-3.3-70b-versatile'
            : env.OPENROUTER_MODEL || 'google/gemini-2.0-flash-exp:free';

          const upstream = await fetch(apiUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${key}`,
            },
            body: JSON.stringify({
              model,
              temperature: 0,
              seed: 42,
              response_format: { type: 'json_object' },
              messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPayload },
              ],
            }),
          });
          const data = (await upstream.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
            error?: { message?: string };
          };
          if (!upstream.ok) {
            res.statusCode = upstream.status;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                ok: false,
                error: data?.error?.message || `LLM HTTP ${upstream.status}`,
              })
            );
            return;
          }
          const text = data?.choices?.[0]?.message?.content || '{}';
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              ok: true,
              provider: `${isGroq ? 'Groq' : 'OpenRouter'} (${model} · .env)`,
              rawText: text,
            })
          );
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              ok: false,
              error: err instanceof Error ? err.message : 'Yerel vekil hatası',
            })
          );
        }
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), localApiProxyPlugin()],
});
