export interface WalletomyLogoProps {
  class?: string;
}

export function WalletomyLogo({ class: className = 'w-9 h-9' }: WalletomyLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      class={className}
      role="img"
      aria-label="Walletomy emblem"
    >
      {/* Cool Alabaster Squircle Base */}
      <rect
        x="24"
        y="24"
        width="464"
        height="464"
        rx="112"
        fill="#F2F4EF"
        stroke="#1E2623"
        stroke-width="20"
      />

      {/* Crisp Cotton Back Bill-Fold */}
      <rect
        x="104"
        y="126"
        width="210"
        height="160"
        rx="28"
        fill="#FFFFFF"
        stroke="#1E2623"
        stroke-width="18"
        stroke-linejoin="round"
      />

      {/* Terracotta Impulse Corner (Snipped Zone) */}
      <path
        d="M320 112 L416 112 L416 208 Z"
        fill="#F7D1C4"
        stroke="#1E2623"
        stroke-width="18"
        stroke-linejoin="round"
      />

      {/* Folded Origami Pocket-Wallet Body (Matcha Sage) */}
      <rect
        x="88"
        y="178"
        width="316"
        height="224"
        rx="36"
        fill="#C9E8D7"
        stroke="#1E2623"
        stroke-width="20"
        stroke-linejoin="round"
      />

      {/* Origami Pocket Fold Flap */}
      <path
        d="M96 198 L246 298 L396 198"
        fill="#AEDBC2"
        stroke="#1E2623"
        stroke-width="18"
        stroke-linecap="round"
        stroke-linejoin="round"
      />

      {/* Sunbeam Butter Pocket Snap Clasp */}
      <circle
        cx="246"
        cy="304"
        r="26"
        fill="#FAF0BE"
        stroke="#1E2623"
        stroke-width="16"
      />
      <circle cx="246" cy="304" r="7" fill="#1E2623" />

      {/* Surgeon's Dotted Cut-Line Across Impulse Corner */}
      <line
        x1="286"
        y1="104"
        x2="424"
        y2="242"
        stroke="#1E2623"
        stroke-width="15"
        stroke-linecap="round"
        stroke-dasharray="4 30"
      />

      {/* Playful Mini Surgical Scissors Pinching the Cut-Line */}
      <line
        x1="274"
        y1="118"
        x2="386"
        y2="206"
        stroke="#1E2623"
        stroke-width="18"
        stroke-linecap="round"
      />
      <line
        x1="252"
        y1="164"
        x2="394"
        y2="162"
        stroke="#1E2623"
        stroke-width="18"
        stroke-linecap="round"
      />
      <circle
        cx="250"
        cy="108"
        r="24"
        fill="#FFFFFF"
        stroke="#1E2623"
        stroke-width="16"
      />
      <circle
        cx="230"
        cy="170"
        r="24"
        fill="#FFFFFF"
        stroke="#1E2623"
        stroke-width="16"
      />
      <circle
        cx="322"
        cy="160"
        r="13"
        fill="#FAF0BE"
        stroke="#1E2623"
        stroke-width="10"
      />
    </svg>
  );
}
