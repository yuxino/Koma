import { copyFor } from "../../shared/public-copy.js";
import { publicPath, REPOSITORY_URL, type PublicLanguage } from "../../shared/public-site.js";

export function PublicFooter({ language, guide = false }: { language: PublicLanguage; guide?: boolean }) {
  const copy = copyFor(language);
  const zh = language === "zh";
  const home = publicPath(language);
  const source = REPOSITORY_URL + "/blob/main/" + (zh ? "README.md" : "README.en.md");
  return <footer className="koma-footer">
    <a className="family-brand" href={home}><img src="/koma-mark.webp" width="34" height="34" alt="" />Koma</a>
    {guide ? <a href={home + "#sample"}>{copy.sampleCta}</a> : <a href={publicPath(language, "guide")}>{copy.guideCta}</a>}
    <a href={source + (zh ? "#数据与隐私" : "#data-and-privacy")} target="_blank" rel="noreferrer">{copy.privacyLink}</a>
    <a href={REPOSITORY_URL} target="_blank" rel="noreferrer">GitHub</a>
    <a href={source} target="_blank" rel="noreferrer">{copy.sourceLink}</a>
  </footer>;
}
