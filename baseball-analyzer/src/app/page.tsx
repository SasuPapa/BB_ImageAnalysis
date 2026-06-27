"use client";

import { useState, useRef } from "react";
import styles from "./page.module.css";
import VideoAnalyzer, { AnalysisMetrics } from "../components/VideoAnalyzer";

type AnalysisMode = "batting" | "pitching";

export default function Home() {
  const [mode, setMode] = useState<AnalysisMode>("batting");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [metrics, setMetrics] = useState<AnalysisMetrics | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      setVideoFile(file);
      setVideoUrl(URL.createObjectURL(file));
      startAnalysis();
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('video/')) {
        setVideoFile(file);
        setVideoUrl(URL.createObjectURL(file));
        startAnalysis();
      } else {
        alert("動画ファイルのみアップロード可能です。");
      }
    }
  };

  const startAnalysis = () => {
    setIsAnalyzing(true);
    setShowResults(false);
    setMetrics(null);
  };

  const handleAnalysisComplete = (newMetrics: AnalysisMetrics) => {
    setMetrics(newMetrics);
    setIsAnalyzing(false);
    setShowResults(true);
  };

  const reset = () => {
    setVideoFile(null);
    setVideoUrl(null);
    setIsAnalyzing(false);
    setShowResults(false);
    setMetrics(null);
  };

  const generateFeedback = () => {
    const good: string[] = [];
    const improve: string[] = [];

    if (!metrics) return { good, improve };

    if (mode === "batting") {
      // バッティング用フィードバック
      if (metrics.maxHeadMovement < 0.05) {
        good.push("インパクトの瞬間まで頭（目線）のブレが少なく、ボールをしっかり見極められています。");
      } else {
        improve.push(`スイング中に頭がややブレやすいため（変動幅: ${(metrics.maxHeadMovement * 100).toFixed(1)}%）、軸を固定する意識を持ちましょう。`);
        good.push("思い切りの良いフルスイングができています。");
      }

      if (metrics.maxStanceWidth > 0.15) {
        good.push(`スタンスが広く（幅: ${(metrics.maxStanceWidth * 100).toFixed(1)}%）、下半身の土台が安定しており力強いスイングが可能です。`);
        improve.push("下半身の強さを活かすため、上半身が早く開かないように注意しましょう。");
      } else {
        improve.push(`スタンスがやや狭い傾向にあります（幅: ${(metrics.maxStanceWidth * 100).toFixed(1)}%）。もう少し広げて下半身を安定させましょう。`);
        good.push("コンパクトな構えから鋭いスイングが始動できています。");
      }

      if (good.length < 3) good.push("トップの位置が安定しており、スムーズな体重移動が実現できています。");
      if (improve.length < 3) improve.push("フォロースルーがやや小さいため、より大きく振り抜くことを意識しましょう。");
    } else {
      // ピッチング用フィードバック
      // 腕の高さ（リリースポイント）
      if (metrics.maxHandHeight < 0.25) {
        good.push("リリースポイントが高く、角度のあるボールが投げられています。");
      } else {
        good.push("腕の振りがコンパクトで、コントロールの安定しやすいフォームです。");
        improve.push("もし球威を上げたい場合は、リリースポイントを少し高くする意識を持ってみましょう。");
      }

      // ストライド幅
      if (metrics.maxStanceWidth > 0.4) {
        good.push(`ストライド（踏み出し幅）が広く（幅: ${(metrics.maxStanceWidth * 100).toFixed(1)}%）、下半身のパワーをボールに伝えられています。`);
      } else {
        improve.push(`ストライドがやや狭いため（幅: ${(metrics.maxStanceWidth * 100).toFixed(1)}%）、踏み出し足をもう少し前に出すと球威が増す可能性があります。`);
      }

      // 頭のブレ
      if (metrics.maxHeadMovement < 0.08) {
        good.push("投球動作中の頭のブレが少なく、制球力が安定するフォームです。");
      } else {
        improve.push("リリースに向けて頭がブレやすいため、リリースポイントを安定させるために軸を意識しましょう。");
      }

      if (good.length < 3) good.push("体重移動がスムーズに行われています。");
      if (improve.length < 3) improve.push("グラブを持つ手の引き込みを強くすることで、さらに腕の振りが鋭くなります。");
    }

    return { good, improve };
  };

  const { good, improve } = generateFeedback();

  return (
    <main className={styles.container}>
      <header className={`${styles.header} animate-fade-in`}>
        <h1 className="title">AI {mode === "batting" ? "Batting" : "Pitching"} Analyzer</h1>
        <p className={styles.subtitle}>
          最新のAIがあなたの{mode === "batting" ? "バッティング" : "ピッチング"}フォームを精密に解析します
        </p>
      </header>

      {!videoFile && !isAnalyzing && !showResults && (
        <div className="animate-fade-in" style={{ width: '100%', maxWidth: '600px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {/* モード選択トグル */}
          <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', background: 'rgba(255,255,255,0.05)', padding: '0.5rem', borderRadius: '30px' }}>
            <button 
              onClick={() => setMode("batting")}
              style={{
                padding: '0.8rem 2rem',
                borderRadius: '25px',
                border: 'none',
                background: mode === "batting" ? 'var(--accent-color)' : 'transparent',
                color: mode === "batting" ? '#000' : 'var(--text-primary)',
                fontWeight: 'bold',
                transition: 'all 0.3s ease'
              }}
            >
              🏏 バッティング
            </button>
            <button 
              onClick={() => setMode("pitching")}
              style={{
                padding: '0.8rem 2rem',
                borderRadius: '25px',
                border: 'none',
                background: mode === "pitching" ? 'var(--accent-color)' : 'transparent',
                color: mode === "pitching" ? '#000' : 'var(--text-primary)',
                fontWeight: 'bold',
                transition: 'all 0.3s ease'
              }}
            >
              ⚾ ピッチング
            </button>
          </div>

          <div 
            className={styles.uploadSection}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <div className={styles.uploadIcon}>{mode === "batting" ? "🏏" : "⚾"}</div>
            <p className={styles.uploadText}>動画をドラッグ＆ドロップするか、クリックして選択</p>
            <p className={styles.uploadSubtext}>対応フォーマット: MP4, MOV, WebM</p>
            <input 
              type="file" 
              accept="video/*" 
              className={styles.hiddenInput} 
              ref={fileInputRef}
              onChange={handleFileChange}
            />
          </div>
        </div>
      )}

      {isAnalyzing && videoUrl && (
        <div className={`${styles.analyzingContainer} animate-fade-in`} style={{ width: '100%', maxWidth: '800px' }}>
          <h2 className={styles.analyzingText} style={{ marginBottom: '2rem' }}>
            <span className={styles.spinner} style={{ display: 'inline-block', width: '20px', height: '20px', borderWidth: '2px', marginRight: '10px' }}></span>
            AIが骨格座標と{mode === "batting" ? "スイング" : "投球"}軌道を解析中...
          </h2>
          <VideoAnalyzer videoUrl={videoUrl} onAnalysisComplete={handleAnalysisComplete} />
        </div>
      )}

      {showResults && (
        <div className={`${styles.resultsContainer} animate-fade-in`}>
          <div className={styles.videoSection}>
            {videoUrl && (
              <VideoAnalyzer videoUrl={videoUrl} />
            )}
          </div>
          <div className={styles.analysisSection}>
            <div className={`glass-panel ${styles.card} ${styles.goodCard}`}>
              <h3 className={styles.cardTitle}>
                <span>✨</span> 良い点 (Good Points)
              </h3>
              <ul className={styles.cardList}>
                {good.map((text, i) => (
                  <li key={i}>{text}</li>
                ))}
              </ul>
            </div>
            
            <div className={`glass-panel ${styles.card} ${styles.improveCard}`}>
              <h3 className={styles.cardTitle}>
                <span>💡</span> 改善点 (Areas for Improvement)
              </h3>
              <ul className={styles.cardList}>
                {improve.map((text, i) => (
                  <li key={i}>{text}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {showResults && (
        <button onClick={reset} className={`${styles.resetBtn} animate-fade-in animate-delay-2`}>
          別の動画を解析する
        </button>
      )}
    </main>
  );
}
