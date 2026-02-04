import { PublicKey } from '@solana/web3.js';
import { BN } from '@coral-xyz/anchor';

// Enum types matching the Rust program
export enum ModelType {
  SentimentAnalysis = 'SentimentAnalysis',
  TextGeneration = 'TextGeneration',
  ImageClassification = 'ImageClassification',
  PricePrediction = 'PricePrediction',
  DocumentUnderstanding = 'DocumentUnderstanding',
}

export enum DataType {
  Text = 'Text',
  Image = 'Image',
  Audio = 'Audio',
  Video = 'Video',
  TradingData = 'TradingData',
  SolanaTransactions = 'SolanaTransactions',
  NFTMetadata = 'NFTMetadata',
  DeFiData = 'DeFiData',
}

export enum InferenceStatus {
  Pending = 'Pending',
  Processing = 'Processing',
  Completed = 'Completed',
  Failed = 'Failed',
}

// Account types
export interface ModelRegistry {
  authority: PublicKey;
  modelCid: string;
  modelType: ModelType;
  apiEndpoint: string;
  termRewardRate: BN;
  accuracy: number;
  trainingComplete: boolean;
  validationCount: BN;
  createdAt: BN;
}

export interface DataSubmission {
  submitter: PublicKey;
  dataHash: string;
  dataType: DataType;
  dataSize: BN;
  metadata: string;
  qualityScore: number;
  termReward: BN;
  validated: boolean;
  submittedAt: BN;
  validatedAt?: BN;
}

export interface ValidatorAccount {
  validator: PublicKey;
  tokensStaked: BN;
  validationsPerformed: BN;
  reputationScore: BN;
  joinedAt: BN;
}

export interface InferenceRequest {
  requester: PublicKey;
  modelId: PublicKey;
  inputData: string;
  confidenceThreshold: number;
  prediction?: string;
  confidence?: number;
  processingTimeMs?: BN;
  qualityScore?: number;
  status: InferenceStatus;
  requestedAt: BN;
  completedAt?: BN;
}

export interface StakeAccount {
  staker: PublicKey;
  amount: BN;
  lockDuration: BN;
  stakedAt: BN;
  unlockAt: BN;
  rewardsClaimed: BN;
}

// Event types
export interface ModelInitializedEvent {
  modelId: PublicKey;
  authority: PublicKey;
  modelType: ModelType;
  rewardRate: BN;
}

export interface DataSubmittedEvent {
  submissionId: PublicKey;
  submitter: PublicKey;
  dataType: DataType;
  dataSize: BN;
}

export interface DataRatedEvent {
  submissionId: PublicKey;
  validator: PublicKey;
  qualityScore: number;
  termReward: BN;
}

export interface InferenceRequestedEvent {
  requestId: PublicKey;
  requester: PublicKey;
  modelId: PublicKey;
}

export interface InferenceCompletedEvent {
  requestId: PublicKey;
  prediction: string;
  confidence: number;
  qualityScore: number;
}

export interface TokensStakedEvent {
  staker: PublicKey;
  amount: BN;
  lockDuration: BN;
  unlockAt: BN;
}

export interface RewardsClaimedEvent {
  staker: PublicKey;
  amount: BN;
}

export interface ValidatorRegisteredEvent {
  validator: PublicKey;
  stakeAmount: BN;
}

// API request/response types
export interface InitializeModelParams {
  modelHash: string;
  modelType: ModelType;
  apiEndpoint: string;
  termRewardRate: number;
}

export interface SubmitDataParams {
  dataHash: string;
  dataType: DataType;
  dataSize: number;
  metadata: string;
}

export interface RateDataParams {
  qualityScore: number;
  termReward: number;
}

export interface MakeInferenceParams {
  inputData: string;
  confidenceThreshold: number;
}

export interface SubmitInferenceResultParams {
  prediction: string;
  confidence: number;
  processingTimeMs: number;
}

export interface StakeTokensParams {
  amount: number;
  lockDuration: number;
}

export interface BecomeValidatorParams {
  stakeAmount: number;
}

// Program constants
export const PROGRAM_ID = new PublicKey('6e2wd1GcxNrwPzq8vEXFDTcdTwWjuo25L299txCj4Jsx');
export const MIN_VALIDATOR_STAKE = 1000000; // 1 TERM token (6 decimals)

// Seed constants for PDA generation
export const SEEDS = {
  MODEL: 'model',
  DATA: 'data',
  INFERENCE: 'inference',
  STAKE: 'stake',
  VALIDATOR: 'validator',
} as const;
