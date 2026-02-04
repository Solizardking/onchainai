# Trigger.dev Setup and Troubleshooting Guide

## Issues Encountered

### 1. Invalid Project Reference Error
```
--project-ref proj_ymcubooyuihnblivthai is not a valid project ref. Request to fetch data resulted in: Project not found
```

**Cause**: The project reference `proj_ymcubooyuihnblivthai` doesn't exist in your Trigger.dev account (cheshireterminal@gmail.com).

### 2. Missing package.json Error
```
Error: Cannot find matching package.json in /Users/8bit/Downloads/Building an On-Chain AI Protocol for Solana or parent directories
```

**Cause**: Your project is a monorepo with `package.json` only in the `frontend/` subdirectory. Trigger.dev expects a `package.json` in the root directory.

## Solutions Applied

### ✅ Created Root package.json
A root-level `package.json` has been created with:
- Monorepo configuration
- Workspace setup for frontend
- Helper scripts for running frontend/backend
- Project metadata

### 🔧 Fix Project Reference Issue

You have **two options**:

#### Option 1: Initialize Without Project Reference (Recommended)
Let Trigger.dev create a new project or select an existing one interactively:

```bash
npx trigger.dev@latest init
```

This will:
1. Show you a list of existing projects in your account
2. Allow you to select one or create a new project
3. Automatically configure the correct project reference

#### Option 2: Get Correct Project Reference
If you want to use a specific existing project:

1. **Login to Trigger.dev Dashboard**:
   - Visit: https://cloud.trigger.dev
   - Login with: cheshireterminal@gmail.com

2. **Find Your Project Reference**:
   - Go to your project settings
   - Copy the project reference (format: `proj_xxxxxxxxxxxxx`)

3. **Initialize with Correct Reference**:
   ```bash
   npx trigger.dev@latest init -p <your-actual-project-ref>
   ```

## Recommended Setup Steps

### Step 1: Initialize Trigger.dev (Interactive)
```bash
# From the root directory
npx trigger.dev@latest init
```

Follow the interactive prompts to:
- Select or create a project
- Configure the framework (select "Other/None" or "React" based on your needs)
- Set up the trigger directory

### Step 2: Install Dependencies
```bash
# Install trigger.dev in the root
npm install @trigger.dev/sdk

# Or if you want it in the frontend workspace
cd frontend
npm install @trigger.dev/sdk
```

### Step 3: Create Trigger Jobs
Based on your AI protocol, you might want to create jobs for:
- Processing AI inference requests
- Training data validation
- Model registry updates
- Token reward distribution

Example job structure:
```typescript
// trigger/example-job.ts
import { task } from "@trigger.dev/sdk/v3";

export const processInference = task({
  id: "process-ai-inference",
  run: async (payload: { modelId: string, inputData: string }) => {
    // Your AI inference logic here
    return { result: "success" };
  },
});
```

### Step 4: Start Development Server
```bash
# After successful initialization
npx trigger.dev@latest dev
```

## Project Structure After Setup

```
solana-ai-protocol/
├── package.json                    # ✅ Root package.json (now exists)
├── trigger/                        # Will be created by init
│   └── your-tasks.ts
├── trigger.config.ts               # Will be created by init
├── frontend/
│   └── package.json               # Existing frontend package.json
├── backend/
│   └── main.py
└── solana-ai-inference/
```

## Common Use Cases for Trigger.dev in Your Project

### 1. Asynchronous AI Inference
Trigger long-running AI model inference jobs without blocking the API:
```typescript
export const runInference = task({
  id: "run-ai-inference",
  run: async (payload: { modelId: string, data: string }) => {
    // Call your AI service
    // Update Solana state
    // Return results
  },
});
```

### 2. Scheduled Data Processing
Process and rate training data submissions on a schedule:
```typescript
export const rateDataSubmissions = task({
  id: "rate-data-submissions",
  run: async () => {
    // Fetch pending submissions
    // Rate using AI
    // Update on-chain records
  },
});
```

### 3. Webhook Handlers
Handle Helius webhooks for Solana events:
```typescript
export const handleSolanaEvent = task({
  id: "handle-solana-event",
  run: async (payload: { signature: string, type: string }) => {
    // Process blockchain events
    // Update database
    // Trigger notifications
  },
});
```

## Testing Your Setup

After initialization, test that everything works:

```bash
# 1. Check package.json exists
cat package.json

# 2. Try the dev command
npx trigger.dev@latest dev

# 3. If successful, you should see:
# ✓ Connected to Trigger.dev
# ✓ Watching for changes...
```

## Troubleshooting

### If you still get errors:

1. **Clear npm cache**:
   ```bash
   npm cache clean --force
   ```

2. **Check Node version**:
   ```bash
   node --version  # Should be 18+
   ```

3. **Verify authentication**:
   ```bash
   npx trigger.dev@latest whoami
   ```

4. **Check project access**:
   - Ensure you have access to the project in the Trigger.dev dashboard
   - Verify your email is confirmed

## Next Steps

1. ✅ Run `npx trigger.dev@latest init` (without -p flag)
2. Select or create your project interactively
3. Configure your first background job
4. Test with `npx trigger.dev@latest dev`
5. Deploy your jobs with `npx trigger.dev@latest deploy`

## Support Resources

- Trigger.dev Docs: https://trigger.dev/docs
- Dashboard: https://cloud.trigger.dev
- Discord: https://trigger.dev/discord
- GitHub: https://github.com/triggerdotdev/trigger.dev

---

**Status**: Ready to initialize! Run the commands above to get started.
