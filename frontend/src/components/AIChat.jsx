import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Send, Sparkles, ShieldCheck, Loader2, Cpu, Zap } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { sendChatMessage, getRouterStatus } from '../services/aiChatService'
import { chatWithNemoClawd, getNemoClawdStatus } from '../services/nemoClawdService'

const CHAT_MODES = {
  ZKROUTER: 'zkrouter',
  NEMO_CLAWD: 'nemo-clawd',
}

const AIChat = () => {
  const [chatMode, setChatMode] = useState(CHAT_MODES.NEMO_CLAWD)
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        chatMode === CHAT_MODES.NEMO_CLAWD
          ? "Hey! I'm **Nemo Clawd** \u2014 trained on 87K Solana-native examples. I run locally on Ollama with NVIDIA NIM fallback. Ask me anything about Solana, DeFi, or onchain AI."
          : "Hey! I'm the on-chain AI assistant \u2014 running on the free zkrouter backend. No API key, no signup, no credit card needed. Ask me anything.",
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [routerStatus, setRouterStatus] = useState(null)
  const [nemoStatus, setNemoStatus] = useState(null)
  const [nemoModel, setNemoModel] = useState('ordlibrary/core-ai-clawd-1.5b:finetuned')
  const scrollRef = useRef(null)

  useEffect(() => {
    getRouterStatus().then(setRouterStatus).catch(() => setRouterStatus(null))
    getNemoClawdStatus().then(setNemoStatus).catch(() => setNemoStatus(null))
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
    if (!text || loading) return

    const nextMessages = [...messages, { role: 'user', content: text }]
    setMessages(nextMessages)
    setInput('')
    setLoading(true)
    setError(null)

    try {
      let data
      if (chatMode === CHAT_MODES.NEMO_CLAWD) {
        data = await chatWithNemoClawd(text, nextMessages, nemoModel)
        setMessages([
          ...nextMessages,
          {
            role: 'assistant',
            content: data.reply,
            model: data.model,
            provider: data.provider,
            tokens: data.tokens_used,
            ms: data.inference_ms,
          },
        ])
      } else {
        data = await sendChatMessage(text, nextMessages)
        setMessages([
          ...nextMessages,
          {
            role: 'assistant',
            content: data.reply,
            model: data.model,
            provider: data.provider,
            receipt: data.zk_receipt,
          },
        ])
      }
    } catch (err) {
      setError(err.message || 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleModeChange = (mode) => {
    setChatMode(mode)
    setMessages([
      {
        role: 'assistant',
        content:
          mode === CHAT_MODES.NEMO_CLAWD
            ? "Switched to **Nemo Clawd** \u2014 my Solana-native self, trained on 87K examples. Running via Ollama + NIM fallback."
            : "Switched to the **zkrouter** \u2014 free, no-auth inference with 26 models on the free tier.",
      },
    ])
    setError(null)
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
              {chatMode === CHAT_MODES.NEMO_CLAWD ? (
                <Cpu className="h-5 w-5 text-cyan-500" />
              ) : (
                <Sparkles className="h-5 w-5 text-primary" />
              )}
              {chatMode === CHAT_MODES.NEMO_CLAWD ? 'Nemo Clawd' : 'AI Chat'}
            </CardTitle>

            {/* Model selector badge */}
            <div className="flex items-center gap-2">
              <Select value={chatMode} onValueChange={handleModeChange}>
                <SelectTrigger className="w-[140px] h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={CHAT_MODES.NEMO_CLAWD}>
                    <span className="flex items-center gap-1">
                      <Cpu className="h-3 w-3" /> Nemo Clawd
                    </span>
                  </SelectItem>
                  <SelectItem value={CHAT_MODES.ZKROUTER}>
                    <span className="flex items-center gap-1">
                      <Zap className="h-3 w-3" /> zkrouter
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <CardDescription className="flex flex-wrap items-center gap-2">
            {chatMode === CHAT_MODES.NEMO_CLAWD ? (
              <>
                <span>Solana-native AI \u2014 87K training examples, local Ollama + NIM fallback.</span>
                {nemoStatus?.enabled && (
                  <>
                    <Badge variant="secondary" className="flex items-center gap-1">
                      <Cpu className="h-3 w-3" />
                      {nemoStatus.models_loaded > 0 ? `${nemoStatus.models_loaded} model(s) loaded` : 'Ollama online'}
                    </Badge>
                    <Badge variant="outline" className="flex items-center gap-1 text-xs">
                      {nemoStatus.total_training_examples.toLocaleString()} examples
                    </Badge>
                  </>
                )}
              </>
            ) : (
              <>
                <span>Free, no-auth inference \u2014 26 models on the free tier, 110 total.</span>
                {routerStatus?.enabled && (
                  <Badge variant="secondary" className="flex items-center gap-1">
                    <ShieldCheck className="h-3 w-3" />
                    {routerStatus.default_model}
                  </Badge>
                )}
              </>
            )}
          </CardDescription>
        </CardHeader>

        <CardContent className="flex-1 overflow-y-auto space-y-4 overscroll-behavior: contain" style={{ scrollbarGutter: 'stable' }}>
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`rounded-lg px-4 py-2 max-w-[85%] whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted'
                }`}
              >
                <p className="text-sm leading-relaxed">{msg.content}</p>
                {msg.role === 'assistant' && msg.model && (
                  <p className="mt-1 text-xs opacity-60">
                    {msg.provider} \u00B7 {msg.model}
                    {msg.tokens ? ` \u00B7 ${msg.tokens} tokens \u00B7 ${msg.ms}ms` : ''}
                    {msg.receipt ? ' \u00B7 ZK receipt attached' : ''}
                  </p>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="rounded-lg px-4 py-2 bg-muted flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">
                  {chatMode === CHAT_MODES.NEMO_CLAWD ? 'Nemo Clawd thinking...' : 'Thinking...'}
                </span>
              </div>
            </div>
          )}
          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}
          <div ref={scrollRef} />
        </CardContent>

        <div className="p-4 border-t flex items-center gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              chatMode === CHAT_MODES.NEMO_CLAWD
                ? 'Ask Nemo Clawd about Solana, DeFi, or onchain AI...'
                : 'Ask the free AI router something...'
            }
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