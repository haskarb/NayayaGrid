export interface StateMetadata {
  code: string;
  name: string;
  geoName: string;
  type: "STATE" | "UT";
  region: "North" | "South" | "East" | "West" | "Central" | "Northeast";
  highCourtCode: string;
  population2024: number;
  sanctionedJudges: number;
  workingJudges: number;
}

export interface HighCourtMetadata {
  code: string;
  name: string;
  principalSeat: string;
  jurisdiction: string;
  sanctionedJudges: number;
  workingJudges: number;
}

export const HIGH_COURTS_META: HighCourtMetadata[] = [
  {
    code: "ALLAHABAD",
    name: "High Court of Judicature at Allahabad",
    principalSeat: "Prayagraj",
    jurisdiction: "Uttar Pradesh",
    sanctionedJudges: 160,
    workingJudges: 86,
  },
  {
    code: "ANDHRA_PRADESH",
    name: "High Court of Andhra Pradesh",
    principalSeat: "Amaravati",
    jurisdiction: "Andhra Pradesh",
    sanctionedJudges: 37,
    workingJudges: 29,
  },
  {
    code: "BOMBAY",
    name: "High Court of Bombay",
    principalSeat: "Mumbai",
    jurisdiction: "Maharashtra, Goa, Dadra & Nagar Haveli and Daman & Diu",
    sanctionedJudges: 94,
    workingJudges: 67,
  },
  {
    code: "CALCUTTA",
    name: "High Court at Calcutta",
    principalSeat: "Kolkata",
    jurisdiction: "West Bengal, Andaman & Nicobar Islands",
    sanctionedJudges: 72,
    workingJudges: 44,
  },
  {
    code: "CHHATTISGARH",
    name: "High Court of Chhattisgarh",
    principalSeat: "Bilaspur",
    jurisdiction: "Chhattisgarh",
    sanctionedJudges: 22,
    workingJudges: 15,
  },
  {
    code: "DELHI",
    name: "High Court of Delhi",
    principalSeat: "New Delhi",
    jurisdiction: "NCT of Delhi",
    sanctionedJudges: 60,
    workingJudges: 40,
  },
  {
    code: "GAUHATI",
    name: "Gauhati High Court",
    principalSeat: "Guwahati",
    jurisdiction: "Assam, Arunachal Pradesh, Mizoram, Nagaland",
    sanctionedJudges: 30,
    workingJudges: 24,
  },
  {
    code: "GUJARAT",
    name: "High Court of Gujarat",
    principalSeat: "Ahmedabad",
    jurisdiction: "Gujarat",
    sanctionedJudges: 52,
    workingJudges: 32,
  },
  {
    code: "HIMACHAL_PRADESH",
    name: "High Court of Himachal Pradesh",
    principalSeat: "Shimla",
    jurisdiction: "Himachal Pradesh",
    sanctionedJudges: 17,
    workingJudges: 12,
  },
  {
    code: "JAMMU_KASHMIR_LADAKH",
    name: "High Court of Jammu & Kashmir and Ladakh",
    principalSeat: "Srinagar / Jammu",
    jurisdiction: "Jammu & Kashmir, Ladakh",
    sanctionedJudges: 25,
    workingJudges: 15,
  },
  {
    code: "JHARKHAND",
    name: "High Court of Jharkhand",
    principalSeat: "Ranchi",
    jurisdiction: "Jharkhand",
    sanctionedJudges: 25,
    workingJudges: 19,
  },
  {
    code: "KARNATAKA",
    name: "High Court of Karnataka",
    principalSeat: "Bengaluru",
    jurisdiction: "Karnataka",
    sanctionedJudges: 62,
    workingJudges: 49,
  },
  {
    code: "KERALA",
    name: "High Court of Kerala",
    principalSeat: "Kochi",
    jurisdiction: "Kerala, Lakshadweep",
    sanctionedJudges: 47,
    workingJudges: 38,
  },
  {
    code: "MADHYA_PRADESH",
    name: "High Court of Madhya Pradesh",
    principalSeat: "Jabalpur",
    jurisdiction: "Madhya Pradesh",
    sanctionedJudges: 53,
    workingJudges: 34,
  },
  {
    code: "MADRAS",
    name: "High Court of Judicature at Madras",
    principalSeat: "Chennai",
    jurisdiction: "Tamil Nadu, Puducherry",
    sanctionedJudges: 75,
    workingJudges: 62,
  },
  {
    code: "MANIPUR",
    name: "High Court of Manipur",
    principalSeat: "Imphal",
    jurisdiction: "Manipur",
    sanctionedJudges: 5,
    workingJudges: 4,
  },
  {
    code: "MEGHALAYA",
    name: "High Court of Meghalaya",
    principalSeat: "Shillong",
    jurisdiction: "Meghalaya",
    sanctionedJudges: 4,
    workingJudges: 4,
  },
  {
    code: "ORISSA",
    name: "High Court of Orissa",
    principalSeat: "Cuttack",
    jurisdiction: "Odisha",
    sanctionedJudges: 33,
    workingJudges: 21,
  },
  {
    code: "PATNA",
    name: "High Court of Judicature at Patna",
    principalSeat: "Patna",
    jurisdiction: "Bihar",
    sanctionedJudges: 53,
    workingJudges: 34,
  },
  {
    code: "PUNJAB_HARYANA",
    name: "High Court of Punjab and Haryana",
    principalSeat: "Chandigarh",
    jurisdiction: "Punjab, Haryana, Chandigarh",
    sanctionedJudges: 85,
    workingJudges: 56,
  },
  {
    code: "RAJASTHAN",
    name: "High Court of Rajasthan",
    principalSeat: "Jodhpur",
    jurisdiction: "Rajasthan",
    sanctionedJudges: 50,
    workingJudges: 34,
  },
  {
    code: "SIKKIM",
    name: "High Court of Sikkim",
    principalSeat: "Gangtok",
    jurisdiction: "Sikkim",
    sanctionedJudges: 3,
    workingJudges: 3,
  },
  {
    code: "TELANGANA",
    name: "High Court for the State of Telangana",
    principalSeat: "Hyderabad",
    jurisdiction: "Telangana",
    sanctionedJudges: 42,
    workingJudges: 28,
  },
  {
    code: "TRIPURA",
    name: "High Court of Tripura",
    principalSeat: "Agartala",
    jurisdiction: "Tripura",
    sanctionedJudges: 5,
    workingJudges: 4,
  },
  {
    code: "UTTARAKHAND",
    name: "High Court of Uttarakhand",
    principalSeat: "Nainital",
    jurisdiction: "Uttarakhand",
    sanctionedJudges: 11,
    workingJudges: 8,
  },
];

export const STATES_META: StateMetadata[] = [
  { code: "AN", name: "Andaman & Nicobar Islands", geoName: "Andaman & Nicobar Island", type: "UT", region: "South", highCourtCode: "CALCUTTA", population2024: 405000, sanctionedJudges: 16, workingJudges: 13 },
  { code: "AP", name: "Andhra Pradesh", geoName: "Andhra Pradesh", type: "STATE", region: "South", highCourtCode: "ANDHRA_PRADESH", population2024: 53300000, sanctionedJudges: 618, workingJudges: 512 },
  { code: "AR", name: "Arunachal Pradesh", geoName: "Arunachal Pradesh", type: "STATE", region: "Northeast", highCourtCode: "GAUHATI", population2024: 1580000, sanctionedJudges: 44, workingJudges: 34 },
  { code: "AS", name: "Assam", geoName: "Assam", type: "STATE", region: "Northeast", highCourtCode: "GAUHATI", population2024: 36000000, sanctionedJudges: 486, workingJudges: 412 },
  { code: "BR", name: "Bihar", geoName: "Bihar", type: "STATE", region: "East", highCourtCode: "PATNA", population2024: 129200000, sanctionedJudges: 2016, workingJudges: 1480 },
  { code: "CH", name: "Chandigarh", geoName: "Chandigarh", type: "UT", region: "North", highCourtCode: "PUNJAB_HARYANA", population2024: 1250000, sanctionedJudges: 30, workingJudges: 27 },
  { code: "CG", name: "Chhattisgarh", geoName: "Chhattisgarh", type: "STATE", region: "Central", highCourtCode: "CHHATTISGARH", population2024: 30600000, sanctionedJudges: 542, workingJudges: 438 },
  { code: "DN", name: "Dadra & Nagar Haveli and Daman & Diu", geoName: "Dadra and Nagar Haveli and Daman and Diu", type: "UT", region: "West", highCourtCode: "BOMBAY", population2024: 1340000, sanctionedJudges: 10, workingJudges: 8 },
  { code: "DL", name: "Delhi", geoName: "NCT of Delhi", type: "UT", region: "North", highCourtCode: "DELHI", population2024: 21700000, sanctionedJudges: 890, workingJudges: 765 },
  { code: "GA", name: "Goa", geoName: "Goa", type: "STATE", region: "West", highCourtCode: "BOMBAY", population2024: 1580000, sanctionedJudges: 52, workingJudges: 42 },
  { code: "GJ", name: "Gujarat", geoName: "Gujarat", type: "STATE", region: "West", highCourtCode: "GUJARAT", population2024: 72400000, sanctionedJudges: 1624, workingJudges: 1240 },
  { code: "HR", name: "Haryana", geoName: "Haryana", type: "STATE", region: "North", highCourtCode: "PUNJAB_HARYANA", population2024: 30600000, sanctionedJudges: 794, workingJudges: 584 },
  { code: "HP", name: "Himachal Pradesh", geoName: "Himachal Pradesh", type: "STATE", region: "North", highCourtCode: "HIMACHAL_PRADESH", population2024: 7500000, sanctionedJudges: 184, workingJudges: 158 },
  { code: "JK", name: "Jammu & Kashmir", geoName: "Jammu & Kashmir", type: "UT", region: "North", highCourtCode: "JAMMU_KASHMIR_LADAKH", population2024: 13700000, sanctionedJudges: 320, workingJudges: 248 },
  { code: "JH", name: "Jharkhand", geoName: "Jharkhand", type: "STATE", region: "East", highCourtCode: "JHARKHAND", population2024: 40100000, sanctionedJudges: 696, workingJudges: 534 },
  { code: "KA", name: "Karnataka", geoName: "Karnataka", type: "STATE", region: "South", highCourtCode: "KARNATAKA", population2024: 68100000, sanctionedJudges: 1396, workingJudges: 1125 },
  { code: "KL", name: "Kerala", geoName: "Kerala", type: "STATE", region: "South", highCourtCode: "KERALA", population2024: 35900000, sanctionedJudges: 618, workingJudges: 524 },
  { code: "LA", name: "Ladakh", geoName: "Ladakh", type: "UT", region: "North", highCourtCode: "JAMMU_KASHMIR_LADAKH", population2024: 305000, sanctionedJudges: 17, workingJudges: 11 },
  { code: "LD", name: "Lakshadweep", geoName: "Lakshadweep", type: "UT", region: "South", highCourtCode: "KERALA", population2024: 69000, sanctionedJudges: 4, workingJudges: 3 },
  { code: "MP", name: "Madhya Pradesh", geoName: "Madhya Pradesh", type: "STATE", region: "Central", highCourtCode: "MADHYA_PRADESH", population2024: 87700000, sanctionedJudges: 2028, workingJudges: 1645 },
  { code: "MH", name: "Maharashtra", geoName: "Maharashtra", type: "STATE", region: "West", highCourtCode: "BOMBAY", population2024: 127700000, sanctionedJudges: 2210, workingJudges: 1920 },
  { code: "MN", name: "Manipur", geoName: "Manipur", type: "STATE", region: "Northeast", highCourtCode: "MANIPUR", population2024: 3250000, sanctionedJudges: 60, workingJudges: 44 },
  { code: "ML", name: "Meghalaya", geoName: "Meghalaya", type: "STATE", region: "Northeast", highCourtCode: "MEGHALAYA", population2024: 3380000, sanctionedJudges: 99, workingJudges: 58 },
  { code: "MZ", name: "Mizoram", geoName: "Mizoram", type: "STATE", region: "Northeast", highCourtCode: "GAUHATI", population2024: 1250000, sanctionedJudges: 74, workingJudges: 46 },
  { code: "NL", name: "Nagaland", geoName: "Nagaland", type: "STATE", region: "Northeast", highCourtCode: "GAUHATI", population2024: 2250000, sanctionedJudges: 36, workingJudges: 27 },
  { code: "OD", name: "Odisha", geoName: "Odisha", type: "STATE", region: "East", highCourtCode: "ORISSA", population2024: 46500000, sanctionedJudges: 1018, workingJudges: 816 },
  { code: "PY", name: "Puducherry", geoName: "Puducherry", type: "UT", region: "South", highCourtCode: "MADRAS", population2024: 1680000, sanctionedJudges: 28, workingJudges: 22 },
  { code: "PB", name: "Punjab", geoName: "Punjab", type: "STATE", region: "North", highCourtCode: "PUNJAB_HARYANA", population2024: 30900000, sanctionedJudges: 810, workingJudges: 638 },
  { code: "RJ", name: "Rajasthan", geoName: "Rajasthan", type: "STATE", region: "North", highCourtCode: "RAJASTHAN", population2024: 81900000, sanctionedJudges: 1612, workingJudges: 1295 },
  { code: "SK", name: "Sikkim", geoName: "Sikkim", type: "STATE", region: "Northeast", highCourtCode: "SIKKIM", population2024: 695000, sanctionedJudges: 35, workingJudges: 25 },
  { code: "TN", name: "Tamil Nadu", geoName: "Tamil Nadu", type: "STATE", region: "South", highCourtCode: "MADRAS", population2024: 77100000, sanctionedJudges: 1368, workingJudges: 1165 },
  { code: "TS", name: "Telangana", geoName: "Telangana", type: "STATE", region: "South", highCourtCode: "TELANGANA", population2024: 38300000, sanctionedJudges: 590, workingJudges: 472 },
  { code: "TR", name: "Tripura", geoName: "Tripura", type: "STATE", region: "Northeast", highCourtCode: "TRIPURA", population2024: 4180000, sanctionedJudges: 128, workingJudges: 98 },
  { code: "UP", name: "Uttar Pradesh", geoName: "Uttar Pradesh", type: "STATE", region: "Central", highCourtCode: "ALLAHABAD", population2024: 238500000, sanctionedJudges: 3692, workingJudges: 2680 },
  { code: "UK", name: "Uttarakhand", geoName: "Uttarakhand", type: "STATE", region: "North", highCourtCode: "UTTARAKHAND", population2024: 11700000, sanctionedJudges: 299, workingJudges: 244 },
  { code: "WB", name: "West Bengal", geoName: "West Bengal", type: "STATE", region: "East", highCourtCode: "CALCUTTA", population2024: 99600000, sanctionedJudges: 1032, workingJudges: 895 },
];

export const SMALL_UT_STRIP_CODES = [
  "DL",
  "CH",
  "GA",
  "PY",
  "SK",
  "LA",
  "DN",
  "AN",
  "LD",
] as const;

const STATE_CODE_SET = new Set(STATES_META.map((s) => s.code));

const ALIAS_TO_CODE: Record<string, string> = {
  // Official & historical spellings
  "andaman and nicobar islands": "AN",
  "andman and nicobar islands": "AN",
  "andaman & nicobar islands": "AN",
  "andaman & nicobar island": "AN",
  "andaman and nicobar": "AN",
  "andaman & nicobar": "AN",
  "a & n islands": "AN",
  "andhra pradesh": "AP",
  "arunachal pradesh": "AR",
  "assam": "AS",
  "bihar": "BR",
  "chandigarh": "CH",
  "chhattisgarh": "CG",
  "chattisgarh": "CG",
  "dadra and nagar haveli and daman and diu": "DN",
  "dadra & nagar haveli and daman & diu": "DN",
  "dadra and nagar haveli & daman and diu": "DN",
  "dadra & nagar haveli": "DN",
  "dadra and nagar haveli": "DN",
  "dadara & nagar havelli": "DN",
  "daman and diu": "DN",
  "daman & diu": "DN",
  "dnhdd": "DN",
  "delhi": "DL",
  "nct of delhi": "DL",
  "new delhi": "DL",
  "goa": "GA",
  "gujarat": "GJ",
  "haryana": "HR",
  "himachal pradesh": "HP",
  "jammu and kashmir": "JK",
  "jammu & kashmir": "JK",
  "jharkhand": "JH",
  "karnataka": "KA",
  "kerala": "KL",
  "ladakh": "LA",
  "lakshadweep": "LD",
  "madhya pradesh": "MP",
  "maharashtra": "MH",
  "manipur": "MN",
  "meghalaya": "ML",
  "mizoram": "MZ",
  "nagaland": "NL",
  "odisha": "OD",
  "orissa": "OD",
  "puducherry": "PY",
  "pondicherry": "PY",
  "punjab": "PB",
  "rajasthan": "RJ",
  "sikkim": "SK",
  "tamil nadu": "TN",
  "tamilnadu": "TN",
  "telangana": "TS",
  "telengana": "TS",
  "tripura": "TR",
  "uttar pradesh": "UP",
  "uttarakhand": "UK",
  "uttaranchal": "UK",
  "uttranchal": "UK",
  "west bengal": "WB",
};

export function normalizeStateCode(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const upper = trimmed.toUpperCase();
  if (STATE_CODE_SET.has(upper)) {
    return upper;
  }

  const normalized = trimmed
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[.,()]/g, "")
    .trim();

  if (ALIAS_TO_CODE[normalized]) {
    return ALIAS_TO_CODE[normalized];
  }

  // Fallback: replace " & " with " and "
  const withAnd = normalized.replace(/\s*&\s*/g, " and ");
  if (ALIAS_TO_CODE[withAnd]) {
    return ALIAS_TO_CODE[withAnd];
  }

  return null;
}

export const STATE_META_BY_CODE = new Map(STATES_META.map((s) => [s.code, s]));
export const HC_META_BY_CODE = new Map(HIGH_COURTS_META.map((h) => [h.code, h]));
