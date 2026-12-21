import { SUBTITLE_LANGUAGE_IDS, SUBTITLE_LANGUAGE_LABELS, type SubtitleLanguage } from "../../shared/subtitle-language.js";

export function SubtitleToolbar({
  language,
  subtitleLanguage,
  bilingual,
  translating,
  canExport,
  onLanguageChange,
  onBilingualChange,
  onExportSrt,
  onExportVtt
}: {
  language: "en" | "zh";
  subtitleLanguage: SubtitleLanguage;
  bilingual: boolean;
  translating: boolean;
  canExport: boolean;
  onLanguageChange: (value: SubtitleLanguage) => void;
  onBilingualChange: (value: boolean) => void;
  onExportSrt: () => void;
  onExportVtt: () => void;
}) {
  const zh = language === "zh";
  return <div className="subtitle-toolbar">
    <label>
      <span>{zh ? "字幕语言" : "Subtitle language"}</span>
      <select value={subtitleLanguage} onChange={(event) => onLanguageChange(event.target.value as SubtitleLanguage)} aria-label={zh ? "字幕翻译语言" : "Subtitle translation language"}>
        {SUBTITLE_LANGUAGE_IDS.map((id) => <option value={id} key={id}>{zh ? SUBTITLE_LANGUAGE_LABELS[id].zh : SUBTITLE_LANGUAGE_LABELS[id].en}</option>)}
      </select>
    </label>
    <label className="subtitle-bilingual">
      <input type="checkbox" checked={bilingual} disabled={subtitleLanguage === "original"} onChange={(event) => onBilingualChange(event.target.checked)} />
      <span>{zh ? "双语" : "Bilingual"}</span>
    </label>
    <div className="subtitle-export">
      <button type="button" disabled={!canExport} onClick={onExportSrt}>{zh ? "导出" : "Export"}<small>.srt</small></button>
      <button type="button" disabled={!canExport} onClick={onExportVtt}>{zh ? "导出" : "Export"}<small>.vtt</small></button>
    </div>
    {translating && <p className="subtitle-status" role="status">{zh ? "正在生成翻译字幕…" : "Translating subtitles…"}</p>}
  </div>;
}
