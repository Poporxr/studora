type StudoraLogoProps = {
  className?: string;
  compact?: boolean;
};

export function StudoraLogo({
  className = "h-10 w-auto",
  compact = false,
}: StudoraLogoProps) {
  const width = compact ? 206 : 312;
  const height = compact ? 44 : 64;
  const viewBox = compact ? "0 0 206 44" : "0 0 312 64";

  return (
    <svg
      width={width}
      height={height}
      viewBox={viewBox}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Studora logo"
      className={className}
    >
      <g transform={compact ? "translate(2 4)" : "translate(4 8)"}>
        <rect
          x={compact ? "0" : "0"}
          y={compact ? "0" : "0"}
          width={compact ? "32" : "40"}
          height={compact ? "32" : "40"}
          rx={compact ? "10" : "13"}
          fill="currentColor"
          opacity="0.1"
        />
        <rect
          x={compact ? "3" : "4"}
          y={compact ? "3" : "4"}
          width={compact ? "26" : "32"}
          height={compact ? "26" : "32"}
          rx={compact ? "8" : "11"}
          fill="currentColor"
        />
        <path
          d={
            compact
              ? "M9.5 13.6C11.4 11.94 13.72 11.1 16.45 11.1C19.16 11.1 21.48 11.93 23.4 13.6V22.48C21.64 21.12 19.3 20.44 16.38 20.44C13.48 20.44 11.18 21.12 9.5 22.48V13.6Z"
              : "M12 16.5C14.35 14.48 17.17 13.46 20.48 13.46C23.77 13.46 26.58 14.47 28.95 16.52V27.62C26.82 25.95 23.97 25.12 20.38 25.12C16.82 25.12 14.02 25.95 12 27.62V16.5Z"
          }
          stroke="white"
          strokeWidth={compact ? "1.9" : "2.2"}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={compact ? "M16.45 11.5V23.1" : "M20.48 14V28.4"}
          stroke="white"
          strokeWidth={compact ? "1.8" : "2"}
          strokeLinecap="round"
          opacity="0.94"
        />
        <path
          d={compact ? "M12.8 16.8H14.9" : "M16.2 20.3H18.9"}
          stroke="white"
          strokeWidth={compact ? "1.8" : "2"}
          strokeLinecap="round"
          opacity="0.94"
        />
        <path
          d={compact ? "M18.6 15.2H21.3" : "M23.6 18.2H26.7"}
          stroke="white"
          strokeWidth={compact ? "1.8" : "2"}
          strokeLinecap="round"
          opacity="0.94"
        />
        <path
          d={
            compact
              ? "M22.8 7.1L23.6 8.72L25.4 8.98L24.1 10.25L24.42 12.05L22.8 11.15L21.18 12.05L21.5 10.25L20.2 8.98L22 8.72L22.8 7.1Z"
              : "M28.5 8.8L29.52 10.95L31.9 11.28L30.18 12.98L30.6 15.35L28.5 14.2L26.38 15.35L26.8 12.98L25.08 11.28L27.46 10.95L28.5 8.8Z"
          }
          fill="white"
          opacity="0.96"
        />
      </g>

      <text
        x={compact ? "42" : "52"}
        y={compact ? "24" : "35"}
        fontFamily="'Plus Jakarta Sans', Inter, ui-sans-serif, system-ui, sans-serif"
        fontSize={compact ? "21" : "30"}
        fontWeight="750"
        letterSpacing={compact ? "-0.9" : "-1.3"}
        fill="currentColor"
      >
        Studora
      </text>
      <text
        x={compact ? "43" : "53"}
        y={compact ? "36" : "50"}
        fontFamily="'Plus Jakarta Sans', Inter, ui-sans-serif, system-ui, sans-serif"
        fontSize={compact ? "7.1" : "8.8"}
        fontWeight="600"
        letterSpacing={compact ? "0.16em" : "0.18em"}
        fill="currentColor"
        opacity="0.56"
      >
        {compact ? "LEARNING OS" : "LEARNING OPERATING SYSTEM"}
      </text>
      {!compact ? (
        <path
          d="M52 54H170"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.16"
        />
      ) : null}
    </svg>
  );
}
