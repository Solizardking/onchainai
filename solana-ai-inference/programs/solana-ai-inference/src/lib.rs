use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};

declare_id!("6e2wd1GcxNrwPzq8vEXFDTcdTwWjuo25L299txCj4Jsx");

#[program]
pub mod solana_ai_inference {
    use super::*;

    pub fn initialize_model(
        ctx: Context<InitializeModel>,
        model_hash: String,
        model_type: ModelType,
        api_endpoint: String,
        term_reward_rate: u64,
    ) -> Result<()> {
        let model_registry = &mut ctx.accounts.model_registry;
        model_registry.authority = ctx.accounts.authority.key();
        model_registry.model_cid = model_hash;
        model_registry.model_type = model_type.clone();
        model_registry.api_endpoint = api_endpoint;
        model_registry.term_reward_rate = term_reward_rate;
        model_registry.accuracy = 0.0;
        model_registry.training_complete = false;
        model_registry.validation_count = 0;
        model_registry.created_at = Clock::get()?.unix_timestamp;
        
        emit!(ModelInitialized {
            model_id: model_registry.key(),
            authority: ctx.accounts.authority.key(),
            model_type,
            reward_rate: term_reward_rate,
        });

        Ok(())
    }

    pub fn submit_data(
        ctx: Context<SubmitData>,
        data_hash: String,
        data_type: DataType,
        data_size: u64,
        metadata: String,
    ) -> Result<()> {
        let data_submission = &mut ctx.accounts.data_submission;
        data_submission.submitter = ctx.accounts.submitter.key();
        data_submission.data_hash = data_hash;
        data_submission.data_type = data_type.clone();
        data_submission.data_size = data_size;
        data_submission.metadata = metadata;
        data_submission.quality_score = 0;
        data_submission.term_reward = 0;
        data_submission.validated = false;
        data_submission.submitted_at = Clock::get()?.unix_timestamp;

        emit!(DataSubmitted {
            submission_id: data_submission.key(),
            submitter: ctx.accounts.submitter.key(),
            data_type,
            data_size,
        });

        Ok(())
    }

    pub fn rate_data(
        ctx: Context<RateData>,
        quality_score: u8,
        term_reward: u64,
    ) -> Result<()> {
        require!(quality_score <= 100, ErrorCode::InvalidQualityScore);
        
        let data_submission = &mut ctx.accounts.data_submission;
        let validator = &ctx.accounts.validator;

        // Only validators can rate data
        require!(
            ctx.accounts.validator_account.validator == validator.key(),
            ErrorCode::UnauthorizedValidator
        );

        data_submission.quality_score = quality_score;
        data_submission.term_reward = term_reward;
        data_submission.validated = true;
        data_submission.validated_at = Some(Clock::get()?.unix_timestamp);

        // Update validator stats
        let validator_account = &mut ctx.accounts.validator_account;
        validator_account.validations_performed += 1;
        validator_account.reputation_score += 10; // Base reputation reward

        emit!(DataRated {
            submission_id: data_submission.key(),
            validator: validator.key(),
            quality_score,
            term_reward,
        });

        Ok(())
    }

    pub fn make_inference(
        ctx: Context<MakeInference>,
        input_data: String,
        confidence_threshold: f64,
    ) -> Result<()> {
        let inference_request = &mut ctx.accounts.inference_request;
        inference_request.requester = ctx.accounts.requester.key();
        inference_request.model_id = ctx.accounts.model_registry.key();
        inference_request.input_data = input_data;
        inference_request.confidence_threshold = confidence_threshold;
        inference_request.status = InferenceStatus::Pending;
        inference_request.requested_at = Clock::get()?.unix_timestamp;

        emit!(InferenceRequested {
            request_id: inference_request.key(),
            requester: ctx.accounts.requester.key(),
            model_id: ctx.accounts.model_registry.key(),
        });

        Ok(())
    }

    pub fn submit_inference_result(
        ctx: Context<SubmitInferenceResult>,
        prediction: String,
        confidence: f64,
        processing_time_ms: u64,
    ) -> Result<()> {
        let inference_request = &mut ctx.accounts.inference_request;
        
        // Only the model owner or authorized oracle can submit results
        require!(
            ctx.accounts.authority.key() == ctx.accounts.model_registry.authority ||
            ctx.accounts.validator_account.validator == ctx.accounts.authority.key(),
            ErrorCode::UnauthorizedOracle
        );

        inference_request.prediction = Some(prediction.clone());
        inference_request.confidence = Some(confidence);
        inference_request.processing_time_ms = Some(processing_time_ms);
        inference_request.status = InferenceStatus::Completed;
        inference_request.completed_at = Some(Clock::get()?.unix_timestamp);

        // Calculate quality score based on confidence and processing time
        let quality_score = calculate_quality_score(confidence, processing_time_ms);
        inference_request.quality_score = Some(quality_score);

        emit!(InferenceCompleted {
            request_id: inference_request.key(),
            prediction,
            confidence,
            quality_score,
        });

        Ok(())
    }

    pub fn stake_term_tokens(
        ctx: Context<StakeTermTokens>,
        amount: u64,
        lock_duration: u64,
    ) -> Result<()> {
        let stake_account = &mut ctx.accounts.stake_account;
        let clock = Clock::get()?;

        // Transfer tokens from user to stake account
        let cpi_accounts = Transfer {
            from: ctx.accounts.user_token_account.to_account_info(),
            to: ctx.accounts.stake_token_account.to_account_info(),
            authority: ctx.accounts.user.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
        token::transfer(cpi_ctx, amount)?;

        stake_account.staker = ctx.accounts.user.key();
        stake_account.amount = amount;
        stake_account.lock_duration = lock_duration;
        stake_account.staked_at = clock.unix_timestamp;
        stake_account.unlock_at = clock.unix_timestamp + lock_duration as i64;
        stake_account.rewards_claimed = 0;

        emit!(TokensStaked {
            staker: ctx.accounts.user.key(),
            amount,
            lock_duration,
            unlock_at: stake_account.unlock_at,
        });

        Ok(())
    }

    pub fn claim_stake_rewards(ctx: Context<ClaimStakeRewards>) -> Result<()> {
        let clock = Clock::get()?;

        // Calculate rewards based on staking duration and amount
        let staking_duration = clock.unix_timestamp - ctx.accounts.stake_account.staked_at;
        let rewards = calculate_staking_rewards(
            ctx.accounts.stake_account.amount, 
            staking_duration, 
            ctx.accounts.stake_account.lock_duration
        );

        require!(rewards > 0, ErrorCode::NoRewardsAvailable);

        // Transfer rewards to user
        let seeds = &[
            b"stake",
            ctx.accounts.stake_account.staker.as_ref(),
            &[ctx.bumps.stake_account],
        ];
        let signer = &[&seeds[..]];

        let cpi_accounts = Transfer {
            from: ctx.accounts.stake_token_account.to_account_info(),
            to: ctx.accounts.user_token_account.to_account_info(),
            authority: ctx.accounts.stake_account.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new_with_signer(cpi_program, cpi_accounts, signer);
        token::transfer(cpi_ctx, rewards)?;

        ctx.accounts.stake_account.rewards_claimed += rewards;

        emit!(RewardsClaimed {
            staker: ctx.accounts.stake_account.staker,
            amount: rewards,
        });

        Ok(())
    }

    pub fn become_validator(
        ctx: Context<BecomeValidator>,
        stake_amount: u64,
    ) -> Result<()> {
        require!(stake_amount >= MIN_VALIDATOR_STAKE, ErrorCode::InsufficientStake);

        let validator_account = &mut ctx.accounts.validator_account;
        
        // Transfer stake tokens
        let cpi_accounts = Transfer {
            from: ctx.accounts.user_token_account.to_account_info(),
            to: ctx.accounts.validator_token_account.to_account_info(),
            authority: ctx.accounts.validator.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
        token::transfer(cpi_ctx, stake_amount)?;

        validator_account.validator = ctx.accounts.validator.key();
        validator_account.tokens_staked = stake_amount;
        validator_account.validations_performed = 0;
        validator_account.reputation_score = 100; // Starting reputation
        validator_account.joined_at = Clock::get()?.unix_timestamp;

        emit!(ValidatorRegistered {
            validator: ctx.accounts.validator.key(),
            stake_amount,
        });

        Ok(())
    }
}

// Helper functions
fn calculate_quality_score(confidence: f64, processing_time_ms: u64) -> u8 {
    let confidence_score = (confidence * 100.0) as u8;
    let time_penalty = if processing_time_ms > 5000 { 10 } else { 0 };
    (confidence_score.saturating_sub(time_penalty)).max(1)
}

fn calculate_staking_rewards(amount: u64, duration: i64, lock_duration: u64) -> u64 {
    let base_rate = 1000; // Base rate per day per token
    let duration_days = duration / 86400; // Convert seconds to days
    let lock_multiplier = match lock_duration {
        86400 => 1,      // 1 day: 1x
        604800 => 2,     // 1 week: 2x
        2592000 => 3,    // 1 month: 3x
        _ => 1,
    };
    
    (amount * duration_days as u64 * base_rate * lock_multiplier) / 1000000
}

// Account structures
#[account]
pub struct ModelRegistry {
    pub authority: Pubkey,
    pub model_cid: String,
    pub model_type: ModelType,
    pub api_endpoint: String,
    pub term_reward_rate: u64,
    pub accuracy: f64,
    pub training_complete: bool,
    pub validation_count: u64,
    pub created_at: i64,
}

#[account]
pub struct DataSubmission {
    pub submitter: Pubkey,
    pub data_hash: String,
    pub data_type: DataType,
    pub data_size: u64,
    pub metadata: String,
    pub quality_score: u8,
    pub term_reward: u64,
    pub validated: bool,
    pub submitted_at: i64,
    pub validated_at: Option<i64>,
}

#[account]
pub struct ValidatorAccount {
    pub validator: Pubkey,
    pub tokens_staked: u64,
    pub validations_performed: u64,
    pub reputation_score: u64,
    pub joined_at: i64,
}

#[account]
pub struct InferenceRequest {
    pub requester: Pubkey,
    pub model_id: Pubkey,
    pub input_data: String,
    pub confidence_threshold: f64,
    pub prediction: Option<String>,
    pub confidence: Option<f64>,
    pub processing_time_ms: Option<u64>,
    pub quality_score: Option<u8>,
    pub status: InferenceStatus,
    pub requested_at: i64,
    pub completed_at: Option<i64>,
}

#[account]
pub struct StakeAccount {
    pub staker: Pubkey,
    pub amount: u64,
    pub lock_duration: u64,
    pub staked_at: i64,
    pub unlock_at: i64,
    pub rewards_claimed: u64,
}

// Context structures
#[derive(Accounts)]
pub struct InitializeModel<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + 32 + 256 + 1 + 256 + 8 + 8 + 1 + 8 + 8,
        seeds = [b"model", authority.key().as_ref()],
        bump
    )]
    pub model_registry: Account<'info, ModelRegistry>,
    #[account(mut)]
    pub authority: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct SubmitData<'info> {
    #[account(
        init,
        payer = submitter,
        space = 8 + 32 + 256 + 1 + 8 + 256 + 1 + 8 + 1 + 8 + 9,
        seeds = [b"data", submitter.key().as_ref()],
        bump
    )]
    pub data_submission: Account<'info, DataSubmission>,
    #[account(mut)]
    pub submitter: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct RateData<'info> {
    #[account(mut)]
    pub data_submission: Account<'info, DataSubmission>,
    #[account(mut)]
    pub validator_account: Account<'info, ValidatorAccount>,
    pub validator: Signer<'info>,
}

#[derive(Accounts)]
pub struct MakeInference<'info> {
    #[account(
        init,
        payer = requester,
        space = 8 + 32 + 32 + 256 + 8 + 256 + 8 + 8 + 1 + 1 + 8 + 9,
        seeds = [b"inference", requester.key().as_ref()],
        bump
    )]
    pub inference_request: Account<'info, InferenceRequest>,
    pub model_registry: Account<'info, ModelRegistry>,
    #[account(mut)]
    pub requester: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct SubmitInferenceResult<'info> {
    #[account(mut)]
    pub inference_request: Account<'info, InferenceRequest>,
    pub model_registry: Account<'info, ModelRegistry>,
    pub validator_account: Account<'info, ValidatorAccount>,
    pub authority: Signer<'info>,
}

#[derive(Accounts)]
pub struct StakeTermTokens<'info> {
    #[account(
        init,
        payer = user,
        space = 8 + 32 + 8 + 8 + 8 + 8 + 8,
        seeds = [b"stake", user.key().as_ref()],
        bump
    )]
    pub stake_account: Account<'info, StakeAccount>,
    #[account(mut)]
    pub user_token_account: Account<'info, TokenAccount>,
    #[account(mut)]
    pub stake_token_account: Account<'info, TokenAccount>,
    #[account(mut)]
    pub user: Signer<'info>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ClaimStakeRewards<'info> {
    #[account(
        mut,
        seeds = [b"stake", stake_account.staker.as_ref()],
        bump
    )]
    pub stake_account: Account<'info, StakeAccount>,
    #[account(mut)]
    pub user_token_account: Account<'info, TokenAccount>,
    #[account(mut)]
    pub stake_token_account: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct BecomeValidator<'info> {
    #[account(
        init,
        payer = validator,
        space = 8 + 32 + 8 + 8 + 8 + 8,
        seeds = [b"validator", validator.key().as_ref()],
        bump
    )]
    pub validator_account: Account<'info, ValidatorAccount>,
    #[account(mut)]
    pub user_token_account: Account<'info, TokenAccount>,
    #[account(mut)]
    pub validator_token_account: Account<'info, TokenAccount>,
    #[account(mut)]
    pub validator: Signer<'info>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

// Enums
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq)]
pub enum ModelType {
    SentimentAnalysis,
    TextGeneration,
    ImageClassification,
    PricePrediction,
    DocumentUnderstanding,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq)]
pub enum DataType {
    Text,
    Image,
    Audio,
    Video,
    TradingData,
    SolanaTransactions,
    NFTMetadata,
    DeFiData,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq)]
pub enum InferenceStatus {
    Pending,
    Processing,
    Completed,
    Failed,
}

// Events
#[event]
pub struct ModelInitialized {
    pub model_id: Pubkey,
    pub authority: Pubkey,
    pub model_type: ModelType,
    pub reward_rate: u64,
}

#[event]
pub struct DataSubmitted {
    pub submission_id: Pubkey,
    pub submitter: Pubkey,
    pub data_type: DataType,
    pub data_size: u64,
}

#[event]
pub struct DataRated {
    pub submission_id: Pubkey,
    pub validator: Pubkey,
    pub quality_score: u8,
    pub term_reward: u64,
}

#[event]
pub struct InferenceRequested {
    pub request_id: Pubkey,
    pub requester: Pubkey,
    pub model_id: Pubkey,
}

#[event]
pub struct InferenceCompleted {
    pub request_id: Pubkey,
    pub prediction: String,
    pub confidence: f64,
    pub quality_score: u8,
}

#[event]
pub struct TokensStaked {
    pub staker: Pubkey,
    pub amount: u64,
    pub lock_duration: u64,
    pub unlock_at: i64,
}

#[event]
pub struct RewardsClaimed {
    pub staker: Pubkey,
    pub amount: u64,
}

#[event]
pub struct ValidatorRegistered {
    pub validator: Pubkey,
    pub stake_amount: u64,
}

// Error codes
#[error_code]
pub enum ErrorCode {
    #[msg("Invalid quality score. Must be between 0 and 100.")]
    InvalidQualityScore,
    #[msg("Unauthorized validator.")]
    UnauthorizedValidator,
    #[msg("Unauthorized oracle.")]
    UnauthorizedOracle,
    #[msg("No rewards available to claim.")]
    NoRewardsAvailable,
    #[msg("Insufficient stake amount.")]
    InsufficientStake,
}

// Constants
pub const MIN_VALIDATOR_STAKE: u64 = 1000000; // 1 TERM token (assuming 6 decimals)
