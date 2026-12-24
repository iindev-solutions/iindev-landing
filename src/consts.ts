export const SITE = {
  name: 'iindev',
  url: 'https://iindev.xyz',
  ogImage: '/assets/og-image.jpg',
  logo: '/assets/web-app-manifest-512x512.png',
  description:
    'Разработка сайтов, Telegram-ботов и автоматизация процессов. Лендинг от 5 000 ₽, смета и сроки до старта, код и доступы остаются вам.',
  locale: 'ru_RU',
  telegram: 'https://t.me/iindev',
  email: 'iindev@tuta.io',
  priceRange: 'от 5 000 ₽',
  analytics: {
    enabled: true,
    domain: 'iindev.xyz',
    endpoint: 'https://plausible.io',
  },
} as const;

export type NavItem = { href: string; label: string; reload?: boolean };

export const NAV: NavItem[] = [
  { href: '/works/', label: 'Работы' },
  { href: '/about/', label: 'О нас' },
  { href: '/services/', label: 'Услуги' },
  { href: '/solutions/', label: 'Решения' },
  { href: '/contacts/', label: 'Контакты' },
  { href: '/game/', label: 'Игра', reload: true },
];
