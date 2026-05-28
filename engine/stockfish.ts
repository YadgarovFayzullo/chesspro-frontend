"use client";

export interface EngineResult {
  depth: number;
  selDepth: number;
  score: number; // in centipawns
  bestMove: string;
  ponder?: string;
  info?: string;
}

export class StockfishEngine {
  private worker: Worker | null = null;
  private onResultCallback: ((result: EngineResult) => void) | null = null;
  private isReady = false;

  constructor() {
    if (typeof window !== "undefined") {
      // Use the local files we just downloaded to public/
      this.worker = new Worker("/stockfish.js");

      this.worker.onmessage = (e) => {
        this.handleMessage(e.data);
      };

      this.sendMessage("uci");
    }
  }

  private sendMessage(msg: string) {
    this.worker?.postMessage(msg);
  }

  private handleMessage(line: string) {
    if (line === "uciok") {
      this.isReady = true;
      this.sendMessage("isready");
    } else if (line === "readyok") {
      // Ready to go
    } else if (line.startsWith("info depth")) {
      const result = this.parseInfoLine(line);
      if (result && this.onResultCallback) {
        // We still call the callback for real-time updates
        this.onResultCallback(result);
      }
    } else if (line.startsWith("bestmove")) {
      // Analysis for the current 'go' command is finished
      if (this.onAnalysisComplete) {
        this.onAnalysisComplete();
        this.onAnalysisComplete = null;
      }
    }
  }

  private onAnalysisComplete: (() => void) | null = null;
  private lastResult: EngineResult | null = null;

  public analyzeAsync = async (
    fen: string,
    depth: number = 12,
  ): Promise<EngineResult> => {
    return new Promise((resolve) => {
      let latestResult: EngineResult;

      this.onResultCallback = (result) => {
        latestResult = result;
      };

      this.onAnalysisComplete = () => {
        resolve(latestResult);
      };

      this.sendMessage("stop");
      this.sendMessage(`position fen ${fen}`);
      this.sendMessage(`go depth ${depth}`);
    });
  };

  private parseInfoLine(line: string): EngineResult | null {
    const depthMatch = line.match(/depth (\d+)/);
    const scoreMatch = line.match(/score cp (-?\d+)/);
    const mateMatch = line.match(/score mate (-?\d+)/);
    const pvMatch = line.match(/pv (.+)/);

    if (!depthMatch) return null;

    let score = 0;
    if (scoreMatch) {
      score = parseInt(scoreMatch[1]);
    } else if (mateMatch) {
      // Map mate to a very high score
      const mateIn = parseInt(mateMatch[1]);
      score = mateIn > 0 ? 100000 + mateIn : -100000 + mateIn;
    } else {
      return null;
    }

    return {
      depth: parseInt(depthMatch[1]),
      selDepth: 0, // Simplified
      score: score,
      bestMove: pvMatch ? pvMatch[1].split(" ")[0] : "",
      info: line,
    };
  }

  public analyze(
    fen: string,
    depth: number = 12,
    onResult: (result: EngineResult) => void,
  ) {
    if (!this.worker) return;

    this.onResultCallback = onResult;
    this.sendMessage("stop");
    this.sendMessage(`position fen ${fen}`);
    this.sendMessage(`go depth ${depth}`);
  }

  public terminate() {
    this.worker?.terminate();
    this.worker = null;
  }
}
