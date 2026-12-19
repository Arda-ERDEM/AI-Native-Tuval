import React from 'react';

export const HeroIllustration: React.FC = () => {
  return (
    <div className="hero-illustration-wrap" aria-hidden="true">
      <svg
        viewBox="0 0 640 540"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="hero-svg"
      >
        {/* Big Botanical Emerald Leaves (Left Background) */}
        <path
          d="M172 440C108 386 92 292 130 246C168 200 238 242 252 332L172 440Z"
          fill="#15B86A"
          stroke="#141414"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path
          d="M140 264L214 398"
          stroke="#141414"
          strokeWidth="2.2"
          strokeDasharray="8 7"
          strokeLinecap="round"
        />
        <path
          d="M214 388C164 316 170 206 218 176C266 146 312 214 304 316L214 388Z"
          fill="#1FD07A"
          stroke="#141414"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path
          d="M222 196L266 348"
          stroke="#141414"
          strokeWidth="2.2"
          strokeDasharray="8 7"
          strokeLinecap="round"
        />

        {/* Upright 3D Sky-Blue Canvas Board */}
        {/* 3D Side Bevel */}
        <path
          d="M422 196L446 212V516H422V196Z"
          fill="#6C8AB5"
          stroke="#141414"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        {/* Main Sky-Blue Front Face */}
        <rect
          x="236"
          y="190"
          width="192"
          height="326"
          rx="18"
          fill="#96BCEF"
          stroke="#141414"
          strokeWidth="2.6"
        />
        {/* Diagonal Soft Cast Shadow on Board */}
        <path d="M254 282L428 282L428 450L316 516H254V282Z" fill="#7FA4D8" opacity="0.45" />

        {/* Widget 1: Protruding Golden Marigold Hero Card */}
        <g>
          <rect
            x="262"
            y="206"
            width="184"
            height="84"
            rx="12"
            fill="#FFC629"
            stroke="#141414"
            strokeWidth="2.6"
          />
          <path
            d="M262 218C262 211.373 267.373 206 274 206H332L392 290H274C267.373 290 262 284.627 262 278V218Z"
            fill="#DDA315"
            opacity="0.45"
          />
          <rect x="278" y="224" width="66" height="9" rx="4.5" fill="#141414" opacity="0.82" />
          <rect x="278" y="242" width="118" height="7" rx="3.5" fill="#141414" opacity="0.35" />
          <rect x="278" y="262" width="146" height="10" rx="5" fill="#FFFFFF" stroke="#141414" strokeWidth="1.8" />
          <rect x="279" y="263" width="88" height="8" rx="4" fill="#15B86A" />
        </g>

        {/* Widget 2 & 3: Twin Blush Pink Square Cards */}
        <rect
          x="252"
          y="306"
          width="78"
          height="74"
          rx="9"
          fill="#FAD4E8"
          stroke="#141414"
          strokeWidth="2.4"
        />
        <circle cx="274" cy="332" r="10" fill="#FFC629" stroke="#141414" strokeWidth="2" />
        <rect x="264" y="354" width="52" height="7" rx="3.5" fill="#141414" opacity="0.7" />

        <rect
          x="338"
          y="306"
          width="78"
          height="74"
          rx="9"
          fill="#FAD4E8"
          stroke="#141414"
          strokeWidth="2.4"
        />
        <rect x="352" y="324" width="10" height="38" rx="3" fill="#141414" />
        <rect x="370" y="336" width="10" height="26" rx="3" fill="#F24E3E" stroke="#141414" strokeWidth="1.6" />
        <rect x="388" y="318" width="10" height="44" rx="3" fill="#FFC629" stroke="#141414" strokeWidth="1.6" />

        {/* Widget 4: Emerald Green Wide Card */}
        <rect
          x="252"
          y="394"
          width="164"
          height="84"
          rx="10"
          fill="#15B86A"
          stroke="#141414"
          strokeWidth="2.4"
        />
        <circle cx="274" cy="420" r="6" fill="#FFFFFF" stroke="#141414" strokeWidth="2" />
        <rect x="288" y="416" width="96" height="7" rx="3.5" fill="#FFFFFF" />
        <circle cx="274" cy="444" r="6" fill="#FFC629" stroke="#141414" strokeWidth="2" />
        <rect x="288" y="440" width="76" height="7" rx="3.5" fill="#FFFFFF" opacity="0.9" />

        {/* Floating Tilted Coral-Red Voice & Search Intent Bar + Suspension Strings */}
        <line
          x1="252"
          y1="142"
          x2="452"
          y2="112"
          stroke="#141414"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <line
          x1="432"
          y1="194"
          x2="454"
          y2="118"
          stroke="#141414"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <g transform="rotate(7 338 158)">
          <rect
            x="244"
            y="138"
            width="186"
            height="42"
            rx="10"
            fill="#F24E3E"
            stroke="#141414"
            strokeWidth="2.6"
          />
          {/* Search Magnifier */}
          <circle cx="266" cy="158" r="7" stroke="#141414" strokeWidth="2.3" fill="none" />
          <line x1="271" y1="163" x2="277" y2="169" stroke="#141414" strokeWidth="2.4" strokeLinecap="round" />
          {/* Voice Microphone */}
          <rect x="404" y="149" width="8" height="13" rx="4" fill="#141414" />
          <path
            d="M400 158C400 163 403.5 166 408 166C412.5 166 416 163 416 158"
            stroke="#141414"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <line x1="408" y1="166" x2="408" y2="171" stroke="#141414" strokeWidth="2.2" strokeLinecap="round" />
        </g>

        {/* Editorial Character Stack on Right (WeDu Hand-Drawn Ink Style) */}
        {/* Bottom Character (Yellow Shirt & Striped Green Pants) */}
        <path
          d="M502 418L496 516H522L528 456L534 516H560L552 418H502Z"
          fill="#15B86A"
          stroke="#141414"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path d="M500 444C510 450 518 446 525 442" stroke="#141414" strokeWidth="2.2" />
        <path d="M498 474C509 480 517 476 523 472" stroke="#141414" strokeWidth="2.2" />
        <path d="M534 446C544 452 550 448 556 444" stroke="#141414" strokeWidth="2.2" />
        <path d="M535 476C545 482 552 478 558 474" stroke="#141414" strokeWidth="2.2" />

        <path
          d="M482 356C482 342 496 340 526 340C556 340 570 344 568 360L558 422H496L482 356Z"
          fill="#FFC629"
          stroke="#141414"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <circle cx="526" cy="316" r="24" fill="#FFFFFF" stroke="#141414" strokeWidth="2.6" />
        <path
          d="M504 312C504 294 522 286 540 294C552 299 554 314 546 322C540 310 526 306 504 312Z"
          fill="#7AA9E8"
          stroke="#141414"
          strokeWidth="2.4"
        />
        <circle cx="518" cy="317" r="2.2" fill="#141414" />
        <circle cx="531" cy="315" r="2.2" fill="#141414" />
        <path d="M521 325C524 328 529 327 532 324" stroke="#141414" strokeWidth="2.2" strokeLinecap="round" />

        {/* Middle Character (Blush Pink Sweater Reaching to Pin Golden Card) */}
        <path
          d="M448 232L494 252L548 248L556 304H494L452 256L448 232Z"
          fill="#FAD4E8"
          stroke="#141414"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        {/* Hand Pinning the Golden Widget */}
        <circle cx="445" cy="238" r="10" fill="#FFFFFF" stroke="#141414" strokeWidth="2.4" />
        <circle cx="528" cy="224" r="22" fill="#FFFFFF" stroke="#141414" strokeWidth="2.6" />
        <path
          d="M514 206C518 192 544 190 552 206C560 216 554 234 544 234C544 218 530 210 514 206Z"
          fill="#FFC629"
          stroke="#141414"
          strokeWidth="2.4"
        />
        <circle cx="520" cy="223" r="2.2" fill="#141414" />
        <circle cx="532" cy="225" r="2.2" fill="#141414" />
        <path d="M521 232C525 235 530 235 533 231" stroke="#141414" strokeWidth="2.2" strokeLinecap="round" />

        {/* Top Character (Blue Polka-Dot Tunic Holding the Voice Prompt String) */}
        <path
          d="M458 116L498 134L552 122L542 192H486L484 152L454 132L458 116Z"
          fill="#8BB5EC"
          stroke="#141414"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <circle cx="502" cy="150" r="2.5" fill="#FFFFFF" />
        <circle cx="518" cy="162" r="2.5" fill="#FFFFFF" />
        <circle cx="528" cy="144" r="2.5" fill="#FFFFFF" />
        <circle cx="504" cy="174" r="2.5" fill="#FFFFFF" />
        <circle cx="454" cy="118" r="9" fill="#FFFFFF" stroke="#141414" strokeWidth="2.4" />
        <circle cx="512" cy="106" r="21" fill="#FFFFFF" stroke="#141414" strokeWidth="2.6" />
        <path
          d="M496 98C496 76 534 72 544 92C554 96 556 116 542 120C534 106 516 98 496 98Z"
          fill="#141414"
        />
        <circle cx="504" cy="107" r="2.2" fill="#141414" />
        <circle cx="516" cy="109" r="2.2" fill="#141414" />
        <path d="M506 116C509 119 514 118 517 115" stroke="#141414" strokeWidth="2.2" strokeLinecap="round" />

        {/* Colorful Foreground Botanical Petals & Flora at Bottom */}
        {/* Golden Petal Cluster Left */}
        <path
          d="M196 516C166 496 152 466 164 456C176 446 196 468 206 490C202 464 212 444 224 448C236 452 232 484 224 516H196Z"
          fill="#FFC629"
          stroke="#141414"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Coral Red Blossom */}
        <path
          d="M254 516C240 480 242 444 254 442C264 440 268 470 270 486C274 456 286 438 296 444C304 450 298 482 294 516H254Z"
          fill="#F24E3E"
          stroke="#141414"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Sky Blue Leaf */}
        <path
          d="M244 516C216 500 206 480 216 472C226 464 254 484 274 516H244Z"
          fill="#8BB5EC"
          stroke="#141414"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Blush Pink Petals Right */}
        <path
          d="M446 516C440 482 448 450 460 452C472 454 470 486 466 516H446Z"
          fill="#FAD4E8"
          stroke="#141414"
          strokeWidth="2.4"
        />
        <path
          d="M466 516C474 486 490 466 500 472C510 478 496 500 484 516H466Z"
          fill="#FAD4E8"
          stroke="#141414"
          strokeWidth="2.4"
        />
        {/* Coral Accent Right */}
        <path
          d="M572 516C580 492 604 484 612 496C618 505 604 514 596 516H572Z"
          fill="#F24E3E"
          stroke="#141414"
          strokeWidth="2.4"
        />

        {/* Ground Baseline */}
        <line x1="128" y1="516" x2="620" y2="516" stroke="#141414" strokeWidth="2.8" strokeLinecap="round" />
      </svg>
    </div>
  );
};
