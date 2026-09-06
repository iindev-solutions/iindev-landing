export const SITE = {
  name: 'iindev',
  url: 'https://iindev.xyz',
  ogImage: '/assets/og-image.jpg',
  logo: '/assets/favicon.svg',
  description:
    'Веб-разработка, AI-автоматизация, SEO и Telegram-боты. Лендинги от 30 000 ₽. Запуск за 2 недели, код и доступы - ваши.',
  locale: 'ru_RU',
  telegram: 'https://t.me/iindev',
  email: 'iindev@tuta.io',
  analytics: {
    enabled: true,
    domain: 'iindev.xyz',
    endpoint: 'https://plausible.io',
  },
} as const;

export const NAV = [
  { href: '/#work', label: 'Работы' },
  { href: '/#about', label: 'О нас' },
  { href: '/#services', label: 'Услуги' },
  { href: '/brief', label: 'Бриф' },
] as const;
