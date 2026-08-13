import { useState, useMemo, useEffect, useRef } from 'react'

const BOT_TOKEN = import.meta.env.VITE_TG_BOT_TOKEN
const CHAT_ID = import.meta.env.VITE_TG_CHAT_ID

function uid() {
  return Math.random().toString(36).slice(2, 9)
}

function defaultDayLabel() {
  const d = new Date().getDate()
  return `Day${d}`
}

function fmtUSD(n) {
  const v = Number(n) || 0
  return v.toFixed(2).replace(/\.00$/, '') === v.toFixed(0) ? v.toFixed(2) : v.toFixed(2)
}

function fmtNum(n) {
  const v = Number(n) || 0
  // trims trailing zeros but keeps up to 2 decimals
  return Math.round(v * 100) / 100
}

export default function App() {
  const [moneyIn, setMoneyIn] = useState('0')
  const [dayLabel, setDayLabel] = useState(defaultDayLabel())
  const [rate, setRate] = useState(4000) // 1 USD (la) = rate riel (r)
  const [showSettings, setShowSettings] = useState(false)
  const [items, setItems] = useState([
    { id: uid(), label: '', amount: '', currency: 'r' },
  ])
  const [status, setStatus] = useState({ state: 'idle', message: '' }) // idle | sending | success | error
  const receiptEndRef = useRef(null)

  const missingConfig = !BOT_TOKEN || !CHAT_ID

  function updateItem(id, patch) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)))
  }

  function addItem() {
    setItems((prev) => [...prev, { id: uid(), label: '', amount: '', currency: 'r' }])
  }

  function removeItem(id) {
    setItems((prev) => (prev.length > 1 ? prev.filter((it) => it.id !== id) : prev))
  }

  const validItems = useMemo(
    () => items.filter((it) => it.label.trim() !== '' && it.amount !== '' && !isNaN(Number(it.amount))),
    [items]
  )

  const totalSpentUSD = useMemo(() => {
    return validItems.reduce((sum, it) => {
      const amt = Number(it.amount) || 0
      const usd = it.currency === 'la' ? amt : amt / rate
      return sum + usd
    }, 0)
  }, [validItems, rate])

  const reportText = useMemo(() => {
    const lines = []
    lines.push('[Report]')
    lines.push(`Money in : $${fmtNum(Number(moneyIn) || 0)}`)
    lines.push('')
    lines.push(`{ Date : ${dayLabel || defaultDayLabel()} }`)
    lines.push(`Money spent : $${totalSpentUSD.toFixed(2)}`)
    lines.push('')
    if (validItems.length) {
      lines.push('Spent on')
      validItems.forEach((it) => {
        const unit = it.currency === 'la' ? 'la' : 'r'
        lines.push(`${it.label.trim()} : ${fmtNum(it.amount)}${unit === 'r' ? 'r' : ' la'}`)
      })
    }
    return lines.join('\n')
  }, [moneyIn, dayLabel, totalSpentUSD, validItems])

  useEffect(() => {
    receiptEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [items.length])

  async function sendReport() {
    if (missingConfig) {
      setStatus({ state: 'error', message: 'Bot token / chat id missing. Check your .env file.' })
      return
    }
    if (!validItems.length) {
      setStatus({ state: 'error', message: 'Add at least one spend item first.' })
      return
    }
    setStatus({ state: 'sending', message: 'Sending…' })
    try {
      const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: CHAT_ID,
          text: reportText,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.ok) {
        throw new Error(data.description || 'Telegram rejected the request')
      }
      setStatus({ state: 'success', message: 'Sent to Telegram ✓' })
      // reset spend items but keep money in / rate for convenience
      setItems([{ id: uid(), label: '', amount: '', currency: 'r' }])
    } catch (err) {
      setStatus({ state: 'error', message: err.message || 'Failed to send' })
    }
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="brand">
          <span className="brand-mark">฿</span>
          <div>
            <h1>Daily Report</h1>
            <p>money in, money out, one tap to Telegram</p>
          </div>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={() => setShowSettings((s) => !s)}
          aria-label="Toggle exchange rate settings"
        >
          ⚙
        </button>
      </header>

      {showSettings && (
        <div className="settings-row">
          <label>
            1 USD (la) =
            <input
              type="number"
              inputMode="decimal"
              value={rate}
              min="1"
              onChange={(e) => setRate(Number(e.target.value) || 0)}
            />
            riel (r)
          </label>
        </div>
      )}

      {missingConfig && (
        <div className="banner banner-warn">
          Telegram isn't configured yet — add <code>VITE_TG_BOT_TOKEN</code> and{' '}
          <code>VITE_TG_CHAT_ID</code> to your <code>.env</code> file, then restart the dev server.
        </div>
      )}

      <main className="card-stack">
        <section className="card">
          <label className="field">
            <span className="field-label">Money in</span>
            <div className="input-with-prefix">
              <span>$</span>
              <input
                type="number"
                inputMode="decimal"
                value={moneyIn}
                onChange={(e) => setMoneyIn(e.target.value)}
                placeholder="0"
              />
            </div>
          </label>

          <label className="field">
            <span className="field-label">Date</span>
            <input
              type="text"
              value={dayLabel}
              onChange={(e) => setDayLabel(e.target.value)}
              placeholder="Day12"
            />
          </label>
        </section>

        <section className="card">
          <div className="card-head">
            <span className="field-label">Spent on</span>
            <span className="hint">tap R / LA to switch currency</span>
          </div>

          <div className="items">
            {items.map((it) => (
              <div className="item-row" key={it.id}>
                <input
                  type="text"
                  className="item-label"
                  placeholder="e.g. water"
                  value={it.label}
                  onChange={(e) => updateItem(it.id, { label: e.target.value })}
                />
                <input
                  type="number"
                  inputMode="decimal"
                  className="item-amount"
                  placeholder="0"
                  value={it.amount}
                  onChange={(e) => updateItem(it.id, { amount: e.target.value })}
                />
                <div className="currency-toggle" role="group" aria-label="currency">
                  <button
                    type="button"
                    className={it.currency === 'r' ? 'active' : ''}
                    onClick={() => updateItem(it.id, { currency: 'r' })}
                  >
                    R
                  </button>
                  <button
                    type="button"
                    className={it.currency === 'la' ? 'active' : ''}
                    onClick={() => updateItem(it.id, { currency: 'la' })}
                  >
                    LA
                  </button>
                </div>
                <button
                  type="button"
                  className="remove-btn"
                  onClick={() => removeItem(it.id)}
                  aria-label="Remove item"
                  disabled={items.length === 1}
                >
                  ×
                </button>
              </div>
            ))}
            <div ref={receiptEndRef} />
          </div>

          <button type="button" className="add-btn" onClick={addItem}>
            + add item
          </button>
        </section>

        <section className="receipt-wrap">
          <div className="receipt-tear top" />
          <pre className="receipt">{reportText}</pre>
          <div className="receipt-tear bottom" />
        </section>

        {status.state !== 'idle' && (
          <div className={`banner banner-${status.state === 'error' ? 'warn' : status.state}`}>
            {status.message}
          </div>
        )}
      </main>

      <div className="send-bar">
        <button
          type="button"
          className="send-btn"
          onClick={sendReport}
          disabled={status.state === 'sending'}
        >
          {status.state === 'sending' ? 'Sending…' : `Send report · $${totalSpentUSD.toFixed(2)}`}
        </button>
      </div>
    </div>
  )
}
