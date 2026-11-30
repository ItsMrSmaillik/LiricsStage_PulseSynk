import { defineAddon, getWaveAnalyser } from '@pulsesync/addon-sdk'
import addonConfig from '../addon.config.mjs'
import { settings } from './settings'
import { startStage } from './scene'

const FULLSCREEN = '[data-test-id="FULLSCREEN_PLAYER_MODAL"]'
const COVER = '.FullscreenPlayerDesktopPoster_cover__CDmhM'
// TODO: сюда нужен селектор блока с текстом песни в полноэкранном режиме.
// Пока пусто: сцена показывается в любом полном экране.
const LYRICS_SELECTOR = ''

export default defineAddon({
    id: addonConfig.id,
    settings,
    start(api: any) {
        let stage: ReturnType<typeof startStage> | null = null
        let host: HTMLDivElement | null = null
        let timer = 0

        const check = () => {
            const fs = document.querySelector(FULLSCREEN) as HTMLElement | null
            const lyricsOk = !settings.store.onlyWithLyrics || !LYRICS_SELECTOR || !!fs?.querySelector(LYRICS_SELECTOR)
            const show = !!fs && settings.store.enabled && lyricsOk
            if (show && !stage && fs) {
                host = document.createElement('div')
                host.style.cssText = 'position:absolute;inset:0;z-index:0;pointer-events:none'
                fs.prepend(host)
                stage = startStage(host, () => getWaveAnalyser(), () => ({ lasers: settings.store.lasers, strobes: settings.store.strobes }))
            }
            if (!show && stage) {
                stage.destroy()
                host?.remove()
                stage = null
                host = null
            }
            if (stage) {
                const el = document.querySelector(COVER)
                const img = el instanceof HTMLImageElement ? el : el?.querySelector('img')
                stage.setCover(img ?? null)
            }
        }
        const schedule = () => {
            if (timer) return
            timer = window.setTimeout(() => {
                timer = 0
                check()
            }, 250)
        }

        const mo = new MutationObserver(schedule)
        mo.observe(document.body, { childList: true, subtree: true })
        api.onCleanup(() => {
            mo.disconnect()
            clearTimeout(timer)
            stage?.destroy()
            host?.remove()
        })
        check()
    },
})
