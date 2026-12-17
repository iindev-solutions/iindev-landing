# iindev brief gate

Cloudflare Worker для формы на /brief/: проверяет Turnstile, ограничивает частоту запросов и передаёт заявку в Google Apps Script.

Публичная часть: sitekey Turnstile `0x4AAAAAAG0e5DYkU45PQgiE`, домены `iindev.xyz` и `localhost`.
Секрет Turnstile и адрес GAS лежат в переменных Worker: `TURNSTILE_SECRET` (secret), `GAS_URL`, `TURNSTILE_HOSTNAMES`, `ALLOWED_ORIGINS`.

Деплой из этой папки: `npx wrangler deploy`. Секрет: `npx wrangler secret put TURNSTILE_SECRET`.
Лимит: 8 запросов в минуту с одного IP (binding `BRIEF_RATE_LIMIT`).
