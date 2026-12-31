"use client";

import "./nata-buddy.css";
import { useId } from "react";
import {
  BUDDY_ACCENT_COLORS,
  BUDDY_BODY_COLORS,
  BUDDY_MOOD_META,
  type BuddyConfig,
  type BuddyIdleMicroId,
  type BuddyMoodId,
  type BuddyReactionId,
} from "@/lib/types/buddy";

type Props = {
  config: BuddyConfig;
  mood: BuddyMoodId;
  reaction?: BuddyReactionId;
  idleMicro?: BuddyIdleMicroId;
  aiState?: "thinking" | "searching" | "typing" | null;
  talking?: boolean;
  parallax?: { x: number; y: number };
  className?: string;
  tight?: boolean;
};

const BLOB_PATH =
  "M46 186 C36 150, 44 102, 58 76 C68 56, 82 48, 100 48 C118 48, 132 56, 142 76 C156 102, 164 150, 154 186 C140 202, 60 202, 46 186 Z";

export function NataBuddyAvatar({
  config,
  mood,
  reaction = null,
  idleMicro = null,
  aiState = null,
  talking = false,
  parallax = { x: 0, y: 0 },
  className = "h-full w-full block",
  tight = false,
}: Props) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, "");

  const moodMeta = BUDDY_MOOD_META[mood] ?? BUDDY_MOOD_META.idle;
  const bc =
    BUDDY_BODY_COLORS.find((c) => c.id === config.bodyColor) ??
    BUDDY_BODY_COLORS[0];
  const ac =
    BUDDY_ACCENT_COLORS.find((c) => c.id === config.accentColor) ??
    BUDDY_ACCENT_COLORS[0];

  const coversTop = ["beanie", "cap", "bucket"].includes(config.hat);

  const bodyGrad = `nb-body-${uid}`;
  const outfitGrad = `nb-outfit-${uid}`;
  const hairGrad = `nb-hair-${uid}`;
  const hatGrad = `nb-hat-${uid}`;
  const crownGrad = `nb-crown-${uid}`;
  const blushL = `nb-blushL-${uid}`;
  const blushR = `nb-blushR-${uid}`;
  const shadowId = `nb-shadow-${uid}`;
  const bodyClip = `nb-clip-${uid}`;

  const displayMood:
    | BuddyMoodId
    | "confused"
    | "annoyed"
    | "angry" =
    reaction === "income" || reaction === "tickle"
      ? "happy"
      : reaction === "transfer"
        ? "balanced"
        : reaction === "expense"
          ? "alert"
          : reaction === "confused"
            ? "confused"
            : reaction === "annoyed"
              ? "annoyed"
              : reaction === "angry"
                ? "angry"
                : mood;

  const bodyAnimClass =
    talking && !aiState && !reaction
      ? "nata-talking"
      : aiState === "thinking"
      ? "nata-ai-thinking"
      : aiState === "searching"
        ? "nata-ai-searching"
        : aiState === "typing"
          ? "nata-ai-typing"
          : reaction === "income" || reaction === "tickle"
      ? "nata-rx-income"
      : reaction === "transfer"
        ? "nata-micro-hop"
        : reaction === "expense"
          ? "nata-rx-expense"
        : reaction === "angry"
          ? "nata-rx-angry"
          : reaction === "annoyed"
            ? "nata-anim-worried"
            : reaction === "confused"
              ? "nata-micro-tilt"
              : idleMicro === "hop"
                ? "nata-micro-hop"
                : idleMicro === "tilt"
                  ? "nata-micro-tilt"
                  : idleMicro === "peek"
                    ? "nata-micro-peek"
                    : idleMicro === "dance"
                      ? "nata-micro-dance"
                      : idleMicro === "squish"
                        ? "nata-micro-squish"
                        : idleMicro === "yawn"
                          ? "nata-micro-yawn"
                          : idleMicro === "sigh"
                            ? "nata-micro-sigh"
                            : idleMicro === "blink"
                              ? `${moodMeta.anim} nata-micro-blink`
                              : moodMeta.anim;

  const isWink = !reaction && idleMicro === "wink" && displayMood !== "happy";
  const isSparkleEyes = !reaction && idleMicro === "sparkle-eyes";
  const isYawn = !reaction && idleMicro === "yawn";
  const isDance = !reaction && idleMicro === "dance";
  const isSigh = !reaction && idleMicro === "sigh";
  const isCheer = reaction === "income" || reaction === "tickle" || isDance;
  const isTremble = reaction === "angry";
  const isWave = idleMicro === "wave" || displayMood === "idle" || reaction === "transfer";

  const px = (mx: number, my: number) => ({
    transform: `translate(${parallax.x * mx}px, ${parallax.y * my}px)`,
  });

  let armFill = `url(#${bodyGrad})`;
  if (["hoodie", "sweater", "cardigan", "dress"].includes(config.outfit)) {
    armFill = `url(#${outfitGrad})`;
  } else if (config.outfit === "vest") {
    armFill = "#f6f8f7";
  }

  const clipFrontHair = ["bangs", "pigtails", "ponytail", "bun", "bob"].includes(
    config.hair
  );

  return (
    <svg
      viewBox={tight ? "10 10 180 180" : "0 0 200 200"}
      xmlns="http://www.w3.org/2000/svg"
      aria-label={config.name}
      className={className}
    >
      <defs>
        <radialGradient id={bodyGrad} cx="38%" cy="30%" r="72%">
          <stop offset="0%" stopColor={bc.light} />
          <stop offset="58%" stopColor={bc.mid} />
          <stop offset="100%" stopColor={bc.dark} />
        </radialGradient>
        <linearGradient id={outfitGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={ac.light} />
          <stop offset="52%" stopColor={ac.main} />
          <stop offset="100%" stopColor={ac.dark} />
        </linearGradient>
        <radialGradient id={hairGrad} cx="35%" cy="25%" r="75%">
          <stop offset="0%" stopColor={ac.hairLight} />
          <stop offset="100%" stopColor={ac.hair} />
        </radialGradient>
        <linearGradient id={hatGrad} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={ac.light} />
          <stop offset="55%" stopColor={ac.main} />
          <stop offset="100%" stopColor={ac.dark} />
        </linearGradient>
        <linearGradient id={crownGrad} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="60%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <radialGradient id={blushL}>
          <stop offset="0%" stopColor={bc.cheek} stopOpacity="0.68" />
          <stop offset="100%" stopColor={bc.cheek} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={blushR}>
          <stop offset="0%" stopColor={bc.cheek} stopOpacity="0.68" />
          <stop offset="100%" stopColor={bc.cheek} stopOpacity="0" />
        </radialGradient>
        <filter id={shadowId} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow
            dx="0"
            dy="8"
            stdDeviation="6"
            floodColor="#000"
            floodOpacity="0.22"
          />
        </filter>
        <clipPath id={bodyClip}>
          <path d={BLOB_PATH} />
        </clipPath>
      </defs>

      <g className={bodyAnimClass}>
        <ellipse cx="100" cy="193" rx="54" ry="10" fill="#000" opacity="0.22" />

        {/* Back hair */}
        <g className="nata-px" style={px(-1.5, -1)}>
          {config.hair === "fluffy" && (
            <g fill={`url(#${hairGrad})`}>
              <circle cx="64" cy="68" r="18" />
              <circle cx="84" cy="52" r="20" />
              <circle cx="116" cy="52" r="20" />
              <circle cx="136" cy="68" r="18" />
              <circle cx="100" cy="48" r="22" />
            </g>
          )}
          {config.hair === "afro" && (
            <g>
              <g fill={`url(#${hairGrad})`}>
                <circle cx="52" cy="84" r="22" />
                <circle cx="148" cy="84" r="22" />
                <circle cx="60" cy="58" r="24" />
                <circle cx="140" cy="58" r="24" />
                <circle cx="86" cy="46" r="25" />
                <circle cx="114" cy="46" r="25" />
                <circle cx="100" cy="42" r="26" />
              </g>
              <circle cx="80" cy="40" r="8" fill={ac.hairLight} opacity="0.32" />
              <circle cx="112" cy="36" r="6" fill={ac.hairLight} opacity="0.28" />
            </g>
          )}
          {config.hair === "pigtails" && (
            <g>
              <g className="nata-sec-tail-l">
                <ellipse
                  cx="45"
                  cy="96"
                  rx="17"
                  ry="26"
                  fill={`url(#${hairGrad})`}
                  transform="rotate(20 45 96)"
                />
                <ellipse
                  cx="42"
                  cy="88"
                  rx="5"
                  ry="11"
                  fill={ac.hairLight}
                  opacity="0.28"
                  transform="rotate(20 42 88)"
                />
              </g>
              <g className="nata-sec-tail-r">
                <ellipse
                  cx="155"
                  cy="96"
                  rx="17"
                  ry="26"
                  fill={`url(#${hairGrad})`}
                  transform="rotate(-20 155 96)"
                />
                <ellipse
                  cx="158"
                  cy="88"
                  rx="5"
                  ry="11"
                  fill={ac.hairLight}
                  opacity="0.28"
                  transform="rotate(-20 158 88)"
                />
              </g>
              <circle cx="56" cy="79" r="6.5" fill={ac.main} />
              <circle cx="144" cy="79" r="6.5" fill={ac.main} />
              <circle cx="54" cy="77" r="2.2" fill="#fff" opacity="0.7" />
              <circle cx="142" cy="77" r="2.2" fill="#fff" opacity="0.7" />
            </g>
          )}
          {config.hair === "ponytail" && !coversTop && (
            <g className="nata-sec-ponytail">
              <path
                d="M126 62 C156 56, 174 82, 166 116 C162 128, 150 132, 146 122 C152 104, 148 80, 128 74 Z"
                fill={`url(#${hairGrad})`}
              />
              <path
                d="M148 74 C160 80, 164 98, 158 112"
                stroke={ac.hairLight}
                strokeWidth="4"
                strokeLinecap="round"
                opacity="0.32"
                fill="none"
              />
              <ellipse
                cx="130"
                cy="67"
                rx="8"
                ry="6"
                fill={ac.main}
                transform="rotate(-22 130 67)"
              />
              <ellipse
                cx="128"
                cy="65"
                rx="3"
                ry="2"
                fill="#fff"
                opacity="0.55"
                transform="rotate(-22 128 65)"
              />
            </g>
          )}
          {config.hair === "bun" && !coversTop && (
            <g>
              <circle cx="100" cy="35" r="18.5" fill={`url(#${hairGrad})`} />
              <path
                d="M90 27 Q100 22 110 28"
                stroke={ac.hairLight}
                strokeWidth="4"
                strokeLinecap="round"
                opacity="0.45"
                fill="none"
              />
              <path
                d="M82 48 Q100 55 118 48"
                stroke={ac.main}
                strokeWidth="6.5"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="92" cy="49" r="2.2" fill="#fff" opacity="0.55" />
            </g>
          )}
          {config.hair === "bob" && (
            <path
              d="M43 114 C39 72, 65 44, 100 44 C135 44, 161 72, 157 114 C157 132, 150 143, 140 145 C132 146, 130 135, 134 128 L66 128 C70 135, 68 146, 60 145 C50 143, 43 132, 43 114 Z"
              fill={`url(#${hairGrad})`}
            />
          )}
        </g>

        {/* Main squishy plushie body */}
        <g
          className="nata-px"
          style={px(2.8, 2)}
          filter={`url(#${shadowId})`}
        >
          {/* Living stubby arms with matching sleeves */}
          <ellipse
            className={`nata-arm-l ${isCheer ? "is-cheer" : isTremble ? "is-tremble" : ""}`}
            cx="44"
            cy="146"
            rx="11"
            ry="18"
            fill={armFill}
          />
          <ellipse
            className={`nata-arm-r ${isCheer ? "is-cheer" : isTremble ? "is-tremble" : isWave ? "is-wave" : ""}`}
            cx="156"
            cy="146"
            rx="11"
            ry="18"
            fill={armFill}
          />

          <path d={BLOB_PATH} fill={`url(#${bodyGrad})`} />

          {/* Soft velvet clay highlights */}
          <ellipse
            cx="86"
            cy="69"
            rx="18"
            ry="8"
            fill="#fff"
            opacity="0.28"
            transform="rotate(-12 86 69)"
          />
          <circle cx="72" cy="79" r="3" fill="#fff" opacity="0.22" />
          <path
            d="M58 176 C76 191, 124 191, 142 176"
            stroke={bc.rim}
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.3"
            fill="none"
          />

          {/* Cheeks */}
          <ellipse cx="70" cy="108" rx="12" ry="7.5" fill={`url(#${blushL})`} />
          <ellipse cx="130" cy="108" rx="12" ry="7.5" fill={`url(#${blushR})`} />

          {/* Outfits */}
          {config.outfit === "hoodie" && (
            <g clipPath={`url(#${bodyClip})`}>
              <path
                d="M24 134 C56 150, 144 150, 176 134 L176 208 L24 208 Z"
                fill={`url(#${outfitGrad})`}
              />
              <path
                d="M44 137 C68 156, 132 156, 156 137 C134 162, 66 162, 44 137 Z"
                fill={ac.dark}
                opacity="0.42"
              />
              <ellipse cx="86" cy="158" rx="28" ry="12" fill="#fff" opacity="0.14" />
              <path d="M90 152 L88 175" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" opacity="0.94" />
              <path d="M110 152 L112 175" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" opacity="0.94" />
              <circle cx="88" cy="176" r="3.2" fill="#fff" />
              <circle cx="112" cy="176" r="3.2" fill="#fff" />
              <path
                d="M68 194 L73 177 Q100 183 127 177 L132 194 Q100 201 68 194 Z"
                fill={ac.dark}
                opacity="0.22"
              />
              <path
                d="M73 177 Q100 183 127 177"
                stroke="#fff"
                strokeWidth="1.6"
                strokeDasharray="3 4"
                opacity="0.35"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d="M36 189 Q100 201 164 189 L164 208 L36 208 Z"
                fill={ac.dark}
                opacity="0.24"
              />
            </g>
          )}
          {config.outfit === "scarf" && (
            <g>
              <path
                d="M44 138 C68 156, 132 156, 156 138 C154 150, 148 160, 142 164 C122 174, 78 174, 58 164 C52 160, 46 150, 44 138 Z"
                fill="#000"
                opacity="0.14"
                clipPath={`url(#${bodyClip})`}
              />
              <path
                d="M115 152 L134 148 L142 184 C136 189, 126 189, 119 185 Z"
                fill={ac.dark}
              />
              <path d="M121 162 L135 159" stroke={ac.light} strokeWidth="3.2" opacity="0.48" strokeLinecap="round" />
              <path d="M123 173 L137 170" stroke={ac.light} strokeWidth="3.2" opacity="0.48" strokeLinecap="round" />
              <path
                d="M123 185 L122 192 M129 186 L129 193 M136 185 L137 192"
                stroke={ac.light}
                strokeWidth="2.6"
                strokeLinecap="round"
              />
              <path
                d="M40 132 C66 150, 134 150, 160 132 C164 143, 161 153, 153 158 C128 171, 72 171, 47 158 C39 153, 36 143, 40 132 Z"
                fill={`url(#${outfitGrad})`}
              />
              <path d="M56 141 Q100 156 144 141" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.22" fill="none" />
              <path d="M62 150 Q100 163 138 150" stroke={ac.dark} strokeWidth="2.5" strokeDasharray="4 6" opacity="0.32" fill="none" strokeLinecap="round" />
            </g>
          )}
          {config.outfit === "sweater" && (
            <g clipPath={`url(#${bodyClip})`}>
              <path
                d="M24 132 C58 147, 142 147, 176 132 L176 208 L24 208 Z"
                fill={`url(#${outfitGrad})`}
              />
              <path
                d="M40 133 C68 149, 132 149, 160 133 L160 146 C132 161, 68 161, 40 146 Z"
                fill={ac.dark}
                opacity="0.38"
              />
              <path
                d="M66 143 V153 M80 146 V156 M94 148 V158 M108 148 V158 M122 146 V156 M136 143 V153"
                stroke={ac.light}
                strokeWidth="2.2"
                opacity="0.35"
                strokeLinecap="round"
              />
              <path d="M34 166 Q100 179 166 166" stroke="#fff" strokeWidth="7" opacity="0.28" fill="none" />
              <path d="M34 166 Q100 179 166 166" stroke={ac.dark} strokeWidth="2" strokeDasharray="4 7" opacity="0.25" fill="none" strokeLinecap="round" />
              <path d="M36 186 Q100 198 164 186 L164 208 L36 208 Z" fill={ac.dark} opacity="0.28" />
              <path
                d="M64 191 V203 M82 193 V204 M100 194 V205 M118 193 V204 M136 191 V203"
                stroke={ac.light}
                strokeWidth="2"
                opacity="0.28"
                strokeLinecap="round"
              />
            </g>
          )}
          {config.outfit === "vest" && (
            <g clipPath={`url(#${bodyClip})`}>
              <path d="M24 132 C58 147, 142 147, 176 132 L176 208 L24 208 Z" fill="#f7f9f8" />
              <path d="M24 132 L78 138 L100 164 L100 208 L24 208 Z" fill={`url(#${outfitGrad})`} />
              <path d="M176 132 L122 138 L100 164 L100 208 L176 208 Z" fill={`url(#${outfitGrad})`} />
              <path d="M66 137 L84 150 L98 141 L82 132 Z" fill="#fff" stroke="#dbe3de" strokeWidth="1" />
              <path d="M134 137 L116 150 L102 141 L118 132 Z" fill="#fff" stroke="#dbe3de" strokeWidth="1" />
              <path d="M100 164 V208" stroke={ac.dark} strokeWidth="1.8" opacity="0.45" />
              <circle cx="100" cy="172" r="2.8" fill="#fbbf24" stroke="#b45309" strokeWidth="0.9" />
              <circle cx="100" cy="185" r="2.8" fill="#fbbf24" stroke="#b45309" strokeWidth="0.9" />
              <path d="M122 174 H139 V179 H122 Z" fill={ac.dark} opacity="0.45" />
              <path d="M125 174 L130 169 L136 174 Z" fill="#fff" opacity="0.9" />
              <path d="M100 144 L86 137 C82 142, 82 148, 86 152 Z" fill={ac.dark} />
              <path d="M100 144 L114 137 C118 142, 118 148, 114 152 Z" fill={ac.dark} />
              <circle cx="100" cy="144.5" r="4.5" fill={ac.light} />
            </g>
          )}
          {config.outfit === "dress" && (
            <g clipPath={`url(#${bodyClip})`}>
              <path d="M24 134 C56 148, 144 148, 176 134 L176 208 L24 208 Z" fill={`url(#${outfitGrad})`} />
              <path d="M56 136 C65 155, 89 156, 99 144 C92 137, 75 133, 56 136 Z" fill="#fff" />
              <path d="M144 136 C135 155, 111 156, 101 144 C108 137, 125 133, 144 136 Z" fill="#fff" />
              <path d="M36 160 Q100 171 164 160 L164 168 Q100 179 36 168 Z" fill={ac.dark} opacity="0.24" />
              <path d="M100 148 L88 141 C84 145, 84 151, 88 154 Z" fill={ac.dark} />
              <path d="M100 148 L112 141 C116 145, 116 151, 112 154 Z" fill={ac.dark} />
              <path d="M97 151 L91 163 M103 151 L109 163" stroke={ac.dark} strokeWidth="2.6" strokeLinecap="round" />
              <circle cx="100" cy="148" r="3.8" fill={ac.light} />
              <ellipse cx="78" cy="182" rx="16" ry="18" fill="#fff" opacity="0.1" />
              <path d="M72 170 L66 204 M100 168 L100 205 M128 170 L134 204" stroke={ac.dark} strokeWidth="2.2" opacity="0.24" strokeLinecap="round" />
            </g>
          )}
          {config.outfit === "cardigan" && (
            <g clipPath={`url(#${bodyClip})`}>
              <path d="M24 132 C58 146, 142 146, 176 132 L176 208 L24 208 Z" fill="#fffaf7" />
              <path d="M24 131 C48 140, 70 145, 86 147 L81 208 L24 208 Z" fill={`url(#${outfitGrad})`} />
              <path d="M176 131 C152 140, 130 145, 114 147 L119 208 L176 208 Z" fill={`url(#${outfitGrad})`} />
              <path d="M86 147 L81 208" stroke={ac.dark} strokeWidth="6" opacity="0.32" />
              <path d="M114 147 L119 208" stroke={ac.dark} strokeWidth="6" opacity="0.32" />
              <circle cx="80" cy="162" r="3" fill="#fff" stroke={ac.dark} strokeWidth="0.9" opacity="0.95" />
              <circle cx="79" cy="176" r="3" fill="#fff" stroke={ac.dark} strokeWidth="0.9" opacity="0.95" />
              <circle cx="78" cy="190" r="3" fill="#fff" stroke={ac.dark} strokeWidth="0.9" opacity="0.95" />
              <path
                d="M132 164 C132 160, 127 160, 127 164 C127 160, 122 160, 122 164 C122 168.5, 127 172, 127 172 C127 172, 132 168.5, 132 164 Z"
                fill="#fff"
                opacity="0.92"
              />
              <path d="M85 144 Q100 153 115 144" stroke="#e8ddd6" strokeWidth="2" fill="none" strokeLinecap="round" />
            </g>
          )}

          {/* Face */}
          <g className="nata-px" style={px(5.2, 3.8)}>
            <g className="nata-expr-enter" key={`${displayMood}-${isWink}-${isSparkleEyes}-${isYawn}`}>
              {isSparkleEyes ? (
                <>
                  <path d="M83 90 L85.5 96 L91.5 98.5 L85.5 101 L83 107 L80.5 101 L74.5 98.5 L80.5 96 Z" fill="#fbbf24" className="nata-sparkle-1" />
                  <path d="M117 90 L119.5 96 L125.5 98.5 L119.5 101 L117 107 L114.5 101 L108.5 98.5 L114.5 96 Z" fill="#34d399" className="nata-sparkle-2" />
                  <path d="M92 109 Q100 118 108 109" stroke="#3a2c24" strokeWidth="2.6" strokeLinecap="round" fill="none" />
                </>
              ) : isYawn ? (
                <>
                  <path d="M75 99 Q83 103 91 99" stroke="#231d19" strokeWidth="3" strokeLinecap="round" fill="none" />
                  <path d="M109 99 Q117 103 125 99" stroke="#231d19" strokeWidth="3" strokeLinecap="round" fill="none" />
                  <ellipse cx="100" cy="112" rx="5.5" ry="7.2" fill="#d06b6b" stroke="#3a2c24" strokeWidth="2.2" />
                </>
              ) : displayMood === "happy" ? (
                <>
                  <path d="M75 99 Q83 90 91 99" stroke="#231d19" strokeWidth="4" strokeLinecap="round" fill="none" />
                  <path d="M109 99 Q117 90 125 99" stroke="#231d19" strokeWidth="4" strokeLinecap="round" fill="none" />
                  <path d="M92 108 Q100 118 108 108 Z" fill="#d06b6b" />
                  <path d="M92 108 Q100 118 108 108" stroke="#3a2c24" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                </>
              ) : displayMood === "sleepy" ? (
                <>
                  <path d="M75 98 Q83 104 91 98" stroke="#231d19" strokeWidth="3.2" strokeLinecap="round" fill="none" />
                  <path d="M109 98 Q117 104 125 98" stroke="#231d19" strokeWidth="3.2" strokeLinecap="round" fill="none" />
                  <ellipse cx="100" cy="111" rx="3.4" ry="2.4" fill="#3a2c24" opacity="0.75" />
                </>
              ) : displayMood === "worried" ? (
                <>
                  <g className="nata-eye-blink">
                    <ellipse cx="83" cy="99" rx="5.2" ry="5.8" fill="#231d19" />
                    <circle cx="84.8" cy="96.6" r="1.9" fill="#fff" />
                    <ellipse cx="117" cy="99" rx="5.2" ry="5.8" fill="#231d19" />
                    <circle cx="118.8" cy="96.6" r="1.9" fill="#fff" />
                  </g>
                  <path d="M76 89 Q82 86 88 89" stroke="#3a2c24" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.65" />
                  <path d="M112 89 Q118 86 124 89" stroke="#3a2c24" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.65" />
                  <path d="M94 111 Q100 113.5 106 111" stroke="#3a2c24" strokeWidth="2.6" strokeLinecap="round" fill="none" />
                </>
              ) : displayMood === "confused" ? (
                <>
                  <ellipse cx="83" cy="97" rx="5.6" ry="6.6" fill="#231d19" />
                  <circle cx="85" cy="94.5" r="2.1" fill="#fff" />
                  <ellipse cx="117" cy="99" rx="4.8" ry="4.4" fill="#231d19" />
                  <circle cx="118.5" cy="97.5" r="1.6" fill="#fff" />
                  <path d="M74 87 Q82 82 89 87" stroke="#3a2c24" strokeWidth="2.6" strokeLinecap="round" fill="none" />
                  <path d="M111 91 L125 91" stroke="#3a2c24" strokeWidth="2.6" strokeLinecap="round" />
                  <path d="M95 111 Q100 108 105 111" stroke="#3a2c24" strokeWidth="2.6" strokeLinecap="round" fill="none" />
                </>
              ) : displayMood === "annoyed" ? (
                <>
                  <rect x="76" y="96" width="14" height="5" rx="2.5" fill="#231d19" />
                  <rect x="110" y="96" width="14" height="5" rx="2.5" fill="#231d19" />
                  <path d="M75 90 L89 94" stroke="#3a2c24" strokeWidth="2.8" strokeLinecap="round" />
                  <path d="M125 90 L111 94" stroke="#3a2c24" strokeWidth="2.8" strokeLinecap="round" />
                  <path d="M93 111 Q100 107.5 107 111" stroke="#3a2c24" strokeWidth="2.8" strokeLinecap="round" fill="none" />
                </>
              ) : displayMood === "angry" ? (
                <>
                  <ellipse cx="83" cy="99" rx="5.6" ry="5.6" fill="#231d19" />
                  <circle cx="84.5" cy="97.5" r="1.8" fill="#fff" />
                  <ellipse cx="117" cy="99" rx="5.6" ry="5.6" fill="#231d19" />
                  <circle cx="118.5" cy="97.5" r="1.8" fill="#fff" />
                  <path d="M73 88 L90 95" stroke="#2c1d18" strokeWidth="3.6" strokeLinecap="round" />
                  <path d="M127 88 L110 95" stroke="#2c1d18" strokeWidth="3.6" strokeLinecap="round" />
                  <path d="M91 113 Q100 105 109 113" stroke="#3a2c24" strokeWidth="3" strokeLinecap="round" fill="none" />
                </>
              ) : displayMood === "alert" ? (
                reaction === "expense" ? (
                  <>
                    <circle cx="83" cy="98" r="7.2" fill="#fff" stroke="#2c2420" strokeWidth="1.6" />
                    <circle cx="83" cy="98" r="3.6" fill="#231d19" />
                    <circle cx="84.4" cy="96.5" r="1.4" fill="#fff" />
                    <circle cx="117" cy="98" r="7.2" fill="#fff" stroke="#2c2420" strokeWidth="1.6" />
                    <circle cx="117" cy="98" r="3.6" fill="#231d19" />
                    <circle cx="118.4" cy="96.5" r="1.4" fill="#fff" />
                    <path d="M75 87 L88 89" stroke="#3a2c24" strokeWidth="2.5" strokeLinecap="round" />
                    <path d="M125 87 L112 89" stroke="#3a2c24" strokeWidth="2.5" strokeLinecap="round" />
                    <ellipse cx="100" cy="112" rx="4.6" ry="5.6" fill="#d06b6b" stroke="#3a2c24" strokeWidth="2" />
                  </>
                ) : (
                  <>
                    {/* Gentle empathetic puppy-dog eyes instead of scary staring eyes */}
                    <g className="nata-eye-blink">
                      <ellipse cx="83" cy="99" rx="5.5" ry="6.2" fill="#231d19" />
                      <circle cx="84.8" cy="96.5" r="2.1" fill="#fff" />
                      <circle cx="81.6" cy="101.2" r="1.1" fill="#fff" opacity="0.7" />
                      <ellipse cx="117" cy="99" rx="5.5" ry="6.2" fill="#231d19" />
                      <circle cx="118.8" cy="96.5" r="2.1" fill="#fff" />
                      <circle cx="115.6" cy="101.2" r="1.1" fill="#fff" opacity="0.7" />
                    </g>
                    <path d="M75 89 Q81 86 88 84" stroke="#3a2c24" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.72" />
                    <path d="M125 89 Q119 86 112 84" stroke="#3a2c24" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.72" />
                    <path d="M94 112 Q100 109 106 112" stroke="#3a2c24" strokeWidth="2.6" strokeLinecap="round" fill="none" />
                  </>
                )
              ) : isWink ? (
                <>
                  <ellipse cx="83" cy="98" rx="5.4" ry="6.2" fill="#231d19" />
                  <circle cx="85" cy="95.4" r="2" fill="#fff" />
                  <path d="M111 99 Q117 92 123 99" stroke="#231d19" strokeWidth="3.6" strokeLinecap="round" fill="none" />
                  <path d="M93 109 Q100 115.5 107 109" stroke="#3a2c24" strokeWidth="2.8" strokeLinecap="round" fill="none" />
                </>
              ) : (
                <>
                  <g className="nata-eye-blink">
                    <ellipse cx="83" cy="98" rx="5.3" ry="6" fill="#231d19" />
                    <circle cx="85" cy="95.5" r="2" fill="#fff" />
                    <ellipse cx="117" cy="98" rx="5.3" ry="6" fill="#231d19" />
                    <circle cx="119" cy="95.5" r="2" fill="#fff" />
                  </g>
                  <path
                    d={
                      displayMood === "balanced"
                        ? "M93 109 Q100 115 107 109"
                        : "M95 109 Q100 112.5 105 109"
                    }
                    stroke="#3a2c24"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    fill="none"
                  />
                </>
              )}
              {config.lashes && !isSparkleEyes && !isYawn && displayMood !== "sleepy" && (
                <>
                  <path d="M77.5 94 L74.5 91.5 M80 92.2 L78.5 89.2" stroke="#231d19" strokeWidth="1.8" strokeLinecap="round" />
                  <path d="M122.5 94 L125.5 91.5 M120 92.2 L121.5 89.2" stroke="#231d19" strokeWidth="1.8" strokeLinecap="round" />
                </>
              )}
            </g>
          </g>

          {/* Front hair (clipped to fixed body contour so parallax never reveals bald gaps) */}
          {clipFrontHair ? (
            <g clipPath={`url(#${bodyClip})`}>
              <g className="nata-px" style={px(3.5, 2.2)}>
                <path
                  d="M22 94 L22 24 L178 24 L178 94 C152 74, 128 69, 112 78 C104 67, 96 67, 88 78 C72 69, 48 74, 22 94 Z"
                  fill={`url(#${hairGrad})`}
                />
                <path d="M74 58 C88 51, 112 51, 126 58" stroke={ac.hairLight} strokeWidth="4.5" strokeLinecap="round" opacity="0.45" fill="none" />
                <path d="M84 68 Q92 64 98 69" stroke={ac.hairLight} strokeWidth="2.5" strokeLinecap="round" opacity="0.28" fill="none" />
              </g>
            </g>
          ) : (
            <g className="nata-px" style={px(3.5, 2.2)}>
              {config.hair === "tuft" && !coversTop && (
                <>
                  <path d="M85 55 C77 35, 92 22, 102 39 C108 22, 125 31, 116 54 C108 61, 93 61, 85 55 Z" fill={`url(#${hairGrad})`} />
                  <path d="M90 46 C93 35, 99 34, 102 43" stroke={ac.hairLight} strokeWidth="3.2" strokeLinecap="round" opacity="0.6" fill="none" />
                </>
              )}
              {(config.hair === "fluffy" || config.hair === "afro") && !coversTop && (
                <>
                  <g fill={`url(#${hairGrad})`}>
                    <circle cx="64" cy="72" r="14" />
                    <circle cx="84" cy="59" r="15.5" />
                    <circle cx="104" cy="56" r="16" />
                    <circle cx="122" cy="61" r="15" />
                    <circle cx="138" cy="73" r="13.5" />
                  </g>
                  <circle cx="84" cy="53" r="4.5" fill={ac.hairLight} opacity="0.42" />
                  <circle cx="106" cy="50" r="4" fill={ac.hairLight} opacity="0.38" />
                </>
              )}
              {config.hair === "sprout" &&
                (coversTop ? (
                  <path className="nata-sec-sprout" d="M126 52 Q144 38 148 54 Q134 62 126 52 Z" fill="#10b981" />
                ) : (
                  <g className="nata-sec-sprout">
                    <path d="M100 50 C100 38, 100 34, 101 28" stroke="#059669" strokeWidth="4.5" strokeLinecap="round" fill="none" />
                    <path d="M100 32 C84 28, 76 16, 84 12 C93 9, 102 20, 100 32 Z" fill="#34d399" />
                    <path d="M100 30 C116 24, 124 14, 116 10 C107 7, 99 18, 100 30 Z" fill="#10b981" />
                    <path d="M86 17 Q94 21 98 28" stroke="#d1fae5" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.78" />
                    <path d="M114 15 Q107 20 102 27" stroke="#a7f3d0" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.65" />
                  </g>
                ))}
            </g>
          )}

          {/* Hats / head accessories */}
          <g className="nata-px" style={px(4.5, 3)}>
            {config.hat === "beanie" && (
              <g transform="translate(0, 4)">
                <g className="nata-sec-pom">
                  <circle cx="100" cy="28" r="10" fill={ac.light} />
                  <circle cx="97" cy="25" r="3.6" fill="#fff" opacity="0.6" />
                </g>
                <path d="M58 76 C58 43, 76 30, 100 30 C124 30, 142 43, 142 76 Z" fill={`url(#${hatGrad})`} />
                <path d="M74 52 C85 40, 104 38, 120 43" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" opacity="0.24" fill="none" />
                <rect x="52" y="63" width="96" height="19" rx="9.5" fill={ac.dark} />
                <path d="M68 65 V80 M84 65 V80 M100 65 V80 M116 65 V80 M132 65 V80" stroke={ac.light} strokeWidth="2" opacity="0.3" strokeLinecap="round" />
              </g>
            )}
            {config.hat === "cap" && (
              <g transform="translate(0, 5)">
                <path d="M58 76 C58 44, 76 32, 100 32 C124 32, 142 44, 142 76 Z" fill={`url(#${hatGrad})`} />
                <circle cx="100" cy="31" r="3.5" fill={ac.dark} />
                <path d="M74 53 C83 43, 98 40, 114 43" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.25" fill="none" />
                <path d="M53 70 C74 62, 128 62, 154 74 C160 77, 157 83, 148 83 C124 79, 76 77, 55 81 C49 82, 48 72, 53 70 Z" fill={ac.dark} />
                <rect x="92" y="51" width="16" height="9" rx="4" fill="#fff" opacity="0.88" />
              </g>
            )}
            {config.hat === "bucket" && (
              <g transform="translate(0, 5)">
                <ellipse cx="100" cy="74" rx="58" ry="13" fill={ac.dark} />
                <path d="M62 73 L68 45 C70 36, 130 36, 132 45 L138 73 Z" fill={`url(#${hatGrad})`} />
                <path d="M74 49 C89 42, 112 42, 127 49" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.22" fill="none" />
                <path d="M64 63 Q100 70 136 63" stroke={ac.dark} strokeWidth="6" fill="none" opacity="0.5" />
                <path d="M42 74 Q100 88 158 74 Q140 66 100 68 Q60 66 42 74 Z" fill={`url(#${hatGrad})`} />
              </g>
            )}
            {config.hat === "crown" && (
              <g transform="translate(0, 4)">
                <path d="M74 58 L69 34 L88 45 L100 26 L112 45 L131 34 L126 58 Z" fill={`url(#${crownGrad})`} stroke="#b45309" strokeWidth="1.8" strokeLinejoin="round" />
                <rect x="72" y="53" width="56" height="9" rx="4.5" fill="#d97706" />
                <circle cx="69" cy="33" r="3.4" fill="#fef08a" />
                <circle cx="100" cy="25" r="4.2" fill="#fef08a" />
                <circle cx="131" cy="33" r="3.4" fill="#fef08a" />
                <circle cx="100" cy="57.5" r="2.6" fill="#10b981" />
              </g>
            )}
            {config.hat === "bow" && (
              <g transform="translate(22, -6) rotate(14 100 58)">
                <path d="M100 58 C84 44, 70 46, 70 59 C70 72, 84 74, 100 58 Z" fill={`url(#${hatGrad})`} />
                <path d="M100 58 C116 44, 130 46, 130 59 C130 72, 116 74, 100 58 Z" fill={`url(#${hatGrad})`} />
                <circle cx="100" cy="58" r="8" fill={ac.dark} />
                <circle cx="97.5" cy="55.5" r="2.5" fill="#fff" opacity="0.45" />
              </g>
            )}
            {config.hat === "flower" && (
              <g transform="translate(28, 12)">
                <g fill={ac.light}>
                  <circle cx="100" cy="40" r="8" />
                  <circle cx="110" cy="47" r="8" />
                  <circle cx="106" cy="58" r="8" />
                  <circle cx="94" cy="58" r="8" />
                  <circle cx="90" cy="47" r="8" />
                </g>
                <circle cx="100" cy="50" r="7" fill="#fbbf24" />
                <circle cx="98" cy="48" r="2.4" fill="#fef08a" opacity="0.9" />
              </g>
            )}
          </g>
        </g>

        {/* Mood floating effects */}
        <g className="nata-px" style={px(6.5, 4.5)}>
          {displayMood === "idle" && (
            <g fill={moodMeta.color}>
              <circle className="nata-dot-1" cx="152" cy="64" r="4" />
              <circle className="nata-dot-2" cx="163" cy="54" r="2.8" />
            </g>
          )}
          {displayMood === "happy" && (
            <>
              <path className="nata-sparkle-1" d="M38 66 L41 56 L44 66 L54 69 L44 72 L41 82 L38 72 L28 69 Z" fill="#34d399" />
              <path className="nata-sparkle-2" d="M158 72 L160 65 L162 72 L169 74 L162 76 L160 83 L158 76 L151 74 Z" fill="#fde047" />
            </>
          )}
          {displayMood === "balanced" && (
            <>
              <circle className="nata-sparkle-1" cx="42" cy="78" r="4" fill="#38bdf8" opacity="0.85" />
              <circle className="nata-sparkle-2" cx="158" cy="64" r="3" fill="#7dd3fc" opacity="0.8" />
            </>
          )}
          {displayMood === "worried" && (
            <g className="nata-dot-1" fill="#e6a84c" opacity="0.75">
              <circle cx="150" cy="68" r="3.6" />
              <circle cx="159" cy="59" r="2.4" />
            </g>
          )}
          {displayMood === "sleepy" && (
            <g fill="#818cf8" fontFamily="system-ui" fontWeight="800">
              <text className="nata-zzz-1" x="136" y="72" fontSize="13">z</text>
              <text className="nata-zzz-2" x="148" y="60" fontSize="16">Z</text>
              <text className="nata-zzz-3" x="158" y="47" fontSize="12">z</text>
            </g>
          )}
          {displayMood === "confused" && (
            <text x="152" y="66" fill="#38bdf8" fontSize="24" fontWeight="800" fontFamily="system-ui" className="nata-sparkle-1">?</text>
          )}
          {displayMood === "annoyed" && (
            <path className="nata-sweat" d="M144 68 L152 62 M148 76 L157 73" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
          )}
          {displayMood === "angry" && (
            <g className="nata-sparkle-1" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" fill="none">
              <path d="M144 52 Q151 59 144 66" />
              <path d="M162 52 Q155 59 162 66" />
              <path d="M146 50 Q153 57 160 50" />
              <path d="M146 68 Q153 61 160 68" />
            </g>
          )}
          {displayMood === "alert" && (
            reaction === "expense" ? (
              <g className="nata-sparkle-1">
                <rect x="148" y="48" width="19" height="24" rx="9.5" fill="#e5837a" />
                <text x="157.5" y="66" textAnchor="middle" fill="#fff" fontSize="17" fontWeight="800" fontFamily="system-ui">!</text>
              </g>
            ) : (
              <g className="nata-dot-1" fill="#e5837a" opacity="0.75">
                <circle cx="150" cy="68" r="3.6" />
                <circle cx="160" cy="58" r="2.6" />
              </g>
            )
          )}
          {isDance && (
            <>
              <text className="nata-note" x="148" y="66" fill="#34d399" fontSize="20" fontWeight="800" fontFamily="system-ui">♪</text>
              <text className="nata-note" x="34" y="74" fill="#fde047" fontSize="16" fontWeight="800" fontFamily="system-ui" style={{ animationDelay: "0.2s" }}>♫</text>
            </>
          )}
          {isSigh && (
            <g className="nata-puff" fill="#cbd5e1" opacity="0.85">
              <circle cx="116" cy="114" r="4" />
              <circle cx="123" cy="111" r="5" />
              <circle cx="129" cy="115" r="3" />
            </g>
          )}
        </g>
      </g>
    </svg>
  );
}
