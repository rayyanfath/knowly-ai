import { theme } from "./theme.js";
import { KNOWN_MODELS, ModelInfo } from "../../types/index.js";

// Official Knowly AI ASCII Logo from web canvas (Image 2)
// Full version: 123 columns
export const LOGO_LINES_FULL: string[] = [
  "  ZYM            &L",
  "OP   IF      QY78 F$",
  "5M    0   $#N    XYN        J3     L@V  F7F     4U      2CR9A    1NX    8F3    7M& 3D      WIN      K2         &L6      LCH",
  "BK    4 0F1     %FJT       $AYV   I7ZM  D%N2    Q8Z   IW4DI&J&0  HGH   JSLL0   JN9 U5O     QHXL    E6S        A*DVN     YZV",
  "ZY    0X8F    LCXZ2O       TOTG UNPYS   2F20Q   E6S  U48I   Q1S0  $KS  Y&$2M  YVM  WAW      SMK%  Q0O         0WZAH     68M",
  "A7     TK62N  Q0397        %$%&SMBG     TE#CD0  TX9 %#@S     MGZZ LQ3  VII2Y  09L  XQN       R3@YL4@         %4KE8P3    7AH",
  "VS     EVA*    8R%         A#U0QKI#     DZCDV6O 9SK 2D0       OMH 5KR RXE 9M9 LW8  FHI        IJ8FC          6YK WO$&   $KV",
  "DV      %        1M        TLHJ57A0Y    GP@ 2&FKK2X QU*       C#Z  BTKIAS 9SSH51   ECW         K&U          VUCYR$09J   BSZ",
  "06                OL       70DN  PQK@   G1A  @BMIL% TDQL     #1JA  C6Z2E   K*0V1   I4$         FX6          KO@5NG1$ML  I4P",
  "LQ                 K       768E   PP70  0Z7   9EPQU  @V5MG%BC1DU   MDSLR   QA@7S   MXHKWYJT7   QM2         DBWOJ&FYBWU  YP8",
  "JE      BBLN     OV$       QEA1    H1FX 519    Y9QU   WHR7PECOR     U$GR   T$$P    N227B&QEY   HBS        521U     6P&8 GSZ",
  "NE      #R35V  &FBD@                                     F%I",
  "0M1*#BBHUNN%GA1SLISL",
  "@GTL0Y%GER7TQKRHC&E",
  "Q4ZIS&4N6  T2Q6Q%",
  "  L35JMV     6I",
];

// Snug version tailored for standard 120-column terminal (118 characters max)
export const LOGO_LINES_SNUG: string[] = [
  "  ZYM            &L",
  "OP   IF      QY78 F$",
  "5M    0   $#N    XYN   J3     L@V  F7F     4U      2CR9A    1NX    8F3    7M& 3D      WIN      K2         &L6      LCH",
  "BK    4 0F1     %FJT  $AYV   I7ZM  D%N2    Q8Z   IW4DI&J&0  HGH   JSLL0   JN9 U5O     QHXL    E6S        A*DVN     YZV",
  "ZY    0X8F    LCXZ2O  TOTG UNPYS   2F20Q   E6S  U48I   Q1S0  $KS  Y&$2M  YVM  WAW      SMK%  Q0O         0WZAH     68M",
  "A7     TK62N  Q0397   %$%&SMBG     TE#CD0  TX9 %#@S     MGZZ LQ3  VII2Y  09L  XQN       R3@YL4@         %4KE8P3    7AH",
  "VS     EVA*    8R%    A#U0QKI#     DZCDV6O 9SK 2D0       OMH 5KR RXE 9M9 LW8  FHI        IJ8FC          6YK WO$&   $KV",
  "DV      %        1M   TLHJ57A0Y    GP@ 2&FKK2X QU*       C#Z  BTKIAS 9SSH51   ECW         K&U          VUCYR$09J   BSZ",
  "06                OL  70DN  PQK@   G1A  @BMIL% TDQL     #1JA  C6Z2E   K*0V1   I4$         FX6          KO@5NG1$ML  I4P",
  "LQ                 K  768E   PP70  0Z7   9EPQU  @V5MG%BC1DU   MDSLR   QA@7S   MXHKWYJT7   QM2         DBWOJ&FYBWU  YP8",
  "JE      BBLN     OV$  QEA1    H1FX 519    Y9QU   WHR7PECOR     U$GR   T$$P    N227B&QEY   HBS        521U     6P&8 GSZ",
  "NE      #R35V  &FBD@                                F%I",
  "0M1*#BBHUNN%GA1SLISL",
  "@GTL0Y%GER7TQKRHC&E",
  "Q4ZIS&4N6  T2Q6Q%",
  "  L35JMV     6I",
];

// Emblem-only version for narrow terminals (< 118 columns)
export const LOGO_LINES_EMBLEM: string[] = [
  "  ZYM            &L",
  "OP   IF      QY78 F$",
  "5M    0   $#N    XYN",
  "BK    4 0F1     %FJT",
  "ZY    0X8F    LCXZ2O",
  "A7     TK62N  Q0397 ",
  "VS     EVA*    8R%  ",
  "DV      %        1M ",
  "06                OL",
  "LQ                 K",
  "JE      BBLN     OV$",
  "NE      #R35V  &FBD@",
  "0M1*#BBHUNN%GA1SLISL",
  "@GTL0Y%GER7TQKRHC&E",
  "Q4ZIS&4N6  T2Q6Q%",
  "  L35JMV     6I",
];

export function getAsciiLogo(terminalWidth?: number): string {
  const width = terminalWidth || process.stdout.columns || 120;
  if (width >= 124) {
    return LOGO_LINES_FULL.join("\n");
  }
  if (width >= 118) {
    return LOGO_LINES_SNUG.join("\n");
  }
  return LOGO_LINES_EMBLEM.join("\n");
}

export interface HeaderProps {
  version: string;
  activeModel: ModelInfo;
  userEmail?: string;
  cwd?: string;
}

export function printWelcomeHeader(props: HeaderProps): void {
  const cols = process.stdout.columns || 120;
  const logo = getAsciiLogo(cols);
  const hrWidth = Math.max(72, Math.min(cols, 118));
  const hr = "─".repeat(hrWidth);

  console.log(theme.brandLight(logo));
  console.log(theme.dim(hr));
  console.log(
    ` ${theme.brand("Knowly AI")} ${theme.dim(`v${props.version}`)}  ${theme.dim("·")}  ` +
    `${theme.dim("Akun:")} ${theme.bold(props.userEmail || "Lokal")}`
  );
  console.log(
    ` ${theme.dim("Model Aktif:")} ${theme.modelName(`${props.activeModel.name} (${props.activeModel.shortName})`)}`
  );
  console.log(` ${theme.dim("Direktori  :")} ${theme.dim(props.cwd || process.cwd())}`);
  console.log(theme.dim(hr));
  console.log(
    ` ${theme.dim("Ketik")} ${theme.yellow("/help")} ${theme.dim("untuk bantuan,")} ` +
    `${theme.yellow("/model")} ${theme.dim("untuk mengganti model, atau")} ${theme.yellow("/exit")} ${theme.dim("untuk keluar.")}\n`
  );
}

export function printModelCatalog(currentModelName: string): void {
  console.log(`\n${theme.bold(theme.brand("=== Daftar Model Knowly AI ==="))}`);
  for (let i = 0; i < KNOWN_MODELS.length; i++) {
    const m = KNOWN_MODELS[i];
    const isActive = m.name.toLowerCase() === currentModelName.toLowerCase();
    const tag = isActive ? ` ${theme.green("[AKTIF]")}` : "";
    console.log(
      `  ${theme.bold(String(i + 1))}. ${theme.bold(m.name)} (${theme.yellow(m.shortName)})${tag}`
    );
    console.log(`     ${theme.dim(m.desc)}`);
  }
  console.log(
    `\n${theme.dim("Ganti model dengan:")} ${theme.yellow("/model <nomor/nama>")} ` +
    `${theme.dim("(contoh: /model 2 atau /model gp)")}\n`
  );
}
