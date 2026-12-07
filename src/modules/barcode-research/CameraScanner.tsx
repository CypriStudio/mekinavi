/** カメラ映像と読み取り処理の寿命をこの画面に限定する。 */
import { Camera, X } from 'lucide-react';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { createCameraDecoder } from './camera-decoder';

const demoCodes = ['4900001000015', '4900001000022', '4900001000039'];

export function DemoBarcodeButtons({ onSelect }: { onSelect: (code: string) => void }) {
  return (
    <div className="badge-row" role="group" aria-label="デモのバーコード">
      {demoCodes.map((code, index) => <button key={code} type="button" className="button secondary"
        aria-label={`デモ商品 ${index + 1}（${code}）を読み取る`} onClick={() => onSelect(code)}>
        <span className="code">{code}</span>
      </button>)}
    </div>
  );
}

function cameraError(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError' || error.name === 'SecurityError') {
      return 'カメラの使用が許可されていません。ブラウザーのサイト設定でカメラを許可できます。';
    }
    if (error.name === 'NotFoundError' || error.name === 'OverconstrainedError') {
      return '利用できるカメラが見つかりませんでした。';
    }
    if (error.name === 'NotReadableError' || error.name === 'AbortError') {
      return 'カメラを起動できませんでした。他のアプリで使用中の場合は閉じてからお試しください。';
    }
  }
  return 'カメラで読み取れませんでした。カメラを閉じて再度お試しください。';
}

export function CameraScanner({ onScan, onClose }: { onScan: (code: string) => void; onClose: () => void }) {
  const scannerRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const onDetected = useEffectEvent(onScan);
  const [status, setStatus] = useState('カメラの使用を許可してください。');
  const [error, setError] = useState('');

  useEffect(() => {
    scannerRef.current?.focus();
    const video = videoRef.current;
    if (!video) return;
    if (!window.isSecureContext) {
      setError('カメラを使うには HTTPS または、このPCの localhost でアプリを開いてください。');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('このブラウザーではカメラにアクセスできません。');
      return;
    }

    let stopped = false;
    let stream: MediaStream | undefined;
    let timer: number | undefined;
    function stop() {
      stopped = true;
      window.clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
      if (video && video.srcObject === stream) video.srcObject = null;
    }

    async function start(preview: HTMLVideoElement) {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } },
        });
        if (stopped) { stop(); return; }
        preview.srcObject = stream;
        await preview.play();
        if (stopped) return;
        const decode = await createCameraDecoder();
        if (stopped) return;
        setStatus('バーコード全体を映してください。');

        async function scan() {
          if (stopped) return;
          try {
            const code = preview.readyState >= 2 && preview.videoWidth ? await decode(preview) : null;
            if (stopped) return;
            if (code) {
              stop();
              onDetected(code);
              return;
            }
            timer = window.setTimeout(scan, 150);
          } catch (reason) {
            if (stopped) return;
            stop();
            setError(cameraError(reason));
          }
        }

        void scan();
      } catch (reason) {
        if (stopped) return;
        stop();
        setError(cameraError(reason));
      }
    }

    void start(video);
    return stop;
  }, []);

  return (
    <section ref={scannerRef} className="panel camera-scanner" tabIndex={-1} aria-label="カメラでバーコードを読む"
      onKeyDown={(event) => { if (event.key === 'Escape') onClose(); }}>
      <div className="row-between">
        <h2 className="icon-text"><Camera size={18} aria-hidden="true" />バーコード読取</h2>
        <button type="button" className="button secondary" onClick={onClose}>
          <X size={16} aria-hidden="true" />カメラを閉じる
        </button>
      </div>
      <video ref={videoRef} className="camera-video" muted playsInline hidden={Boolean(error)} aria-label="カメラ映像" />
      {error
        ? <p className="notice" role="alert">{error} 手入力や以下のデモコードでも検索できます。</p>
        : <p className="small muted" role="status">{status}</p>}
      <DemoBarcodeButtons onSelect={onScan} />
    </section>
  );
}
