const OVERRIDES: Record<string, string> = {
  AO3400: "https://aosmd.com/products/mosfets/ao3400",
  AO3401: "https://aosmd.com/products/mosfets/ao3401",
  AMS1117ADJ: "https://www.advanced-monolithic.com/pdf/ds1117.pdf",
  "AMS1117-ADJ": "https://www.advanced-monolithic.com/pdf/ds1117.pdf",
  "AMS1117-3.3": "https://www.advanced-monolithic.com/pdf/ds1117.pdf",
  "AMS1117-5.0": "https://www.advanced-monolithic.com/pdf/ds1117.pdf",
  "AMS1117-1.8": "https://www.advanced-monolithic.com/pdf/ds1117.pdf",
  "AMS1117-2.5": "https://www.advanced-monolithic.com/pdf/ds1117.pdf",
  "AMS1117-1.5": "https://www.advanced-monolithic.com/pdf/ds1117.pdf",
  "AMS1117-1.2": "https://www.advanced-monolithic.com/pdf/ds1117.pdf",
  "78L05": "https://www.onsemi.com/pdf/datasheet/78l05-d.pdf",
  PC817: "https://www.onsemi.com/pdf/datasheet/pc817x-d.pdf",
  M74HC165BL: "https://www.onsemi.com/pdf/datasheet/mc74hc165a-d.pdf",
  SG3525AN: "https://www.onsemi.com/pdf/datasheet/sg3525a-d.pdf",
  MPU92506500: "https://invensense.tdk.com/products/motion-tracking/9-axis/mpu-9250/",
  FT232USBTOTTLPROGRAMMERBOARD: "https://ftdichip.com/products/ft232rl/",
  "ST-LINKV2": "https://www.st.com/en/development-tools/st-link-v2.html",
  FPGATANGNANO9KDEVBOARD: "https://wiki.sipeed.com/hardware/en/tang/Tang-Nano-9K/Nano-9K.html",
  "EPAPERMODULE2.9INCH128X296SPI": "https://www.solomon-systech.com/en/product/display-ic/e-paper/ssd1680/",
  SCREENLCD1602: "https://www.sparkfun.com/datasheets/LCD/HD44780.pdf",
  OLEDSCREENSSD1306096INCH128X64I2CDIFFERENTMONOCOLOREDDISPLAYS: "https://cdn-shop.adafruit.com/datasheets/SSD1306.pdf",
  OLEDSCREENSSD1306091INCH128X32WHITEI2C: "https://cdn-shop.adafruit.com/datasheets/SSD1306.pdf",
  OLEDScreenSSH110613INCH128X64I2C: "https://www.solomon-systech.com/en/product/display-ic/oled/ssd1306/",
  REDLEDMATRIX8X8: "https://www.sparkfun.com/datasheets/Components/LED/Matrix8x8-Red.pdf",
  TM16374DIGITDISPLAYCLOCKLIKE2WIRE: "https://www.titanmic.com/product-category/tm1637/",
  "TFTSCREENST7735128X1601.8INCHWITHSDCARDHOLDERSPI": "https://www.buydisplay.com/download/ic/ST7735S.pdf",
  "TFTSCREENST7735S128X1601.8INCHSPI": "https://www.buydisplay.com/download/ic/ST7735S.pdf",
  "TFTSCREENST7735S0.96INCH80X160SPI": "https://www.buydisplay.com/download/ic/ST7735S.pdf",
  "TFTSCREENST77891.9INCH170X320SPI": "https://www.buydisplay.com/download/ic/ST7789V.pdf",
  "TFTSCREENST7796S3.5INCH240X320SPI": "https://www.buydisplay.com/download/ic/ST7796S.pdf",
  "TFTSCREENILI93412.8INCH240X320WITHTOUCHANDSDCARDHOLDERSPI": "https://cdn-shop.adafruit.com/datasheets/ILI9341.pdf",
  HALLSENSOR3144: "https://www.allegromicro.com/en/products/sense/magnetic-field-sensors/ah3114q-3144",
  HALLSENSOR41F: "https://www.sciosense.com/wp-content/uploads/documents/ah44e-datasheet.pdf",
  HALLSENSOR49E: "https://www.allegromicro.com/en/products/sense/magnetic-field-sensors/linear-hall-effect/ah49e",
  HILINKLD2410MODULE: "https://www.hlktech.net/pdf/152/LD2410-Serial-Communication-Protocol-V1.10.pdf",
  LM66200MODULE: "https://www.ti.com/lit/pdf/snvsa02",
  MT9700NMODULE: "https://www.mt9700.com/datasheet/",
  MX1616HMOTORDRIVERMODULE: "https://www.onsemi.com/products/power-management/motor-drivers/mx1616",
  MAX98457AMODULE: "https://www.analog.com/en/products/max98457a.html",
  PAM8403MODULE: "https://www.diodes.com/assets/Datasheets/PAM8403.pdf",
  X9C103SMODULE: "https://www.microchip.com/en-us/product/x9c103s",
  XL74610LIDEALDIODEMODULE: "https://www.ti.com/product/XL74610",
  TXS0108EMODULELEVELSHIFTER: "https://www.ti.com/product/TXS0108E",
  SIMPLE4CHANNELEVELSHIFTERMODULEWITHTRANSISTORS: "https://cdn-shop.adafruit.com/product-files/757/757-foil-v1.0.pdf",
  UNOSHIELDL293D: "https://www.ti.com/lit/pdf/snfs031",
  MBR2045CTG: "https://www.onsemi.com/pdf/datasheet/mbr2045ct-d.pdf",
  MBR2045CTFE1: "https://www.onsemi.com/pdf/datasheet/mbr2045ct-d.pdf",
  MBR30100CT: "https://www.onsemi.com/pdf/datasheet/mbr30100ct-d.pdf",
  SUD50P06: "https://www.vishay.com/docs/79725/sud50p06.pdf",
  RU7088R: "https://datasheet.lcsc.com/szlcsc/1901011837_RU7088R_C99585.pdf",
  BT134: "https://www.ween-semi.com/en/products/thyristors/triacs/b-t/triac-bt134-600e/b-t134-600e-b-datasheet-pdf.html",
  BTB08600CИЕЩЕОДНАНЕПОНЯТНАЯБУКВАДАЛЬШЕ: "https://www.ween-semi.com/en/products/thyristors/triacs/b-t/triac-btb08-600c/btb08-600c-b-datasheet-pdf.html",
  MRCBTB08700BW: "https://www.st.com/resource/en/datasheet/btb08-700bw.pdf",
  C106: "https://www.littelfuse.com/products/thyristors/scr/scr-2n6500c106-106m.aspx",
  "2P4M": "https://www.littelfuse.com/products/thyristors/scr/scr-2p4m-2p4n.aspx",
  "10A10": "https://www.onsemi.com/pdf/datasheet/10a10-d.pdf",
  F12C20CT: "https://www.onsemi.com/pdf/datasheet/f12c20ct-d.pdf",
  SR1060: "https://www.onsemi.com/pdf/datasheet/sr1060-d.pdf",
  "1DIGITSEGMENTREDLEDDISPLAYWITH1DOT": "https://www.kingbrightusa.com/images/catalog/spec/SA39-11SRWA.pdf",
  "4DIGITSSEGMENTREDLEDDISPLAYWITH4DOTS": "https://www.kingbrightusa.com/images/catalog/spec/CC-56-12SRWA.pdf",
};

function sanitizeKey(key: string): string {
  return key.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
}

function onsemiPdf(part: string): string {
  const p = part.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (/^bc5[0-9]{2}$/.test(p)) return `https://www.onsemi.com/pdf/datasheet/${p}b-d.pdf`;
  if (/^bc8[0-9]{2}$/.test(p)) return `https://www.onsemi.com/pdf/datasheet/${p}b-d.pdf`;
  return `https://www.onsemi.com/pdf/datasheet/${p}-d.pdf`;
}

function infineonPdf(part: string): string {
  return `https://www.infineon.com/dgdl/${part.toLowerCase()}.pdf`;
}

export function resolveDatasheet(
  mpn: string,
  name: string,
  category: string | null,
  manufacturer: string,
): string | null {
  const core = sanitizeKey(mpn || name);
  if (OVERRIDES[core]) return OVERRIDES[core];
  const base = (mpn || name).trim().split("[")[0].split("(")[0].trim();
  const baseKey = sanitizeKey(base);
  if (OVERRIDES[baseKey]) return OVERRIDES[baseKey];

  if (/^AMS1117/i.test(base)) return OVERRIDES["AMS1117-3.3"] ?? "https://www.advanced-monolithic.com/pdf/ds1117.pdf";

  const combined = `${mpn} ${name}`.toLowerCase();
  if (/st7735/.test(combined)) return "https://www.buydisplay.com/download/ic/ST7735S.pdf";
  if (/st7789/.test(combined)) return "https://www.buydisplay.com/download/ic/ST7789V.pdf";
  if (/st7796/.test(combined)) return "https://www.buydisplay.com/download/ic/ST7796S.pdf";
  if (/ili9341/.test(combined)) return "https://cdn-shop.adafruit.com/datasheets/ILI9341.pdf";
  if (/ssh1106/.test(combined)) return "https://cdn-shop.adafruit.com/datasheets/SSD1306.pdf";
  if (/epaper|e-paper|ssd1680/i.test(combined))
    return "https://www.solomon-systech.com/en/product/display-ic/e-paper/ssd1680/";
  if (/st-link/i.test(combined)) return "https://www.st.com/en/development-tools/st-link-v2.html";
  if (/level shifter/.test(combined)) return "https://cdn-shop.adafruit.com/product-files/757/757-foil-v1.0.pdf";

  const lower = base.toLowerCase();

  if (/^(irf|irl|irfp|irfz|irlz)/i.test(base)) {
    return infineonPdf(base);
  }

  if (category?.includes("MOSFET") && manufacturer.toLowerCase().includes("infineon")) {
    return infineonPdf(base);
  }

  if (
    category?.startsWith("BJTs") ||
    category === "Rectifier diodes" ||
    category === "Schottky diodes" ||
    category === "Thyristors"
  ) {
    return onsemiPdf(base);
  }

  if (category === "Voltage regulators (linear)" && /^78|^lm78/i.test(base)) {
    return onsemiPdf(base);
  }

  if (/^tip/i.test(base)) return onsemiPdf(base);
  if (/^bd[0-9]/i.test(base)) return onsemiPdf(base);
  if (/^2n/i.test(base)) return onsemiPdf(base);
  if (/^mmbt/i.test(base)) return onsemiPdf(base);
  if (/^1n/i.test(base)) return onsemiPdf(base);
  if (/^fr[0-9]/i.test(lower)) return onsemiPdf(base);
  if (/^ss[0-9]/i.test(lower)) return onsemiPdf(base);
  if (/^bat/i.test(lower)) return onsemiPdf(base);
  if (/^bav/i.test(lower)) return onsemiPdf(base);
  if (/^dan/i.test(lower)) return onsemiPdf(base);
  if (/^m[147]$/i.test(base)) return onsemiPdf(`m${base.toLowerCase().replace("m", "")}`);

  if (/^1300[37]/i.test(base)) return onsemiPdf(base);
  if (/^s90|^s80|^c[0-9]|^a[0-9]/i.test(base)) return onsemiPdf(base);

  return null;
}