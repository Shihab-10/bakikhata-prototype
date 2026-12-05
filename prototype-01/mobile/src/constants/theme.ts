export type ThemeColors = {
  bg: string;
  surface: string;
  surface2: string;
  surface3: string;
  ink: string;
  muted: string;
  line: string;
  green: string;
  green2: string;
  greenStrong: string;
  greenSoft: string;
  red: string;
  red2: string;
  redStrong: string;
  redSoft: string;
  amber: string;
  amberSoft: string;
  blue: string;
  white: string;
  shadow: string;
};

export const lightColors: ThemeColors = {
  bg: "#F4F8F5",
  surface: "#FFFFFF",
  surface2: "#F7FAF8",
  surface3: "#EAF4EE",
  ink: "#142B21",
  muted: "#718279",
  line: "#E1EAE4",
  green: "#087A52",
  green2: "#079765",
  greenStrong: "#087A52",
  greenSoft: "#E2F5E9",
  red: "#C74747",
  red2: "#E05B55",
  redStrong: "#B93F3F",
  redSoft: "#FCECEC",
  amber: "#966014",
  amberSoft: "#FFF3DD",
  blue: "#4267A9",
  white: "#FFFFFF",
  shadow: "#10251B",
};

export const darkColors: ThemeColors = {
  bg: "#0C1712",
  surface: "#14231B",
  surface2: "#192B22",
  surface3: "#20372B",
  ink: "#EEF7F1",
  muted: "#A1B3A8",
  line: "#294236",
  green: "#62D69B",
  green2: "#3DBB80",
  greenStrong: "#1D704D",
  greenSoft: "#1B3B2C",
  red: "#FF8580",
  red2: "#F16D67",
  redStrong: "#983C39",
  redSoft: "#472A29",
  amber: "#F2C16F",
  amberSoft: "#40331F",
  blue: "#91B2F5",
  white: "#FFFFFF",
  shadow: "#000000",
};

// Compatibility palette for any third-party or legacy code not yet migrated.
export const C = lightColors;

export const R = { sm: 10, md: 16, lg: 22, xl: 28, pill: 999 };
