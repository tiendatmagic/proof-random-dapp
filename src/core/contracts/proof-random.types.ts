import type { ProofRandomChainId } from './proof-random.config';

export type DrawType = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type VietlottType = 'Mega645' | 'Power655' | 'Keno';

export interface DrawSession {
  requestId: string;
  creator: string;
  drawType: number;
  param1: number;
  param2: number;
  randomWord: string;
  timestamp: number;
  eventName: string;
  skin: string;
  result: string;
  fulfilled: boolean;
}

export interface DrawSessionDetails extends DrawSession {
  participants: string[];
  txHash: string;
  blockNumber: number;
  chainId?: number;
}

export interface DashboardStats {
  totalSessions: number;
  totalDraws: number;
  linkBalance: string;
  subscriptionId: string;
  recentDraws: DrawSessionDetails[];
}

export interface TeamAssignment {
  name: string;
  members: string[];
}

export interface ClientDrawResult {
  result: string;
  winners?: string[];
  teams?: TeamAssignment[];
}

export interface HashStep {
  stepIndex: number;
  label: string;
  inputSeed: string;
  inputSeedFull: string;
  hashOutput: string;
  hashOutputFull: string;
  poolSizeBefore: number;
  indexChosen: number;
  valueChosen: number | string;
}

export interface DirectModResult {
  label: string;
  formula: string;
  modulo: string;
  result: string;
}

export interface VerificationStepsResult {
  isHashChain: boolean;
  hashSteps: HashStep[];
  directModResult: DirectModResult | null;
}

export interface PaginatedDrawsResult {
  draws: DrawSessionDetails[];
  total: number;
}

export interface RequestDrawParams {
  drawType: number;
  param1: number;
  param2: number;
  eventName: string;
  participants: string[];
  chainId?: ProofRandomChainId;
}

export interface RequestDrawResult {
  txHash: string;
  requestId: string;
}
