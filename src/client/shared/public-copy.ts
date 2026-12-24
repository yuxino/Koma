type PublicLanguage = "en" | "zh";

export interface PublicFaqItem { question: string; answer: string }
export interface PublicStep { title: string; text: string }
export interface PublicUseCase { title: string; text: string }

export const publicCopy = {
  en: {
    h1: "Find the moment you need in a video.",
    description: "Upload a video or paste a direct MP4 URL for summaries, chapters, and searchable subtitles. Search the words you remember across your recent analyses and jump to the exact source moment.",
    login: "Continue with GitHub",
    loginNote: "Public profile only. No repository access requested.",
    loginUnavailable: "Sign-in is temporarily unavailable",
    checkAgain: "Check again",
    sessionExpired: "Your session expired. Sign in again to return to your videos.",
    authUnavailable: "GitHub sign-in could not be reached. Please try again shortly.",
    authIncomplete: "Sign-in wasn’t completed. Please try GitHub again.",
    accountNote: "Your videos and analysis history are saved to your account. Sign in with the same GitHub account to access them in another browser.",
    guideCta: "How to use Koma",
    capabilities: [
      ["Summaries and chapters", "Read a summary and browse the video by chapter."],
      ["Search and replay", "Search a line and jump straight to where it happened."],
      ["Download the results", "Download your summary, subtitles, and custom data."]
    ] as const,
    stepsTitle: "How to start",
    steps: [
      { title: "Sign in with GitHub", text: "Web analysis uses your GitHub account so the library stays available in another browser." },
      { title: "Add a video and describe the result", text: "Upload a local file or paste a direct MP4 URL, then say what you want extracted. Course, meeting, and product presets can fill in a starting request." },
      { title: "Review, search, and export", text: "Read summaries and chapters, or search your recent completed videos for words in original subtitles, frame descriptions, and tags. Jump back to the source, then export Markdown, SRT, or custom data." }
    ] satisfies PublicStep[],
    useCasesTitle: "What people use Koma for",
    useCases: [
      { title: "Lessons and talks", text: "Turn a lecture into a topic summary, key concepts, timestamped examples, and a short study outline." },
      { title: "Interviews and meetings", text: "Separate topics, then collect viewpoints, decisions, action items, and owners with timestamps." },
      { title: "Product videos", text: "List products, features, prices, use cases, and first appearance times, and keep spoken claims distinct from what the video shows." }
    ] satisfies PublicUseCase[],
    faqTitle: "Questions about Koma",
    faq: [
      { question: "What is Koma?", answer: "Koma is a self-hosted AI video analysis website. Upload a video or paste a direct MP4 URL to get summaries, searchable subtitles, chapters, key frames, and structured data." },
      { question: "Which videos can I analyze?", answer: "Upload a local video, or paste a directly downloadable HTTP(S) MP4 URL, including signed URLs. Platform pages, share links, and videos that need a login or subscription are not supported. Defaults are 500 MB and 15 minutes; a site can set different limits." },
      { question: "Do I need to sign in?", answer: "You can try the scripted sample without signing in. To analyze your own video, sign in with GitHub. Login only reads public profile information and does not request repository access." },
      { question: "What results does Koma produce?", answer: "Summaries, chapters, tags, subtitles, key-frame descriptions, and optional custom fields. Search a subtitle line or click a timestamp, chapter, tag, or key frame to return to that moment in the source video. AI output can be inaccurate; check it against the source." },
      { question: "Can I export the results?", answer: "Yes. Export Markdown analysis and SRT subtitles, or define custom fields and download JSON, CSV, Markdown, SRT, or TXT." },
      { question: "Where are videos processed and stored?", answer: "During analysis, audio is sent to the speech service, and key frames plus subtitle context are sent to the vision service. New jobs are visible to you and administrators. Videos and results stay until you or an administrator deletes them." },
      { question: "Can I use my own model key?", answer: "Signed-in users can paste their own API key. The key stays in the browser and is sent only with an analysis request. It is not stored on the server or written to logs." },
      { question: "Can I self-host Koma?", answer: "Yes. Self-hosting requires Node.js 22.13 or newer, GitHub sign-in, and speech and vision providers. Unconfigured providers produce mock output. Setup notes are in the GitHub repository." }
    ] satisfies PublicFaqItem[],
    privacySummary: "Usage limits and data privacy",
    privacyTitle: "How videos and data are handled",
    privacyText: "During analysis, audio is sent to the speech service, and key frames plus subtitle context are sent to the vision service. Videos and results stay until you or an administrator deletes them. Replay requires your signed-in account. Issued download links remain usable until they expire.",
    privacyLink: "Data and privacy details",
    limitsTitle: "Limits",
    limitsText: "Sign in with GitHub to analyze a video. Uploads default to 500 MB and 15 minutes, subject to this site's settings. Only local uploads and downloadable MP4 URLs are accepted. Third-party platform pages, share links, and login-protected media are not supported. After signing in, you can paste your own model API key; it stays in this browser.",
    sourceLink: "Source and setup guide",
    help: "Help",
    issues: "Report an issue",
    guideTitle: "How to use Koma",
    guideIntro: "Koma turns a local video or a direct MP4 URL into a summary you can search, check against the source, and export.",
    guideStart: "Open the Koma home page",
    guideSections: [
      { title: "1. Sign in", text: "Open Koma and continue with GitHub. The site reads public profile information only. After sign-in, New analysis is where you add a video, and My videos keeps the history for that account." },
      { title: "2. Choose a source", text: "Upload a local video, or paste a direct MP4 URL. Signed download URLs are accepted. YouTube, Bilibili, and other platform pages or share links are not parsed." },
      { title: "3. Describe the result", text: "Write what you need in plain language. You can start from a lesson, interview or meeting, or product preset, add quick suggestions, and review any generated JSON fields before analysis." },
      { title: "4. Read and check the result", text: "Koma uses speech and key frames to produce a summary, chapters, tags, subtitles, and structured data. Click a timestamp, subtitle, chapter, tag, or key frame to return to that moment. In My videos, Find moments searches your latest 200 completed videos without requesting a model. Subtitle translation starts only when requested. Check AI output against the source." },
      { title: "5. Export or come back later", text: "Download Markdown, SRT, or custom JSON, CSV, and TXT. Sign in with the same GitHub account in another browser to reopen the library, retry a failed job when the source is still available, or delete your own files." }
    ] satisfies PublicStep[],
    guideNotesTitle: "Limits worth knowing before you start",
    guideNotes: [
      "A public Koma site needs GitHub sign-in for web analysis. The local command-line tool can run without a GitHub account.",
      "Real subtitles need a speech provider. Summaries, frame analysis, and custom output need a vision provider. If those services are not configured, the site uses mock output.",
      "Download links you generate stay usable until they expire. Copies that were already downloaded or cached cannot be recalled."
    ]
  },
  zh: {
    h1: "从视频里，找到你要的那一刻。",
    description: "上传视频或粘贴 MP4 直链，获取摘要、章节和可搜索字幕。在近期分析中搜索记得的关键词，直接定位原片中的对应时间。",
    login: "使用 GitHub 登录",
    loginNote: "只读取公开账号信息，不申请仓库权限。",
    loginUnavailable: "登录服务暂时不可用",
    checkAgain: "重新检查",
    sessionExpired: "登录已过期。重新登录后，就能继续查看自己的视频。",
    authUnavailable: "GitHub 登录暂时没有连接成功，请稍后重试。",
    authIncomplete: "这次登录没有完成，请重新通过 GitHub 登录。",
    accountNote: "视频和分析记录保存在你的账号下。换个浏览器，用同一个 GitHub 账号登录即可查看。",
    guideCta: "如何使用 Koma",
    capabilities: [
      ["先看摘要和章节", "摘要与章节，帮助你快速了解内容和脉络。"],
      ["搜索字幕，回到原片", "搜索字幕，点一下就回到原片中的那一刻。"],
      ["下载分析结果", "摘要、字幕、自定义数据，下载后继续使用。"]
    ] as const,
    stepsTitle: "如何开始",
    steps: [
      { title: "使用 GitHub 登录", text: "网页分析使用 GitHub 账号，换个浏览器也能继续查看自己的资料库。" },
      { title: "放入视频并说明要求", text: "上传本地文件或粘贴 MP4 直链，再写下需要整理的内容。课程、会议和产品预设可以先填入一段起始要求。" },
      { title: "查看、搜索并导出", text: "阅读摘要和章节，或在近期已完成的视频中搜索原始字幕、画面描述和标签。定位原片后，导出 Markdown、SRT 或自定义数据。" }
    ] satisfies PublicStep[],
    useCasesTitle: "可以用 Koma 整理这些视频",
    useCases: [
      { title: "课程和讲解", text: "按主题归纳知识点，解释关键概念，列出带时间点的例子，并整理一份复习提纲。" },
      { title: "访谈和会议", text: "区分主要话题，提取各方观点、已作出的决定、待办事项与负责人，并用时间点标注依据。" },
      { title: "产品视频", text: "列出产品、卖点、价格、使用场景和首次出现时间，并区分口头主张与画面中实际展示的内容。" }
    ] satisfies PublicUseCase[],
    faqTitle: "关于 Koma 的常见问题",
    faq: [
      { question: "Koma 是什么？", answer: "Koma 是可自行部署的 AI 视频分析网站。上传视频或粘贴 MP4 直链，即可获得摘要、可搜索字幕、章节、关键帧和结构化数据。" },
      { question: "可以分析哪些视频？", answer: "可以上传本地视频，或粘贴可直接下载的 HTTP(S) MP4 直链，签名参数也可以。不解析平台页面、分享链接，以及需要登录或会员权限的视频。默认限制为 500 MB、15 分钟，站点可以另行配置。" },
      { question: "必须登录吗？", answer: "无需登录即可体验首页的脚本示例。分析自己的视频需要使用 GitHub 登录。登录只读取公开账号信息，不申请仓库权限。" },
      { question: "会得到哪些结果？", answer: "摘要、章节、标签、字幕、关键帧描述，以及可选的自定义字段。可以搜索字幕，或点击时间、章节、标签、关键帧回到原片对应位置。AI 输出可能有误，请对照原片核实。" },
      { question: "可以导出结果吗？", answer: "可以。能够导出 Markdown 分析和 SRT 字幕，也可以自定义字段并下载 JSON、CSV、Markdown、SRT 或 TXT。" },
      { question: "视频在哪里处理和保存？", answer: "分析时，音频会发送给语音服务，关键帧和字幕上下文会发送给视觉服务。新任务仅你和管理员可访问。视频和结果会保留到你或管理员删除。" },
      { question: "可以使用自己的模型 Key 吗？", answer: "登录后可以粘贴自己的 API Key。Key 只保存在浏览器，仅在分析请求中发送，不会写入服务器或日志。" },
      { question: "可以自行部署 Koma 吗？", answer: "可以。自行部署需要 Node.js 22.13 或更新版本、GitHub 登录，以及语音和视觉服务。未配置相应服务时使用演示数据。配置说明在 GitHub 仓库中。" }
    ] satisfies PublicFaqItem[],
    privacySummary: "使用限制与数据隐私",
    privacyTitle: "视频与数据如何处理",
    privacyText: "分析时，音频会发送给语音服务，关键帧和字幕上下文会发送给视觉服务。视频和结果会保留到你或管理员删除。回看需要登录本人账号；已经生成的下载链接在到期前仍可使用。",
    privacyLink: "数据与隐私说明",
    limitsTitle: "使用限制",
    limitsText: "需要使用 GitHub 登录。上传默认不超过 500 MB、15 分钟，实际以本站配置为准。只接受本地上传或可直接下载的 MP4 直链，不解析第三方平台页面、分享链接或需要登录的视频。你可以在登录后粘贴自己的模型 API Key；Key 只保存在当前浏览器。",
    sourceLink: "源码与部署指南",
    help: "使用帮助",
    issues: "反馈问题",
    guideTitle: "如何使用 Koma",
    guideIntro: "Koma 把本地视频或 MP4 直链整理成可搜索、可对照原片、可导出的分析结果。",
    guideStart: "打开 Koma 首页",
    guideSections: [
      { title: "1. 登录", text: "打开 Koma，使用 GitHub 登录。站点只读取公开账号信息。登录后，在「新建分析」中放入视频，「我的视频」保存该账号的历史记录。" },
      { title: "2. 选择视频来源", text: "上传本地视频，或粘贴 MP4 直链。可以使用带签名参数的下载地址。不解析 YouTube、哔哩哔哩等平台页面或分享链接。" },
      { title: "3. 说明想要的结果", text: "用平常的话写下需要整理的内容。可以从课程、访谈或会议、产品预设开始，补充快速选项，并在分析前检查生成的 JSON 字段。" },
      { title: "4. 查看并核对结果", text: "Koma 结合语音和关键帧生成摘要、章节、标签、字幕和结构化数据。点击时间、字幕、章节、标签或关键帧，即可回到原片对应位置。在「我的视频」选择「搜索视频内容」，可以搜索最近 200 个已完成的视频，不调用模型。字幕翻译由你主动触发。请对照原片核实 AI 输出。" },
      { title: "5. 导出或稍后继续", text: "下载 Markdown、SRT，或自定义 JSON、CSV 与 TXT。在其他浏览器使用同一 GitHub 账号登录，即可重新打开资料库；来源仍可用时可以重试失败任务，也可以删除自己的文件。" }
    ] satisfies PublicStep[],
    guideNotesTitle: "开始前需要知道的限制",
    guideNotes: [
      "公开站点的网页分析需要 GitHub 登录。本地命令行工具可以在没有 GitHub 账号的情况下运行。",
      "真实字幕需要语音服务。摘要、画面分析和自定义输出需要视觉模型。未配置相应服务时，站点使用演示数据。",
      "你生成的下载链接在到期前仍可使用。已经下载或缓存的副本无法收回。"
    ]
  }
} as const;

export function copyFor(language: PublicLanguage) {
  return publicCopy[language];
}
