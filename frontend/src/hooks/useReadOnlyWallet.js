import { useEffect, useRef, useState } from 'react'
import { selectProvider, readAddress } from '../lib/walletIdentity.mjs'

export function useReadOnlyWallet() {
  const [address, setAddress] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const active = useRef(null)
  const pending = useRef(false)
  const mounted = useRef(false)

  function detach() {
    const current = active.current
    active.current = null
    if (current) {
      current.provider.removeListener('accountChanged', current.accountChanged)
      current.provider.removeListener('disconnect', current.disconnected)
    }
  }

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false; detach() }
  }, [])

  async function connect() {
    if (pending.current || active.current) return
    const provider = selectProvider(window)
    if (!provider) {
      setError('No supported injected Phantom or Solflare wallet found.')
      return
    }
    pending.current = true
    setBusy(true)
    setError('')
    try {
      const result = await provider.connect()
      if (!mounted.current) return
      const key = readAddress(result?.publicKey || provider.publicKey)
      if (!key) throw new Error('Wallet returned an invalid public address')
      const session = { provider,
        accountChanged: next => {
          if (active.current !== session) return
          const updated = readAddress(next)
          if (!updated) detach()
          setAddress(updated)
        },
        disconnected: () => {
          if (active.current !== session) return
          detach()
          setAddress('')
        }
      }
      active.current = session
      provider.on('accountChanged', session.accountChanged)
      provider.on('disconnect', session.disconnected)
      // Re-read in case account changed during connection.
      const current = readAddress(provider.publicKey)
      if (!current) throw new Error('Wallet is no longer connected')
      setAddress(current)
    } catch {
      detach()
      if (mounted.current) {
        setAddress('')
        setError('Wallet connection was declined or unavailable.')
      }
    } finally {
      pending.current = false
      if (mounted.current) setBusy(false)
    }
  }

  async function disconnect() {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError('')
    const provider = active.current?.provider
    detach()
    setAddress('')
    try { await provider?.disconnect() }
    catch { if (mounted.current) setError('Local session cleared; wallet may remain connected in its extension.') }
    finally { pending.current = false; if (mounted.current) setBusy(false) }
  }

  return { address, busy, error, connect, disconnect }
}
