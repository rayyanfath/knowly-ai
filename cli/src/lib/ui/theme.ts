import chalk from "chalk";

// Respect NO_COLOR standard (https://no-color.org)
const isNoColor = Boolean(process.env.NO_COLOR && process.env.NO_COLOR.trim() !== "");

export const theme = {
  brand: (text: string) => (isNoColor ? text : chalk.hex("#0ea5e9").bold(text)),
  brandLight: (text: string) => (isNoColor ? text : chalk.hex("#38bdf8")(text)),
  accent: (text: string) => (isNoColor ? text : chalk.hex("#f59e0b").bold(text)),
  modelName: (text: string) => (isNoColor ? text : chalk.hex("#10b981").bold(text)),
  dim: (text: string) => (isNoColor ? text : chalk.dim(text)),
  bold: (text: string) => (isNoColor ? text : chalk.bold(text)),
  cyan: (text: string) => (isNoColor ? text : chalk.cyan(text)),
  green: (text: string) => (isNoColor ? text : chalk.green(text)),
  yellow: (text: string) => (isNoColor ? text : chalk.yellow(text)),
  red: (text: string) => (isNoColor ? text : chalk.red.bold(text)),
  error: (text: string) => (isNoColor ? text : chalk.bgRed.white.bold(` ${text} `)),
  success: (text: string) => (isNoColor ? text : chalk.green(`✓ ${text}`)),
  warning: (text: string) => (isNoColor ? text : chalk.yellow(`⚠ ${text}`)),
  info: (text: string) => (isNoColor ? text : chalk.blue(`ℹ ${text}`)),
  code: (text: string) => (isNoColor ? text : chalk.hex("#e2e8f0").bgHex("#1e293b")(` ${text} `)),
};
