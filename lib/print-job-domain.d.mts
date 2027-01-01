export type PrintProcess =
  | "dtf" | "transfer" | "sublimation" | "screen" | "offset"
  | "digital" | "textile" | "large_format" | "other";
export type PrintDimensionUnit = "mm" | "cm" | "m";
export type PrintColorProcess = "full_color" | "spot_color" | "mono" | "unknown";
export type PrintArtworkStatus = "missing" | "pending" | "available" | "not_required";

export interface PrintJobBriefInput {
  process?: PrintProcess | string | null;
  quantity?: number | null;
  substrate?: string | null;
  width?: number | null;
  height?: number | null;
  dimensionUnit?: PrintDimensionUnit | string | null;
  colorProcess?: PrintColorProcess | string | null;
  artworkStatus?: PrintArtworkStatus | string | null;
  finishing?: string[] | null;
  notes?: string | null;
}

export interface PrintJobBriefEvaluation {
  state: "invalid" | "incomplete" | "artwork_pending" | "ready_for_preflight";
  readyForPreflight: boolean;
  productionApproved: false;
  missingFields: string[];
  issues: Array<{ field: string; code: string }>;
  brief: Readonly<{
    process: PrintProcess | null;
    quantity: number | null;
    substrate: string;
    width: number | null;
    height: number | null;
    dimensionUnit: PrintDimensionUnit | null;
    colorProcess: PrintColorProcess | null;
    artworkStatus: PrintArtworkStatus | null;
    finishing: string[];
    notes: string;
  }>;
}

export function evaluatePrintJobBrief(input: PrintJobBriefInput): PrintJobBriefEvaluation;
