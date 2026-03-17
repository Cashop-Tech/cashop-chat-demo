import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import * as Localization from 'expo-localization'

import zh from './locales/zh.json'
import en from './locales/en.json'
import ja from './locales/ja.json'
import de from './locales/de.json'
import fr from './locales/fr.json'
import it from './locales/it.json'
import es from './locales/es.json'
import tr from './locales/tr.json'

const resources = {
  zh: { translation: zh },
  en: { translation: en },
  ja: { translation: ja },
  de: { translation: de },
  fr: { translation: fr },
  it: { translation: it },
  es: { translation: es },
  tr: { translation: tr },
}

const deviceLanguage = Localization.getLocales()[0]?.languageCode ?? 'zh'
const supportedLangs = Object.keys(resources)
const defaultLang = supportedLangs.includes(deviceLanguage) ? deviceLanguage : 'zh'

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: defaultLang,
    fallbackLng: 'zh',
    interpolation: {
      escapeValue: false,
    },
  })

export default i18n
