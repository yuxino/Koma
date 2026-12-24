import { SUBTITLE_LANGUAGE_IDS, SUBTITLE_LANGUAGE_LABELS, type SubtitleLanguage } from "../../shared/subtitle-language.js";

export function SubtitleToolbar({
  language,
  subtitleLanguage,
  translationTarget,
  translationFailed,
  onApplyTranslation,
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
  translationTarget: SubtitleLanguage;
  translationFailed: boolean;
  onApplyTranslation: () => void;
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
      <span>{zh ? "翻译为" : "Translate to"}</span>
      <select value={translationTarget} onChange={(event) => onLanguageChange(event.target.value as SubtitleLanguage)} aria-label={zh ? "字幕翻译语言" : "Subtitle translation language"}>
        {SUBTITLE_LANGUAGE_IDS.map((id) => <option value={id} key={id}>{zh ? SUBTITLE_LANGUAGE_LABELS[id].zh : SUBTITLE_LANGUAGE_LABELS[id].en}</option>)}
      </select>
    </label>
    {translationTarget !== "original" && <button type="button" className="subtitle-translate-action" disabled={translating || !canExport || (translationTarget === subtitleLanguage && !translationFailed)} onClick={onApplyTranslation}>{translating ? (zh ? "正在翻译…" : "Translating…") : translationFailed ? (zh ? "重新翻译" : "Retry translation") : translationTarget === subtitleLanguage ? (zh ? "已翻译" : "Translated") : (zh ? "翻译字幕" : "Translate subtitles")}</button>}
    {translationTarget !== subtitleLanguage && <p className="subtitle-translation-hint">{zh ? "当前显示已加载的字幕；只有点击翻译才会调用模型服务。" : "Currently loaded subtitles remain visible. Translation uses your configured model only when requested."}</p>}
    <p className="subtitle-translation-hint">{zh ? "当前显示：" : "Showing: "}{subtitleLanguage === "original" || translationFailed ? (zh ? "原始字幕" : "Original subtitles") : translating ? (zh ? "原始字幕（等待翻译）" : "Original subtitles (translating)") : (zh ? SUBTITLE_LANGUAGE_LABELS[subtitleLanguage].zh : SUBTITLE_LANGUAGE_LABELS[subtitleLanguage].en)}</p>
    <label className="subtitle-bilingual">
      <input type="checkbox" checked={bilingual} disabled={subtitleLanguage === "original" || translating || translationFailed} onChange={(event) => onBilingualChange(event.target.checked)} />
      <span>{zh ? "双语" : "Bilingual"}</span>
    </label>
    <div className="subtitle-export">
      <button type="button" disabled={!canExport} onClick={onExportSrt}>{zh ? "导出" : "Export"}<small>.srt</small></button>
      <button type="button" disabled={!canExport} onClick={onExportVtt}>{zh ? "导出" : "Export"}<small>.vtt</small></button>
    </div>
    {translating && <p className="subtitle-status" role="status">{zh ? "正在生成翻译字幕…" : "Translating subtitles…"}</p>}
  </div>;
}
