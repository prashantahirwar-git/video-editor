import React, { useState, useRef } from 'react';
import { 
  Sparkles, X, Download, Film, CheckCircle2, Loader2, Video
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import { AspectRatio, TimelineItem } from '../types/editor';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectName: string;
  aspectRatio: AspectRatio;
  duration: number;
  items: TimelineItem[];
  canvasBg: string;
  canvasBlurBg: boolean;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  projectName,
  aspectRatio,
  duration,
  items,
  canvasBg,
}) => {
  const [resolution, setResolution] = useState<'720p' | '1080p' | '4k'>('1080p');
  const [fps, setFps] = useState<30 | 60>(30);

  const [rendering, setRendering] = useState(false);
  const [progress, setProgress] = useState(0);
  const [exportedUrl, setExportedUrl] = useState<string | null>(null);

  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);

  if (!isOpen) return null;

  // Helper function to seek video element to exact clip time safely and fast
  const seekVideoToTime = (video: HTMLVideoElement, targetTime: number): Promise<void> => {
    return new Promise((resolve) => {
      let safeTime = isFinite(targetTime) ? Math.max(0, targetTime) : 0;
      if (video.duration && isFinite(video.duration) && video.duration > 0) {
        safeTime = Math.min(safeTime, Math.max(0, video.duration - 0.01));
      }

      // If currentTime is already extremely close (within 0.04s), resolve immediately
      if (Math.abs(video.currentTime - safeTime) < 0.04) {
        resolve();
        return;
      }

      let timeoutId: any = null;
      const onSeeked = () => {
        if (timeoutId) clearTimeout(timeoutId);
        video.removeEventListener('seeked', onSeeked);
        resolve();
      };

      video.addEventListener('seeked', onSeeked, { once: true });
      try {
        video.currentTime = safeTime;
      } catch {
        video.removeEventListener('seeked', onSeeked);
        resolve();
      }

      // Fast safety timeout (25ms) so export never stalls on delayed seek events
      timeoutId = setTimeout(() => {
        video.removeEventListener('seeked', onSeeked);
        resolve();
      }, 25);
    });
  };

  // Main Export Handler: Render project to MP4 Video
  const handleStartExport = async () => {
    setRendering(true);
    setProgress(0);
    setExportedUrl(null);

    // Calculate canvas resolution dimensions based on aspect ratio
    let width = 1920;
    let height = 1080;
    if (aspectRatio === '9:16') { width = 1080; height = 1920; }
    else if (aspectRatio === '1:1') { width = 1080; height = 1080; }
    else if (aspectRatio === '4:5') { width = 1080; height = 1350; }
    else if (aspectRatio === '21:9') { width = 1920; height = 810; }
    else if (aspectRatio === '4:3') { width = 1440; height = 1080; }

    if (resolution === '720p') {
      width = Math.round(width * 0.666);
      height = Math.round(height * 0.666);
    } else if (resolution === '4k') {
      width = Math.round(width * 1.5);
      height = Math.round(height * 1.5);
    }

    // Ensure even dimensions for MP4 H.264 video encoding
    width = width % 2 === 0 ? width : width + 1;
    height = height % 2 === 0 ? height : height + 1;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    offscreenCanvasRef.current = canvas;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    // 1. Preload Image & Video Media Elements
    const imageCache: Record<string, HTMLImageElement> = {};
    const videoCache: Record<string, HTMLVideoElement> = {};

    const preloadPromises = items.map((item) => {
      if (item.type === 'image' && item.sourceUrl) {
        return new Promise<void>((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            imageCache[item.id] = img;
            resolve();
          };
          img.onerror = () => resolve();
          img.src = item.sourceUrl;
        });
      } else if (item.type === 'video' && item.sourceUrl) {
        return new Promise<void>((resolve) => {
          const vid = document.createElement('video');
          vid.crossOrigin = 'anonymous';
          vid.muted = true;
          vid.playsInline = true;
          vid.preload = 'auto';
          vid.onloadeddata = () => {
            videoCache[item.id] = vid;
            resolve();
          };
          vid.onerror = () => resolve();
          vid.src = item.sourceUrl;
        });
      } else if (item.thumbnail) {
        return new Promise<void>((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            imageCache[item.id] = img;
            resolve();
          };
          img.onerror = () => resolve();
          img.src = item.thumbnail;
        });
      }
      return Promise.resolve();
    });

    await Promise.all(preloadPromises);

    const exportDuration = Math.max(1, duration);
    const totalFrames = Math.max(30, Math.round(exportDuration * fps));

    // 2. Render Frame Function (Async because of video seeking)
    const drawFrame = async (frameNum: number) => {
      const currentSec = (frameNum / totalFrames) * exportDuration;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = canvasBg || '#000000';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const activeItems = items.filter(
        (i) => currentSec >= i.startTime && currentSec <= i.startTime + i.duration
      );

      // Seek all active videos for this timestamp in parallel
      const seekPromises = activeItems.map(async (item) => {
        const cachedVid = videoCache[item.id];
        if (cachedVid && item.type === 'video') {
          const elapsedInClip = currentSec - item.startTime;
          const clipTime = (item.trimStart || 0) + elapsedInClip * (item.speed || 1);
          await seekVideoToTime(cachedVid, clipTime);
        }
      });
      await Promise.all(seekPromises);

      // Draw active items in layer order
      for (const item of activeItems) {
        ctx.save();
        const itemW = Math.max(1, (item.width / 100) * canvas.width);
        const itemH = Math.max(1, (item.height / 100) * canvas.height);
        const itemX = (item.x / 100) * canvas.width;
        const itemY = (item.y / 100) * canvas.height;

        ctx.translate(itemX + itemW / 2, itemY + itemH / 2);
        if (item.rotation) ctx.rotate((item.rotation * Math.PI) / 180);
        ctx.scale(item.flipH ? -1 : 1, item.flipV ? -1 : 1);

        // Calculate opacity with fade curves
        let alpha = item.opacity ?? 1;
        const elapsedInClip = currentSec - item.startTime;
        if (item.fadeIn && elapsedInClip < item.fadeIn) {
          alpha *= (elapsedInClip / item.fadeIn);
        }
        if (item.fadeOut && elapsedInClip > (item.duration - item.fadeOut)) {
          alpha *= Math.max(0, (item.duration - elapsedInClip) / item.fadeOut);
        }
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

        const drawX = -itemW / 2;
        const drawY = -itemH / 2;

        const cachedImg = imageCache[item.id];
        const cachedVid = videoCache[item.id];

        try {
          if (cachedVid && item.type === 'video' && cachedVid.readyState >= 1 && cachedVid.videoWidth > 0 && cachedVid.videoHeight > 0) {
            ctx.drawImage(cachedVid, drawX, drawY, itemW, itemH);
          } else if (cachedImg && cachedImg.complete && cachedImg.naturalWidth > 0 && cachedImg.naturalHeight > 0) {
            ctx.drawImage(cachedImg, drawX, drawY, itemW, itemH);
          } else if (item.type === 'text' && item.text) {
            if (item.backgroundColor) {
              ctx.fillStyle = item.backgroundColor;
              ctx.fillRect(drawX, drawY, itemW, itemH);
            }
            ctx.font = `${item.bold ? 'bold ' : ''}${item.fontSize || 32}px ${item.fontFamily || 'sans-serif'}`;
            ctx.fillStyle = item.textColor || '#ffffff';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(item.text, 0, 0);
          } else if (item.type === 'element') {
            ctx.fillStyle = item.backgroundColor || '#9fe870';
            ctx.fillRect(drawX, drawY, itemW, itemH);
            if (item.text) {
              ctx.font = `bold ${item.fontSize || 24}px sans-serif`;
              ctx.fillStyle = item.textColor || '#000000';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(item.text, 0, 0);
            }
          } else {
            const grad = ctx.createLinearGradient(drawX, drawY, drawX + itemW, drawY + itemH);
            grad.addColorStop(0, '#1e293b');
            grad.addColorStop(1, '#0f172a');
            ctx.fillStyle = grad;
            ctx.fillRect(drawX, drawY, itemW, itemH);
          }
        } catch (e) {
          // Ignore drawing error for problematic frame
        }

        ctx.restore();
      }
    };

    // 3. Audio Mix Processing (Web Audio API)
    let mixedAudioBuffer: AudioBuffer | null = null;
    try {
      const audioItems = items.filter((i) => (i.type === 'audio' || i.type === 'video') && i.sourceUrl && !i.muted);
      if (audioItems.length > 0) {
        const sampleRate = 44100;
        const totalSamples = Math.max(1, Math.ceil(sampleRate * Math.max(0.1, exportDuration)));
        const offlineCtx = new OfflineAudioContext(2, totalSamples, sampleRate);

        for (const item of audioItems) {
          try {
            const resp = await fetch(item.sourceUrl!);
            const arrayBuf = await resp.arrayBuffer();
            const decodedBuf = await offlineCtx.decodeAudioData(arrayBuf);

            const sourceNode = offlineCtx.createBufferSource();
            sourceNode.buffer = decodedBuf;
            sourceNode.playbackRate.value = Math.max(0.1, item.speed || 1);

            const gainNode = offlineCtx.createGain();
            const vol = item.volume ?? 1;
            gainNode.gain.value = vol;

            sourceNode.connect(gainNode);
            gainNode.connect(offlineCtx.destination);

            const startTime = Math.max(0, item.startTime);
            const offsetTime = Math.max(0, item.trimStart || 0);

            if (offsetTime < decodedBuf.duration) {
              const playDuration = Math.max(0.01, Math.min(item.duration, decodedBuf.duration - offsetTime));
              if (playDuration > 0) {
                sourceNode.start(startTime, offsetTime, playDuration);
              }
            }
          } catch (e) {
            console.warn(`Could not load audio for item ${item.name}:`, e);
          }
        }

        mixedAudioBuffer = await offlineCtx.startRendering();
      }
    } catch (err) {
      console.warn('Audio rendering fallback notice:', err);
    }

    // Bitrate selection based on resolution
    const bitrate = resolution === '4k' ? 16000000 : resolution === '1080p' ? 8000000 : 4000000;

    // 4. Primary WebCodecs VideoEncoder + mp4-muxer MP4 pipeline
    if (typeof VideoEncoder !== 'undefined') {
      try {
        const codecCandidates = ['avc1.42001f', 'avc1.4d002a', 'avc1.64002a', 'avc1.42E01E'];
        let selectedCodec = 'avc1.42001f';
        if (VideoEncoder.isConfigSupported) {
          for (const c of codecCandidates) {
            const support = await VideoEncoder.isConfigSupported({
              codec: c,
              width,
              height,
              bitrate,
              framerate: fps,
            });
            if (support.supported) {
              selectedCodec = c;
              break;
            }
          }
        }

        // Check if AudioEncoder is supported and supports AAC configuration
        let canEncodeAudio = false;
        if (mixedAudioBuffer && typeof AudioEncoder !== 'undefined') {
          try {
            const audioConfig = {
              codec: 'mp4a.40.2',
              numberOfChannels: 2,
              sampleRate: 44100,
              bitrate: 128000,
            };
            if (typeof AudioEncoder.isConfigSupported === 'function') {
              const res = await AudioEncoder.isConfigSupported(audioConfig);
              canEncodeAudio = !!(res && res.supported);
            } else {
              canEncodeAudio = true;
            }
          } catch {
            canEncodeAudio = false;
          }
        }

        const muxer = new Muxer({
          target: new ArrayBufferTarget(),
          video: {
            codec: 'avc',
            width: canvas.width,
            height: canvas.height,
          },
          audio: canEncodeAudio ? {
            codec: 'aac',
            numberOfChannels: 2,
            sampleRate: 44100,
          } : undefined,
          fastStart: 'in-memory',
        });

        let encoderError: Error | null = null;
        const videoEncoder = new VideoEncoder({
          output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
          error: (e) => {
            console.warn('VideoEncoder error:', e);
            encoderError = e instanceof Error ? e : new Error(String(e));
          },
        });

        videoEncoder.configure({
          codec: selectedCodec,
          width: canvas.width,
          height: canvas.height,
          bitrate,
          framerate: fps,
        });

        // Setup AudioEncoder if audio buffer exists and AudioEncoder is verified supported
        let audioEncoder: AudioEncoder | null = null;
        if (canEncodeAudio && mixedAudioBuffer && typeof AudioEncoder !== 'undefined') {
          try {
            audioEncoder = new AudioEncoder({
              output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
              error: (e) => console.warn('AudioEncoder warning:', e),
            });
            audioEncoder.configure({
              codec: 'mp4a.40.2', // AAC-LC
              numberOfChannels: 2,
              sampleRate: 44100,
              bitrate: 128000,
            });

            // Feed AudioBuffer PCM data into AudioEncoder
            const sampleRate = 44100;
            const leftChannel = mixedAudioBuffer.getChannelData(0);
            const rightChannel = mixedAudioBuffer.numberOfChannels > 1 ? mixedAudioBuffer.getChannelData(1) : leftChannel;
            const chunkSize = 1024; // Samples per frame

            for (let offset = 0; offset < leftChannel.length; offset += chunkSize) {
              const currentChunkSize = Math.min(chunkSize, leftChannel.length - offset);
              if (currentChunkSize <= 0) break;
              const planarData = new Float32Array(currentChunkSize * 2);
              planarData.set(leftChannel.subarray(offset, offset + currentChunkSize), 0);
              planarData.set(rightChannel.subarray(offset, offset + currentChunkSize), currentChunkSize);

              const audioData = new AudioData({
                format: 'f32-planar',
                sampleRate,
                numberOfChannels: 2,
                numberOfFrames: currentChunkSize,
                timestamp: Math.round((offset / sampleRate) * 1000000),
                data: planarData,
              });

              audioEncoder.encode(audioData);
              audioData.close();
            }
            await audioEncoder.flush();
          } catch (audioErr) {
            console.warn('AudioEncoder processing notice:', audioErr);
            audioEncoder = null;
          }
        }

        // Render & encode video frames
        for (let frame = 0; frame < totalFrames; frame++) {
          if (encoderError) throw encoderError;

          await drawFrame(frame);
          const currentPct = Math.min(99, Math.round(((frame + 1) / totalFrames) * 100));
          setProgress(currentPct);

          const frameBitmap = await createImageBitmap(canvas);
          const timestampMicros = Math.round((frame / fps) * 1000000);
          const durationMicros = Math.round((1 / fps) * 1000000);

          const videoFrame = new VideoFrame(frameBitmap, {
            timestamp: timestampMicros,
            duration: durationMicros,
          });

          videoEncoder.encode(videoFrame, { keyFrame: frame % (fps * 2) === 0 });
          videoFrame.close();
          frameBitmap.close();

          if (frame % 8 === 0) {
            await new Promise((r) => setTimeout(r, 0));
          }
        }

        if (encoderError) throw encoderError;
        await videoEncoder.flush();
        if (encoderError) throw encoderError;

        muxer.finalize();

        const { buffer } = muxer.target;
        if (!buffer || buffer.byteLength < 1000) {
          throw new Error('Encoded MP4 buffer is invalid or corrupt');
        }

        const mp4Blob = new Blob([buffer], { type: 'video/mp4' });
        const mp4Url = URL.createObjectURL(mp4Blob);

        setExportedUrl(mp4Url);
        setProgress(100);
        setRendering(false);

        confetti({
          particleCount: 120,
          spread: 80,
          origin: { y: 0.6 }
        });
        return;
      } catch (err) {
        console.warn('WebCodecs MP4 encoding fallback:', err);
      }
    }

    // 5. Fallback MediaRecorder pipeline with accurate MIME type matching
    let mimeType = 'video/mp4';
    if (MediaRecorder.isTypeSupported('video/mp4;codecs=avc1')) {
      mimeType = 'video/mp4;codecs=avc1';
    } else if (MediaRecorder.isTypeSupported('video/mp4')) {
      mimeType = 'video/mp4';
    } else if (MediaRecorder.isTypeSupported('video/webm;codecs=vp9')) {
      mimeType = 'video/webm;codecs=vp9';
    } else if (MediaRecorder.isTypeSupported('video/webm')) {
      mimeType = 'video/webm';
    }

    const stream = canvas.captureStream(fps);
    const mediaRecorder = new MediaRecorder(stream, { 
      mimeType, 
      videoBitsPerSecond: bitrate 
    });
    const chunks: Blob[] = [];

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    mediaRecorder.onstop = () => {
      // Create blob with matching mimeType to prevent container format corruption
      const actualType = mimeType.includes('webm') ? 'video/webm' : 'video/mp4';
      const blob = new Blob(chunks, { type: actualType });
      const url = URL.createObjectURL(blob);
      setExportedUrl(url);
      setRendering(false);
      setProgress(100);

      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 }
      });
    };

    mediaRecorder.start();

    let frame = 0;
    const renderNextFrame = async () => {
      frame++;
      await drawFrame(frame);
      const currentPct = Math.min(99, Math.round((frame / totalFrames) * 100));
      setProgress(currentPct);

      if (frame < totalFrames) {
        setTimeout(renderNextFrame, 0); // Fast high-speed rendering
      } else {
        setTimeout(() => {
          mediaRecorder.stop();
        }, 80);
      }
    };

    renderNextFrame();
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 select-none animate-fadeIn">
      <div className="bg-white border border-gray-200 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col text-gray-900">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-black text-white flex items-center justify-center">
              <Sparkles className="w-4 h-4 fill-white text-white" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-gray-900">Export MP4 Video</h2>
              <p className="text-[11px] text-gray-500">{projectName} • {aspectRatio}</p>
            </div>
          </div>

          {!rendering && (
            <button
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-black transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5">
          {exportedUrl ? (
            /* Export Finished View */
            <div className="text-center space-y-4 py-2">
              <div className="w-14 h-14 bg-emerald-100 text-emerald-600 border border-emerald-300 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div>
                <h3 className="text-lg font-bold text-gray-900">Your MP4 Video is Ready!</h3>
                <p className="text-xs text-gray-500 mt-1">Rendered in MP4 format at {resolution} • {duration}s duration</p>
              </div>

              {/* Video Preview Player */}
              <div className="rounded-xl overflow-hidden border border-gray-200 bg-black max-h-56 flex items-center justify-center">
                <video src={exportedUrl} controls autoPlay className="max-h-56 max-w-full" />
              </div>

              {/* Download Button */}
              <a
                href={exportedUrl}
                download={`${projectName.toLowerCase().replace(/\s+/g, '-')}-${resolution}.mp4`}
                className="w-full flex items-center justify-center space-x-2 bg-[#9fe870] hover:bg-[#8ee05b] text-gray-900 font-extrabold py-3 px-6 rounded-xl shadow-md transition transform active:scale-95 cursor-pointer"
              >
                <Download className="w-5 h-5" />
                <span>Download MP4 Video</span>
              </a>
            </div>
          ) : rendering ? (
            /* Rendering Progress View */
            <div className="text-center space-y-5 py-6">
              <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
                <Loader2 className="w-16 h-16 text-black animate-spin" />
                <span className="absolute font-mono text-sm font-bold text-black">{progress}%</span>
              </div>

              <div>
                <h3 className="text-base font-bold text-gray-900">Rendering MP4 Video...</h3>
                <p className="text-xs text-gray-500 mt-1">Encoding H.264 MP4 stream at {fps} FPS</p>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-gray-100 h-3 rounded-full overflow-hidden p-0.5 border border-gray-200">
                <div
                  className="bg-[#9fe870] h-full rounded-full transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          ) : (
            /* Export Options Settings */
            <>
              {/* Resolution Options */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-600">Resolution</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['720p', '1080p', '4k'] as const).map((res) => (
                    <button
                      key={res}
                      onClick={() => setResolution(res)}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition flex flex-col items-center justify-center space-y-0.5 cursor-pointer ${
                        resolution === res
                          ? 'bg-black text-white border-black shadow-2xs'
                          : 'bg-gray-50 border-gray-200 text-gray-800 hover:bg-gray-100'
                      }`}
                    >
                      <span className="uppercase">{res}</span>
                      <span className="text-[10px] opacity-80 font-normal">
                        {res === '720p' ? 'HD Ready' : res === '1080p' ? 'Full HD' : 'Ultra HD'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Format Indicator & Frame Rate */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-gray-600">File Format</label>
                  <div className="flex bg-gray-100 border border-gray-200 rounded-xl p-2 items-center justify-center space-x-2">
                    <Video className="w-4 h-4 text-emerald-600" />
                    <span className="text-xs font-extrabold uppercase text-gray-900">MP4 (H.264)</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-gray-600">Frame Rate</label>
                  <div className="flex bg-gray-100 border border-gray-200 rounded-xl p-1">
                    {([30, 60] as const).map((rate) => (
                      <button
                        key={rate}
                        onClick={() => setFps(rate)}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                          fps === rate ? 'bg-white text-black shadow-2xs' : 'text-gray-600 hover:text-black'
                        }`}
                      >
                        {rate} FPS
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Start Export Button */}
              <button
                onClick={handleStartExport}
                className="w-full flex items-center justify-center space-x-2 bg-[#9fe870] hover:bg-[#8ee05b] text-gray-900 font-extrabold py-3 px-6 rounded-xl shadow-2xs transition transform active:scale-95 mt-4 cursor-pointer"
              >
                <Film className="w-5 h-5" />
                <span>Export MP4 Video</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
