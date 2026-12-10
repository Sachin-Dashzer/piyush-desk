# Piyush Desk – MERN

Piyush's task desk (Today, Me, Tasks, Calendar, Knowledge) on MongoDB, Express, React and Node, connected to the WhatsApp Business number. When a team member replies "1 done", "all done" or "T95 done" to a task message, the task closes in Desk on its own, even when Desk is closed.

**The Desk is also run by an AI assistant on WhatsApp** (the logic of the "Love" chatbot, moved onto Desk's own data). Piyush messages the business number – typed or a voice note, in Hindi, English or Hinglish – "Praveen to file Sudhir's GST return by Friday, urgent", "T95 done", "move A12 to Monday", "hearing for Imran on 3 Dec at 11" – and the task, update or calendar item appears in Desk at once, on every open screen. The Desk screens themselves are unchanged.


## Piyush Desk vs Ankit Desk

Built from the Ankit Desk code with the same task, WhatsApp and assistant logic. What changed:

- **Owner is Piyush.** Every "Ankit" in the UI, the WhatsApp assistant, the AI prompts, the morning brief and evening wrap is now "Piyush". Ankit is on the team list as partner (where Piyush used to be). Task codes stay A12 (owner) / T95 (team).
- **Six screens in the nav:** Today, Me, Tasks (was Board), Calendar, Knowledge (was Growth), Due dates. Glance and Setup are screens too, opened from the top bar. People, Money, All tasks, Messages, Summary and Team screens are gone.
  - Team sending and chasing: Today › With the team, or the client's card on Tasks.
  - Money entries: still added from + Add › Money, shown on the Calendar and the client's card.
  - Setup holds the desk's own rules: the team and their WhatsApp numbers, how many quiet days before each is chased, the six lines every message is built from, the areas a task can sit in, and Piyush's own number. A number can also be added from the call button on a task (or the task's Contact's mobile field); `OWNER_PHONE` is the fallback for the owner's.
- **New design:** sidebar on desktop, bottom bar on phones, a page title with a one-line explanation and a first-time tip on every screen, Figtree type, green theme. Business context in the AI prompts (areas, clients, team roles) is still Ankit's – edit `server/src/lib/assistant/prompts.js` and the `prompt()` / `suggestHandover()` text in `client/public/legacy/desk.js` for Piyush's own clients.
- **Separate install:** default database `piyushdesk`, Android package `com.phmgindia.piyushdesk`, host `piyush-desk.vercel.app` in `android/twa-manifest.json` – the live address the APK opens.

## What's inside

```
server/                 Express API + MongoDB
  src/app.js            routes and security headers
  src/routes/data.js    data API used by Desk (+ live updates over server-sent events)
  src/routes/whatsapp.js  Meta webhook: receives replies
  src/lib/whatsapp.js   sends messages (text inside the 24-hour window, template outside it)
  src/lib/replies.js    stores replies, closes tasks, fills "Replies to check"
  src/lib/matcher.js    reads a reply: positions, task codes, "all done", task words
  src/routes/bot.js     send / list / ack for Desk (signed in) and for other clients (token)
  src/routes/mcp.js     the same three tools as an MCP connector for claude.ai
  src/routes/ai.js      AI suggestions for Desk (Anthropic or OpenAI)
  src/lib/ai.js         AI calls: Anthropic / OpenAI for understanding, Whisper for voice notes
  src/lib/desk.js       Desk's own rules on the server: task codes, record shape, brief texts, reminder cadence
  src/lib/assistant/    the WhatsApp assistant – owner.js (Piyush's instructions → Desk), prompts.js
  src/lib/scheduler.js  morning brief, evening wrap, team reminders, calendar pings (IST)
  scripts/import-data.mjs  loads data exported from the claude.ai Desk
  test/                 automated tests (matcher, replies, app, assistant)
client/                 React (Vite)
  src/Login.jsx         password sign-in
  src/DeskHost.jsx      loads the Desk UI
  src/shim/claudeShim.js  gives Desk its database, AI and dictation on this server
  public/legacy/        the Desk UI (desk.js, desk.css, desk-body.html)
scripts/sync-legacy.mjs refreshes public/legacy from the claude.ai Desk's index.html
Dockerfile              one container for everything
```

### How the React side is built

The React app hosts the existing Desk UI instead of rewriting it. Desk was built as one page that talks to a small database interface (`claude.use("db")`). `claudeShim.js` provides that same interface on top of this server's API, so every screen and feature works unchanged on day one. Screens can later be moved into proper React components one at a time; the API and data stay the same.

## Run it locally

Needs Node 20+ and a MongoDB (Atlas free tier is fine).

```bash
npm run setup                      # installs server and client
cp server/.env.example server/.env # fill in the values (see below)
npm run build                      # builds the React app into client/dist
npm start                          # http://localhost:8080
```

Try it without MongoDB or WhatsApp: `npm run demo`. Tasks live in memory only and are lost on restart.

For development with hot reload: `npm run dev:server` and `npm run dev:client` (http://localhost:5173).

## On your phone

Desk installs from the browser – no app store, no second app to keep in step. Open `PUBLIC_URL` on the phone, sign in once, then:

- **Android (Chrome):** ⋮ menu → *Install app* (Chrome also offers it on its own).
- **iPhone (Safari):** Share → *Add to Home Screen*.

### The Android APK

`android/` holds a Trusted Web Activity – an Android shell around the same live site, so there is only ever one app to keep in step. The signed APK is `android/app-release-signed.apk`: copy it to the phone and open it (Android asks once to allow installing from that app), and it needs Android 7.0 or newer).

For it to open **without a browser address bar**, the site must publish the app’s signing key:

1. Set `TWA_FINGERPRINT` (and `TWA_PACKAGE=com.phmgindia.piyushdesk`) in the server environment – on Vercel: Project → Settings → Environment Variables. The current key’s value is in `android/twa-manifest.json` under `fingerprints`:
   `5B:A1:E1:0B:4B:8F:CF:03:91:15:0D:99:9C:D5:78:8A:F2:EE:52:7D:C0:CA:26:EC:A8:A2:E5:E3:C1:16:CC:DD`
2. Redeploy, then check `curl https://<your-host>/.well-known/assetlinks.json` returns the fingerprint.
3. Reinstall the APK. Android verifies the link on first launch.

Rebuild after changing the address, name or version in `android/twa-manifest.json`:

```powershell
powershell -ExecutionPolicy Bypass -File android\build-apk.ps1
```

`android/android.keystore` signs the app and is **not** in git. Keep it: Android only accepts updates signed with the same key. For the Play Store, make a fresh key with a real password – the bundled one is for sideloading.

It opens full screen with its own icon, stays signed in, and starts from a cached shell on a poor signal – tasks themselves are always fetched live, never served stale. The phone's back button moves between tabs. Installing needs HTTPS: over a plain `http://192.168.…` address the Desk still works, but the browser will not offer to install it, and dictation stays Chrome/Android only.

Tests: `npm test`.

## Settings (server/.env)

| Setting | What it is |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string |
| `DESK_PASSWORD` | Piyush's sign-in password |
| `JWT_SECRET` | 32+ random characters, signs login sessions |
| `PUBLIC_URL` | The server's https address, e.g. `https://desk.phmgindia.com` |
| `WA_PHONE_NUMBER_ID`, `WA_ACCESS_TOKEN` | From Meta > WhatsApp > API setup (use a permanent system-user token) |
| `WA_VERIFY_TOKEN` | Any string; enter the same in Meta's webhook settings |
| `WA_APP_SECRET` | Meta app secret; used to verify every webhook call. Required in production |
| `WA_TEMPLATE_NAME`, `WA_TEMPLATE_LANG` | Approved utility template for the first message outside the 24-hour window |
| `AUTO_CLOSE` | `true`: clear replies close tasks. `false`: every reply waits in "Replies to check" |
| `THANK_YOU_REPLY` | `true`: bot sends "Thanks Shalu Ji – noted 2 done." |
| `CONNECTOR_TOKEN` | Secret for the claude.ai connector (MCP) and the token API |
| `ANTHROPIC_API_KEY` | For understanding messages and Desk's AI suggestions (or use OpenAI) |
| `OPENAI_API_KEY` | Voice notes (Whisper); also understands messages when there is no Anthropic key |
| `OWNER_PHONE` | Piyush's own WhatsApp number. **Set this** – Piyush Desk has no settings screen, so this is where the owner's number comes from |
| `AUTO_SEND` | `true`: a task the assistant gives to a team member goes to them on WhatsApp at once |
| `TASK_BUTTONS` | `true`: Done / Working / Remark buttons under a single-task message |
| `NOTIFY_OWNER` | `true`: Piyush gets every team update as it lands |
| `BRIEF_TIME`, `WRAP_TIME` | Morning brief / evening wrap to Piyush (IST, blank = off) |
| `REMIND_TIMES` | Team reminders on Desk's cadence (blank = off) |
| `EVENT_REMIND_MIN` | Ping before a calendar item with a time (0 = off) |
| `WORK_DAYS` | Days the brief, wrap and reminders run, e.g. `mon-sat` |

## WhatsApp setup (Meta)

1. **Webhook.** In Meta > WhatsApp > Configuration, set the callback URL to `PUBLIC_URL/whatsapp/webhook`, the verify token to `WA_VERIFY_TOKEN`, and subscribe to `messages`.
   If the existing bot already owns the webhook, keep it and forward each POST (body unchanged, with the `X-Hub-Signature-256` header) to `/whatsapp/webhook`.
2. **Template.** Submit one utility template, e.g. name `task_notice`, body:
   `{{1}} Ji, you have {{2}} new tasks from Piyush. Please reply OK to see them.`
   WhatsApp only allows free-form messages within 24 hours of the person's last message. Outside that window the server sends this template first. The full task list goes out automatically as soon as they reply.
3. **Team phones.** Numbers come from Desk's phone book – add one from the call button on a task, or the task's "Contact's mobile" field – stored with the country code, e.g. `918766336592`.

## How a reply closes a task

1. Piyush taps **Send** or **Remind** in Desk. If WhatsApp is configured, the message goes from the business number, not Piyush's phone. The server remembers which task codes the message carried, in order.
2. The team member replies. The webhook stores the reply with the message it quotes (if they swipe-reply) or their latest task message.
3. `matcher.js` reads it:
   - "1 and 3 done": positions in that message
   - "T95 done": a task code
   - "all done" / "sab ho gaya", or "done" on a one-task message
   - two or more words unique to one task, plus a done word
4. Clear matches close the tasks with a note: *"27 Nov: done – confirmed by Shalu on WhatsApp ("1 and 3 done")"*.
   Anything unclear ("will send tomorrow", a photo, "done" on a multi-task list) appears in **Replies to check** at the top of Today. Piyush closes it there with one tap per task.
5. Duplicate webhook deliveries are ignored. Replies are kept for 90 days.

## The WhatsApp AI assistant

Piyush talks to the business number from his own phone (`OWNER_PHONE`, or "Your number" in Desk). Everyone else is the team.

**What Piyush can say** – in words or a voice note:

| He says | Desk does |
| --- | --- |
| "Praveen to file Sudhir's GST return by Friday, urgent" | New task for Praveen (area Sudhir, P1, due Fri), numbered T…, **sent to Praveen on WhatsApp** with Done / Working / Remark buttons, marked sent |
| "Call Rajnish tomorrow about EPC data" | New call task for Piyush, area EPC, due tomorrow |
| "Hearing for Imran on 3 Dec at 11, CAT Delhi" | Calendar item (Hearing, 11:00) |
| "T95 done" · "done T95 A12" · "1 and 3 done" (on a list he was sent) | Closes them (a recurring task rolls to its next date, as in Desk) |
| "T95 to Sachin" · "A12 Manish karega" | Hands it over and sends it to the new person |
| "T95 date fri" · "move A12 to Monday" · "T95 urgent" · "T95 hold mon" | New date / priority / on hold |
| "T95 note client sent the register" · "spoke to Lalit ji, data by Friday" | A dated line on the task's log (the line Desk shows under the title) |
| "Tell Praveen on T95 to also send the challan copy" | Message to Praveen about T95; his reply is matched to T95 |
| "T95 delete" | Asks "Reply yes to delete" first |
| "kya pending hai?" · "what's late with Sachin?" · "kal kya hai?" | An answer from Desk's data |
| "Remember I don't take calls after 9" · `memory` · `forget 2` | Kept and used to read later messages |
| `help` · `list` · `today` · `wrap` · `team` · `calendar` · `T95` | Commands (no AI needed) |

Every reply carries task codes, so he can act on them. Swipe-reply works: "this one done" on a message about T95 means T95.

**What the team gets:** the same wording Desk uses for its WhatsApp messages, with the task code, and – for a single task – three buttons. A tap on **Done** closes the task; **Working** adds a progress line; **Remark** takes their next message as a remark for Piyush. Typed or spoken replies go through the existing rules first ("1 and 3 done"); anything the rules cannot place is read by the AI ("Rajnish wala kal tak, quote ke liye sir ka approval chahiye" → T12 working, T97 stuck waiting on Piyush). Only what is still unclear lands in **Replies to check**. Piyush hears each update the moment it lands.

**The day (IST, `WORK_DAYS`):** morning brief and evening wrap to Piyush (the same text as Desk's brief buttons), team reminders at `REMIND_TIMES` for exactly the people Desk's own cadence says are due (recorded like tapping Remind in Desk), and a ping before any calendar item with a time.

**Without AI keys** the fixed commands and the rule-based reply matching still work.

**Other ways in:** the same assistant is a tool for Claude and other apps –
- MCP (claude.ai connector, `PUBLIC_URL/mcp/<CONNECTOR_TOKEN>`): `ask_desk` (plain-language instruction), `list_tasks`, `add_task`, `update_task`, `add_event`, plus `send_tasks`, `list_replies`, `ack_replies`.
- REST with `Authorization: Bearer <CONNECTOR_TOKEN>`: `POST /api/connector/assistant {"text": "..."}`, `GET /api/connector/tasks?status=open&who=Praveen`, `POST /api/connector/add_task`, `/update_task`, `/add_event`. Signed-in Desk: `POST /api/bot/assistant`.

## Health check (is everything working?)

`server/scripts/check-desk.mjs` tests every feature and prints PASS / FAIL / WARN / SKIP for each.

```bash
npm run check                                   # self-test: real server, throwaway database, fake WhatsApp + AI – safe, free
npm run check -- --live https://desk.phmgindia.com   # live server, read-only, plus whether the Meta / OpenAI / Anthropic / MongoDB keys work
npm run check -- --config                       # only check server/.env
```

The self-test covers the server and Desk screen files, login and security, the data API and live updates, AI suggestions, sending from Desk (24-hour window and template), team replies (rules, AI, buttons, remark, voice, duplicates, unknown numbers), Piyush's assistant (commands, add / update / hand over / calendar / delete / chat / memory / voice / swipe-reply / follow-up / failed sends), the schedule, and the REST and MCP connectors. Exit code 1 means something failed; add `--verbose` for details. For the template check in `--live`, add `WA_WABA_ID` to the .env file.

## Moving Piyush's data across

1. Export each collection from the claude.ai Desk (Claude can do this) as `matters.json`, `events.json`, `posts.json`, `netev.json`, `netppl.json` and `config.json`. Each file is an array of records with an `id`.
2. `cd server && node scripts/import-data.mjs ../export`
3. The import replaces records with the same id, so it can be re-run on go-live day.

## claude.ai connector (optional)

To let the claude.ai-hosted Desk, or Claude itself, use the bot, add a custom connector in claude.ai with the URL `PUBLIC_URL/mcp/<CONNECTOR_TOKEN>`. Tools: `send_tasks`, `list_replies`, `ack_replies`. The same actions are available as plain REST under `/api/connector/*`, with `Authorization: Bearer <CONNECTOR_TOKEN>`.

## Updating the Desk UI later

When Desk is changed on claude.ai, download its `index.html` and run:

```bash
npm run sync-desk -- path/to/index.html
npm run build
```

## Deploy

### On Vercel
`vercel.json` makes Vercel build the root `Dockerfile` as one container (preset **Container**) and calls `/api/cron` every 5 minutes.
1. Import the repo, choose Application Preset **Container** (not "Services", not client/server separately), root `./`.
2. Environment Variables: everything from `server/.env`, plus `SCHEDULER=cron`, `WEBHOOK_SYNC=true` and a long random `CRON_SECRET`. Leave `PORT` out (the image listens on 80, as Vercel expects) or set `PORT=80`.
3. Deploy, then set `PUBLIC_URL` to the production address (or your domain) and redeploy; point Meta's webhook to `PUBLIC_URL/whatsapp/webhook`.
4. Check: `npm run check -- --live https://<your address>`.

On Vercel the server sleeps when idle: the schedule runs from Vercel Cron (calendar pings are up to 5 minutes coarse), each WhatsApp message is finished before Meta is answered, and open Desk screens also pick up changes made by other server instances (the server checks the database every 3 seconds while a screen is open).

### Elsewhere

- **Docker:** `docker build -t piyush-desk . && docker run -p 8080:8080 --env-file server/.env piyush-desk`
- **Any Node host** (Render, Railway, a VPS with PM2): run `npm run setup && npm run build && npm start` behind HTTPS. Meta requires HTTPS for the webhook.

## Security notes

- One user (Piyush), password sign-in, sessions signed with `JWT_SECRET`. Login is rate-limited.
- Every webhook call is checked against `WA_APP_SECRET`; without it, the server logs a warning at start.
- Connector and MCP access need `CONNECTOR_TOKEN`; wrong paths return 404.
- Only Piyush's number can instruct the assistant. Messages from numbers not in Desk's phone book are kept for review and never change tasks except through the reply rules for the tasks sent to that number.
- Strict Content-Security-Policy; the page only talks to its own server.
