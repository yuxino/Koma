<div align="center">
  <a href="https://github.com/yuxino/Koma/blob/main/docs/brand/product-icon.png"><img src="https://cdn.jsdelivr.net/gh/yuxino/Koma@main/docs/brand/product-icon.png" width="96" height="96" alt="Koma"></a>
  <h1>Koma</h1>
  <p>Summarize videos, search subtitles, and jump back to the source.</p>
  <p><a href="https://koma.yuxino.cn/">Try online</a> · <a href="#quick-start">Self-host</a> · <a href="https://github.com/yuxino/Koma/issues">Report an issue</a></p>
  <p><strong>English</strong> · <a href="README.zh-CN.md">简体中文</a></p>
</div>

Koma is a self-hosted AI video analysis tool. Upload a video or paste a direct MP4 URL to find the key moments and turn the results into notes or spreadsheets.

[![Koma interactive video evidence demo](public/koma-coast.webp)](https://koma.yuxino.cn/)

Search the sample captions of *A Day by the Sea* for “train” to jump to 0:04. Download the captions as an SRT file.

<a name="功能"></a>

## Features

- Generate summaries, chapters, tags, subtitles, and key-frame descriptions. Click a result to jump to that moment in the video.
- Search subtitles and export Markdown analysis or SRT subtitles. Define custom fields and generate JSON, CSV, Markdown, SRT, or TXT.
- In My videos → Find moments, search original subtitles, chapters, key-frame captions, and tags across the latest 200 completed videos; select a timestamp to open the source at that moment. Keyword search uses saved results, not a model call. Subtitle translation starts only when requested.
- Sign in with GitHub to view, search, retry, and delete your jobs across browsers. Signed-in users can paste their own API key to analyze with a personal model. The key stays in the browser and is not stored on the server or written to logs. A separate admin console configures the site default providers and keys.

<a name="快速开始"></a>

## Quick start

Requires Node.js 22.13+. FFmpeg and ffprobe are bundled.

```bash
git clone https://github.com/yuxino/Koma.git
cd Koma
npm install
npm run dev
```

Open `http://localhost:5173`. Web analysis requires [GitHub sign-in configuration](docs/CONFIGURATION.md#github-sign-in). Real subtitles need a speech provider; summaries, frame analysis, and custom output need a vision provider. Unconfigured providers produce mock output. See [Configuration](docs/CONFIGURATION.md).

Defaults are 500 MB and 15 minutes. Remote input must be a directly downloadable HTTP(S) MP4 file (signed query parameters are supported). Platform pages, share links, and login- or subscription-protected videos are not supported.

<a name="数据与隐私"></a>

## Data and privacy

[简体中文 · 数据与隐私](README.zh-CN.md#数据与隐私)

Audio goes to the configured speech provider; key frames and transcript context go to the vision provider. New jobs are accessible only to their owner and administrators. Videos and results remain stored until explicitly deleted; issued OSS download links remain usable by their holder until expiry. Custom analysis drafts and a user's own API key stay in the current browser, separated by account. The user key is sent only with an analysis request and is not stored on the server or written to logs.

See [job migration](docs/ADMIN.md#existing-jobs-and-migration) for access to and claiming of older replay links. GitHub sign-in does not grant admin access. Public deployments need an egress policy or trusted URL allowlist: URL import is not a complete SSRF boundary. See [Administration and storage](docs/ADMIN.md).

## CLI

Local command-line analysis does not require a GitHub account:

```bash
npm run build
node dist-server/cli.js demo.mp4 --lang en --json result.json
node dist-server/cli.js --help
```

<a name="文档"></a>

## Docs

[Configuration](docs/CONFIGURATION.md) · [Administration](docs/ADMIN.md) · [HTTP API](docs/API.md) · [Deployment](DEPLOY.md)
