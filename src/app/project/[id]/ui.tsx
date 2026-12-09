'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { toSrt, toVtt, parseSrt, parseVtt, normalizeCues, type Cue } from '@/lib/subtitles/format';

type Project = {
  id: string;
  title: string;
  status: string;
  sourceType: string;
  sourceUrl: string | null;
  sourceFileName: string | null;
  durationSeconds: number | null;
  language: string;
  subtitleMode: 'simple' | 'highlight' | 'karaoke' | 'floating';
  style: {
    fontFamily: string;
    fontSize: number;
    color: string;
    background: string;
    outline: string;
    position: 'bottom' | 'top' | 'middle';
    highlightColor: string;
    maxLines: number;
  };
};

type CueRow = Cue & { id?: string };

export function Editor({ project, initialCues, csrfToken }: { project: Project; initialCues: CueRow[]; csrfToken: string }) {
  const [title, setTitle] = useState(project.title);
  const [mode, setMode] = useState<Project['subtitleMode']>(project.subtitleMode);
  const [style, setStyle] = useState(project.style);
  const [cues, setCues] = useState<CueRow[]>(initialCues.length ? initialCues : [{ startMs: 0, endMs: 2000, text: 'Новый субтитр', words: null }]);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [sourceUrl, setSourceUrl] = useState(project.sourceUrl || '');
  const [currentTimeMs, setCurrentTimeMs] = useState(0);
  const [saving, setSaving] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    return () => { if (videoUrl) URL.revokeObjectURL(videoUrl); };
  }, [videoUrl]);

  const activeCueIndex = useMemo(() => cues.findIndex(c => currentTimeMs >= c.startMs && currentTimeMs <= c.endMs), [cues, currentTimeMs]);
  const activeCue = activeCueIndex >= 0 ? cues[activeCueIndex] : null;

  function updateCue(i: number, patch: Partial<CueRow>) {
    setCues(prev => prev.map((c, idx) => idx === i ? { ...c, ...patch } : c));
  }
  function addCue() {
    const last = cues[cues.length - 1];
    const startMs = last ? last.endMs : 0;
    setCues(prev => [...prev, { startMs, endMs: startMs + 2000, text: '', words: null }]);
  }
  function removeCue(i: number) {
    setCues(prev => prev.filter((_, idx) => idx !== i));
  }

  function onVideoFile(file: File | null) {
    if (!file) return;
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    setSelectedFile(file);
    setMessage(null);
  }

  function onTimeUpdate() {
    const v = videoRef.current;
    if (!v) return;
    setCurrentTimeMs(Math.floor(v.currentTime * 1000));
  }

  async function saveAll() {
    setSaving(true);
    setMessage(null);
    try {
      const normalized = normalizeCues(cues).map(({ startMs, endMs, text, words }) => ({ startMs, endMs, text, words: words ?? null }));
      const projectRes = await fetch(`/api/projects/${project.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        body: JSON.stringify({ title, subtitleMode: mode, style, sourceUrl: sourceUrl || null, sourceFileName: selectedFile?.name || project.sourceFileName || null })
      });
      const pData = await projectRes.json().catch(() => ({}));
      if (!projectRes.ok) throw new Error(pData.error || 'Не удалось сохранить проект.');

      const cuesRes = await fetch(`/api/projects/${project.id}/cues`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        body: JSON.stringify({ cues: normalized })
      });
      const cData = await cuesRes.json().catch(() => ({}));
      if (!cuesRes.ok) throw new Error(cData.error || 'Не удалось сохранить субтитры.');
      setCues(normalized);
      setMessage({ type: 'success', text: 'Проект и субтитры сохранены.' });
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message || 'Ошибка сохранения.' });
    } finally {
      setSaving(false);
    }
  }

  async function transcribe() {
    if (!selectedFile) {
      setMessage({ type: 'error', text: 'Сначала выберите локальный видео/аудиофайл для распознавания.' });
      return;
    }
    setTranscribing(true);
    setMessage(null);
    try {
      const form = new FormData();
      form.append('file', selectedFile);
      form.append('language', project.language || 'ru');
      const res = await fetch(`/api/projects/${project.id}/transcribe`, {
        method: 'POST',
        headers: { 'x-csrf-token': csrfToken },
        body: form
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Не удалось распознать аудио.');
      if (Array.isArray(data.cues) && data.cues.length) {
        setCues(data.cues);
        setMessage({ type: 'success', text: `Черновик готов: ${data.cues.length} фраз. Проверьте таймкоды и сохраните проект.` });
      } else {
        setMessage({ type: 'error', text: 'Распознавание не вернуло фразы. Попробуйте другой файл или ручной ввод.' });
      }
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message || 'Ошибка распознавания.' });
    } finally {
      setTranscribing(false);
    }
  }

  function importText(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const parsed = file.name.toLowerCase().endsWith('.vtt') ? parseVtt(text) : parseSrt(text);
      const normalized = normalizeCues(parsed);
      if (!normalized.length) {
        setMessage({ type: 'error', text: 'Не удалось разобрать файл. Поддерживаются SRT и VTT.' });
        return;
      }
      setCues(normalized);
      setMessage({ type: 'success', text: `Импортировано ${normalized.length} фраз.` });
    };
    reader.readAsText(file);
  }

  function download(name: string, content: string, type: string) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  }

  const youtubeEmbed = useMemo(() => toYouTubeEmbed(sourceUrl), [sourceUrl]);

  return (
    <div className="workspace">
      <div className="container">
        <div className="workspace-head">
          <div>
            <div className="eyebrow">Редактор проекта</div>
            <h1 style={{ marginBottom: 0 }}>{title || 'Проект'}</h1>
            <p>Редактируйте таймкоды, выбирайте стиль и экспортируйте готовый файл субтитров.</p>
          </div>
          <div className="inline-actions">
            <button className="btn btn-secondary" type="button" onClick={() => download(`${safeName(title)}.srt`, toSrt(cues), 'application/x-subrip;charset=utf-8')}>Скачать SRT</button>
            <button className="btn btn-secondary" type="button" onClick={() => download(`${safeName(title)}.vtt`, toVtt(cues), 'text/vtt;charset=utf-8')}>Скачать VTT</button>
            <button className="btn btn-primary" type="button" onClick={saveAll} disabled={saving}>{saving ? 'Сохраняем…' : 'Сохранить'}</button>
          </div>
        </div>

        {message && <div className={message.type === 'error' ? 'form-error' : 'form-success'} role="status">{message.text}</div>}

        <div className="editor-layout">
          <div>
            <div className="panel">
              <h2>Видео</h2>
              <div className="field">
                <label htmlFor="videoFile">Загрузить видеофайл (MP4/WebM/MOV)</label>
                <input className="input" id="videoFile" type="file" accept="video/*,audio/*" onChange={(e) => onVideoFile(e.target.files?.[0] || null)} />
                <div className="field-hint">Файл используется для предпросмотра и распознавания в текущей сессии. Для постоянного хранения файлов подключите объектное хранилище.</div>
              </div>

              <div className="field">
                <label htmlFor="sourceUrl">Ссылка на видео (YouTube/Vimeo/прямая)</label>
                <input className="input" id="sourceUrl" type="url" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." />
              </div>

              <div className="video-frame">
                {videoUrl ? (
                  <video ref={videoRef} src={videoUrl} controls onTimeUpdate={onTimeUpdate} onLoadedMetadata={onTimeUpdate} />
                ) : youtubeEmbed ? (
                  <iframe src={youtubeEmbed} title="YouTube preview" style={{ width: '100%', height: '100%', border: 0 }} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
                ) : sourceUrl && isDirectVideo(sourceUrl) ? (
                  <video ref={videoRef} src={sourceUrl} controls onTimeUpdate={onTimeUpdate} onLoadedMetadata={onTimeUpdate} />
                ) : (
                  <div style={{ color: '#c8d5ce', padding: 24, textAlign: 'center' }}>
                    Загрузите файл или вставьте прямую ссылку на видео для предпросмотра.
                  </div>
                )}
                {activeCue && (videoUrl || isDirectVideo(sourceUrl)) && (
                  <div className={`subtitle-overlay ${style.position}`} style={{ color: style.color, background: mode === 'floating' ? 'transparent' : style.background, fontSize: style.fontSize / 2, fontFamily: style.fontFamily, textShadow: `0 1px 2px ${style.outline}`, maxWidth: `${Math.min(96, 40 + style.maxLines * 10)}%` }}>
                    {renderCueText(activeCue, currentTimeMs, mode, style.highlightColor)}
                  </div>
                )}
              </div>
              {youtubeEmbed && !videoUrl && (
                <p className="small" style={{ marginTop: 10 }}>Для YouTube-ссылки предпросмотр показывается через embed. Синхронная подсветка поверх YouTube-iframe недоступна в этом MVP; для точного превью загрузите локальный файл видео.</p>
              )}
            </div>

            <div className="panel">
              <h2>Настройки стиля</h2>
              <div className="two-col">
                <div className="field">
                  <label htmlFor="title">Название</label>
                  <input className="input" id="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
                </div>
                <div className="field">
                  <label htmlFor="mode">Режим показа</label>
                  <select className="input" id="mode" value={mode} onChange={(e) => setMode(e.target.value as Project['subtitleMode'])}>
                    <option value="simple">Простые</option>
                    <option value="highlight">Подсветка фразы</option>
                    <option value="karaoke">Караоке (по словам)</option>
                    <option value="floating">Плавающие</option>
                  </select>
                </div>
              </div>
              <div className="two-col">
                <div className="field">
                  <label htmlFor="fontSize">Размер шрифта</label>
                  <input className="input" id="fontSize" type="number" min={16} max={96} value={style.fontSize} onChange={(e) => setStyle({ ...style, fontSize: Number(e.target.value) })} />
                </div>
                <div className="field">
                  <label htmlFor="position">Позиция</label>
                  <select className="input" id="position" value={style.position} onChange={(e) => setStyle({ ...style, position: e.target.value as Project['style']['position'] })}>
                    <option value="bottom">Снизу</option>
                    <option value="middle">По центру</option>
                    <option value="top">Сверху</option>
                  </select>
                </div>
              </div>
              <div className="two-col">
                <div className="field">
                  <label htmlFor="color">Цвет текста</label>
                  <input className="input" id="color" type="text" value={style.color} onChange={(e) => setStyle({ ...style, color: e.target.value })} />
                </div>
                <div className="field">
                  <label htmlFor="highlightColor">Цвет подсветки</label>
                  <input className="input" id="highlightColor" type="text" value={style.highlightColor} onChange={(e) => setStyle({ ...style, highlightColor: e.target.value })} />
                </div>
              </div>
            </div>
          </div>

          <div>
            <div className="panel">
              <div className="toolbar">
                <button className="btn btn-secondary" type="button" onClick={addCue}>Добавить фразу</button>
                <button className="btn btn-secondary" type="button" onClick={transcribe} disabled={transcribing}>{transcribing ? 'Распознаём…' : 'Автогенерация'}</button>
                <label className="btn btn-secondary" style={{ margin: 0 }}>
                  Импорт SRT/VTT
                  <input type="file" accept=".srt,.vtt,text/plain" style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; if (f) importText(f); e.currentTarget.value=''; }} />
                </label>
              </div>
              <p className="small" style={{ marginTop: 0 }}>Автогенерация использует серверный ключ распознавания. Если ключ не настроен, добавьте фразы вручную или импортируйте SRT/VTT.</p>
              <div className="cue-list">
                {cues.map((cue, i) => (
                  <div className={`cue-item ${i === activeCueIndex ? 'active' : ''}`} key={i}>
                    <div className="cue-time">Фраза {i + 1}</div>
                    <div className="cue-row">
                      <input type="number" min={0} value={cue.startMs} onChange={(e) => updateCue(i, { startMs: Number(e.target.value) })} aria-label={`Начало фразы ${i + 1} в миллисекундах`} />
                      <input type="number" min={0} value={cue.endMs} onChange={(e) => updateCue(i, { endMs: Number(e.target.value) })} aria-label={`Конец фразы ${i + 1} в миллисекундах`} />
                    </div>
                    <textarea className="cue-text" value={cue.text} onChange={(e) => updateCue(i, { text: e.target.value })} aria-label={`Текст фразы ${i + 1}`} />
                    <div className="inline-actions" style={{ marginTop: 8 }}>
                      <button className="btn btn-ghost" type="button" onClick={() => seekTo(cue.startMs, videoRef)}>Перейти</button>
                      <button className="btn btn-ghost" type="button" onClick={() => removeCue(i)} disabled={cues.length === 1}>Удалить</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function seekTo(ms: number, ref: React.RefObject<HTMLVideoElement | null>) {
  if (ref.current) ref.current.currentTime = ms / 1000;
}

function renderCueText(cue: CueRow, currentTimeMs: number, mode: Project['subtitleMode'], highlightColor: string) {
  if (mode === 'karaoke') {
    const words = cue.words && cue.words.length ? cue.words : cue.text.split(/\s+/).filter(Boolean).map((text, idx, arr) => {
      const dur = Math.max(1, cue.endMs - cue.startMs);
      const step = dur / arr.length;
      return { text, startMs: Math.round(cue.startMs + step * idx), endMs: Math.round(cue.startMs + step * (idx + 1)) };
    });
    return words.map((w, i) => {
      const active = currentTimeMs >= w.startMs && currentTimeMs <= w.endMs;
      return <span key={i} style={{ color: active ? highlightColor : undefined, fontWeight: active ? 700 : undefined }}>{w.text} </span>;
    });
  }
  if (mode === 'highlight') {
    return <span style={{ color: highlightColor }}>{cue.text}</span>;
  }
  return cue.text;
}

function toYouTubeEmbed(url: string): string | null {
  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase();
    if (host === 'youtu.be') return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
    if (host.includes('youtube.com')) {
      const id = u.searchParams.get('v');
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
    return null;
  } catch { return null; }
}

function isDirectVideo(url: string) {
  return /\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/i.test(url);
}

function safeName(name: string) {
  return name.replace(/[^\p{L}\p{N}\-_ ]/gu, '').trim().replace(/\s+/g, '-') .slice(0, 80) || 'subtitles';
}
