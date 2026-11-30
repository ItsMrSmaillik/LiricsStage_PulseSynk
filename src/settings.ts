import { defineAddonSettings, SettingType } from '@pulsesync/addon-sdk'

export const settings = defineAddonSettings([
    {
        title: 'Основные',
        items: {
            enabled: { type: SettingType.BOOLEAN, name: 'Включить сцену света', default: true },
            onlyWithLyrics: { type: SettingType.BOOLEAN, name: 'Только когда открыт текст песни', default: true },
            lasers: { type: SettingType.BOOLEAN, name: 'Лазеры', default: true },
            strobes: { type: SettingType.BOOLEAN, name: 'Стробы', default: true },
        },
    },
])
