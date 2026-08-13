# Daily Report → Telegram

A small, mobile-friendly React form for a daily money report. Type your spend items in Riel (`r`) or USD (`la`), watch the receipt preview build itself, tap **Send** — it posts straight to your Telegram chat.

- 1 tap currency switch per item (`R` / `LA`)
- Exchange rate is editable (⚙ icon top right), defaults to **4000 riel = 1 USD**
- Total spent is auto-converted to USD and summed
- Live "receipt tape" preview shows exactly what will be sent, before you send it

## 1. Install dependencies

```bash
npm install
```

## 2. Set up Telegram

Your bot token is already filled in `.env` (from `8697291351:...`). You still need your **chat id** — the id of the chat the bot should post into.

1. Open Telegram, search for your bot, and send it any message (e.g. "hi"). If you want it posting into a group, add the bot to that group instead and send a message there.
2. In your browser, open:
   `https://api.telegram.org/bot8697291351:AAFJtks9XzyRNT3xkgyJGOGiTky1LdvBUBk/getUpdates`
3. Look for `"chat":{"id": ...}` in the response — copy that number (it may be negative for groups, that's fine).
4. Paste it into `.env`:
   ```
   VITE_TG_CHAT_ID=123456789
   ```
5. Restart the dev server if it's already running.

⚠️ **Security note:** your bot token was typed into a chat conversation, so treat it as exposed. `.env` is git-ignored so it won't get committed, but if this token ever leaks (public repo, screenshot, etc.), regenerate it in @BotFather with `/revoke`. Also note the app calls the Telegram API directly from the browser — fine for personal/private use, but anyone who inspects the deployed site's network requests could see the token. For a fully private setup later, move the `sendMessage` call behind a tiny serverless function instead.

## 3. Run it

```bash
npm run dev
```

Open the printed local URL (works great on your phone if you're on the same wifi — use the "Network" URL Vite prints, e.g. `http://192.168.x.x:5173`).

## 4. Build for production (optional)

```bash
npm run build
```

Output goes to `dist/` — deploy it anywhere static (Vercel, Netlify, GitHub Pages, etc.). Remember to set `VITE_TG_BOT_TOKEN` and `VITE_TG_CHAT_ID` as environment variables on whatever host you use, rather than committing `.env`.

## Adjusting the exchange rate

Tap the ⚙ icon in the header to reveal the rate field — change `4000` to whatever the current riel-to-dollar rate is. It's remembered for the session (not saved permanently — let me know if you want it persisted to localStorage instead).
