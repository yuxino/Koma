import { useState, type ReactNode } from "react";
import "./postcard.css";

// A tiny railway runs through the language menu. Preview on focus as well as hover.
export function LocalePostcard({
  current,
  children,
  panel,
}: {
  current: string;
  panel: string;
  children: ReactNode;
}) {
  const [hover, setHover] = useState("");
  const [focus, setFocus] = useState("");
  const region = hover || focus || current;
  const code = /zh-(TW|Hant)/i.test(region) ? "tw" : region.split("-")[0] || "en";
  const target = (el: EventTarget) => (el instanceof Element ? (el.closest("a")?.lang ?? "") : "");
  return (
    <div
      className={panel + " locale-postcard"}
      onPointerOver={(event) => setHover(target(event.target))}
      onPointerLeave={() => setHover("")}
      onFocus={(event) => setFocus(target(event.target))}
      onBlur={() => setFocus("")}
    >
      <div aria-hidden="true" className="railway-window" dir="ltr">
        <svg viewBox="0 0 320 86" preserveAspectRatio="xMidYMax slice" fill="none">
          <circle className="sky-disc" cx="74" cy="31" r="14" />
          <path
            className="mist"
            d="M20 34h49q-5-5-14-4-7-14-19-2-9-2-16 6Zm118-16h28q-3-4-9-3-6-8-12 0-4 0-7 3Zm140 11h43q-8-5-13-4-8-12-17-1-8-1-13 5Z"
          />
          <g className="sparks" stroke="currentColor" strokeLinecap="round">
            <path d="M31 12v6m-3-3h6m141 10v5m-2.5-2.5h5M293 9v7m-3.5-3.5h7" />
            <path d="M96 30q4-2 6 2 2-4 6-4m4-7q3-1 5 2 2-3 5-3" />
          </g>
          <path
            fill="var(--far)"
            d="M0 46Q16 40 42 51T97 49Q134 35 159 49T214 45T269 47Q291 33 320 38V77H0Z"
          />
          <g className="station" key={code}>
            <Landmark code={code} />
          </g>
          <path
            fill="var(--near)"
            d="M0 42Q33 49 57 62T125 61T189 63Q238 75 270 59Q289 48 320 46V86H0Z"
          />
          <g stroke="var(--trees)" strokeWidth="3" strokeLinecap="round">
            {[9, 16, 21, 28, 30, 42, 179, 188, 196, 207, 258, 267, 271, 293, 300, 315].map(
              (x, i) => (
                <path key={x} d={`M${x} 72v-${((i * 7) % 17) + 6}`} strokeWidth={(i % 3) + 3} />
              ),
            )}
          </g>
          <path fill="var(--water)" d="M0 73h320v13H0Z" />
          <path
            stroke="var(--glint)"
            strokeLinecap="round"
            d="M24 80h16m21 2h14m-23-5h14m35 3h29m-7 3h14m36-4h25m75 4h19m-30-4h18m-56 4h10"
          />
          <g stroke="var(--bridge)" strokeWidth="3">
            <path d="M0 73h320" />
            {[5, 45, 85, 125, 165, 205, 245, 285].map((x) => (
              <path key={x} d={`M${x} 86V74h3v12m-3-6-6-7m9 7 6-7`} />
            ))}
          </g>
          <g className="railcar">
            {[0, 29, 58].map((x) => (
              <g key={x} transform={`translate(${x} 0)`}>
                <rect y="61" width="28" height="10" rx="2" fill="#fff4da" />
                <path d="M0 68h28v2H0Z" fill="#ed6253" />
                <path d="M3 65h22" stroke="var(--windows)" strokeWidth="3" strokeDasharray="4 2" />
                <path d="M3 71h4m14 0h4" stroke="#343644" strokeWidth="2" />
              </g>
            ))}
            <path fill="#fff4d7" d="m86 65 13 5-13-1Z" opacity=".7" />
          </g>
        </svg>
      </div>
      {children}
    </div>
  );
}

function Landmark({ code }: { code: string }) {
  if (code === "ja")
    return (
      <>
        <path fill="var(--stone)" d="M129 67q45-6 81-51l15 1q36 43 76 51Z" />
        <path fill="#fffaf5" d="m191 36 19-20 15 1 19 20-16-7 3 8-12-9-5 8-5-9Z" />
        <path
          stroke="var(--roof)"
          strokeWidth="3"
          d="M253 45v20m14-20v20m-18-21q10 4 22 0m-20 7h18"
        />
      </>
    );
  if (code === "zh" || code === "th" || code === "vi")
    return (
      <g transform={code === "zh" ? "translate(226 0)" : "translate(215 3)"}>
        <path stroke="var(--roof)" strokeWidth="2" d="M0 8v12" />
        {[17, 29, 42, 55].map((y, i) => (
          <g key={y} transform={`translate(0 ${y}) scale(${0.64 + i * 0.13} 1)`}>
            <rect x="-16" y="5" width="32" height="11" fill="var(--brick)" />
            <path d="M-13 11h27" stroke="var(--glint)" strokeWidth="5" strokeDasharray="4 4" />
            <path d="M-24 6Q-13 7 0-4 13 7 24 6L18 9h-36Z" fill="var(--roof)" />
          </g>
        ))}
      </g>
    );
  if (code === "fr")
    return (
      <g stroke="var(--roof)" strokeLinejoin="round">
        <path
          d="M229 7q-1 36-21 61h9q12-25 24 0h9Q231 43 229 7Z"
          fill="var(--stone)"
          strokeWidth="2"
        />
        <path d="M213 52h32m-26-12h20m-14-19h8" strokeWidth="3" />
      </g>
    );
  if (code === "tr" || code === "ar" || code === "id")
    return (
      <>
        <path fill="var(--stone)" d="M207 68V45q0-15 21-19 21 4 21 19v23Z" />
        <path d="M202 64V24m52 40V24m-26-5v12" stroke="var(--roof)" strokeWidth="3" />
        <path fill="var(--roof)" d="m199 24 3-10 3 10m46 0 3-10 3 10M201 46h54v5h-54z" />
        <path d="M211 56h35" stroke="var(--glint)" strokeWidth="6" strokeDasharray="4 4" />
      </>
    );
  if (code === "nl")
    return (
      <g>
        <path d="M210 67l6-32h12l6 32" fill="var(--brick)" />
        <path d="m199 24 46 22m-12-34-22 46" stroke="var(--roof)" strokeWidth="4" />
        <circle cx="222" cy="35" r="4" fill="var(--glint)" />
      </g>
    );
  if (code === "en" || code === "ko" || code === "tw")
    return (
      <>
        {[27, 18, 36, 49, 34, 20, 30].map((h, i) => (
          <g key={i} transform={`translate(${165 + i * 17} ${68 - h})`}>
            <rect width="15" height={h} fill={i % 2 === 0 ? "var(--stone)" : "var(--roof)"} />
            <path
              d={`M5 3v${h - 5}M10 3v${h - 5}`}
              stroke="var(--glint)"
              strokeWidth="2.5"
              strokeDasharray="2 4"
            />
          </g>
        ))}
        <path stroke="var(--roof)" d="M223 5v19m-3 0v-9h6v9" strokeWidth="2" />
        {code === "en" && (
          <>
            <circle cx="223" cy="29" r="6" fill="var(--glint)" />
            <path d="M223 25v4l3 1" stroke="var(--roof)" strokeWidth="1.5" />
          </>
        )}
      </>
    );
  return (
    <>
      {[26, 17, 24, 37, 21, 27].map((h, i) => (
        <g key={i} transform={`translate(${169 + i * 18} ${68 - h})`}>
          <rect width="18" height={h} fill={i % 2 === 0 ? "var(--stone)" : "var(--brick)"} />
          <path d={`M-2 0 9 -${i === 3 ? 19 : 7} 20 0Z`} fill="var(--roof)" />
          <path d="M4 6h12m-12 7h12" stroke="var(--glint)" strokeWidth="4" strokeDasharray="3 4" />
        </g>
      ))}
    </>
  );
}
