type PublicLanguage = "en" | "zh";

export interface PublicFaqItem { question: string; answer: string }
export interface PublicStep { title: string; text: string }
export interface PublicUseCase { title: string; text: string }

export const publicCopy = {
  en: {
    h1: "AI video summaries. Check the source.",
    description: "Upload a video for AI analysis. Check the summary against key frames, search captions and export SRT. Your configured providers may charge for analysis.",
    login: "Continue with GitHub",
    loginNote: "Public profile only. No repository access requested.",
    loginUnavailable: "Sign-in is temporarily unavailable.",
    checkAgain: "Check again",
    sessionExpired: "Your session expired. Sign in again to return to your videos.",
    authUnavailable: "GitHub sign-in is unavailable. Please try again shortly.",
    authIncomplete: "Sign-in wasn’t completed. Please try GitHub again.",
    guideCta: "How to use Koma",
    sampleCta: "Try caption search",
    stepsTitle: "Turn a video into notes",
    steps: [
      { title: "Choose a video", text: "Sign in with GitHub, then upload a file or paste a direct MP4 link." },
      { title: "Tell Koma what to find", text: "Ask for a list of decisions, for example. Leave this blank for a general summary." },
      { title: "Check the source", text: "Click a caption to replay the scene. Save your notes as Markdown or download SRT subtitles." }
    ] satisfies PublicStep[],
    useCasesTitle: "What to ask Koma",
    useCases: [
      { title: "Lessons", text: "When the instructor says “this curve”, which chart is on screen? List the axis labels and timestamp. Flag anything too small to read." },
      { title: "Meetings", text: "What did we decide? Who’s responsible for each task?" },
      { title: "Travel videos", text: "List the places we visited and when each appears." }
    ] satisfies PublicUseCase[],
    faqTitle: "Common questions",
    faq: [
      { question: "Which videos can I analyze?", answer: "Upload a local file or use a direct MP4 download link. Signed URLs work. Platform pages, share links and videos behind a login do not. The default limits are 500 MB and 15 minutes." },
      { question: "Does the MP4 need a subtitle track?", answer: "No. A configured speech service transcribes the audio. A silent recording can still be summarized from key frames, but it has no speech to transcribe. The silent homepage demo uses hand-written captions." },
      { question: "How can I fix a name in the SRT file?", answer: "Search for the name, click the matching line and choose Edit a copy on the original track. Correct the spelling and download the full SRT or VTT before leaving. Editing runs in the browser without a model call. Saved captions and translations stay unchanged." },
      { question: "Do I need to sign in?", answer: "Try the sample without an account. Sign in with GitHub to analyze your own videos and access them on another device." },
      { question: "How do I check the results?", answer: "Search for a phrase, then click the caption to check the original video. The vision service sees selected key frames and captions. A brief slide or small label can be missed." },
      { question: "What can I export?", answer: "Download Markdown notes or SRT and VTT subtitles. Edit a copy to fix wording without changing timestamps or the original analysis. Custom fields can also be exported as JSON, CSV or TXT." },
      { question: "Who can see my videos?", answer: "Only you and site administrators can open new jobs. Audio goes to the speech service. Key frames and captions go to the vision service. Videos and results stay until you or an administrator deletes them. Download links work until they expire." },
      { question: "Can I use my own API key?", answer: "Use the site’s services or bring your own key (BYOK). Providers may charge. Your browser stores the key and sends it with requests that need it. The server does not save or log it." },
      { question: "Can I host Koma myself?", answer: "Yes. You’ll need Node.js 22.13 or newer and GitHub sign-in. Self-hosting does not guarantee offline processing. Choose where audio and key frames go when configuring speech and vision services. See the setup guide on GitHub." }
    ] satisfies PublicFaqItem[],
    privacyText: "During analysis, audio is sent to the speech service and key frames plus subtitle context to the vision service. Videos and results stay until you or an administrator deletes them. Replay requires your signed-in account. Issued download links remain usable until they expire.",
    privacyLink: "Data and privacy",
    limitsText: "Sign in with GitHub to analyze a local video or a directly downloadable MP4. The default limits are 500 MB and 15 minutes, subject to this site's settings. Platform pages, share links and login-protected media are not supported.",
    sourceLink: "Source and setup guide",
    issues: "Report an issue",
    guideTitle: "How to use Koma",
    guideIntro: "Try the silent clip without signing in. Search for “train” to pause at 0:04. What color is it? Choose “Edit a copy”, add the colors you see and download all three captions as SRT.",
    guideSections: [
      { title: "1. Sign in", text: "Continue with GitHub, then open New analysis. Koma only reads your public profile." },
      { title: "2. Choose a video", text: "Upload a file or paste a direct MP4 link. Signed download links work. YouTube and Bilibili pages do not." },
      { title: "3. Describe the result", text: "Try “List each scene and its start time.” You can also edit a template or choose your own table columns." },
      { title: "4. Find a moment", text: "In your results, search for a phrase and click the matching caption. Compare the summary with nearby key frames, then replay the source to verify details." },
      { title: "5. Export your notes", text: "Download Markdown notes or SRT/VTT subtitles. To correct text, switch to original subtitles and edit a copy. Download it before leaving. Your edits stay in this tab. For custom fields, you can also choose JSON, CSV or TXT. In My videos, Find moments searches the last 200 completed videos without using a model." }
    ] satisfies PublicStep[],
    guideNotesTitle: "Usage limits",
    guideNotes: [
      "The web app requires GitHub sign-in. The local command-line tool works without an account.",
      "Use site-configured services or bring your own API key (BYOK). Providers may charge for analysis. Missing speech or vision services use sample data. Editing a copy makes no model requests.",
      "Download links stay usable until they expire. Deleting a video cannot recall copies already downloaded."
    ]
  },
  zh: {
    h1: "AI 总结视频，回原片核对。",
    description: "上传本地视频，让 AI 分析画面和语音。对照关键帧核实摘要，搜索字幕并导出 SRT。实际分析需配置服务，可能产生费用。",
    login: "使用 GitHub 登录",
    loginNote: "只读取公开账号信息，不申请仓库权限。",
    loginUnavailable: "登录服务暂时不可用。",
    checkAgain: "重新检查",
    sessionExpired: "登录已过期。请重新登录，继续查看自己的视频。",
    authUnavailable: "暂时无法连接 GitHub，请稍后重试。",
    authIncomplete: "登录未完成，请重新通过 GitHub 登录。",
    guideCta: "如何使用 Koma",
    sampleCta: "试搜字幕",
    stepsTitle: "把视频整理成笔记",
    steps: [
      { title: "选个视频", text: "用 GitHub 登录后，上传本地文件或粘贴 MP4 直链。" },
      { title: "写下你的要求", text: "比如「列出会上定下的事」。只想看摘要，留空就行。" },
      { title: "回看原片，导出笔记", text: "点字幕跳回原片核对。下载 Markdown 笔记或 SRT、VTT 字幕。要改错字，切回「仅原文」，点「修订副本」。草稿只在当前页面，离开前请下载。" }
    ] satisfies PublicStep[],
    useCasesTitle: "可以这样问 Koma",
    useCases: [
      { title: "课程", text: "老师说「这条曲线」时，屏幕上是哪张图？列出横纵轴和时间点，看不清的地方请标出来。" },
      { title: "会议", text: "会上定了哪几件事？谁负责跟进？" },
      { title: "旅行视频", text: "列出去过的地方和对应的时间。" }
    ] satisfies PublicUseCase[],
    faqTitle: "常见问题",
    faq: [
      { question: "可以分析哪些视频？", answer: "支持本地文件和能直接下载的 MP4 链接，包括带签名的地址。平台播放页、分享链接和需要登录的视频不能直接用。默认上限为 500 MB、15 分钟。" },
      { question: "本地 MP4 没有字幕轨，也能生成 SRT 吗？", answer: "可以。配置语音服务后，Koma 会根据音频听写并标记时间。无声录屏可以用视觉服务根据关键帧生成摘要，但没有语音可听写。首页的无声短片配的是手写字幕。" },
      { question: "怎么改正字幕里的人名？", answer: "在原文里搜索人名，点命中的句子回听，再点「修订副本」。改好后下载完整的 SRT 或 VTT，时间码不变。修订在浏览器里完成，不调用模型，不改历史记录和译文。离开页面前记得下载。" },
      { question: "必须登录吗？", answer: "首页示例无需登录。分析自己的视频需要用 GitHub 登录。换台设备，用同一个账号就能接着看。" },
      { question: "怎么核对分析结果？", answer: "搜一句讲解，点字幕回到原片。视觉服务结合抽取的关键帧和字幕生成摘要，可能漏掉一闪而过的幻灯片或小字。点关键帧可核对当时的画面。" },
      { question: "能导出哪些格式？", answer: "笔记可以存成 Markdown，字幕可以下载成 SRT 或 VTT。修订原文副本可改错字，保留时间码和原分析。自定义字段还支持 JSON、CSV 和 TXT。" },
      { question: "谁能看到我的视频？", answer: "新任务只有你和管理员能查看。分析时，音频发给语音服务，关键帧和字幕发给视觉服务。视频和结果会保留到你或管理员删除。已生成的下载链接在到期前仍可用。" },
      { question: "能用自己的 API Key 吗？", answer: "可以使用站点配置的服务，也可以自带密钥（BYOK）。服务商可能收费。密钥保存在当前浏览器，随需要它的请求发送。服务器不会保存密钥，也不会把它写入日志。" },
      { question: "能自己部署 Koma 吗？", answer: "可以。需要 Node.js 22.13 及以上版本和 GitHub 登录。自托管不等于完全离线。配置语音和视觉服务时，请确认音频和关键帧会发往哪里。部署步骤见 GitHub 仓库。" }
    ] satisfies PublicFaqItem[],
    privacyText: "分析时，音频发给语音服务，关键帧和字幕发给视觉服务。视频和结果会保留到你或管理员删除。回看需要登录本人账号。已生成的下载链接在到期前仍可用。",
    privacyLink: "数据与隐私",
    limitsText: "使用 GitHub 登录后可上传本地视频或粘贴 MP4 下载直链。默认上限为 500 MB、15 分钟，实际以本站配置为准。平台播放页、分享链接和需要登录的视频不能直接用。",
    sourceLink: "源码与部署指南",
    issues: "反馈问题",
    guideTitle: "如何使用 Koma",
    guideIntro: "免登录试一遍。搜「电车」，点字幕跳到第 4 秒。电车是什么颜色？点「修订副本」，把看到的颜色补进这句，再下载含三句字幕的 SRT。",
    guideSections: [
      { title: "1. 登录", text: "用 GitHub 登录，打开「新建分析」。Koma 只读取公开账号信息。" },
      { title: "2. 选择视频", text: "上传本地文件，或粘贴 MP4 下载直链。带签名的下载地址也可以。YouTube、哔哩哔哩等平台的播放页不能直接用。" },
      { title: "3. 写下你的要求", text: "比如「列出每个镜头和开始时间」。也可以修改模板，或在「自定义导出字段」里设置列名。" },
      { title: "4. 找到原片片段", text: "在分析结果里搜一句讲解，点命中的字幕跳到对应时间。对照摘要和附近的关键帧，点回原片确认画面细节。" },
      { title: "5. 导出笔记", text: "下载 Markdown 笔记或 SRT、VTT 字幕。要改错字，切回「仅原文」，点「修订副本」。草稿只在当前页面，离开前请下载。自定义字段还支持 JSON、CSV 和 TXT。下次从「我的视频」里搜索最近 200 个已完成的视频，不必再调用模型。" }
    ] satisfies PublicStep[],
    guideNotesTitle: "使用限制",
    guideNotes: [
      "网页分析需要用 GitHub 登录。本地命令行工具无需登录。",
      "可用站点配置的服务或自带 API Key（BYOK）。服务商可能收取分析费用。未配置语音或视觉服务时，对应结果会使用演示数据。手动修订副本不调用模型。",
      "下载链接在到期前仍可用。已经下载或缓存的副本无法收回。"
    ]
  }
} as const;

export function copyFor(language: PublicLanguage) {
  return publicCopy[language];
}
