import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Send, Sparkles, ShieldCheck, Loader2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { sendChatMessage, getRouterStatus } from '../services/aiChatService'

const AIChat = () => {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        "Hey! I'm the on-chain AI assistant — running on the free zkrouter backend. No API key, no signup, no credit card needed. Ask me anything.",
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [routerStatus, setRouterStatus] = useState(null)
  const scrollRef = useRef(null)

  useEffect(() => {
    getRouterStatus().then(setRouterStatus).catch(() => setRouterStatus(null))
  }, [])

  useEffect(() => {
    // Only auto-scroll on new messages, not on every render
    if (scrollRef.current) {
      const el = scrollRef.current.parentElement
      // Only scroll if user is near the bottom (within 100px)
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
      const data = await sendChatMessage(text, nextMessages)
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
    } catch (err) {
      setError(err.message || 'Something went wrong talking to the router.')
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

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="max-w-3xl mx-auto px-4 py-10"
    >
      <Card className="flex flex-col h-[70vh]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            AI Chat
          </CardTitle>
          <CardDescription className="flex flex-wrap items-center gap-2">
            <span>Free, no-auth inference — 26 models on the free tier, 110 total.</span>
            {routerStatus?.enabled && (
              <Badge variant="secondary" className="flex items-center gap-1">
                <ShieldCheck className="h-3 w-3" />
                {routerStatus.default_model}
              </Badge>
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
                <p className="text-sm">{msg.content}</p>
                {msg.role === 'assistant' && msg.model && (
                  <p className="mt-1 text-xs opacity-60">
                    {msg.provider} · {msg.model}
                    {msg.receipt ? ' · ZK receipt attached' : ''}
                  </p>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="rounded-lg px-4 py-2 bg-muted flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">Thinking...</span>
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
            placeholder="Ask the free AI router something..."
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
