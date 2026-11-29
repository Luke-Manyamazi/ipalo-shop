/**
 * Countries we ship to, and which shipping zone each belongs to.
 * Safe to import from both client and server code.
 */

export type ShippingZone =
  | "DOMESTIC"
  | "SOUTHERN_AFRICA"
  | "REST_OF_AFRICA"
  | "EUROPE"
  | "NORTH_AMERICA"
  | "REST_OF_WORLD";

export const HOME_COUNTRY = "ZA";

const SOUTHERN_AFRICA = "AO BW CD KM LS MG MU MW MZ NA SC SZ TZ ZM ZW".split(" ");
const REST_OF_AFRICA =
  "BF BI BJ CF CG CI CM CV DJ DZ EG ER ET GA GH GM GN GQ GW KE LR LY MA ML MR NE NG RW SD SL SN SO SS ST TD TG TN UG".split(" ");
const EUROPE =
  "AD AL AT BA BE BG BY CH CY CZ DE DK EE ES FI FR GB GR HR HU IE IS IT LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS SE SI SK SM UA VA".split(" ");
const NORTH_AMERICA = "CA MX US".split(" ");
const REST_OF_WORLD =
  "AE AG AM AR AU AZ BB BD BH BN BO BR BS BT BZ CL CN CO CR CU DM DO EC FJ GD GE GT GY HK HN HT ID IL IN IQ JM JO JP KG KH KN KR KW KZ LA LB LC LK MM MN MO MV MY NP NZ OM PA PE PG PH PK PS PY QA SA SG SR SV TH TJ TL TM TR TT TW UY UZ VC VE VN WS YE".split(" ");

const ZONE_BY_COUNTRY: Record<string, ShippingZone> = {
  [HOME_COUNTRY]: "DOMESTIC",
  ...Object.fromEntries(SOUTHERN_AFRICA.map((c) => [c, "SOUTHERN_AFRICA"])),
  ...Object.fromEntries(REST_OF_AFRICA.map((c) => [c, "REST_OF_AFRICA"])),
  ...Object.fromEntries(EUROPE.map((c) => [c, "EUROPE"])),
  ...Object.fromEntries(NORTH_AMERICA.map((c) => [c, "NORTH_AMERICA"])),
  ...Object.fromEntries(REST_OF_WORLD.map((c) => [c, "REST_OF_WORLD"])),
};

export function getShippingZone(countryCode: string): ShippingZone | null {
  return ZONE_BY_COUNTRY[countryCode?.toUpperCase()] ?? null;
}

const displayNames = new Intl.DisplayNames(["en"], { type: "region" });

export function countryName(code: string): string {
  try {
    return displayNames.of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}

/** Sorted for a dropdown, with South Africa pinned first. */
export const COUNTRY_OPTIONS = Object.keys(ZONE_BY_COUNTRY)
  .map((code) => ({ value: code, label: countryName(code) }))
  .sort((a, b) =>
    a.value === HOME_COUNTRY ? -1 : b.value === HOME_COUNTRY ? 1 : a.label.localeCompare(b.label)
  );

export const ZONE_LABELS: Record<ShippingZone, string> = {
  DOMESTIC: "South Africa",
  SOUTHERN_AFRICA: "Southern Africa (Zambia, Botswana, Namibia, Zimbabwe & more)",
  REST_OF_AFRICA: "Rest of Africa",
  EUROPE: "UK & Europe",
  NORTH_AMERICA: "USA, Canada & Mexico",
  REST_OF_WORLD: "Rest of the world",
};
