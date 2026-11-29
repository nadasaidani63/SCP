import type { CoastalTransect } from "@/lib/api/types";

export interface CoastalMapProps {
  segments: CoastalTransect[];
  selectedId?: string | null;
  focusRequest?: { id: string; nonce: number } | null;
  onSelect?: (id: string) => void;
  onOpenDetails?: (id: string) => void;
  compact?: boolean;
  className?: string;
}
