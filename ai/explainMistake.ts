import { MoveAnalysis } from '@/engine/analyzeMove';

export async function explainMistake(analysis: MoveAnalysis) {
  try {
    const response = await fetch('/api/explain', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        move: analysis.move,
        fenBefore: analysis.fenBefore,
        fenAfter: analysis.fenAfter,
        bestMove: analysis.bestMove,
        classification: analysis.classification
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to fetch explanation');
    }

    const data = await response.json();
    return data.explanation;
  } catch (error) {
    console.error('AI Explanation error:', error);
    return "Failed to get AI explanation. Please check your API key.";
  }
}
