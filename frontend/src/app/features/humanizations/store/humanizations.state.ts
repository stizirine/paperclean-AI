import { HumanizationLevel } from '@core/models/enums';

export interface HumanizationItem {
  id: string;
  originalText: string;
  humanizedText: string;
  level: HumanizationLevel;
  wordCountOriginal: number;
  wordCountHumanized: number;
  createdAt: string;
  isFavorite: boolean;
}

export interface HumanizationsState {
  loading: boolean;
  error: string | null;
}

export const initialHumanizationsState: HumanizationsState = {
  loading: false,
  error: null,
};
