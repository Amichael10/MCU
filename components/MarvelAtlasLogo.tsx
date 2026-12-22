"use client";

import { cn } from "@/lib/utils";

interface MarvelAtlasLogoProps {
  className?: string;
  showWordmark?: boolean;
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg";
}

/**
 * Marvel Atlas geometric "A" landmark mark (from marvel_atlas_brand_identity_v2).
 * Flat, minimal red / obsidian / cloud geometry with crossing route & star waypoint.
 */
export function MarvelAtlasLogo({
  className,
  showWordmark = true,
  variant = "light",
  size = "md",
}: MarvelAtlasLogoProps) {
  const isDark = variant === "dark";
  const routeColor = isDark ? "#F5F5F5" : "#09090B";
  const chevronColor = isDark ? "#F5F5F5" : "#09090B";
  const marvelTextColor = isDark ? "text-[#F5F5F5]" : "text-[#09090B]";

  const iconSizes = {
    sm: "h-5 w-7",
    md: "h-6 w-8",
    lg: "h-8 w-11",
  };

  const wordmarkSizes = {
    sm: "text-[12px] tracking-[0.16em]",
    md: "text-[13px] tracking-[0.18em]",
    lg: "text-[16px] tracking-[0.2em]",
  };

  return (
    <span
      className={cn("inline-flex items-center gap-2 select-none", className)}
    >
      <svg
        viewBox="-295 -215 625 385"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn("shrink-0", iconSizes[size])}
        aria-hidden="true"
      >
        <path
          d="M-205 145 L-40 -170 Q-27 -194 0 -194 Q27 -194 40 -170 L205 145 L111 145 L0 -55 L-111 145 Z"
          fill="#E50920"
        />
        <path
          d="M-75 145 L0 10 L75 145 L30 145 L0 90 L-30 145 Z"
          fill={chevronColor}
        />
        <path
          d="M-270 105 C-125 -18 90 -165 282 -166"
          stroke={routeColor}
          strokeWidth="16"
          strokeLinecap="round"
        />
        <path
          d="M278 -191 L287 -168 L310 -159 L287 -150 L278 -127 L269 -150 L246 -159 L269 -168 Z"
          fill={routeColor}
        />
      </svg>

      {showWordmark && (
        <span
          className={cn(
            "font-display inline-flex items-baseline gap-1.5 font-bold uppercase leading-none",
            wordmarkSizes[size]
          )}
        >
          <span className={marvelTextColor}>MARVEL</span>
          <span className="text-[#E50920]">ATLAS</span>
        </span>
      )}
    </span>
  );
}
