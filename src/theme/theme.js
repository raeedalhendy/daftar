export const theme = {
  colors: {
    bg: "#F7F8FA",
    card: "#FFFFFF",
    text: "#111827",
    muted: "#6B7280",
    border: "#E5E7EB",

    // اختر لون أساسي واحد (بنفس ستايل الصور)
    primary: "#5B5FEF",      // بنفسجي لطيف
    primaryDark: "#4B4FE0",
    danger: "#EF4444",
    success: "#22C55E",
    warning: "#F59E0B",
  },

  radius: {
    sm: 10,
    md: 14,
    lg: 18,
  },

  spacing: (n) => n * 8, // 8px grid
  font: {
    regular: "Cairo",
    bold: "Cairo-Bold",
  },

  shadow: {
    card: {
      shadowColor: "#000",
      shadowOpacity: 0.06,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 },
      elevation: 2,
    },
  },
};
