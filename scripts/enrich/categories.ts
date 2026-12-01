/** Suggest a better category when the current one is clearly wrong. Returns null to keep current. */
export function suggestCategory(mpn: string, name: string, current: string | null): string | null {
  const text = `${mpn} ${name}`.toLowerCase();

  if (/^bav\d|^1n4148|^1n4148|dan217|bav99|bav70|bav199/.test(text.replace(/\s/g, ""))) {
    if (current === "Schottky diodes" && /bav/.test(text)) return null;
    if (current === "Rectifier diodes" && /1n4148|bav/.test(text)) return null;
  }

  if (/^bat54|^ss14|^1n5819|^1n5822|^mbr|^sr10|^sud50/.test(text.replace(/[\s\[\]]/g, ""))) {
    if (current !== "Schottky diodes") return "Schottky diodes";
  }

  if (/^1n400|^1n54|^fr10|^fr20|^10a10|^f12c20|^m[147]$/i.test(text.trim())) {
    if (current !== "Rectifier diodes") return "Rectifier diodes";
  }

  if (/mmbt7002/i.test(mpn)) return "MOSFETs (N-channel)";

  if (/max98457a module/i.test(text)) return "Interface ICs";
  if (/pam8403 module/i.test(text)) return "Miscellaneous ICs";

  if (/74hc|74ls|cd40|m74hc/i.test(text) && current !== "Logic ICs") return "Logic ICs";

  if (/(dev board|nucleo|blue pill|arduino|esp32|rp2040|pico|stm32f|ch32)/i.test(text) && current !== "Microcontrollers") {
    return "Microcontrollers";
  }

  if (/(tft |oled |lcd|epaper|tm1637|led matrix|segment red)/i.test(text) && current !== "Displays") {
    return "Displays";
  }

  if (/(hall sensor|ld2410|mpu.?9250|ina219|ina226|ads1115)/i.test(text)) {
    if (/module/i.test(text) && current === "Sensors") return null;
    if (/ina219|ina226|ads1115|mpu|hall|ld2410/i.test(text) && current !== "Sensors") return "Sensors";
  }

  if (/(level shifter|ft232|st-link|usb to ttl)/i.test(text) && current !== "Interface ICs") {
    return "Interface ICs";
  }

  if (/(motor driver|mt9700|xl74610|ideal diode)/i.test(text) && current !== "Power modules / DC-DC") {
    return "Power modules / DC-DC";
  }

  if (/^(bt13|btb|2p4m|c106|scr)/i.test(text.replace(/\s/g, "")) && current !== "Thyristors") {
    return "Thyristors";
  }

  if (/^pc817/i.test(mpn) && current !== "Optocouplers") return "Optocouplers";

  if (/^sg3525/i.test(mpn) && current === "Voltage regulators (linear)") {
    return "Voltage regulators (switching)";
  }

  return null;
}