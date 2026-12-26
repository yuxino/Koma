import { useState, type ReactNode } from "react";
import "./postcard.css";

// A tiny railway runs through the language menu. Preview on focus as well as hover.
export function LocalePostcard({
  current,
  children,
  staticAlternative,
  panel,
}: {
  current: string;
  panel: string;
  children: ReactNode;
  /** A two-language, server-rendered guide has no React runtime. */
  staticAlternative?: string;
}) {
  const [hover, setHover] = useState("");
  const [focus, setFocus] = useState("");
  const region = staticAlternative ? current : hover || focus || current;
  const code = stationCode(region);
  const target = (el: EventTarget) => (el instanceof Element ? (el.closest("a")?.lang ?? "") : "");
  return (
    <div
      className={panel + " locale-postcard"}
      onPointerOver={(event) => setHover(target(event.target))}
      onPointerLeave={() => setHover("")}
      onFocus={(event) => {
        setHover("");
        setFocus(target(event.target));
      }}
      onPointerDown={(event) => setHover(target(event.target))}
      onBlur={() => setFocus("")}
    >
      <div aria-hidden="true" className="railway-window" dir="ltr" data-scene={code}>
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
          <g className="station" key={code} data-place={code}>
            <Landmark code={code} />
          </g>
          {staticAlternative && (
            <g className="station alternate" data-place={stationCode(staticAlternative)}>
              <Landmark code={stationCode(staticAlternative)} />
            </g>
          )}
          <path
            fill="var(--near)"
            d="M0 45Q38 49 57 62T125 61T189 63Q238 72 270 61Q291 49 320 46V86H0Z"
          />
          <g stroke="var(--trees)" strokeWidth="3" strokeLinecap="round">
            {[9, 16, 21, 28, 30, 42, 130, 136, 148, 152, 279, 287, 291, 293, 300, 315].map(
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

function stationCode(locale: string) {
  const tag = locale.toLowerCase().replaceAll("_", "-");
  if (/^zh-(hant|tw|mo|hk)(-|$)/.test(tag)) return "tw";
  return tag.split("-")[0] || "en";
}

// The train runs at y=61. Keep the silhouettes readable above its roof,
// even when the whole postcard is only 270 CSS pixels wide.
const roof = "var(--roof)",
  stone = "var(--stone)",
  red = "var(--brick)",
  light = "var(--glint)",
  gold = "var(--gold)",
  green = "var(--jade)",
  cream = "var(--plaster)",
  trees = "var(--trees)";

function Landmark({ code }: { code: string }) {
  switch (code) {
    case "zh": // Beijing · Hall of Prayer for Good Harvests
      return (
        <g transform="translate(221 0)">
          <path fill={cream} d="M-51 66v-6h6v-5h7v-5h76v5h7v5h6v6" />
          <path stroke={stone} strokeWidth="1.2" d="M-38 55h76m-83 5h90M-7 51l-5 15m19-15 5 15" />
          <path fill={red} d="M-18 22h36v9h7v11h5v10h-60V42h5V31h7Z" />
          {[
            [12, 13, 23],
            [24, 9, 31],
            [34, 10, 40],
          ].map(([y, h, r]) => (
            <g key={y} transform={`translate(0 ${y})`}>
              <path
                fill={roof}
                d={`M${-r} ${h - 2}Q-12 ${h} -6 0H6Q12 ${h} ${r} ${h - 2}L${r - 4} ${h + 1}Q0 ${h + 4} ${4 - r} ${h + 1}Z`}
              />
              <path
                stroke={green}
                strokeWidth="2"
                d={`M${5 - r} ${h + 1}q${r - 5} 3 ${r * 2 - 10} 0`}
              />
              <path
                stroke={gold}
                strokeDasharray="2 5"
                strokeWidth="3"
                d={`M${9 - r} ${h + 4}h${2 * r - 18}`}
              />
            </g>
          ))}
          <path fill={roof} d="M-10 14q8-3 10-6 2 3 10 6Z" />
          <path stroke={gold} strokeWidth="2" d="M0 5v8m-5 0H5" />
          <circle cy="8" r="2.5" fill={gold} />
          <path fill={roof} d="M-4 46h8v7h-8Z" />
        </g>
      );
    case "tw": // Taipei 101
      return (
        <g>
          <path
            fill={stone}
            d="M141 65V49h15V38h11v8h10V32h12v14h19v18h25V41h12V29h8v-6h4v12h5v10h9v-8h7v28Z"
          />
          <path
            stroke={light}
            strokeDasharray="2 3"
            strokeWidth="3"
            d="M159 43v11m22-18v17m72-15v14m5-15v15m10-4v9"
          />
          <path stroke={roof} strokeWidth="1.6" d="M217 4v16" />
          <path fill={roof} d="M211 21v-8h3V9h6v4h3v8l4 33 3 12h-26l3-12Z" />
          {Array.from({ length: 8 }, (_, i) => (
            <g key={i} transform={`translate(217 ${15 + i * 5})`}>
              <path fill={green} d="M-11 0h22l-2 4H-9Z" />
              <path fill={roof} opacity=".46" d="M3 0h8L9 4H3Z" />
              <path stroke={light} opacity=".85" d="M-9 1h9" />
            </g>
          ))}
          <circle cx="217" cy="55" r="2.5" fill={gold} />
        </g>
      );
    case "en": // Westminster · Elizabeth Tower and the Houses of Parliament
      return (
        <g>
          <path fill={gold} d="M143 64V46h12V34h12v9h31V33h9v12h24V34h12v9h28v-8h7v30Z" />
          <path
            fill={roof}
            d="M145 46l9-6v6zm10-12 2-6 1 5h6l2-5 1 6zm13 9 5-6h21l4 6zm63-9 2-6 2 4h5l2-4 1 6zm12 9 4-5h20l4 5Z"
          />
          <path stroke={roof} strokeWidth="8" strokeDasharray="2.5 3" d="M157 50h113" />
          <path stroke={light} strokeDasharray="2 3.5" strokeWidth="4" d="M158 57h111" />
          <path fill={gold} d="M203 65V22h20v43Z" />
          <path fill={roof} d="M201 24l6-9h12l6 9Z M208 13l5-11 5 11Z" />
          <path fill={red} d="M210 12h6v5h-6zM219 25h4v38h-4z" />
          <path stroke={roof} strokeWidth="2" d="M201 39h24m-17 3v15m4-15v15m4-15v15" />
          <circle cx="213" cy="31.5" r="6.6" fill={light} stroke={roof} strokeWidth="1.4" />
          <path stroke={roof} strokeWidth="1.6" strokeLinecap="round" d="m210 29 3 3 2-4" />
        </g>
      );
    case "ja": // Mount Fuji and a lakeside torii
      return (
        <g>
          <path fill={stone} d="M99 65q51-8 92-49l16 1q35 36 79 47Z" />
          <path fill={roof} opacity=".4" d="m204 25 14 20-8-4 16 14-6-1 10 8h43l-35-17Z" />
          <path fill="#fffaf5" d="m170 35 21-19 16 1 21 20-17-8 2 9-12-10-5 8-5-9Z" />
          <path stroke={red} strokeWidth="4" d="m245 38-2 26m20-26 2 24m-26-16h30m-15-8v7" />
          <path stroke={red} strokeWidth="3" d="M237 37q17 4 34 0" />
          <path stroke={roof} strokeWidth="3" d="M233 33q21 6 42 0" />
          <path fill={gold} d="M252 40h4v6h-4Z" />
        </g>
      );
    case "ko": // Namsan · Seoul Tower and the cable car
      return (
        <g>
          <path fill={stone} d="M108 59V43h10v-8h6v8h8v-4h5v10h21v-8h5v15h26v10Z" />
          <path fill={trees} d="M140 67q24-8 48-16t37-6q27-2 64 17Z" />
          <path fill={roof} d="m222 51 2-27h5l2 27Z M217 29h19l-3 4h-13Z" />
          <path stroke={roof} strokeWidth="2" d="M226.5 4v20m-7-3h15m-20 3h25m-22 4h19" />
          <path stroke={red} strokeWidth="3" strokeDasharray="3 2" d="M226.5 5v14" />
          <path stroke={light} strokeWidth="2.6" d="M218 26h17" />
          <path stroke={roof} d="M113 38q48 1 91-14v23m-39-13v5" />
          <rect x="158" y="38" width="15" height="10" rx="3" fill={red} />
          <path stroke={light} strokeWidth="4" d="M160 42h11" />
          <path stroke={roof} d="M165.5 39v6m35-20h6" />
        </g>
      );
    case "fr": // Paris · Eiffel Tower, zinc roofs
      return (
        <g>
          {[146, 163, 181, 252, 269].map((x, i) => (
            <g key={x} transform={`translate(${x} ${(i % 3) * 4 + 42})`}>
              <path fill={cream} d="M0 0h16v22H0Z" />
              <path fill={roof} d="M-1 0 2-7h12l3 7ZM4-6v-5h3v5Z" />
              <path stroke={red} strokeWidth="4" strokeDasharray="2 3" d="M2 5h13m-13 7h13" />
            </g>
          ))}
          <g stroke="var(--lattice)" strokeLinejoin="round">
            <path
              fill={stone}
              strokeWidth="2.2"
              d="M220 11h3q1 29 22 52h-11q-12-25-25 0h-11q19-21 22-52Z"
            />
            <path d="M203 50h37m-29-11h21m-15-25h9" strokeWidth="3" />
            <path d="M221.5 4v9m-9 36 16-9m-13 0 16 9m-14-11 8-9m-7 0 8 9" strokeWidth="1.5" />
          </g>
        </g>
      );
    case "de": // Berlin · Brandenburg Gate
      return (
        <g>
          <path fill={stone} d="M151 61V43h7v-6h8v6h13v18Zm105 0V42h12v-7h8v5h7v21Z" />
          <path fill={cream} d="M173 59V32h92v27Z" />
          <path fill={roof} d="M174 39h90v22h-90Z" />
          <path stroke={cream} strokeWidth="25" strokeDasharray="6 8" d="M181 51h32m10 0h34" />
          <path fill={gold} d="M172 34h94v3h-94Zm4-9h86v5h-86Z" />
          <path stroke={roof} strokeWidth="3" d="M170 31h98m-94-7h90" />
          <path
            fill={green}
            d="M202 22l-2-8 4-4 2 6 3 1-1-6 4-3 2 7 5-2 5 2 2-7 4 3-1 6 3-1 2-6 4 4-2 8Z"
          />
          <circle cx="219" cy="9" r="3.2" stroke={green} strokeWidth="2" />
          <path stroke={green} strokeWidth="1.8" d="M219 4v13" />
        </g>
      );
    case "es": // Barcelona · Sagrada Família
      return (
        <g>
          <path fill={red} d="M144 66V48h11v-6h13v6h16v-7l11-12h47l12 12v7h12v-8h14v24Z" />
          {[
            [218, 5, 10],
            [192, 19, 6],
            [244, 19, 6],
            [206, 13, 6],
            [230, 13, 6],
            [180, 27, 5],
            [256, 27, 5],
          ].map(([x, y, r], i) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              <path
                fill={i % 2 ? gold : cream}
                stroke={red}
                strokeWidth="0.85"
                d={`M${-r} ${60 - y}Q-4 2 0 2Q4 2 ${r} ${60 - y}Z`}
              />
              <path stroke={red} strokeWidth="2" strokeDasharray="3 2" d={`M0 9v${39 - y}`} />
              <path stroke={i % 2 ? red : gold} strokeWidth="2" d="M0-3v8m-3-5h6" />
            </g>
          ))}
          <path fill={red} d="M193 63q17-12 25-33 6 17 26 33Z" />
          <path fill={roof} d="M209 65q0-10 9-16 9 6 9 16Z" />
          <circle cx="218" cy="44" r="3.3" fill={light} />
        </g>
      );
    case "it": // Rome · Colosseum
      return (
        <g>
          <path stroke={roof} strokeWidth="2" d="M135 61V35m21 22V25m115 38V31" />
          <path
            fill={trees}
            d="M120 37q-6-10 13-10 15 0 15 9Zm19-11q-2-11 16-11 20 0 18 11Zm117 6q0-12 15-12 18 0 18 12Z"
          />
          <path fill={red} d="M164 61V38q55-18 99 3v23Z" />
          <path fill={cream} d="M164 67V21Q187 8 212 9v7h10v8h12v8h12v6l17 4v25Z" />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              {Array.from({ length: 5 + i * 2 }, (_, j) => (
                <path
                  key={j}
                  fill={roof}
                  transform={`translate(${171 + j * 10.5} ${24 + i * 13 + Math.round(((j - 4) / 4) ** 2 * 7)})`}
                  d="M-3 8V3a3 3 0 0 1 6 0v5Z"
                />
              ))}
            </g>
          ))}
          <path
            stroke={gold}
            strokeWidth="2"
            d="M164 42q42-18 98-1M164 55q38-17 98-1M164 29q20-10 49-10"
          />
        </g>
      );
    case "nl": // Kinderdijk · windmill and tulip beds
      return (
        <g>
          <path fill={green} d="M33 62q87-22 255 0Z" />
          {[
            [45, 56, red],
            [69, 59, gold],
            [110, 54, cream],
            [145, 57, red],
          ].map(([x, y, c]) => (
            <path
              key={x}
              stroke={String(c)}
              strokeWidth="4"
              strokeDasharray="3 2"
              d={`M${x} ${y}h38`}
            />
          ))}
          <path fill={red} d="M197 63l8-34h19l8 34Z" />
          <path fill={roof} d="M200 31q14-23 29 0Zm6 34v-8q5-7 10 0v8Z" />
          <path stroke={cream} strokeWidth="3" d="M196 46h37m-26-8h5m5 0h5" />
          {[0, 90, 180, 270].map((a) => (
            <g key={a} transform={`translate(214 30) rotate(${a + 32})`}>
              <path fill={cream} stroke={roof} strokeWidth="1.25" d="M0-30h7v20H0Z" />
              <path stroke={roof} strokeWidth="2.3" d="M0 0v-31" />
              <path stroke={roof} d="M0-25h7m-7 5h7m-7 5h7" />
            </g>
          ))}
          <circle cx="214" cy="30" r="4" fill={gold} stroke={roof} strokeWidth="1.5" />
        </g>
      );
    case "pl": // Kraków · St Mary's Basilica, unequal towers
      return (
        <g>
          <path fill={cream} d="M116 60V46l9-9 9 9 8-8 8 8 11-10 11 10h16v13Z" />
          <path stroke={red} strokeWidth="6" strokeDasharray="3 5" d="M123 51h47" />
          <path fill={red} d="M183 63V24h19v22l18-19 17 18V32h20v32Z" />
          <path
            stroke={cream}
            strokeWidth="6"
            strokeDasharray="2 3"
            d="M185 30h17m-17 11h17m37 0h17"
          />
          <path
            fill={green}
            d="M181 25l2-12 4 6 6-16 5 16 4-6 2 12Zm54 7q0-9 9-10v-4h6v4q9 2 9 10Z"
          />
          <path
            fill={roof}
            d="M181 25h23v2h-23Zm53 7h26v3h-26Zm-33 10 19-19 18 19v5l-18-19-19 19Zm12 21V53q7-9 14 0v10Z"
          />
          <circle cx="220" cy="41" r="4" fill={gold} />
          <path stroke={gold} strokeWidth="2" d="M247 12v10m-3-7h6" />
        </g>
      );
    case "ru": // Moscow · Saint Basil's Cathedral
      return (
        <g>
          <path
            fill={red}
            d="M143 63V48l7-12 7 12h21v-4h12v22Z M172 64V42l19-14h14l13-20 13 20 26 14v22Z"
          />
          <path stroke={cream} strokeWidth="2" d="M208 34l10-19 10 19m-16-7 15 7m-18 2 13-15" />
          {[
            [181, 34, green],
            [200, 24, red],
            [218, 38, green],
            [238, 19, green],
            [258, 31, red],
          ].map(([x, y, color], i) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              <path fill={i % 2 ? cream : red} d="M-8 8H8v25H-8Z" />
              <path stroke={roof} strokeWidth="6" strokeDasharray="2.5 3" d="M-7 15H7" />
              <path stroke={gold} strokeWidth="1.4" d="M0-15v8m-2-5h4" />
              <path fill={String(color)} d="M-7 9Q-17 0 0-10Q17 0 7 9Z" />
              <path
                stroke={i % 2 ? cream : gold}
                strokeWidth="2.3"
                d="M-9 5q1-6 10-12M-4 8q2-6 10-10M3 8l6-5"
              />
            </g>
          ))}
        </g>
      );
    case "uk": // Kyiv · Golden Gate
      return (
        <g>
          <path fill={trees} d="M91 67q18-14 45-13 27-14 59-6v17Zm151-16q29-15 61 9v6h-61Z" />
          <path fill={red} d="M169 65V38h15v-7h66v7h15v27Z" />
          <path fill={roof} d="M165 38l19-11h66l19 11Zm27 24v-6a25 19 0 0 1 50 0v6Z" />
          <path stroke={cream} strokeWidth="2.5" d="M202 65V54a15 13 0 0 1 30 0v11" />
          <path stroke={gold} strokeDasharray="4 3" strokeWidth="8" d="M173 45h14m60 0h14" />
          <path fill={cream} d="M194 27V17q7-8 13 0V14h20v3q6-8 13 0v10Z" />
          <path fill={gold} d="M208 14q-4-6 9-10 13 4 9 10ZM194 17q5-11 13 0Zm33 0q6-11 13 0Z" />
          <path stroke={roof} strokeWidth="5" strokeDasharray="3 4" d="M198 22h40" />
          <path stroke={gold} strokeWidth="1.6" d="M217 1v7m-3-5h6" />
        </g>
      );
    case "vi": // Hạ Long Bay · karst islands and a battened sail
      return (
        <g>
          <path
            fill={trees}
            d="M55 66q22-6 23-23l7-5 6 3 6 14 13-6 13-26 12-4 7 7 3 26 13 11Zm123 0 6-26 8-6 9 2 8 17q6 2 12-25l8-8 6 1 10 34 12-7 5-30 7-6 9 4 9 43Z"
          />
          <path
            fill={roof}
            opacity=".42"
            d="m96 59 14-10 13-26 7-2-7 29 8-4-2 13Zm117-9 8-22 6-6-3 25 8 9h-21Zm44-2 5-30 6-4-2 30 6 7-13 9Z"
          />
          <path fill={roof} d="m150 53 50 1-7 6h-34Z" />
          <path stroke={roof} strokeWidth="2" d="M176 55V18m12 36V29" />
          <path fill={red} d="M174 21q-17 4-19 27h19Zm13 11q-8 3-9 18h9Z" />
          <path
            stroke={gold}
            strokeWidth="1.3"
            d="m163 30 11-2m-15 8 15-2m-17 8 17-2m7 0 6-1m-8 6h8"
          />
        </g>
      );
    case "th": // Bangkok · Wat Arun
      return (
        <g>
          <path fill={gold} d="M99 58q26-7 38-22 9 14 30 20Zm141 0q25-4 35-23 10 13 34 19Z" />
          {[
            [165, 34],
            [185, 22],
            [215, 4],
            [245, 22],
            [265, 34],
          ].map(([x, y], i) => (
            <g
              key={x}
              transform={`translate(${x} ${y}) scale(${i === 2 ? 1 : i % 2 ? 0.73 : 0.49})`}
            >
              <path
                fill={cream}
                stroke={gold}
                strokeLinejoin="round"
                d="M-22 59v-7h6v-8h5v-8h3Q-6 12 0 5Q6 12 8 36h3v8h5v8h6v7Z"
              />
              <path
                stroke={gold}
                strokeWidth="2"
                d="M0 0v11m-5 6H5m-11 6H6m-14 6H8m-18 7h20m-25 8h30m-34 8h38"
              />
              <path
                stroke={green}
                strokeWidth="4"
                strokeDasharray="2 3.5"
                d="M-9 40H9m-24 8h29m-32 8h36"
              />
              <path fill={red} d="M-3 42q3-12 6 0Z" />
            </g>
          ))}
        </g>
      );
    case "id": // Jakarta · Monas and the golden flame
      return (
        <g>
          <path
            fill={stone}
            d="M120 61V49h14v-8h6V29h9v12h9v-7l10-5v15h15v-5h10v23Zm119 0V42h15V29l9-9v16h7v-6h11v37Z"
          />
          <path
            stroke={light}
            strokeWidth="3"
            strokeDasharray="2 3"
            d="M144 34v21m20-18v14m95-19v22M274 34v12"
          />
          <path fill={cream} d="M183 63V48h25l3-31h8l3 31h25v15Z" />
          <path fill={gold} d="M209 14c-4-5 5-6 4-12q6 3 5 8l3-3q3 8-4 8Z" />
          <path fill={roof} d="M206 14h18l-4 5h-10ZM181 45q34 10 68 0l-5 7h-58Z" />
          <path fill={stone} d="M215 20h4l2 27h-6Z" />
          <path stroke={gold} strokeWidth="3" d="M184 54h62" />
        </g>
      );
    case "tr": // İstanbul · Galata Tower on the hillside
      return (
        <g>
          <path fill={cream} d="M199 57V28h29v29Z" />
          <path fill={roof} d="M194 28 214 5l19 23Z" />
          <path stroke={gold} strokeWidth="1.6" d="M214 2v6" />
          <path stroke={roof} strokeWidth="6" strokeDasharray="3 2.5" d="M198 32h32m-30 13h29" />
          <path fill={red} d="M195 35h37l-4 4h-29Z" />
          {[135, 154, 173, 192, 211, 230, 249, 268].map((x, i) => (
            <g key={x} transform={`translate(${x} ${54 - ((i * 5) % 7)})`}>
              <path fill={i % 2 ? cream : stone} d="M0 0h19v15H0Z" />
              <path fill={red} d="M-2 0 9-6l12 6Z" />
              <path stroke={light} strokeDasharray="3 4" strokeWidth="4" d="M5 5h11" />
            </g>
          ))}
        </g>
      );
    case "pt": // Rio de Janeiro · Corcovado and Sugarloaf
      return (
        <g>
          <path
            fill={trees}
            d="M40 61q44-8 52-21 14-26 25-3 9 22 30 15l12-4q25 9 43-9h22q16 22 49 12l39 14Z"
          />
          <path
            fill={roof}
            opacity=".48"
            d="M71 60q23-15 31-32l-5 19 8 7 12 5Zm86 5 48-24 9-1-13 21Z"
          />
          <path fill={stone} d="m201 40 4-18-22-3-1-4 25 1h11l25-1-1 4-22 3 4 18Z" />
          <path fill={cream} d="m205 40 5-20-28-3v-3l24 1 7-2 8 2 22-1v2l-27 4-2 20Z" />
          <circle cx="213" cy="10" r="4.5" fill={cream} stroke={stone} strokeWidth="1.25" />
          <path stroke={roof} strokeWidth="3" d="M200 41h26" />
        </g>
      );
    case "ar": // Giza · plateau and date palms
      return (
        <g>
          <path fill={gold} d="M79 61 120 28 158 61ZM129 61 190 8 252 61ZM206 59 246 25 282 59Z" />
          <path fill={red} d="M120 28 132 61 158 61ZM190 8 211 61 252 61ZM246 25 258 59 282 59Z" />
          <path fill={cream} d="m167 28 23-20 8 20-13-3Z" />
          <path fill={gold} d="M37 58q47-13 121-3t120-6l20 13-249 6Z" />
          {[99, 267, 284].map((x, i) => (
            <g key={x} transform={`translate(${x} ${39 - i * 3}) scale(${i === 1 ? 0.85 : 1})`}>
              <path stroke={roof} strokeWidth="2.5" d="M0 0q-4 8 0 22" />
              <path
                fill={green}
                d="M0 0q-2-8-9-10l5 8q-9-3-13 6L-4 1q-6 3-6 10L0 2l8 6q0-5-4-7L14 4Q13-2 5-2l5-7Q2-8 0 0Z"
              />
            </g>
          ))}
        </g>
      );
    default: // A neutral route for languages not yet offered by the sites.
      return <path fill={trees} d="M128 64q64-41 132 0Z" />;
  }
}
