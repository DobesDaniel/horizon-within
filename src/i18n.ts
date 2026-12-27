import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

const en = {
  dashboard: 'Dashboard', 'vision-board': 'Vision Board', goals: 'Goal Tracker',
  challenges: 'Challenge Tracker', settings: 'Settings',
  home: 'Home', board: 'Board', targets: 'Goals', trials: 'Challenges',
  intro: 'Your workspace', explore: 'Explore your workspace',
  visionHint: 'Collect images, notes and ideas for your future.',
  goalHint: 'Set meaningful goals and track your progress.',
  challengeHint: 'Build a routine with daily check-ins.',
  empty: 'This section is a preview. Editing will be available in a later update.',
  preview: 'Preview', back: 'Back to dashboard', language: 'Language',
  theme: 'Appearance', light: 'Light', dark: 'Dark', system: 'System',
  accent: 'Accent color', teal: 'Teal', blue: 'Blue', violet: 'Violet',
  green: 'Green', amber: 'Amber', rose: 'Rose',
  workspace: 'Workspace', demo: 'Demo', local: 'Local',
  temporary: 'Demo settings reset on reload. Switching modes keeps each set of preferences separate.',
  localInfo: 'Settings are saved in this browser profile. Clearing site data removes them.',
  useLocal: 'Switch to Local', useDemo: 'Switch to Demo', resetDemo: 'Reset Demo',
  confirmReset: 'Reset Demo settings to English, System and Teal?',
  storageError: 'Local storage failed. Your previous settings are still active. Check browser permissions and try again.',
  restoreError: 'Could not restore the workspace. Demo is active. Check site permissions and reload to retry.',
  modeError: 'This browser could not remember your mode. Check site permissions.',
  navigation: 'Main navigation', skip: 'Skip to content',
}
const cs: typeof en = {
  dashboard: 'Přehled', 'vision-board': 'Nástěnka vizí', goals: 'Sledování cílů',
  challenges: 'Sledování výzev', settings: 'Nastavení',
  home: 'Přehled', board: 'Nástěnka', targets: 'Cíle', trials: 'Výzvy',
  intro: 'Tvůj prostor', explore: 'Prozkoumej svůj prostor',
  visionHint: 'Ukládej obrázky, poznámky a nápady do budoucna.',
  goalHint: 'Stanov si cíle a sleduj svůj pokrok.',
  challengeHint: 'Vytvoř si pravidelný režim s denními záznamy.',
  empty: 'Toto je náhled sekce. Úpravy budou dostupné v některé z dalších verzí.',
  preview: 'Náhled', back: 'Zpět na přehled', language: 'Jazyk',
  theme: 'Vzhled', light: 'Světlý', dark: 'Tmavý', system: 'Systémový',
  accent: 'Barva zvýraznění', teal: 'Tyrkysová', blue: 'Modrá', violet: 'Fialová',
  green: 'Zelená', amber: 'Jantarová', rose: 'Růžová',
  workspace: 'Pracovní prostor', demo: 'Demo', local: 'Místní',
  temporary: 'Nastavení dema se po obnovení stránky resetuje. Každý režim má vlastní nastavení.',
  localInfo: 'Nastavení se ukládá v tomto profilu prohlížeče. Vymazáním dat webu o něj přijdeš.',
  useLocal: 'Přejít do místního režimu', useDemo: 'Přejít do dema', resetDemo: 'Obnovit demo',
  confirmReset: 'Obnovit angličtinu, systémový vzhled a tyrkysovou barvu v demu?',
  storageError: 'Místní úložiště selhalo. Původní nastavení zůstává aktivní. Zkontroluj oprávnění a zkus to znovu.',
  restoreError: 'Pracovní prostor se nepodařilo načíst. Je aktivní demo. Zkontroluj oprávnění webu a obnov stránku.',
  modeError: 'Prohlížeč si nemohl zapamatovat režim. Zkontroluj oprávnění webu.',
  navigation: 'Hlavní navigace', skip: 'Přejít na obsah',
}
void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, cs: { translation: cs } },
  lng: 'en', fallbackLng: 'en', interpolation: { escapeValue: false },
})
export default i18n
