import {
  Connection,
  PublicKey,
  Transaction,
  SystemProgram,
  SYSVAR_RENT_PUBKEY,
  SYSVAR_CLOCK_PUBKEY,
} from '@solana/web3.js';
import {
  Program,
  AnchorProvider,
  web3,
  BN,
  Idl,
} from '@coral-xyz/anchor';
import {
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
  getAssociatedTokenAddress,
} from '@solana/spl-token';
import {
  PROGRAM_ID,
  SEEDS,
  ModelType,
  DataType,
  InferenceStatus,
  InitializeModelParams,
  SubmitDataParams,
  RateDataParams,
  MakeInferenceParams,
  SubmitInferenceResultParams,
  StakeTokensParams,
  BecomeValidatorParams,
  ModelRegistry,
  DataSubmission,
  ValidatorAccount,
  InferenceRequest,
  StakeAccount,
} from './types';

export class SolanaAIClient {
  private connection: Connection;
  private provider: AnchorProvider;
  private program: Program;

  constructor(connection: Connection, provider: AnchorProvider, idl: Idl) {
    this.connection = connection;
    this.provider = provider;
    this.program = new Program(idl, PROGRAM_ID, provider);
  }

  // Helper method to find PDA
  private findPDA(seeds: (string | PublicKey | Buffer)[]): [PublicKey, number] {
    const seedBuffers = seeds.map(seed => {
      if (typeof seed === 'string') {
        return Buffer.from(seed);
      } else if (seed instanceof PublicKey) {
        return seed.toBuffer();
      } else {
        return seed;
      }
    });
    
    return PublicKey.findProgramAddressSync(seedBuffers, PROGRAM_ID);
  }

  // Model Management Methods
  async initializeModel(
    authority: PublicKey,
    params: InitializeModelParams
  ): Promise<string> {
    const [modelRegistry] = this.findPDA([SEEDS.MODEL, authority]);

    const tx = await this.program.methods
      .initializeModel(
        params.modelHash,
        { [params.modelType.toLowerCase()]: {} },
        params.apiEndpoint,
        new BN(params.termRewardRate)
      )
      .accounts({
        modelRegistry,
        authority,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    return tx;
  }

  async getModelRegistry(authority: PublicKey): Promise<ModelRegistry | null> {
    try {
      const [modelRegistry] = this.findPDA([SEEDS.MODEL, authority]);
      const account = await this.program.account.modelRegistry.fetch(modelRegistry);
      return account as ModelRegistry;
    } catch {
      return null;
    }
  }

  // Data Submission Methods
  async submitData(
    submitter: PublicKey,
    params: SubmitDataParams
  ): Promise<string> {
    const [dataSubmission] = this.findPDA([SEEDS.DATA, submitter]);

    const tx = await this.program.methods
      .submitData(
        params.dataHash,
        { [params.dataType.toLowerCase()]: {} },
        new BN(params.dataSize),
        params.metadata
      )
      .accounts({
        dataSubmission,
        submitter,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    return tx;
  }

  async rateData(
    validator: PublicKey,
    dataSubmissionKey: PublicKey,
    params: RateDataParams
  ): Promise<string> {
    const [validatorAccount] = this.findPDA([SEEDS.VALIDATOR, validator]);

    const tx = await this.program.methods
      .rateData(params.qualityScore, new BN(params.termReward))
      .accounts({
        dataSubmission: dataSubmissionKey,
        validatorAccount,
        validator,
      })
      .rpc();

    return tx;
  }

  async getDataSubmission(submitter: PublicKey): Promise<DataSubmission | null> {
    try {
      const [dataSubmission] = this.findPDA([SEEDS.DATA, submitter]);
      const account = await this.program.account.dataSubmission.fetch(dataSubmission);
      return account as DataSubmission;
    } catch {
      return null;
    }
  }

  // Inference Methods
  async makeInference(
    requester: PublicKey,
    modelId: PublicKey,
    params: MakeInferenceParams
  ): Promise<string> {
    const [inferenceRequest] = this.findPDA([SEEDS.INFERENCE, requester]);

    const tx = await this.program.methods
      .makeInference(params.inputData, params.confidenceThreshold)
      .accounts({
        inferenceRequest,
        modelRegistry: modelId,
        requester,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    return tx;
  }

  async submitInferenceResult(
    authority: PublicKey,
    inferenceRequestKey: PublicKey,
    modelRegistryKey: PublicKey,
    params: SubmitInferenceResultParams
  ): Promise<string> {
    const [validatorAccount] = this.findPDA([SEEDS.VALIDATOR, authority]);

    const tx = await this.program.methods
      .submitInferenceResult(
        params.prediction,
        params.confidence,
        new BN(params.processingTimeMs)
      )
      .accounts({
        inferenceRequest: inferenceRequestKey,
        modelRegistry: modelRegistryKey,
        validatorAccount,
        authority,
      })
      .rpc();

    return tx;
  }

  async getInferenceRequest(requester: PublicKey): Promise<InferenceRequest | null> {
    try {
      const [inferenceRequest] = this.findPDA([SEEDS.INFERENCE, requester]);
      const account = await this.program.account.inferenceRequest.fetch(inferenceRequest);
      return account as InferenceRequest;
    } catch {
      return null;
    }
  }

  // Staking Methods
  async stakeTermTokens(
    user: PublicKey,
    termMint: PublicKey,
    params: StakeTokensParams
  ): Promise<string> {
    const [stakeAccount] = this.findPDA([SEEDS.STAKE, user]);
    const userTokenAccount = await getAssociatedTokenAddress(termMint, user);
    const stakeTokenAccount = await getAssociatedTokenAddress(termMint, stakeAccount, true);

    const tx = await this.program.methods
      .stakeTermTokens(new BN(params.amount), new BN(params.lockDuration))
      .accounts({
        stakeAccount,
        userTokenAccount,
        stakeTokenAccount,
        user,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    return tx;
  }

  async claimStakeRewards(
    user: PublicKey,
    termMint: PublicKey
  ): Promise<string> {
    const [stakeAccount] = this.findPDA([SEEDS.STAKE, user]);
    const userTokenAccount = await getAssociatedTokenAddress(termMint, user);
    const stakeTokenAccount = await getAssociatedTokenAddress(termMint, stakeAccount, true);

    const tx = await this.program.methods
      .claimStakeRewards()
      .accounts({
        stakeAccount,
        userTokenAccount,
        stakeTokenAccount,
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .rpc();

    return tx;
  }

  async getStakeAccount(user: PublicKey): Promise<StakeAccount | null> {
    try {
      const [stakeAccount] = this.findPDA([SEEDS.STAKE, user]);
      const account = await this.program.account.stakeAccount.fetch(stakeAccount);
      return account as StakeAccount;
    } catch {
      return null;
    }
  }

  // Validator Methods
  async becomeValidator(
    validator: PublicKey,
    termMint: PublicKey,
    params: BecomeValidatorParams
  ): Promise<string> {
    const [validatorAccount] = this.findPDA([SEEDS.VALIDATOR, validator]);
    const userTokenAccount = await getAssociatedTokenAddress(termMint, validator);
    const validatorTokenAccount = await getAssociatedTokenAddress(termMint, validatorAccount, true);

    const tx = await this.program.methods
      .becomeValidator(new BN(params.stakeAmount))
      .accounts({
        validatorAccount,
        userTokenAccount,
        validatorTokenAccount,
        validator,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    return tx;
  }

  async getValidatorAccount(validator: PublicKey): Promise<ValidatorAccount | null> {
    try {
      const [validatorAccount] = this.findPDA([SEEDS.VALIDATOR, validator]);
      const account = await this.program.account.validatorAccount.fetch(validatorAccount);
      return account as ValidatorAccount;
    } catch {
      return null;
    }
  }

  // Utility Methods
  async getAllModels(): Promise<ModelRegistry[]> {
    const models = await this.program.account.modelRegistry.all();
    return models.map(model => model.account as ModelRegistry);
  }

  async getAllDataSubmissions(): Promise<DataSubmission[]> {
    const submissions = await this.program.account.dataSubmission.all();
    return submissions.map(submission => submission.account as DataSubmission);
  }

  async getAllValidators(): Promise<ValidatorAccount[]> {
    const validators = await this.program.account.validatorAccount.all();
    return validators.map(validator => validator.account as ValidatorAccount);
  }

  async getAllInferenceRequests(): Promise<InferenceRequest[]> {
    const requests = await this.program.account.inferenceRequest.all();
    return requests.map(request => request.account as InferenceRequest);
  }

  async getAllStakeAccounts(): Promise<StakeAccount[]> {
    const stakes = await this.program.account.stakeAccount.all();
    return stakes.map(stake => stake.account as StakeAccount);
  }

  // Event listening
  addEventListener(eventName: string, callback: (event: any) => void): number {
    return this.program.addEventListener(eventName, callback);
  }

  removeEventListener(listenerId: number): Promise<void> {
    return this.program.removeEventListener(listenerId);
  }

  // Transaction helpers
  async simulateTransaction(transaction: Transaction): Promise<any> {
    return await this.connection.simulateTransaction(transaction);
  }

  async confirmTransaction(signature: string): Promise<any> {
    return await this.connection.confirmTransaction(signature);
  }

  // Account helpers
  getProgramAddress(): PublicKey {
    return PROGRAM_ID;
  }

  getModelRegistryAddress(authority: PublicKey): PublicKey {
    const [address] = this.findPDA([SEEDS.MODEL, authority]);
    return address;
  }

  getDataSubmissionAddress(submitter: PublicKey): PublicKey {
    const [address] = this.findPDA([SEEDS.DATA, submitter]);
    return address;
  }

  getInferenceRequestAddress(requester: PublicKey): PublicKey {
    const [address] = this.findPDA([SEEDS.INFERENCE, requester]);
    return address;
  }

  getStakeAccountAddress(staker: PublicKey): PublicKey {
    const [address] = this.findPDA([SEEDS.STAKE, staker]);
    return address;
  }

  getValidatorAccountAddress(validator: PublicKey): PublicKey {
    const [address] = this.findPDA([SEEDS.VALIDATOR, validator]);
    return address;
  }
}
