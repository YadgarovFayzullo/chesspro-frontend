import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { move, fenBefore, bestMove, classification } = await req.json();

    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      // Mock response if no API key is provided
      return NextResponse.json({
        explanation: `This is a mock explanation for your ${classification.toLowerCase()} '${move}'. In a real app, OpenAI would explain why ${bestMove} was better in this position.`
      });
    }

    const prompt = `
      You are a beginner-friendly chess coach.
      Explain why the move "${move}" is a ${classification} in this position (FEN: ${fenBefore}).
      The engine suggests "${bestMove}" as the best move.
      Keep the explanation simple, tactical, and helpful for a beginner.
      Avoid deep engine lines. Focus on things like "hanging pieces", "forks", "pins", "king safety", or "development".
      Be concise (2-3 sentences max).
    `;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
        max_tokens: 150
      })
    });

    const data = await response.json();
    return NextResponse.json({ explanation: data.choices[0].message.content });

  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
