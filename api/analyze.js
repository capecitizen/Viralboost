export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })
  try {
    const { frames = [], platform = 'TikTok', niches = [], duration = 0, fileName = '' } = req.body || {}
    if (!frames.length) return res.status(400).json({ error: 'No frames received' })

    const prompt = `You are a short-form video strategist. Analyze these frames from one video in order.
Platform: ${platform}
Creator niches: ${niches.join(', ') || 'general'}
Duration seconds: ${duration}
File name: ${fileName}

Return ONLY valid JSON with this exact shape:
{
  "summary": "what the video appears to show in 1-2 sentences",
  "hookScore": 0,
  "hookFeedback": "judge the first frame/hook honestly",
  "titles": ["title 1", "title 2", "title 3"],
  "description": "ready-to-post caption for ${platform}",
  "hashtags": ["#tag1", "#tag2"],
  "bestTime": "best day and time range to post on ${platform}, with timezone note",
  "bestTimeReason": "why that time for this niche",
  "improvements": ["fix 1", "fix 2", "fix 3"],
  "coverText": "short text to put on the cover/thumbnail"
}
hookScore is 0-100. Give 8-12 hashtags. Be specific to what you see, do not invent audio or dialogue you cannot see.`

    const parts = [{ text: prompt }]
    for (const frame of frames.slice(0, 5)) {
      parts.push({ inlineData: { mimeType: 'image/jpeg', data: frame } })
    }

    const r = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': process.env.GEMINI_API_KEY
        },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { responseMimeType: 'application/json' }
        })
      }
    )

    const data = await r.json()
    if (!r.ok) return res.status(500).json({ error: data?.error?.message || 'Gemini failed' })

    const text = data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '{}'
    return res.status(200).json(JSON.parse(text))
  } catch (e) {
    return res.status(500).json({ error: e.message })
  }
}