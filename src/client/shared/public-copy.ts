type PublicLanguage = "en" | "zh";

export interface PublicFaqItem { question: string; answer: string }
export interface PublicStep { title: string; text: string }
export interface PublicUseCase { title: string; text: string }

export const publicCopy = {
  en: {
    h1: "Search captions. Jump to the clip.",
    description: "Upload a video to get searchable captions, a summary and chapters.",
    login: "Continue with GitHub",
    loginNote: "Public profile only. No repository access requested.",
    loginUnavailable: "Sign-in is temporarily unavailable.",
    checkAgain: "Check again",
    sessionExpired: "Your session expired. Sign in again to return to your videos.",
    authUnavailable: "GitHub sign-in is unavailable. Please try again shortly.",
    authIncomplete: "Sign-in wasn’t completed. Please try GitHub again.",
    guideCta: "How to use Koma",
    stepsTitle: "Turn a video into notes",
    steps: [
      { title: "Choose a video", text: "Sign in with GitHub, then upload a file or paste a direct MP4 link." },
      { title: "Tell Koma what to find", text: "Ask for a list of decisions, for example. Leave this blank for a general summary." },
      { title: "Check the source", text: "Click a caption to replay the scene. Save your notes as Markdown or download SRT subtitles." }
    ] satisfies PublicStep[],
    useCasesTitle: "What to ask Koma",
    useCases: [
      { title: "Lessons", text: "List each concept, an example and the timestamp." },
      { title: "Meetings", text: "What did we decide? Who’s responsible for each task?" },
      { title: "Product videos", text: "List each product, its price and when it first appears." }
    ] satisfies PublicUseCase[],
    faqTitle: "Common questions",
    faq: [
      { question: "Which videos can I analyze?", answer: "Upload a local file or use a direct MP4 download link. Signed URLs work. Platform pages, share links and videos behind a login do not. The default limits are 500 MB and 15 minutes." },
      { question: "Do I need to sign in?", answer: "Try the sample without an account. Sign in with GitHub to analyze your own videos and access them on another device." },
      { question: "How do I check the results?", answer: "Click a caption, chapter, tag or key frame to check it against the original video. AI can miss details." },
      { question: "What can I export?", answer: "Download Markdown notes and SRT subtitles. Custom fields can also be exported as JSON, CSV or TXT." },
      { question: "Who can see my videos?", answer: "Only you and site administrators can open new jobs. Audio goes to the speech service. Key frames and captions go to the vision service. Videos and results stay until you or an administrator deletes them. Download links work until they expire." },
      { question: "Can I use my own API key?", answer: "Yes. Your browser stores the key and sends it only with your analysis requests. The server does not save or log it." },
      { question: "Can I host Koma myself?", answer: "Yes. You’ll need Node.js 22.13 or newer and GitHub sign-in. Set up speech and vision providers for real results. See the setup guide on GitHub." }
    ] satisfies PublicFaqItem[],
    privacyText: "During analysis, audio is sent to the speech service and key frames plus subtitle context to the vision service. Videos and results stay until you or an administrator deletes them. Replay requires your signed-in account. Issued download links remain usable until they expire.",
    privacyLink: "Data and privacy",
    limitsText: "Sign in with GitHub to analyze a local video or a directly downloadable MP4. The default limits are 500 MB and 15 minutes, subject to this site's settings. Platform pages, share links and login-protected media are not supported.",
    sourceLink: "Source and setup guide",
    issues: "Report an issue",
    guideTitle: "How to use Koma",
    guideIntro: "Find “checkout” in a design meeting and download the captions.",
    guideSections: [
      { title: "1. Sign in", text: "Continue with GitHub, then open New analysis. Koma only reads your public profile." },
      { title: "2. Choose a video", text: "Upload a file or paste a direct MP4 link. Signed download links work. YouTube and Bilibili pages do not." },
      { title: "3. Describe the result", text: "Try “List the buttons to change and why.” Or start with a template. For a table, choose your columns before you run the analysis." },
      { title: "4. Find a moment", text: "Search the captions for “checkout” and click the match to jump to 0:04. Chapters, tags and key frames also link to the source. For translated captions, choose a language." },
      { title: "5. Export your notes", text: "Save notes as Markdown or captions as SRT. For custom fields, you can also choose JSON, CSV or TXT. In My videos, Find moments searches the last 200 completed videos without using a model." }
    ] satisfies PublicStep[],
    guideNotesTitle: "Usage limits",
    guideNotes: [
      "The web app requires GitHub sign-in. The local command-line tool works without an account.",
      "Without speech or vision providers, Koma uses sample data for the missing service.",
      "Download links stay usable until they expire. Deleting a video cannot recall copies already downloaded."
    ]
  },
  zh: {
    h1: "搜视频字幕，跳到那一秒。",
    description: "上传视频，自动生成字幕、摘要和章节。",
    login: "使用 GitHub 登录",
    loginNote: "只读取公开账号信息，不申请仓库权限。",
    loginUnavailable: "登录服务暂时不可用。",
    checkAgain: "重新检查",
    sessionExpired: "登录已过期。请重新登录，继续查看自己的视频。",
    authUnavailable: "暂时无法连接 GitHub，请稍后重试。",
    authIncomplete: "登录未完成，请重新通过 GitHub 登录。",
    guideCta: "如何使用 Koma",
    stepsTitle: "把视频整理成笔记",
    steps: [
      { title: "选个视频", text: "用 GitHub 登录后，上传本地文件或粘贴 MP4 直链。" },
      { title: "写下你的要求", text: "比如「列出会上定下的事」。只想看摘要，留空就行。" },
      { title: "回看原片，导出笔记", text: "点字幕跳回原片核对。笔记存成 Markdown，字幕下载成 SRT。" }
    ] satisfies PublicStep[],
    useCasesTitle: "可以这样问 Koma",
    useCases: [
      { title: "课程", text: "列出知识点、例子和对应的时间。" },
      { title: "会议", text: "会上定了哪几件事？谁负责跟进？" },
      { title: "产品视频", text: "把商品名、价格和首次出镜时间列成表。" }
    ] satisfies PublicUseCase[],
    faqTitle: "常见问题",
    faq: [
      { question: "可以分析哪些视频？", answer: "支持本地文件和能直接下载的 MP4 链接，包括带签名的地址。平台播放页、分享链接和需要登录的视频不能直接用。默认上限为 500 MB、15 分钟。" },
      { question: "必须登录吗？", answer: "首页示例无需登录。分析自己的视频需要用 GitHub 登录。换台设备，用同一个账号就能接着看。" },
      { question: "怎么核对分析结果？", answer: "点字幕、章节、标签或关键帧，就能跳回对应画面。AI 可能听错或看错，重要内容记得回看。" },
      { question: "能导出哪些格式？", answer: "笔记可以存成 Markdown，字幕可以下载成 SRT。自定义字段还支持 JSON、CSV 和 TXT。" },
      { question: "谁能看到我的视频？", answer: "新任务只有你和管理员能查看。分析时，音频发给语音服务，关键帧和字幕发给视觉服务。视频和结果会保留到你或管理员删除。已生成的下载链接在到期前仍可用。" },
      { question: "能用自己的 API Key 吗？", answer: "可以。密钥保存在当前浏览器，只随分析请求发送。服务器不会保存密钥，也不会把它写入日志。" },
      { question: "能自己部署 Koma 吗？", answer: "可以。需要 Node.js 22.13 及以上版本和 GitHub 登录。配置语音和视觉服务后即可分析。部署步骤见 GitHub 仓库。" }
    ] satisfies PublicFaqItem[],
    privacyText: "分析时，音频发给语音服务，关键帧和字幕发给视觉服务。视频和结果会保留到你或管理员删除。回看需要登录本人账号。已生成的下载链接在到期前仍可用。",
    privacyLink: "数据与隐私",
    limitsText: "使用 GitHub 登录后可上传本地视频或粘贴 MP4 下载直链。默认上限为 500 MB、15 分钟，实际以本站配置为准。平台播放页、分享链接和需要登录的视频不能直接用。",
    sourceLink: "源码与部署指南",
    issues: "反馈问题",
    guideTitle: "如何使用 Koma",
    guideIntro: "搜「结账」回看设计评审，再下载字幕。",
    guideSections: [
      { title: "1. 登录", text: "用 GitHub 登录，打开「新建分析」。Koma 只读取公开账号信息。" },
      { title: "2. 选择视频", text: "上传本地文件，或粘贴 MP4 下载直链。带签名的下载地址也可以。YouTube、哔哩哔哩等平台的播放页不能直接用。" },
      { title: "3. 写下你的要求", text: "比如「把要改的按钮和原因列成表」。也可以选一个模板再修改。需要指定表格列名时，先在「自定义导出字段」里设置。" },
      { title: "4. 找到原片片段", text: "搜「结账」，点命中的字幕就会跳到第 4 秒。点章节、标签或关键帧也能跳回原片。需要翻译字幕时，再选择语言。" },
      { title: "5. 导出笔记", text: "笔记存成 Markdown，字幕下载成 SRT。自定义字段还支持 JSON、CSV 和 TXT。下次从「我的视频」里搜索最近 200 个已完成的视频，不必再调用模型。" }
    ] satisfies PublicStep[],
    guideNotesTitle: "使用限制",
    guideNotes: [
      "网页分析需要用 GitHub 登录。本地命令行工具无需登录。",
      "未配置语音或视觉服务时，对应结果会使用演示数据。",
      "下载链接在到期前仍可用。已经下载或缓存的副本无法收回。"
    ]
  }
} as const;

export function copyFor(language: PublicLanguage) {
  return publicCopy[language];
}
