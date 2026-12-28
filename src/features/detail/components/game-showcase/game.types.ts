import type {
  ClientDrawResult,
  DrawSessionDetails,
  VietlottType,
} from '@/core/contracts';

export interface GameComponentProps {
  skinType: string;
  sessionDetails: DrawSessionDetails;
  clientResult: ClientDrawResult;
  onVietlottTypeChange?: (type: VietlottType) => void;
}
