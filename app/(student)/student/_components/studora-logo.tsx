type StudoraLogoProps = {
  className?: string;
  compact?: boolean;
  symbolOnly?: boolean;
};

export function StudoraLogo({
  className = "h-10 w-auto",
  compact = false,
  symbolOnly = false,
}: StudoraLogoProps) {
  const width = symbolOnly ? 44 : compact ? 186 : 254;
  const height = compact ? 44 : 62;
  const viewBox = symbolOnly ? "0 0 44 44" : compact ? "0 0 186 44" : "0 0 254 62";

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
      <defs>
        <linearGradient id="studora-logo-gradient" x1="8" y1="4" x2="38" y2="42">
          <stop offset="0%" stopColor="#6D5EF8" />
          <stop offset="55%" stopColor="#5B5CF6" />
          <stop offset="100%" stopColor="#3B82F6" />
        </linearGradient>
        <linearGradient id="studora-logo-highlight" x1="12" y1="6" x2="34" y2="34">
          <stop offset="0%" stopColor="#A5B4FC" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.18" />
        </linearGradient>
      </defs>

      <g transform={compact ? "translate(1 1)" : "translate(2 2)"}>
        <path
          d={
            compact
              ? "M31.6 4.3L28.8 8.9C26.8 7.2 24.4 6.3 21.3 6.3C18.7 6.3 16.4 7.4 16.4 9.4C16.4 11.2 17.8 12 21.4 12.9L25.2 13.8C31.2 15.2 34.4 17.6 34.4 22.3C34.4 28.1 29.2 31.2 22 31.2C16.7 31.2 12.4 29.7 9.2 26.7L12.9 22.7C15.2 24.8 18.2 25.9 21.9 25.9C25.4 25.9 28 24.5 28 22C28 19.9 26.6 19 22.8 18.1L19 17.2C13.7 16 10.2 13.8 10.2 9.3C10.2 4.1 15.2 1.2 21.8 1.2C25.9 1.2 29.3 2.2 31.6 4.3Z"
              : "M39.5 5.2L35.9 11.4C33.2 9.1 29.9 7.9 25.6 7.9C22 7.9 18.8 9.4 18.8 12.1C18.8 14.5 20.7 15.7 25.7 16.9L30.9 18.2C39.1 20.1 43.5 23.3 43.5 29.8C43.5 37.7 36.4 42 26.5 42C19.3 42 13.4 39.9 9 35.8L14 30.4C17.1 33.3 21.2 34.8 26.2 34.8C31 34.8 34.5 32.9 34.5 29.5C34.5 26.6 32.6 25.3 27.4 24L22.1 22.8C14.9 21.1 10.1 18.1 10.1 12C10.1 5 16.9 1 25.9 1C31.6 1 36.1 2.4 39.5 5.2Z"
          }
          fill="url(#studora-logo-gradient)"
        />
        <path
          d={
            compact
              ? "M28.2 8.4C26.5 7.1 24.1 6.3 21.3 6.3C18.7 6.3 16.4 7.4 16.4 9.4C16.4 11.2 17.8 12 21.4 12.9L25.2 13.8"
              : "M35.6 10.9C32.9 8.9 29.6 7.9 25.6 7.9C22 7.9 18.8 9.4 18.8 12.1C18.8 14.5 20.7 15.7 25.7 16.9L30.9 18.2"
          }
          stroke="url(#studora-logo-highlight)"
          strokeWidth={compact ? "1.45" : "2.1"}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.9"
        />
      </g>

      {symbolOnly ? null : (
        <text
          x={compact ? "58" : "74"}
          y={compact ? "29" : "40"}
          fontFamily="'Plus Jakarta Sans', Inter, ui-sans-serif, system-ui, sans-serif"
          fontSize={compact ? "18.5" : "28"}
          fontWeight="800"
          letterSpacing={compact ? "-0.06em" : "-0.07em"}
          fill="currentColor"
        >
          Studora
        </text>
      )}
    </svg>
  );
}
