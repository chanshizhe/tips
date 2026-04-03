const NOTE_COLORS = {
  yellow: { bg: "#fef3c7", header: "#fbbf24", name: "黄色" },
  blue: { bg: "#dbeafe", header: "#60a5fa", name: "蓝色" },
  green: { bg: "#d1fae5", header: "#34d399", name: "绿色" },
  pink: { bg: "#fce7f3", header: "#f472b6", name: "粉色" },
  purple: { bg: "#e9d5ff", header: "#a78bfa", name: "紫色" },
  orange: { bg: "#ffedd5", header: "#fb923c", name: "橙色" }
};
const DEFAULT_NOTE = {
  title: "新便签",
  color: "yellow",
  position: { x: 100, y: 100 },
  size: { width: 380, height: 520 }
};
export {
  DEFAULT_NOTE as D,
  NOTE_COLORS as N
};
