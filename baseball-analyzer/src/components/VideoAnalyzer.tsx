"use client";

import { useEffect, useRef, useState } from "react";
import { FilesetResolver, PoseLandmarker, DrawingUtils } from "@mediapipe/tasks-vision";

export interface AnalysisMetrics {
  maxStanceWidth: number;
  maxHeadMovement: number;
  maxHandHeight: number; // Added for pitching
}

interface Props {
  videoUrl: string;
  onAnalysisComplete?: (metrics: AnalysisMetrics) => void;
}

export default function VideoAnalyzer({ videoUrl, onAnalysisComplete }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const poseLandmarkerRef = useRef<PoseLandmarker | null>(null);
  
  // Metrics tracking
  const metricsRef = useRef({
    maxStanceWidth: 0,
    headPositions: [] as number[],
    maxHandHeight: 1, // Y coordinate is inverted, so 1 is lowest
  });

  useEffect(() => {
    let active = true;

    const initMediaPipe = async () => {
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
      );
      
      if (!active) return;

      const landmarker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
          delegate: "GPU"
        },
        runningMode: "VIDEO",
        numPoses: 1
      });

      if (!active) return;
      poseLandmarkerRef.current = landmarker;
      setIsLoaded(true);
    };

    initMediaPipe();

    return () => {
      active = false;
      if (poseLandmarkerRef.current) {
        poseLandmarkerRef.current.close();
      }
    };
  }, []);

  useEffect(() => {
    if (!isLoaded || !videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let animationFrameId: number;
    
    // Reset metrics on play
    metricsRef.current = { maxStanceWidth: 0, headPositions: [] };

    const renderLoop = async () => {
      if (video.readyState >= 2 && poseLandmarkerRef.current && ctx) {
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }
        
        const startTimeMs = performance.now();
        const results = poseLandmarkerRef.current.detectForVideo(video, startTimeMs);

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        if (results.landmarks && results.landmarks.length > 0) {
          const landmark = results.landmarks[0];
          
          // Track metrics
          if (landmark[27] && landmark[28]) {
            const stanceWidth = Math.abs(landmark[27].x - landmark[28].x);
            if (stanceWidth > metricsRef.current.maxStanceWidth) {
              metricsRef.current.maxStanceWidth = stanceWidth;
            }
          }
          if (landmark[0]) {
            metricsRef.current.headPositions.push(landmark[0].x);
          }
          
          // Track hand height for pitching (lowest Y is highest point)
          if (landmark[15] && landmark[16]) {
            const highestHand = Math.min(landmark[15].y, landmark[16].y);
            if (highestHand < metricsRef.current.maxHandHeight) {
              metricsRef.current.maxHandHeight = highestHand;
            }
          }

          const drawingUtils = new DrawingUtils(ctx);
          drawingUtils.drawLandmarks(landmark, {
            radius: (data) => DrawingUtils.lerp(data.from?.z || 0, -0.15, 0.1, 5, 1),
            color: "#00f0ff",
            lineWidth: 2
          });
          drawingUtils.drawConnectors(landmark, PoseLandmarker.POSE_CONNECTIONS, {
            color: "#ff3366",
            lineWidth: 3
          });
        }
      }
      
      if (!video.paused && !video.ended) {
        animationFrameId = requestAnimationFrame(renderLoop);
      }
    };

    const handlePlay = () => {
      renderLoop();
    };

    video.addEventListener("play", handlePlay);
    video.addEventListener("ended", () => {
      if (onAnalysisComplete) {
        const heads = metricsRef.current.headPositions;
        const maxHeadMovement = heads.length > 0 ? (Math.max(...heads) - Math.min(...heads)) : 0;
        
        onAnalysisComplete({
          maxStanceWidth: metricsRef.current.maxStanceWidth,
          maxHeadMovement,
          maxHandHeight: metricsRef.current.maxHandHeight
        });
      }
    });

    return () => {
      video.removeEventListener("play", handlePlay);
      cancelAnimationFrame(animationFrameId);
    };
  }, [isLoaded, onAnalysisComplete]);

  return (
    <div style={{ position: "relative", width: "100%", borderRadius: "12px", overflow: "hidden", background: "#000", boxShadow: "0 8px 24px rgba(0,0,0,0.5)" }}>
      {!isLoaded && (
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,0.7)", zIndex: 10 }}>
          <p style={{ color: "#00f0ff", fontWeight: "bold", fontSize: "1.2rem", animation: "pulse 1.5s infinite" }}>
            AIモデルを初期化中...
          </p>
        </div>
      )}
      <video
        ref={videoRef}
        src={videoUrl}
        controls
        autoPlay
        loop={!onAnalysisComplete}
        style={{ width: "100%", display: "block" }}
        crossOrigin="anonymous"
      />
      <canvas
        ref={canvasRef}
        style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none" }}
      />
    </div>
  );
}
