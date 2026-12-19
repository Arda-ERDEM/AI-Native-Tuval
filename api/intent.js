export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Yalnızca POST desteklenir.' });
  }

  const geminiKey = process.env.GEMINI_API_KEY;
  const openrouterKey = process.env.OPENROUTER_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;

  if (!geminiKey && !openrouterKey && !groqKey) {
    return res.status(200).json({
      ok: false,
      noServerKey: true,
      error: 'Sunucuda GEMINI_API_KEY, OPENROUTER_API_KEY veya GROQ_API_KEY tanımlı değil.',
    });
  }

  const { systemPrompt = '', userPayload = '' } = req.body || {};
  if (!userPayload) {
    return res.status(400).json({ ok: false, error: 'Geçerli bir istek yükü gerekli.' });
  }

  try {
    if (geminiKey) {
      const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(geminiKey)}`;

      const upstream = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPayload }] }],
          generationConfig: { temperature: 0, responseMimeType: 'application/json' },
        }),
      });

      const data = await upstream.json();
      if (!upstream.ok) {
        return res
          .status(upstream.status)
          .json({ ok: false, error: data?.error?.message || `Gemini HTTP ${upstream.status}` });
      }
      return res.status(200).json({
        ok: true,
        provider: `Vercel Proxy · Gemini (${model})`,
        rawText: data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}',
      });
    }

    const isGroq = Boolean(groqKey);
    const endpoint = isGroq
      ? 'https://api.groq.com/openai/v1/chat/completions'
      : 'https://openrouter.ai/api/v1/chat/completions';
    const key = isGroq ? groqKey : openrouterKey;
    const model = isGroq
      ? process.env.GROQ_MODEL || 'llama-3.3-70b-versatile'
      : process.env.OPENROUTER_MODEL || 'google/gemini-2.0-flash-exp:free';

    const upstream = await fetch(endpoint, {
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

    const data = await upstream.json();
    if (!upstream.ok) {
      return res
        .status(upstream.status)
        .json({ ok: false, error: data?.error?.message || `LLM HTTP ${upstream.status}` });
    }

    return res.status(200).json({
      ok: true,
      provider: `Vercel Proxy · ${isGroq ? 'Groq' : 'OpenRouter'} (${model})`,
      rawText: data?.choices?.[0]?.message?.content || '{}',
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Sunucu vekili beklenmeyen hata.',
    });
  }
}
