import React, { useRef, useEffect, useState, useMemo } from 'react';
import { 
  Play, Pause, SkipBack, SkipForward, Scissors, Trash2, 
  Volume2, VolumeX, Copy, Move, ChevronDown, Sliders, Sparkles, Clock, MoreHorizontal, Loader2, AlertCircle,
  Crop, Compass, Grid
} from 'lucide-react';
import { AspectRatio, TimelineItem, Track } from '../types/editor';
import { interpolateKeyframes } from '../utils/keyframes';

interface CanvasStageProps {
  aspectRatio: AspectRatio;
  setAspectRatio?: (ratio: AspectRatio) => void;
  currentTime: number;
  setCurrentTime: React.Dispatch<React.SetStateAction<number>>;
  duration: number;
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
  items: TimelineItem[];
  tracks?: Track[];
  selectedItemId: string | null;
  setSelectedItemId: (id: string | null) => void;
  onUpdateItem: (id: string, updates: Partial<TimelineItem>) => void;
  onSplitSelected: () => void;
  onDeleteSelected: () => void;
  onDuplicateSelected: () => void;
  canvasBg: string;
  canvasBlurBg: boolean;
  setCanvasBg?: (bg: string) => void;
  onAddItem?: (item: Omit<TimelineItem, 'id'>) => void;
}

export const CanvasStage: React.FC<CanvasStageProps> = ({
  aspectRatio,
  setAspectRatio,
  currentTime,
  setCurrentTime,
  duration,
  isPlaying,
  setIsPlaying,
  items,
  tracks,
  selectedItemId,
  setSelectedItemId,
  onUpdateItem,
  onSplitSelected,
  onDeleteSelected,
  onDuplicateSelected,
  canvasBg,
  canvasBlurBg,
  setCanvasBg,
  onAddItem,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoElementsRef = useRef<{ [url: string]: HTMLVideoElement }>({});
  const imageElementsRef = useRef<{ [url: string]: HTMLImageElement }>({});

  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isRatioDropdownOpen, setIsRatioDropdownOpen] = useState(false);

  // Dragging state on canvas
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number; itemX: number; itemY: number } | null>(null);

  // Resolution dimensions based on aspect ratio
  const dimensions = useMemo(() => {
    switch (aspectRatio) {
      case '9:16': return { width: 1080, height: 1920, displayMaxH: '60vh', aspectStyle: { aspectRatio: '9/16' } };
      case '1:1':  return { width: 1080, height: 1080, displayMaxH: '60vh', aspectStyle: { aspectRatio: '1/1' } };
      case '4:5':  return { width: 1080, height: 1350, displayMaxH: '60vh', aspectStyle: { aspectRatio: '4/5' } };
      case '21:9': return { width: 1920, height: 810, displayMaxH: '60vh', aspectStyle: { aspectRatio: '21/9' } };
      case '4:3':  return { width: 1440, height: 1080, displayMaxH: '60vh', aspectStyle: { aspectRatio: '4/3' } };
      case '16:9':
      default:     return { width: 1920, height: 1080, displayMaxH: '60vh', aspectStyle: { aspectRatio: '16/9' } };
    }
  }, [aspectRatio]);

  // Preload videos & images into cache refs and auto-detect true media duration
  useEffect(() => {
    items.forEach((item) => {
      if (!item.sourceUrl) return;

      if (item.type === 'video' || item.type === 'audio') {
        if (!videoElementsRef.current[item.sourceUrl]) {
          const video = document.createElement('video');
          video.src = item.sourceUrl;
          video.crossOrigin = 'anonymous';
          video.playsInline = true;
          video.preload = 'auto';

          const syncDuration = () => {
            let dur = video.duration;
            if (dur === Infinity) {
              const onSeek = () => {
                video.removeEventListener('seeked', onSeek);
                if (video.currentTime > 0 && isFinite(video.currentTime) && video.currentTime < 1e9) {
                  const trueDur = Math.round(video.currentTime * 10) / 10;
                  video.currentTime = 0;
                  if (trueDur > 0) {
                    items.forEach((i) => {
                      if (i.sourceUrl === item.sourceUrl && Math.abs(i.duration - trueDur) > 0.3) {
                        onUpdateItem(i.id, { duration: trueDur });
                      }
                    });
                  }
                }
              };
              video.addEventListener('seeked', onSeek);
              video.currentTime = 1e10;
            } else if (dur && isFinite(dur) && dur > 0) {
              const trueDur = Math.round(dur * 10) / 10;
              items.forEach((i) => {
                if (i.sourceUrl === item.sourceUrl && Math.abs(i.duration - trueDur) > 0.3) {
                  onUpdateItem(i.id, { duration: trueDur });
                }
              });
            }
          };

          video.onloadedmetadata = syncDuration;
          video.ondurationchange = syncDuration;

          videoElementsRef.current[item.sourceUrl] = video;
        }

        if (item.thumbnail && !imageElementsRef.current[item.thumbnail]) {
          const img = new Image();
          img.src = item.thumbnail;
          img.crossOrigin = 'anonymous';
          imageElementsRef.current[item.thumbnail] = img;
        }
      }

      // Preload image / cutout sources
      const activeImgSrc = (item.removeBackground && item.processedSourceUrl) ? item.processedSourceUrl : item.sourceUrl;
      if (activeImgSrc && !imageElementsRef.current[activeImgSrc]) {
        const img = new Image();
        img.src = activeImgSrc;
        img.crossOrigin = 'anonymous';
        imageElementsRef.current[activeImgSrc] = img;
      }
    });
  }, [items, onUpdateItem]);

  // Render canvas frame
  const drawCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = dimensions.width;
    canvas.height = dimensions.height;

    // Clear Canvas & Draw Background
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = canvasBg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Active items visible at current time
    const activeItems = items.filter(
      (item) => currentTime >= item.startTime && currentTime <= item.startTime + item.duration
    );

    // Pause videos/audios that are inactive or outside current time
    items.forEach((item) => {
      if (item.sourceUrl && (item.type === 'video' || item.type === 'audio')) {
        const vid = videoElementsRef.current[item.sourceUrl];
        if (vid) {
          const isActive = currentTime >= item.startTime && currentTime <= item.startTime + item.duration;
          if (!isActive || !isPlaying) {
            if (!vid.paused) vid.pause();
          }
        }
      }
    });

    // Draw Blur background if enabled
    if (canvasBlurBg && activeItems.some((i) => i.type === 'video' || i.type === 'image')) {
      const mainVisual = activeItems.find((i) => i.type === 'video' || i.type === 'image');
      if (mainVisual && mainVisual.sourceUrl) {
        ctx.save();
        ctx.filter = 'blur(40px) brightness(0.7)';
        if (mainVisual.type === 'video') {
          const vid = videoElementsRef.current[mainVisual.sourceUrl];
          if (vid && vid.readyState >= 2 && vid.videoWidth > 0 && vid.videoHeight > 0) {
            try {
              ctx.drawImage(vid, -50, -50, canvas.width + 100, canvas.height + 100);
            } catch (e) {
              // Ignore canvas draw error
            }
          }
        } else if (mainVisual.type === 'image') {
          const img = imageElementsRef.current[mainVisual.sourceUrl];
          if (img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
            try {
              ctx.drawImage(img, -50, -50, canvas.width + 100, canvas.height + 100);
            } catch (e) {
              // Ignore canvas draw error
            }
          }
        }
        ctx.restore();
      }
    }

    // Sort items by track layer index and filter hidden tracks
    const layerOrder: { [key: string]: number } = { video: 1, image: 1, element: 2, text: 3 };
    const sortedItems = [...activeItems]
      .filter((item) => {
        const tr = tracks?.find((t) => t.id === item.trackId);
        return !tr || tr.visible !== false;
      })
      .sort((a, b) => {
        const trackA = tracks?.find((t) => t.id === a.trackId);
        const trackB = tracks?.find((t) => t.id === b.trackId);
        const idxA = trackA?.index !== undefined ? trackA.index : (layerOrder[a.type] || 2);
        const idxB = trackB?.index !== undefined ? trackB.index : (layerOrder[b.type] || 2);
        return idxA - idxB;
      });

    sortedItems.forEach((item) => {
      ctx.save();

      // Apply blend mode
      if (item.blendMode) {
        ctx.globalCompositeOperation = item.blendMode;
      }

      const itemW = Math.max(1, (item.width / 100) * canvas.width);
      const itemH = Math.max(1, (item.height / 100) * canvas.height);
      const itemX = (item.x / 100) * canvas.width;
      const itemY = (item.y / 100) * canvas.height;

      const centerX = itemX + itemW / 2;
      const centerY = itemY + itemH / 2;

      ctx.translate(centerX, centerY);
      const totalRotation = isShiftPressed
        ? (item.rotation || 0)
        : ((item.rotation || 0) + (item.straighten || 0));
      if (totalRotation) ctx.rotate((totalRotation * Math.PI) / 180);
      ctx.scale(item.flipH ? -1 : 1, item.flipV ? -1 : 1);
      ctx.globalAlpha = item.opacity ?? 1;

      // Non-destructive Mask Shape Clipping Path
      if (item.maskShape && item.maskShape !== 'none') {
        ctx.beginPath();
        const minDim = Math.min(itemW, itemH);
        const drawX = -itemW / 2;
        const drawY = -itemH / 2;

        if (item.maskShape === 'circle') {
          ctx.arc(0, 0, minDim / 2, 0, Math.PI * 2);
        } else if (item.maskShape === 'rounded') {
          const r = minDim * 0.22;
          if (ctx.roundRect) {
            ctx.roundRect(drawX, drawY, itemW, itemH, r);
          } else {
            ctx.rect(drawX, drawY, itemW, itemH);
          }
        } else if (item.maskShape === 'star') {
          const outerR = minDim / 2;
          const innerR = outerR * 0.42;
          for (let i = 0; i < 10; i++) {
            const rad = (i * Math.PI) / 5 - Math.PI / 2;
            const radius = i % 2 === 0 ? outerR : innerR;
            const px = Math.cos(rad) * radius;
            const py = Math.sin(rad) * radius;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
        } else if (item.maskShape === 'heart') {
          const w = itemW;
          const h = itemH;
          ctx.moveTo(0, h * 0.35);
          ctx.bezierCurveTo(-w * 0.5, -h * 0.1, -w * 0.45, -h * 0.48, 0, -h * 0.22);
          ctx.bezierCurveTo(w * 0.45, -h * 0.48, w * 0.5, -h * 0.1, 0, h * 0.35);
          ctx.closePath();
        } else if (item.maskShape === 'diamond') {
          ctx.moveTo(0, -itemH / 2);
          ctx.lineTo(itemW / 2, 0);
          ctx.lineTo(0, itemH / 2);
          ctx.lineTo(-itemW / 2, 0);
          ctx.closePath();
        } else if (item.maskShape === 'hexagon') {
          const r = minDim / 2;
          for (let i = 0; i < 6; i++) {
            const rad = (i * Math.PI) / 3 - Math.PI / 6;
            const px = Math.cos(rad) * r;
            const py = Math.sin(rad) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
        }
        ctx.clip();
      }

      const f = item.filters || {};
      const brightness = isShiftPressed ? 100 : (f.brightness !== undefined ? f.brightness : 100);
      const contrast = isShiftPressed ? 100 : (f.contrast !== undefined ? f.contrast : 100);
      const saturation = isShiftPressed ? 100 : (f.saturation !== undefined ? f.saturation : 100);
      const blur = isShiftPressed ? 0 : (f.blur || 0);
      const grayscale = isShiftPressed ? 0 : (f.grayscale || 0);
      const sepia = isShiftPressed ? 0 : (f.sepia || 0);
      const hue = isShiftPressed ? 0 : (f.hueRotate || 0);

      // Extended photo tuning parameters (Exposure, Highlights, Shadows, Vibrance)
      const exposure = isShiftPressed ? 0 : (item.exposure || 0);
      const highlights = isShiftPressed ? 0 : (item.highlights || 0);
      const shadows = isShiftPressed ? 0 : (item.shadows || 0);
      const vibrance = isShiftPressed ? 0 : (item.vibrance || 0);

      const effBrightness = Math.max(0, brightness + exposure * 0.6 + shadows * 0.25);
      const effContrast = Math.max(0, contrast + highlights * 0.4 - shadows * 0.2);
      const effSaturation = Math.max(0, saturation + vibrance * 0.6);

      ctx.filter = `brightness(${effBrightness}%) contrast(${effContrast}%) saturate(${effSaturation}%) blur(${blur}px) grayscale(${grayscale}%) sepia(${sepia}%) hue-rotate(${hue}deg)`;

      const drawX = -itemW / 2;
      const drawY = -itemH / 2;

      // Calculate clip animation offset or keyframe interpolation
      const elapsedInClip = Math.max(0, currentTime - item.startTime);
      const clipDuration = item.duration || 1;
      const normalizedProgress = Math.max(0, Math.min(1, elapsedInClip / clipDuration));

      if (!isShiftPressed && item.keyframes && item.keyframes.length > 0) {
        const interp = interpolateKeyframes(item.keyframes, normalizedProgress);
        if (interp.x !== undefined || interp.y !== undefined) {
          ctx.translate(interp.x ?? 0, interp.y ?? 0);
        }
        if (interp.scale !== undefined && interp.scale !== 1) {
          ctx.scale(interp.scale, interp.scale);
        }
        if (interp.rotation !== undefined && interp.rotation !== 0) {
          ctx.rotate((interp.rotation * Math.PI) / 180);
        }
        if (interp.opacity !== undefined) {
          ctx.globalAlpha = (item.opacity ?? 1) * interp.opacity;
        }
      } else if (!isShiftPressed && item.animationPreset && item.animationPreset !== 'none') {
        const animProgress = Math.min(1, elapsedInClip / (item.animationDuration || 1));

        if (item.animationPreset === 'zoom-in') {
          const scaleFactor = 0.6 + 0.4 * Math.sin(animProgress * (Math.PI / 2));
          ctx.scale(scaleFactor, scaleFactor);
        } else if (item.animationPreset === 'bounce') {
          const bounceY = Math.abs(Math.sin(animProgress * Math.PI * 2)) * -20;
          ctx.translate(0, bounceY);
        } else if (item.animationPreset === 'shake') {
          const shakeX = (Math.random() - 0.5) * 8;
          ctx.translate(shakeX, 0);
        } else if (item.animationPreset === 'pulse') {
          const pulseScale = 1 + 0.05 * Math.sin(elapsedInClip * 4);
          ctx.scale(pulseScale, pulseScale);
        } else if (item.animationPreset === 'sparkle-spin') {
          ctx.rotate(Math.sin(elapsedInClip * 2) * 0.1);
        } else if (item.animationPreset === 'fade') {
          ctx.globalAlpha = (item.opacity ?? 1) * animProgress;
        }
      }

      // Shade presets
      let shadeExtraFilter = '';
      if (item.shadePreset === 'sunset') shadeExtraFilter = 'sepia(40%) hue-rotate(-20deg) saturate(140%)';
      else if (item.shadePreset === 'vintage') shadeExtraFilter = 'sepia(60%) contrast(110%) brightness(90%)';
      else if (item.shadePreset === 'emerald') shadeExtraFilter = 'hue-rotate(80deg) saturate(130%)';
      else if (item.shadePreset === 'bw') shadeExtraFilter = 'grayscale(100%) contrast(120%)';
      else if (item.shadePreset === 'bloom') shadeExtraFilter = 'brightness(115%) contrast(90%) saturate(120%)';
      else if (item.shadePreset === 'cyberpunk') shadeExtraFilter = 'hue-rotate(180deg) contrast(140%) saturate(160%)';
      else if (item.shadePreset === 'warm') shadeExtraFilter = 'sepia(20%) saturate(120%) brightness(105%)';

      if (shadeExtraFilter) {
        ctx.filter = `${ctx.filter} ${shadeExtraFilter}`;
      }

      // Drop shadow depth
      if (item.shadowDepth) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
        ctx.shadowBlur = item.shadowDepth;
        ctx.shadowOffsetY = item.shadowDepth / 2;
      }

      if ((item.type === 'video' || item.type === 'audio') && item.sourceUrl) {
        const vid = videoElementsRef.current[item.sourceUrl];
        let drawn = false;

        if (vid) {
          const clipTime = item.trimStart + (currentTime - item.startTime) * (item.speed || 1);
          if (Math.abs(vid.currentTime - clipTime) > 0.15) {
            try {
              vid.currentTime = Math.max(0, clipTime);
            } catch (e) {
              // Ignore seek before metadata
            }
          }
          vid.muted = item.muted || isMuted;

          // Calculate target volume with optional fade in/out effects
          let calculatedVolume = (item.volume ?? 1) * volume;
          if (isNaN(calculatedVolume)) calculatedVolume = 1;

          if (item.fadeInOut) {
            const elapsedInClip = currentTime - item.startTime;
            const fadeInDuration = item.fadeIn || 1;
            const fadeOutDuration = item.fadeOut || 1;
            const remainingInClip = item.duration - elapsedInClip;

            if (elapsedInClip < fadeInDuration && fadeInDuration > 0) {
              calculatedVolume *= Math.max(0, elapsedInClip / fadeInDuration);
            } else if (remainingInClip < fadeOutDuration && fadeOutDuration > 0) {
              calculatedVolume *= Math.max(0, remainingInClip / fadeOutDuration);
            }
          }

          // HTMLMediaElement volume MUST be clamped between 0.0 and 1.0 to prevent IndexSizeError
          const safeVolume = Math.max(0, Math.min(1, calculatedVolume));
          try {
            vid.volume = safeVolume;
          } catch (volErr) {
            // Ignore volume errors gracefully
          }

          if (isPlaying && vid.paused) {
            vid.play().catch(() => {});
          } else if (!isPlaying && !vid.paused) {
            vid.pause();
          }

          if (item.type === 'video' && vid.readyState >= 1 && vid.videoWidth > 0 && vid.videoHeight > 0) {
            try {
              const radius = Math.max(0, Math.min(Math.min(itemW, itemH) / 2, item.borderRadius || 0));
              if (radius > 0) {
                ctx.save();
                ctx.beginPath();
                if (ctx.roundRect) {
                  try {
                    ctx.roundRect(drawX, drawY, itemW, itemH, radius);
                  } catch {
                    ctx.rect(drawX, drawY, itemW, itemH);
                  }
                } else {
                  ctx.rect(drawX, drawY, itemW, itemH);
                }
                ctx.clip();
                ctx.drawImage(vid, drawX, drawY, itemW, itemH);
                ctx.restore();
              } else {
                ctx.drawImage(vid, drawX, drawY, itemW, itemH);
              }
              drawn = true;
            } catch (err) {
              // Ignore canvas draw exception
            }
          }
        }

        // Thumbnail fallback if video element hasn't loaded video frames yet
        if (item.type === 'video' && !drawn && item.thumbnail) {
          const thumbImg = imageElementsRef.current[item.thumbnail];
          if (thumbImg && thumbImg.complete && thumbImg.naturalWidth > 0 && thumbImg.naturalHeight > 0) {
            try {
              const radius = Math.max(0, Math.min(Math.min(itemW, itemH) / 2, item.borderRadius || 0));
              if (radius > 0) {
                ctx.save();
                ctx.beginPath();
                if (ctx.roundRect) {
                  try {
                    ctx.roundRect(drawX, drawY, itemW, itemH, radius);
                  } catch {
                    ctx.rect(drawX, drawY, itemW, itemH);
                  }
                } else {
                  ctx.rect(drawX, drawY, itemW, itemH);
                }
                ctx.clip();
                ctx.drawImage(thumbImg, drawX, drawY, itemW, itemH);
                ctx.restore();
              } else {
                ctx.drawImage(thumbImg, drawX, drawY, itemW, itemH);
              }
              drawn = true;
            } catch (err) {
              // Ignore
            }
          }
        }
      } else if ((item.type === 'image' || (item.removeBackground && item.processedSourceUrl)) && item.sourceUrl) {
        const activeSrc = (item.removeBackground && item.processedSourceUrl) ? item.processedSourceUrl : item.sourceUrl;
        if (!imageElementsRef.current[activeSrc]) {
          const img = new Image();
          img.src = activeSrc;
          img.crossOrigin = 'anonymous';
          imageElementsRef.current[activeSrc] = img;
        }

        const img = imageElementsRef.current[activeSrc];
        if (img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
          try {
            // Source crop rect calculation
            const cX = isShiftPressed ? 0 : Math.max(0, Math.min(100, item.cropX ?? 0));
            const cY = isShiftPressed ? 0 : Math.max(0, Math.min(100, item.cropY ?? 0));
            const cW = isShiftPressed ? 100 : Math.max(1, Math.min(100 - cX, item.cropWidth ?? 100));
            const cH = isShiftPressed ? 100 : Math.max(1, Math.min(100 - cY, item.cropHeight ?? 100));

            const sx = (cX / 100) * img.naturalWidth;
            const sy = (cY / 100) * img.naturalHeight;
            const sW = (cW / 100) * img.naturalWidth;
            const sH = (cH / 100) * img.naturalHeight;

            // Rounded corners clipping
            const radius = Math.max(0, Math.min(Math.min(itemW, itemH) / 2, item.borderRadius || 0));
            if (radius > 0) {
              ctx.save();
              ctx.beginPath();
              if (ctx.roundRect) {
                try {
                  ctx.roundRect(drawX, drawY, itemW, itemH, radius);
                } catch {
                  ctx.rect(drawX, drawY, itemW, itemH);
                }
              } else {
                ctx.rect(drawX, drawY, itemW, itemH);
              }
              ctx.clip();
              ctx.drawImage(img, sx, sy, sW, sH, drawX, drawY, itemW, itemH);
              ctx.restore();
            } else {
              ctx.drawImage(img, sx, sy, sW, sH, drawX, drawY, itemW, itemH);
            }

            // Vignette effect overlay
            if (item.vignetteEffect && itemW > 0) {
              try {
                const r0 = Math.max(0, itemW * 0.3);
                const r1 = Math.max(0.1, itemW * 0.7);
                const radGrad = ctx.createRadialGradient(0, 0, r0, 0, 0, r1);
                radGrad.addColorStop(0, 'rgba(0,0,0,0)');
                radGrad.addColorStop(1, 'rgba(0,0,0,0.6)');
                ctx.fillStyle = radGrad;
                ctx.fillRect(drawX, drawY, itemW, itemH);
              } catch {
                // Ignore radial gradient errors
              }
            }

            // Animated Sparkle Overlays
            if (item.sparklesEffect) {
              const timeVal = elapsedInClip * 3;
              const sparkles = [
                { x: drawX + itemW * 0.2, y: drawY + itemH * 0.2, size: 8 + Math.sin(timeVal) * 4 },
                { x: drawX + itemW * 0.8, y: drawY + itemH * 0.3, size: 10 + Math.cos(timeVal * 1.5) * 5 },
                { x: drawX + itemW * 0.5, y: drawY + itemH * 0.7, size: 7 + Math.sin(timeVal * 2) * 3 },
                { x: drawX + itemW * 0.3, y: drawY + itemH * 0.8, size: 9 + Math.cos(timeVal * 0.8) * 4 },
              ];

              ctx.save();
              ctx.shadowColor = '#fbbf24';
              ctx.shadowBlur = 10;
              ctx.fillStyle = '#fef08a';
              sparkles.forEach((s) => {
                ctx.beginPath();
                const radius = Math.max(1, s.size);
                ctx.arc(s.x, s.y, radius, 0, Math.PI * 2);
                ctx.fill();
              });
              ctx.restore();
            }
          } catch {
            // Ignore image draw errors
          }
        }
      } else if (item.type === 'text' && item.text) {
        if (item.backgroundColor) {
          ctx.fillStyle = item.backgroundColor;
          ctx.fillRect(drawX, drawY, itemW, itemH);
        }

        ctx.font = `${item.bold ? 'bold ' : ''}${item.italic ? 'italic ' : ''}${item.fontSize || 32}px ${item.fontFamily || 'sans-serif'}`;
        ctx.fillStyle = item.textColor || '#ffffff';
        ctx.textAlign = (item.textAlign as CanvasTextAlign) || 'center';
        ctx.textBaseline = 'middle';

        if (item.shadowColor) {
          ctx.shadowColor = item.shadowColor;
          ctx.shadowBlur = item.shadowBlur || 8;
        }

        const textX = item.textAlign === 'left' ? drawX + 10 : item.textAlign === 'right' ? drawX + itemW - 10 : 0;
        ctx.fillText(item.text, textX, 0);
      } else if (item.type === 'element') {
        const themeAccent = typeof window !== 'undefined'
          ? (getComputedStyle(document.documentElement).getPropertyValue('--color-accent').trim() || '#9fe870')
          : '#9fe870';
        ctx.fillStyle = item.backgroundColor || themeAccent;
        ctx.beginPath();
        if (ctx.roundRect) {
          try {
            ctx.roundRect(drawX, drawY, itemW, itemH, 12);
          } catch {
            ctx.rect(drawX, drawY, itemW, itemH);
          }
        } else {
          ctx.rect(drawX, drawY, itemW, itemH);
        }
        ctx.fill();

        if (item.text) {
          ctx.font = `bold ${item.fontSize || 22}px system-ui, sans-serif`;
          ctx.fillStyle = item.textColor || '#000000';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(item.text, 0, 0);
        }
      }

      ctx.restore();
    });
  };

  // Track Shift Key state for Compare Before/After feature
  const [isShiftPressed, setIsShiftPressed] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Shift') setIsShiftPressed(true);
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') setIsShiftPressed(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Continuous animation loop for smooth video player playback
  useEffect(() => {
    let animId: number;
    const renderLoop = () => {
      drawCanvas();
      if (isPlaying) {
        animId = requestAnimationFrame(renderLoop);
      }
    };
    renderLoop();
    return () => cancelAnimationFrame(animId);
  }, [currentTime, isPlaying, items, dimensions, canvasBg, canvasBlurBg, isMuted, volume, isShiftPressed]);

  // Handle Dragging Canvas Item
  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * 100;
    const clickY = ((e.clientY - rect.top) / rect.height) * 100;

    const visibleItems = items.filter(
      (i) => currentTime >= i.startTime && currentTime <= i.startTime + i.duration
    );

    const hit = visibleItems.reverse().find((item) => {
      return (
        clickX >= item.x &&
        clickX <= item.x + item.width &&
        clickY >= item.y &&
        clickY <= item.y + item.height
      );
    });

    if (hit) {
      setSelectedItemId(hit.id);
      setIsDragging(true);
      setDragStart({ x: clickX, y: clickY, itemX: hit.x, itemY: hit.y });
    } else {
      setSelectedItemId(null);
    }
  };

  // State for corner resizing
  const [resizingCorner, setResizingCorner] = useState<string | null>(null);
  const [resizeStart, setResizeStart] = useState<{
    x: number;
    y: number;
    itemX: number;
    itemY: number;
    itemW: number;
    itemH: number;
  } | null>(null);

  // State for crop handle dragging
  const [croppingHandle, setCroppingHandle] = useState<string | null>(null);
  const [cropDragStart, setCropDragStart] = useState<{
    x: number;
    y: number;
    cropX: number;
    cropY: number;
    cropWidth: number;
    cropHeight: number;
  } | null>(null);

  const handleCornerMouseDown = (e: React.MouseEvent, corner: string) => {
    e.stopPropagation();
    e.preventDefault();
    if (!containerRef.current || !selectedItem) return;
    const rect = containerRef.current.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * 100;
    const clickY = ((e.clientY - rect.top) / rect.height) * 100;

    setResizingCorner(corner);
    setResizeStart({
      x: clickX,
      y: clickY,
      itemX: selectedItem.x,
      itemY: selectedItem.y,
      itemW: selectedItem.width,
      itemH: selectedItem.height,
    });
  };

  const handleCropHandleMouseDown = (e: React.MouseEvent, handle: string) => {
    e.stopPropagation();
    e.preventDefault();
    if (!containerRef.current || !selectedItem) return;
    const rect = containerRef.current.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * 100;
    const clickY = ((e.clientY - rect.top) / rect.height) * 100;

    setCroppingHandle(handle);
    setCropDragStart({
      x: clickX,
      y: clickY,
      cropX: selectedItem.cropX ?? 0,
      cropY: selectedItem.cropY ?? 0,
      cropWidth: selectedItem.cropWidth ?? 100,
      cropHeight: selectedItem.cropHeight ?? 100,
    });
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const currentX = ((e.clientX - rect.left) / rect.width) * 100;
    const currentY = ((e.clientY - rect.top) / rect.height) * 100;

    if (croppingHandle && cropDragStart && selectedItemId) {
      const currentSelectedItem = items.find((i) => i.id === selectedItemId);
      if (!currentSelectedItem) return;

      const deltaXPercent = ((currentX - cropDragStart.x) / (currentSelectedItem.width || 1)) * 100;
      const deltaYPercent = ((currentY - cropDragStart.y) / (currentSelectedItem.height || 1)) * 100;

      let newX = cropDragStart.cropX;
      let newY = cropDragStart.cropY;
      let newW = cropDragStart.cropWidth;
      let newH = cropDragStart.cropHeight;

      if (croppingHandle === 'top-left') {
        newX = Math.max(0, Math.min(cropDragStart.cropX + cropDragStart.cropWidth - 10, cropDragStart.cropX + deltaXPercent));
        newY = Math.max(0, Math.min(cropDragStart.cropY + cropDragStart.cropHeight - 10, cropDragStart.cropY + deltaYPercent));
        newW = cropDragStart.cropWidth - (newX - cropDragStart.cropX);
        newH = cropDragStart.cropHeight - (newY - cropDragStart.cropY);
      } else if (croppingHandle === 'top-right') {
        newY = Math.max(0, Math.min(cropDragStart.cropY + cropDragStart.cropHeight - 10, cropDragStart.cropY + deltaYPercent));
        newW = Math.max(10, Math.min(100 - cropDragStart.cropX, cropDragStart.cropWidth + deltaXPercent));
        newH = cropDragStart.cropHeight - (newY - cropDragStart.cropY);
      } else if (croppingHandle === 'bottom-left') {
        newX = Math.max(0, Math.min(cropDragStart.cropX + cropDragStart.cropWidth - 10, cropDragStart.cropX + deltaXPercent));
        newW = cropDragStart.cropWidth - (newX - cropDragStart.cropX);
        newH = Math.max(10, Math.min(100 - cropDragStart.cropY, cropDragStart.cropHeight + deltaYPercent));
      } else if (croppingHandle === 'bottom-right') {
        newW = Math.max(10, Math.min(100 - cropDragStart.cropX, cropDragStart.cropWidth + deltaXPercent));
        newH = Math.max(10, Math.min(100 - cropDragStart.cropY, cropDragStart.cropHeight + deltaYPercent));
      } else if (croppingHandle === 'top') {
        newY = Math.max(0, Math.min(cropDragStart.cropY + cropDragStart.cropHeight - 10, cropDragStart.cropY + deltaYPercent));
        newH = cropDragStart.cropHeight - (newY - cropDragStart.cropY);
      } else if (croppingHandle === 'bottom') {
        newH = Math.max(10, Math.min(100 - cropDragStart.cropY, cropDragStart.cropHeight + deltaYPercent));
      } else if (croppingHandle === 'left') {
        newX = Math.max(0, Math.min(cropDragStart.cropX + cropDragStart.cropWidth - 10, cropDragStart.cropX + deltaXPercent));
        newW = cropDragStart.cropWidth - (newX - cropDragStart.cropX);
      } else if (croppingHandle === 'right') {
        newW = Math.max(10, Math.min(100 - cropDragStart.cropX, cropDragStart.cropWidth + deltaXPercent));
      }

      onUpdateItem(selectedItemId, {
        cropX: Math.round(newX),
        cropY: Math.round(newY),
        cropWidth: Math.round(newW),
        cropHeight: Math.round(newH),
      });
      return;
    }

    if (resizingCorner && resizeStart && selectedItemId) {
      const deltaX = currentX - resizeStart.x;
      const deltaY = currentY - resizeStart.y;

      let newX = resizeStart.itemX;
      let newY = resizeStart.itemY;
      let newW = resizeStart.itemW;
      let newH = resizeStart.itemH;

      if (resizingCorner === 'bottom-right') {
        newW = Math.max(10, Math.min(200, resizeStart.itemW + deltaX));
        newH = Math.max(10, Math.min(200, resizeStart.itemH + deltaY));
      } else if (resizingCorner === 'bottom-left') {
        newW = Math.max(10, Math.min(200, resizeStart.itemW - deltaX));
        newH = Math.max(10, Math.min(200, resizeStart.itemH + deltaY));
        newX = resizeStart.itemX + (resizeStart.itemW - newW);
      } else if (resizingCorner === 'top-right') {
        newW = Math.max(10, Math.min(200, resizeStart.itemW + deltaX));
        newH = Math.max(10, Math.min(200, resizeStart.itemH - deltaY));
        newY = resizeStart.itemY + (resizeStart.itemH - newH);
      } else if (resizingCorner === 'top-left') {
        newW = Math.max(10, Math.min(200, resizeStart.itemW - deltaX));
        newH = Math.max(10, Math.min(200, resizeStart.itemH - deltaY));
        newX = resizeStart.itemX + (resizeStart.itemW - newW);
        newY = resizeStart.itemY + (resizeStart.itemH - newH);
      }

      onUpdateItem(selectedItemId, { x: newX, y: newY, width: newW, height: newH });
      return;
    }

    if (!isDragging || !dragStart || !selectedItemId) return;

    const deltaX = currentX - dragStart.x;
    const deltaY = currentY - dragStart.y;

    const newX = Math.max(-50, Math.min(100, dragStart.itemX + deltaX));
    const newY = Math.max(-50, Math.min(100, dragStart.itemY + deltaY));

    onUpdateItem(selectedItemId, { x: newX, y: newY });
  };

  const handleCanvasMouseUp = () => {
    setIsDragging(false);
    setDragStart(null);
    setResizingCorner(null);
    setResizeStart(null);
    setCroppingHandle(null);
    setCropDragStart(null);
  };

  // Format Timecode: 00:04.12
  const formatTimecode = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    const ms = Math.floor((sec % 1) * 100);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  };

  const selectedItem = items.find((i) => i.id === selectedItemId);

  const ratioLabels: { ratio: AspectRatio; name: string }[] = [
    { ratio: '16:9', name: '16:9 Wide Landscape (YouTube)' },
    { ratio: '9:16', name: '9:16 Portrait (TikTok & Reels)' },
    { ratio: '1:1',  name: '1:1 Square (Instagram Post)' },
    { ratio: '4:5',  name: '4:5 Social Portrait' },
    { ratio: '21:9', name: '21:9 Ultrawide Cinema' },
  ];

  return (
    <div className="flex-1 h-full bg-canvas-backdrop flex flex-col items-center justify-between p-4 overflow-hidden select-none relative">
      {/* Canvas Viewport Area */}
      <div className="flex-1 w-full flex flex-col items-center justify-center min-h-0 relative py-2">
        {/* Main Video Frame Wrapper */}
        <div
          ref={containerRef}
          onMouseDown={handleCanvasMouseDown}
          onMouseMove={handleCanvasMouseMove}
          onMouseUp={handleCanvasMouseUp}
          onMouseLeave={handleCanvasMouseUp}
          className="relative shadow-2xl rounded-2xl overflow-hidden border border-gray-900/10 ring-1 ring-black/5 bg-black cursor-crosshair group transition-all duration-200"
          style={{
            ...dimensions.aspectStyle,
            maxHeight: dimensions.displayMaxH,
            maxWidth: '100%',
          }}
        >
          <canvas ref={canvasRef} className="w-full h-full block" />

          {/* Selected Item Bounding Box Overlay with Corner & Edge Handles */}
          {selectedItem && currentTime >= selectedItem.startTime && currentTime <= selectedItem.startTime + selectedItem.duration && (
            <div
              className="absolute border-2 border-[var(--color-accent)] pointer-events-none rounded transition-transform duration-75 shadow-xs"
              style={{
                left: `${selectedItem.x}%`,
                top: `${selectedItem.y}%`,
                width: `${selectedItem.width}%`,
                height: `${selectedItem.height}%`,
                transform: `rotate(${selectedItem.rotation || 0}deg)`,
              }}
            >
              {/* Item Label Badge */}
              <div className="absolute -top-7 left-0 bg-black/90 text-theme-accent text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow-md flex items-center space-x-1.5 border border-[var(--color-accent)]/30 backdrop-blur-xs whitespace-nowrap">
                <Move className="w-3 h-3 text-theme-accent" />
                <span className="truncate max-w-[120px]">{selectedItem.name}</span>
              </div>

              {/* Background Removal Processing Indicator Overlay */}
              {selectedItem.isProcessingBg && (
                <div className="absolute inset-0 bg-black/60 backdrop-blur-xs rounded flex flex-col items-center justify-center p-2 text-center text-white z-20 pointer-events-auto">
                  <Loader2 className="w-5 h-5 text-theme-accent animate-spin mb-1" />
                  <span className="text-[10px] font-black tracking-wider uppercase text-theme-accent">Removing Background</span>
                  <span className="text-[9px] text-gray-300 font-medium">Processing WASM AI model...</span>
                </div>
              )}

              {/* Background Removal Error Overlay */}
              {selectedItem.bgError && !selectedItem.isProcessingBg && (
                <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-rose-900/90 text-rose-100 text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-lg border border-rose-500 flex items-center space-x-1 z-20 whitespace-nowrap">
                  <AlertCircle className="w-3 h-3 text-rose-300" />
                  <span>{selectedItem.bgError}</span>
                </div>
              )}

              {/* 4 Corner Resize Handles */}
              <div
                onMouseDown={(e) => handleCornerMouseDown(e, 'top-left')}
                className="w-3.5 h-3.5 bg-white border-2 border-black rounded-full absolute -top-1.75 -left-1.75 shadow-sm pointer-events-auto cursor-nwse-resize hover:scale-125 transition-transform"
                title="Resize clip"
              />
              <div
                onMouseDown={(e) => handleCornerMouseDown(e, 'top-right')}
                className="w-3.5 h-3.5 bg-white border-2 border-black rounded-full absolute -top-1.75 -right-1.75 shadow-sm pointer-events-auto cursor-nesw-resize hover:scale-125 transition-transform"
                title="Resize clip"
              />
              <div
                onMouseDown={(e) => handleCornerMouseDown(e, 'bottom-left')}
                className="w-3.5 h-3.5 bg-white border-2 border-black rounded-full absolute -bottom-1.75 -left-1.75 shadow-sm pointer-events-auto cursor-nesw-resize hover:scale-125 transition-transform"
                title="Resize clip"
              />
              <div
                onMouseDown={(e) => handleCornerMouseDown(e, 'bottom-right')}
                className="w-3.5 h-3.5 bg-white border-2 border-black rounded-full absolute -bottom-1.75 -right-1.75 shadow-sm pointer-events-auto cursor-nwse-resize hover:scale-125 transition-transform"
                title="Resize clip"
              />

              {/* 4 Edge Mid Handles */}
              <div className="w-2.5 h-2.5 bg-theme-accent border border-black rounded-xs absolute -top-1.25 left-1/2 -translate-x-1/2 shadow-xs" />
              <div className="w-2.5 h-2.5 bg-theme-accent border border-black rounded-xs absolute -bottom-1.25 left-1/2 -translate-x-1/2 shadow-xs" />
              <div className="w-2.5 h-2.5 bg-theme-accent border border-black rounded-xs absolute top-1/2 -left-1.25 -translate-y-1/2 shadow-xs" />
              <div className="w-2.5 h-2.5 bg-theme-accent border border-black rounded-xs absolute top-1/2 -right-1.25 -translate-y-1/2 shadow-xs" />
            </div>
          )}

          {/* Horizon Grid Overlay for Straightening */}
          {selectedItem && selectedItem.straighten !== undefined && selectedItem.straighten !== 0 && (
            <div className="absolute inset-0 pointer-events-none z-20 flex flex-col justify-between p-2">
              <div className="w-full h-full border border-[var(--color-accent)]/40 grid grid-cols-6 grid-rows-6">
                {Array.from({ length: 25 }).map((_, i) => (
                  <div key={i} className="border-r border-b border-[var(--color-accent)]/20" />
                ))}
              </div>
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/80 text-theme-accent font-mono font-bold text-[10px] px-2.5 py-1 rounded-full shadow-lg border border-[var(--color-accent)]/40 backdrop-blur-xs flex items-center space-x-1">
                <Compass className="w-3 h-3 text-theme-accent" />
                <span>Straighten Angle: {selectedItem.straighten > 0 ? `+${selectedItem.straighten}°` : `${selectedItem.straighten}°`}</span>
              </div>
            </div>
          )}

          {/* Crop Mode Bounding Box & Handles Overlay */}
          {selectedItem && selectedItem.isCropping && (
            <div
              className="absolute border-2 border-dashed border-[var(--color-accent)] pointer-events-auto rounded shadow-xl z-20"
              style={{
                left: `${selectedItem.x + ((selectedItem.cropX || 0) / 100) * selectedItem.width}%`,
                top: `${selectedItem.y + ((selectedItem.cropY || 0) / 100) * selectedItem.height}%`,
                width: `${((selectedItem.cropWidth || 100) / 100) * selectedItem.width}%`,
                height: `${((selectedItem.cropHeight || 100) / 100) * selectedItem.height}%`,
                transform: `rotate(${(selectedItem.rotation || 0) + (selectedItem.straighten || 0)}deg)`,
              }}
            >
              {/* 3x3 Rule-of-Thirds Grid */}
              <div className="w-full h-full grid grid-cols-3 grid-rows-3 pointer-events-none opacity-60">
                <div className="border-r border-b border-white/60" />
                <div className="border-r border-b border-white/60" />
                <div className="border-b border-white/60" />
                <div className="border-r border-b border-white/60" />
                <div className="border-r border-b border-white/60" />
                <div className="border-b border-white/60" />
                <div className="border-r border-white/60" />
                <div className="border-r border-white/60" />
                <div />
              </div>

              {/* Badge */}
              <div className="absolute -top-6 left-0 bg-theme-accent text-theme-accent-contrast font-extrabold text-[9px] px-2 py-0.5 rounded-md shadow-md uppercase tracking-wider flex items-center space-x-1">
                <Crop className="w-3 h-3" />
                <span>Crop Mode</span>
              </div>

              {/* 4 Corner Grips */}
              <div
                onMouseDown={(e) => handleCropHandleMouseDown(e, 'top-left')}
                className="w-4 h-4 bg-theme-accent border-2 border-black rounded-xs absolute -top-2 -left-2 shadow-md cursor-nwse-resize hover:scale-125 transition-transform"
              />
              <div
                onMouseDown={(e) => handleCropHandleMouseDown(e, 'top-right')}
                className="w-4 h-4 bg-theme-accent border-2 border-black rounded-xs absolute -top-2 -right-2 shadow-md cursor-nesw-resize hover:scale-125 transition-transform"
              />
              <div
                onMouseDown={(e) => handleCropHandleMouseDown(e, 'bottom-left')}
                className="w-4 h-4 bg-theme-accent border-2 border-black rounded-xs absolute -bottom-2 -left-2 shadow-md cursor-nesw-resize hover:scale-125 transition-transform"
              />
              <div
                onMouseDown={(e) => handleCropHandleMouseDown(e, 'bottom-right')}
                className="w-4 h-4 bg-theme-accent border-2 border-black rounded-xs absolute -bottom-2 -right-2 shadow-md cursor-nwse-resize hover:scale-125 transition-transform"
              />

              {/* 4 Mid Edge Grips */}
              <div
                onMouseDown={(e) => handleCropHandleMouseDown(e, 'top')}
                className="w-5 h-2 bg-theme-accent border border-black rounded-full absolute -top-1 left-1/2 -translate-x-1/2 shadow-sm cursor-ns-resize hover:scale-125 transition-transform"
              />
              <div
                onMouseDown={(e) => handleCropHandleMouseDown(e, 'bottom')}
                className="w-5 h-2 bg-theme-accent border border-black rounded-full absolute -bottom-1 left-1/2 -translate-x-1/2 shadow-sm cursor-ns-resize hover:scale-125 transition-transform"
              />
              <div
                onMouseDown={(e) => handleCropHandleMouseDown(e, 'left')}
                className="w-2 h-5 bg-theme-accent border border-black rounded-full absolute top-1/2 -left-1 -translate-y-1/2 shadow-sm cursor-ew-resize hover:scale-125 transition-transform"
              />
              <div
                onMouseDown={(e) => handleCropHandleMouseDown(e, 'right')}
                className="w-2 h-5 bg-theme-accent border border-black rounded-full absolute top-1/2 -right-1 -translate-y-1/2 shadow-sm cursor-ew-resize hover:scale-125 transition-transform"
              />
            </div>
          )}

          {/* Shift Key Compare Before/After Overlay Badge */}
          {isShiftPressed && (
            <div className="absolute top-4 right-4 bg-amber-400 text-black font-black text-xs px-3 py-1.5 rounded-full shadow-2xl border border-black flex items-center space-x-1.5 z-30 tracking-wider animate-pulse pointer-events-none select-none">
              <Eye className="w-4 h-4 text-black" />
              <span>BEFORE (ORIGINAL PREVIEW)</span>
            </div>
          )}

          {/* Empty Canvas Prompt Overlay */}
          {items.length === 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-black/85 backdrop-blur-xs z-10 pointer-events-auto">
              <div className="w-12 h-12 rounded-2xl bg-[var(--color-accent)]/20 text-theme-accent flex items-center justify-center mb-3 border border-[var(--color-accent)]/30 shadow-lg">
                <Play className="w-6 h-6 ml-0.5" />
              </div>
              <h3 className="text-white text-base font-extrabold mb-1">Video Canvas Ready</h3>
              <p className="text-gray-400 text-xs max-w-xs mb-4">
                No media clips currently on the timeline. Add clips from the sidebar or click below to load a sample video.
              </p>
              {onAddItem && (
                <button
                  onClick={() => {
                    onAddItem({
                      name: 'Neon Cyber City B-Roll',
                      type: 'video',
                      sourceUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
                      thumbnail: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=300&q=80',
                      startTime: 0,
                      duration: 12,
                      trimStart: 0,
                      volume: 1,
                      speed: 1,
                      opacity: 1,
                      trackId: 'track-1',
                      x: 0,
                      y: 0,
                      width: 100,
                      height: 100,
                    });
                  }}
                  className="px-4 py-2 bg-theme-accent hover:opacity-90 text-theme-accent-contrast font-extrabold text-xs rounded-xl shadow-md transition transform active:scale-95 flex items-center space-x-1.5 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Load Sample Video</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
