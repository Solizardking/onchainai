import { useEffect, useRef, useState } from 'react'
import { downloadInferenceReceipt } from '../lib/inferenceReceipt.mjs'
import { motion } from 'framer-motion'
import { Send, Sparkles, ShieldCheck, Loader2, Cpu, Zap, Globe } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { sendChatMessage, getRouterStatus } from '../services/aiChatService'
import { chatWithNemoClawd, getNemoClawdStatus } from '../services/nemoClawdService'
import { chatWithOpenRouter, getOpenRouterStatus, getOpenRouterModels } from '../services/openRouterService'

const CHAT_MODES = {
  NEMO_CLAWD: 'nemo-clawd',
  ZKROUTER: 'zkrouter',
  OPENROUTER: 'openrouter',
}

const AIChat = () => {
  const [chatMode, setChatMode] = useState(CHAT_MODES.NEMO_CLAWD)
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        "Hey! I'm **Nemo Clawd** — trained on 87K Solana-native examples. I run locally on Ollama with NVIDIA NIM fallback. Ask me anything about Solana, DeFi, or onchain AI.",
    },
  ])
  const [input, setInput] = useState('')
  const [captureReceipt, setCaptureReceipt] = useState(false)
  const [manifestDigest, setManifestDigest] = useState('')
  const inFlight = useRef(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [routerStatus, setRouterStatus] = useState(null)
  const [nemoStatus, setNemoStatus] = useState(null)
  const [orStatus, setOrStatus] = useState(null)
  const [orFreeModels, setOrFreeModels] = useState([])
  const [orSelectedModel, setOrSelectedModel] = useState('openrouter/free')
  const [nemoModel, setNemoModel] = useState('ordlibrary/core-ai-clawd-1.5b:finetuned')
  const scrollRef = useRef(null)

  useEffect(() => {
    getRouterStatus().then(setRouterStatus).catch(() => setRouterStatus(null))
    getNemoClawdStatus().then(setNemoStatus).catch(() => setNemoStatus(null))
    getOpenRouterStatus().then(setOrStatus).catch(() => setOrStatus(null))
    getOpenRouterModels().then(d => setOrFreeModels(d.free_models || [])).catch(() => {})
  }, [])

  useEffect(() => {
    if (scrollRef.current) {
      const el = scrollRef.current.parentElement
      if (el && el.scrollHeight - el.scrollTop - el.clientHeight < 100) {
        scrollRef.current.scrollIntoView({ behavior: 'smooth' })
      }
    }
  }, [messages, loading])

  const handleSend = async () => {
    const text = input.trim()
    if (!text || inFlight.current) return
    if (captureReceipt && manifestDigest && !/^[0-9a-f]{64}$/.test(manifestDigest)) {
      setError('Declared manifest digest must be 64 lowercase hexadecimal characters.')
      return
    }
    inFlight.current = true
    const capture = captureReceipt ? { manifestDigest: manifestDigest || null } : null

    const nextMessages = [...messages, { role: 'user', content: text }]
    const history = nextMessages.map(({ role, content }) => ({ role, content }))
    setMessages(nextMessages)
    setInput('')
    setLoading(true)
    setError(null)

    try {
      let data
      if (chatMode === CHAT_MODES.NEMO_CLAWD) {
        data = await chatWithNemoClawd(text, history, nemoModel, null, capture)
        setMessages([...nextMessages, {
          role: 'assistant', content: data.reply,
          model: data.model, provider: data.provider,
          localEvidence: data.localEvidence, localEvidenceError: data.localEvidenceError,
          tokens: data.tokens_used, ms: data.inference_ms,
        }])
      } else if (chatMode === CHAT_MODES.OPENROUTER) {
        data = await chatWithOpenRouter(text, history, orSelectedModel, null, null, 7, null, capture)
        setMessages([...nextMessages, {
          role: 'assistant', content: data.reply,
          model: data.model, provider: data.provider,
          localEvidence: data.localEvidence, localEvidenceError: data.localEvidenceError,
          tokens: data.tokens_used, ms: data.inference_ms,
          cost: data.cost,
        }])
      } else {
        data = await sendChatMessage(text, history, capture)
        setMessages([...nextMessages, {
          role: 'assistant', content: data.reply,
          model: data.model, provider: data.provider,
          localEvidence: data.localEvidence, localEvidenceError: data.localEvidenceError, receipt: data.zk_receipt,
        }])
      }
    } catch (err) {
      setError(err.message || 'Something went wrong.')
    } finally {
      inFlight.current = false
      setLoading(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
  }

  const handleModeChange = (mode) => {
    if (inFlight.current) return
    setChatMode(mode)
    const greetings = {
      [CHAT_MODES.NEMO_CLAWD]: "Switched to **Nemo Clawd** — my Solana-native self, trained on 87K examples. Running via Ollama + NIM fallback.",
      [CHAT_MODES.ZKROUTER]: "Switched to the **zkrouter** — free, no-auth inference with 26 models on the free tier.",
      [CHAT_MODES.OPENROUTER]: "Switched to **OpenRouter** — free models + auto-router. Needs an API key for full access.",
    }
    setMessages([{ role: 'assistant', content: greetings[mode] || '' }])
    setError(null)
  }

  const modeIcon = {
    [CHAT_MODES.NEMO_CLAWD]: <Cpu className="h-5 w-5 text-cyan-500" />,
    [CHAT_MODES.ZKROUTER]: <Zap className="h-5 w-5 text-primary" />,
    [CHAT_MODES.OPENROUTER]: <Globe className="h-5 w-5 text-green-500" />,
  }

  const modeTitle = {
    [CHAT_MODES.NEMO_CLAWD]: 'Nemo Clawd',
    [CHAT_MODES.ZKROUTER]: 'AI Chat',
    [CHAT_MODES.OPENROUTER]: 'OpenRouter',
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="max-w-3xl mx-auto px-4 py-10"
    >
      <Card className="flex flex-col h-[75vh]">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              {modeIcon[chatMode]}
              {modeTitle[chatMode]}
            </CardTitle>
            <div className="flex items-center gap-2">
              <Select disabled={loading} value={chatMode} onValueChange={handleModeChange}>
                <SelectTrigger className="w-[150px] h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={CHAT_MODES.NEMO_CLAWD}>
                    <span className="flex items-center gap-1"><Cpu className="h-3 w-3" /> Nemo Clawd</span>
                  </SelectItem>
                  <SelectItem value={CHAT_MODES.OPENROUTER}>
                    <span className="flex items-center gap-1"><Globe className="h-3 w-3" /> OpenRouter</span>
                  </SelectItem>
                  <SelectItem value={CHAT_MODES.ZKROUTER}>
                    <span className="flex items-center gap-1"><Zap className="h-3 w-3" /> zkrouter</span>
                  </SelectItem>
                </SelectContent>
              </Select>

              {chatMode === CHAT_MODES.OPENROUTER && (
                <Select disabled={loading} value={orSelectedModel} onValueChange={setOrSelectedModel}>
                  <SelectTrigger className="w-[160px] h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {orFreeModels.map(m => (
                      <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          </div>

          <CardDescription className="flex flex-wrap items-center gap-2">
            {chatMode === CHAT_MODES.NEMO_CLAWD && (
              <>
                <span>Solana-native AI — 87K training examples, local Ollama + NIM fallback.</span>
                {nemoStatus?.enabled && (
                  <>
                    <Badge variant="secondary"><Cpu className="h-3 w-3 mr-1" />{nemoStatus.models_loaded} loaded</Badge>
                    <Badge variant="outline">{nemoStatus.total_training_examples.toLocaleString()} examples</Badge>
                  </>
                )}
              </>
            )}
            {chatMode === CHAT_MODES.OPENROUTER && (
              <>
                <span>Free models + auto-router. {orStatus?.api_key_configured ? 'API key configured.' : 'Set OPENROUTER_API_KEY for full access.'}</span>
                {orStatus?.enabled && (
                  <Badge variant="secondary"><Globe className="h-3 w-3 mr-1" />{orSelectedModel}</Badge>
                )}
              </>
            )}
            {chatMode === CHAT_MODES.ZKROUTER && (
              <>
                <span>Free, no-auth inference — 110 models total.</span>
                {routerStatus?.enabled && (
                  <Badge variant="secondary"><ShieldCheck className="h-3 w-3 mr-1" />{routerStatus.default_model}</Badge>
                )}
              </>
            )}
          </CardDescription>
        </CardHeader>

        <CardContent className="flex-1 overflow-y-auto space-y-4" style={{ scrollbarGutter: 'stable' }}>
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`rounded-lg px-4 py-2 max-w-[85%] whitespace-pre-wrap ${
                msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'
              }`}>
                <p className="text-sm leading-relaxed">{msg.content}</p>
                {msg.role === 'assistant' && msg.model && (
                  <p className="mt-1 text-xs opacity-60">
                    {msg.provider} · {msg.model}
                    {msg.tokens ? ` · ${msg.tokens} tokens · ${msg.ms}ms` : ''}
                    {msg.cost ? ` · $${msg.cost}` : ''}
                    {msg.receipt ? ' · Provider receipt attached (unverified)' : ''}
                  </p>
                )}
                {msg.localEvidence && <button className="mt-2 block text-xs underline" onClick={() => downloadInferenceReceipt(msg.localEvidence)}>Export unsigned inference receipt</button>}
                {msg.localEvidenceError && <p className="mt-2 text-xs">Local receipt unavailable: {msg.localEvidenceError}</p>}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="rounded-lg px-4 py-2 bg-muted flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">
                  {chatMode === CHAT_MODES.NEMO_CLAWD ? 'Nemo Clawd thinking...' :
                   chatMode === CHAT_MODES.OPENROUTER ? 'OpenRouter routing...' : 'Thinking...'}
                </span>
              </div>
            </div>
          )}
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div ref={scrollRef} />
        </CardContent>

        <div className="border-t px-4 pt-3 text-xs space-y-2">
          <label className="flex items-center gap-2"><input type="checkbox" checked={captureReceipt} disabled={loading} onChange={e => setCaptureReceipt(e.target.checked)} /> Create unsigned local receipt for next response</label>
          {captureReceipt && <>
            <label className="block">Declared model manifest SHA-256 (optional, not independently checked)
              <input value={manifestDigest} maxLength={64} disabled={loading} onChange={e => setManifestDigest(e.target.value)} className="mt-1 block w-full rounded border bg-background p-2 font-mono" />
            </label>
            <p className="text-muted-foreground">Exports contain hashes and provider/model labels, not prompt or reply text. Hashes are not encryption; predictable inputs may be guessable. No proof, signature or chain submission.</p>
          </>}
        </div>
        <div className="p-4 flex items-center gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={chatMode === CHAT_MODES.NEMO_CLAWD ? 'Ask Nemo Clawd about Solana...' :
              chatMode === CHAT_MODES.OPENROUTER ? 'Ask OpenRouter free model...' :
              'Ask the free AI router something...'}
            rows={1}
            className="flex-1 resize-none rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <Button onClick={handleSend} disabled={loading || !input.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </Card>
    </motion.div>
  )
}

export default AIChat