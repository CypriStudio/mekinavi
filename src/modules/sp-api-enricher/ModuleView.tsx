/** Keepa CSV の取込・補完ワークスペース。 */
import { FileUp, FlaskConical, RefreshCw } from 'lucide-react';
import { useRef, useState } from 'react';
import type { DragEvent } from 'react';
import type { CsvEnrichmentResponse } from '../../core/api-types';
import type { AppModuleComponentProps } from '../../core/module-types';
import { CsvResults } from './CsvResults';
import { decodeCsvFile, sampleKeepaCsv } from './csv-workspace';

interface CsvSource { name: string; text: string }

export function ModuleView(props: AppModuleComponentProps) {
  const [source, setSource] = useState<CsvSource>();
  const [ratioText, setRatioText] = useState('50');
  const [result, setResult] = useState<CsvEnrichmentResponse>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const dragDepth = useRef(0);
  const ratio = Number(ratioText);
  const validRatio = ratioText !== '' && Number.isFinite(ratio) && ratio >= 0 && ratio <= 100;

  async function importCsv(loadSource: () => CsvSource | Promise<CsvSource>) {
    if (pending) return;
    setError('');
    if (!validRatio) {
      setError('仕入れ額の割合は 0〜100% の範囲で入力してください。');
      return;
    }
    setPending(true);
    setResult(undefined);
    try {
      const csv = await loadSource();
      setSource(csv);
      setResult(await props.enrichKeepaCsv(csv.text, ratio / 100));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'CSV を補完できませんでした。');
    } finally {
      setPending(false);
    }
  }

  function readFile(file: File) {
    void importCsv(async () => {
      if (!/\.csv$/i.test(file.name) && file.type !== 'text/csv') throw new Error('CSV ファイルを選んでください。');
      let bytes: ArrayBuffer;
      try {
        bytes = await file.arrayBuffer();
      } catch {
        throw new Error('ファイルを開けませんでした。CSV を選び直してください。');
      }
      return { name: file.name, text: decodeCsvFile(bytes) };
    });
  }

  function drop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    dragDepth.current = 0;
    setDragOver(false);
    if (pending) return;
    const files = event.dataTransfer.files;
    if (files.length === 1) readFile(files[0]);
    else if (files.length > 1) setError('CSV ファイルは1つずつ取り込んでください。');
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <h1>SP-API補完</h1>
        <p>Keepa CSV に出品規制、手数料、仕入れ利益を加えて比較します。</p>
      </div>
      <section className="panel">
        <h2>Keepa CSVを取り込む</h2>
        <div className="csv-drop-zone" data-drag-over={dragOver} onDrop={drop}
          onDragEnter={(event) => {
            event.preventDefault();
            if (event.dataTransfer.types.includes('Files')) {
              dragDepth.current++;
              setDragOver(!pending);
            }
          }}
          onDragLeave={() => {
            dragDepth.current = Math.max(0, dragDepth.current - 1);
            if (dragDepth.current === 0) setDragOver(false);
          }}
          onDragOver={(event) => {
            event.preventDefault();
            event.dataTransfer.dropEffect = pending ? 'none' : 'copy';
          }}>
          <FileUp size={27} aria-hidden="true" />
          <p>ここに CSV ファイルをドロップ</p>
          <label className="button secondary csv-file-picker">
            <input type="file" accept=".csv,text/csv" className="sr-only" disabled={pending}
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = '';
                if (file) readFile(file);
              }} />
            CSV ファイルを選ぶ
          </label>
        </div>
        <div className="field-row">
          <label className="field">仕入れ額の割合（販売価格の%）
            <input type="number" min={0} max={100} step="any" value={ratioText} disabled={pending}
              aria-invalid={!validRatio} onChange={(event) => setRatioText(event.target.value)} />
          </label>
          {source && <button type="button" className="button secondary" disabled={pending || !validRatio}
            onClick={() => importCsv(() => source)}><RefreshCw size={16} aria-hidden="true" />再補完</button>}
          <button type="button" className="button secondary" disabled={pending || !validRatio}
            onClick={() => importCsv(() => ({ name: 'サンプルKeepa CSV', text: sampleKeepaCsv }))}>
            <FlaskConical size={16} aria-hidden="true" />サンプルKeepa CSVで試す
          </button>
        </div>
        {source && <p className="small muted csv-source">取込元　{source.name}</p>}
        {!validRatio && <p className="small danger">仕入れ額の割合は 0〜100% の範囲で入力してください。</p>}
        {pending && <p className="notice" role="status">CSV を読み込み、商品情報を補完しています…</p>}
        {error && <p className="notice" role="alert">{error}</p>}
      </section>
      {result && <CsvResults result={result} upsertWatchlist={props.upsertWatchlist}
        evaluateAi={props.evaluateAi} navigateToModule={props.navigateToModule} />}
    </div>
  );
}
