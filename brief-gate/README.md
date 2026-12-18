# iindev brief gate

Cloudflare Worker для формы на /brief/: проверяет Turnstile, ограничивает частоту запросов и передаёт заявку в Google Apps Script.

Публичная часть: sitekey Turnstile `0x4AAAAAAG0e5DYkU45PQgiE`, домены `iindev.xyz` и `localhost`.
Секреты Worker: `TURNSTILE_SECRET` и `GAS_URL` (адрес рабочего развёртывания Apps Script, не хранится в репозитории). Переменные: `TURNSTILE_HOSTNAMES`, `ALLOWED_ORIGINS`.

Деплой из этой папки: `npx wrangler deploy`. Секрет: `npx wrangler secret put TURNSTILE_SECRET`.
Лимит: 8 запросов в минуту с одного IP (binding `BRIEF_RATE_LIMIT`).

KV `BRIEF_LOG` хранит журнал принятых заявок: ключ `lead:<ms>`, внутри время и SHA-256-хэши контакта и сообщения. Нужен, чтобы отличать заявки через форму от прямых POST в старый Apps Script.

Важно: старый URL Apps Script остаётся доступен, пока его деплойка не архивирована. Форма шлёт заявки только через этот Worker.