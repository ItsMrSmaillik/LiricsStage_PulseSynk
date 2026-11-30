// @ts-nocheck
import * as THREE from 'three'

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))

export function startStage(host, getAnalyser, getOpts = () => ({})) {
    const ren = new THREE.WebGLRenderer({ antialias: true })
    ren.setPixelRatio(Math.min(devicePixelRatio, 1.5))
    host.appendChild(ren.domElement)
    ren.domElement.style.cssText = 'width:100%;height:100%;display:block'
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x020205)
    scene.fog = new THREE.FogExp2(0x020205, 0.014)
    const cam = new THREE.PerspectiveCamera(55, 1, 0.1, 250)
    const resize = () => {
        const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight
        ren.setSize(w, h, false)
        cam.aspect = w / h
        cam.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(host)
    resize()

    const fl = new THREE.Mesh(new THREE.PlaneGeometry(90, 60).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x06060b }))
    fl.position.z = 8
    scene.add(fl)
    ;[[8, 1.5], [8.6, -1]].forEach(([y, z]) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(18, 0.2, 0.2), new THREE.MeshBasicMaterial({ color: 0x22222e }))
        m.position.set(0, y + 0.3, z)
        scene.add(m)
    })
    const gtc = document.createElement('canvas')
    gtc.width = gtc.height = 64
    {
        const x = gtc.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32)
        g.addColorStop(0, 'rgba(255,255,255,1)')
        g.addColorStop(0.3, 'rgba(255,255,255,.35)')
        g.addColorStop(1, 'rgba(255,255,255,0)')
        x.fillStyle = g
        x.fillRect(0, 0, 64, 64)
    }
    const gt = new THREE.CanvasTexture(gtc)
    const add = THREE.AdditiveBlending
    const GB = [0, 1, 2].map(n => {
        const c = document.createElement('canvas')
        c.width = c.height = 128
        const x = c.getContext('2d')
        x.fillStyle = n ? '#141414' : '#fff'
        x.fillRect(0, 0, 128, 128)
        x.fillStyle = '#fff'
        if (n == 1) for (let i = 0; i < 8; i++) x.fillRect(i * 16, 0, 8, 128)
        if (n == 2) for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) { x.beginPath(); x.arc(i * 16 + 8, j * 21 + 10, 5, 0, 6.3); x.fill() }
        const t = new THREE.CanvasTexture(c)
        t.wrapS = t.wrapT = THREE.RepeatWrapping
        return t
    })
    const mkSprite = () => new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, blending: add, depthWrite: false, transparent: true }))
    function mkBeam(len, ang) {
        const g = new THREE.ConeGeometry(Math.tan(ang) * len, len, 24, 1, true)
        g.translate(0, -len / 2, 0)
        g.rotateX(-Math.PI / 2)
        const p = g.attributes.position, col = new Float32Array(p.count * 3)
        for (let i = 0; i < p.count; i++) { const k = 1 - 0.85 * clamp(p.getZ(i) / len); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k }
        g.setAttribute('color', new THREE.BufferAttribute(col, 3))
        return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, alphaMap: GB[0], transparent: true, opacity: 0, blending: add, depthWrite: false, side: THREE.DoubleSide }))
    }
    function fx(x, y, z, len, ang, o) {
        const pv = new THREE.Object3D()
        pv.position.set(x, y, z)
        const b = mkBeam(len, ang), s = mkSprite()
        s.scale.set(0.9, 0.9, 1)
        pv.add(b, s)
        scene.add(pv)
        return { pv, b, s, ...o }
    }
    const spots = [], washes = [], pars = [], strobes = [], lasers = [], smoke = []
    for (let i = 0; i < 6; i++) spots.push(fx((i - 2.5) * 2.6, 8, 1.5, 18, 0.07, { i }))
    for (let i = 0; i < 4; i++) washes.push(fx((i - 1.5) * 3.4, 8.6, -1, 14, 0.22, { i }))
    const solo = fx(0, 8.2, 0.5, 18, 0.05, { i: 0 })
    for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) pars.push(fx(sd * 8.5, 0.5, -2.4 + i * 1.6, 9, 0.15, { sd, i }))
    ;[-4, 0, 4].forEach(x => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.3, 0.5), new THREE.MeshBasicMaterial({ color: 0x444455 }))
        m.position.set(x, 0.15, -3)
        scene.add(m)
        const s = mkSprite()
        s.position.set(x, 0.7, -3)
        scene.add(s)
        strobes.push(s)
    })
    const NR = 24
    ;[-2, 2].forEach(x => {
        const rays = []
        for (let k = 0; k < NR; k++) {
            const g = new THREE.BufferGeometry()
            g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3))
            const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x20ff60, blending: add, transparent: true, opacity: 0.9 }))
            l.position.set(x, 0.3, -3)
            l.visible = false
            scene.add(l)
            rays.push(l)
        }
        lasers.push({ rays })
    })
    for (let i = 0; i < 46; i++) {
        const s = mkSprite(), z = 7 + Math.random() * 6
        s.position.set(Math.random() * 34 - 17, 0.6 + Math.random() * 3, Math.random() * 16 - 6)
        s.scale.set(z, z * 0.6, 1)
        s.userData = { sx: (Math.random() - 0.5) * 0.5, i }
        scene.add(s)
        smoke.push(s)
    }
    // экран сзади
    const SC = document.createElement('canvas')
    SC.width = 1024
    SC.height = 512
    const sx = SC.getContext('2d'), stex = new THREE.CanvasTexture(SC)
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), new THREE.MeshBasicMaterial({ map: stex, fog: false }))
    scr.position.set(0, 5.2, -4.2)
    scene.add(scr)
    const frm = new THREE.Mesh(new THREE.PlaneGeometry(14.4, 7.4), new THREE.MeshBasicMaterial({ color: 0x0a0a10 }))
    frm.position.set(0, 5.2, -4.3)
    scene.add(frm)

    let pal = [0xff2d7a, 0x2d8bff, 0xa64dff].map(c => new THREE.Color(c))
    const hex = c => '#' + c.getHexString()
    let coverSrc = ''
    function fromImg(img) {
        const c = document.createElement('canvas')
        c.width = c.height = 24
        const x = c.getContext('2d')
        x.drawImage(img, 0, 0, 24, 24)
        const d = x.getImageData(0, 0, 24, 24).data, bins = Array.from({ length: 12 }, () => ({ w: 0, h: 0 })), hsl = {}
        for (let i = 0; i < d.length; i += 4) {
            new THREE.Color(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255).getHSL(hsl)
            const w = hsl.s * (1 - Math.abs(hsl.l - 0.5) * 2), b = bins[Math.min(11, (hsl.h * 12) | 0)]
            b.w += w
            b.h += w * hsl.h
        }
        const top = bins.filter(b => b.w > 0).sort((a, b) => b.w - a.w).slice(0, 3)
        if (!top.length) return
        pal = top.map(b => new THREE.Color().setHSL(b.h / b.w, 1, 0.55))
        while (pal.length < 3) pal.push(pal[0].clone().offsetHSL(0.15 * pal.length, 0, 0))
    }
    function setCover(img) {
        if (!img || !img.src || img.src === coverSrc) return
        coverSrc = img.src
        const im = new Image()
        im.crossOrigin = 'anonymous'
        im.onload = () => { try { fromImg(im) } catch (e) {} }
        im.src = img.src
    }

    // звук и настроение
    const S = { beat: 0, drop: 0, level: 0.4, build: 0, elec: 0, n: 0 }
    let ad = null, eF = 0, eS = 0, bF = 0, hF = 0, lastB = 0, lastD = 0
    function audio(t, dt) {
        const an = getAnalyser()
        const real = an && an.isAvailable && an.isAvailable()
        if (real) {
            if (!ad || ad.length !== an.frequencyBinCount) ad = new Uint8Array(an.frequencyBinCount)
            an.getByteFrequencyData(ad)
            const N = ad.length
            const av = (a, b) => {
                const i0 = Math.floor(a * N / 256), i1 = Math.max(i0 + 1, Math.floor(b * N / 256))
                let s = 0
                for (let i = i0; i < i1; i++) s += ad[i]
                return s / (i1 - i0) / 255
            }
            const bass = av(1, 6), hi = av(40, 120), e = (bass * 1.2 + av(6, 40)) / 2.2
            eF += (e - eF) * Math.min(1, dt * 1.5)
            eS += (e - eS) * Math.min(1, dt * 0.15)
            hF += (hi - hF) * Math.min(1, dt * 0.5)
            if (bass > bF * 1.3 && bass > 0.5 && t - lastB > 0.3) { S.beat = 1; S.n++; lastB = t }
            bF += (bass - bF) * Math.min(1, dt * 3)
            S.level = clamp((eF - 0.15) * 1.6)
            S.build = clamp((eF - eS) * 5)
            S.elec += (clamp((hF - 0.25) * 5) * (bF > 0.5 ? 1 : 0.4) - S.elec) * Math.min(1, dt * 0.5)
            if (e - eF > 0.3 && S.level > 0.55 && S.elec > 0.4 && t - lastD > 20) { S.drop = 1; lastD = t }
        } else {
            const bt = t * 70 / 60, pos = bt % 64, fr = bt % 1
            S.n = Math.floor(bt)
            S.beat = Math.max(S.beat, 0.3 * Math.exp(-fr * 6) * (fr < 0.5 ? 1 : 0))
            const tl = 0.25, te = 0
            S.level += (tl - S.level) * Math.min(1, dt * 2)
            S.elec += (te - S.elec) * Math.min(1, dt * 1.5)
            S.build = 0
            ;
        }
        S.beat *= Math.exp(-dt * 7)
        S.drop *= Math.exp(-dt * 1.6)
    }
    const Wt = { solo: 0, spot: 0, par: 0, wash: 0, laser: 0 }, WH = new THREE.Color(1, 1, 1), tmp = new THREE.Color()
    function paint(f, c, I, op, sz) {
        tmp.copy(c).lerp(WH, S.drop * 0.6)
        f.b.material.color.copy(tmp)
        f.b.material.opacity = I * op
        f.s.material.color.copy(tmp)
        f.s.material.opacity = I
        f.s.scale.setScalar(sz * (0.5 + I))
    }
    function spotAim(i, t, ph, pat) {
        const k = i - 2.5
        if (pat == 0) return [k * 2.4 + Math.sin(ph + i * 0.8) * 3, 1, 2 + Math.cos(ph * 0.6 + i) * 3]
        if (pat == 1) return [k * (1 + (Math.sin(ph * 0.5) * 0.5 + 0.5) * 3.5), 0, 3]
        if (pat == 2) return [-k * 2.6 + Math.sin(ph * 0.7) * 2, 0, 4]
        if (pat == 3) return [k * (1 + Math.sin(ph * 0.6) * 1.5), 7 + Math.sin(ph + i) * 2, 9]
        return [(((i * 37 + Math.floor(t * ph * 0.5) * 13) % 10) - 5) * 1.2, 0, 2 + (i % 3) * 2]
    }
    function laserDir(m, k, j, ph) {
        const u = k / (NR - 1) - 0.5, s = j ? -1 : 1
        if (m == 0) { const a = u * (0.9 + 0.5 * Math.sin(ph * 0.5)); return [(Math.sin(a) + Math.sin(ph) * 0.3) * s, 0.45 + 0.25 * Math.sin(ph * 0.7), Math.cos(a)] }
        if (m == 1) { const a = Math.sin(ph * 0.8 + j * 3) * 0.9; return [Math.sin(a), 0.35 + 0.3 * Math.sin(ph * 0.4), Math.cos(a)] }
        if (m == 2) { const f = k / NR * 6.283 + ph * 1.3; return [Math.cos(f) * 0.45, 0.75 + Math.sin(f) * 0.45, 1] }
        const a = Math.sin(ph * 0.6 + j) * 0.8
        return [Math.sin(a), 0.05 + (k / (NR - 1)) * 1.1, Math.cos(a)]
    }
    const LC = [0x20ff60, 0xff2040, 0x30a0ff, 0xb040ff]
    let lAcc = 0
    function drawScreen(t) {
        const c = sx
        c.fillStyle = 'rgba(0,0,0,.18)'
        c.fillRect(0, 0, 1024, 512)
        for (let k = 0; k < 4; k++) {
            c.strokeStyle = hex(pal[k % 3]); c.lineWidth = 6 + S.beat * 10; c.globalAlpha = 0.8
            c.beginPath(); c.arc(512, 256, 40 + ((t * 60 + k * 70) % 280) + S.beat * 30, 0, 6.283); c.stroke()
        }
        c.globalAlpha = 1
        for (let i = 0; i < 32; i++) {
            const h = 20 + (Math.sin(t * 3 + i * 0.7) * 0.5 + 0.5) * 140 * (0.3 + S.level) + S.beat * 60
            c.fillStyle = hex(pal[i % 3]); c.fillRect(i * 32 + 4, 512 - h, 24, h)
        }
        stex.needsUpdate = true
    }

    let last = 0, raf = 0, alive = true
    function loop(ms) {
        if (!alive) return
        const t = ms / 1000, dt = Math.min(0.1, t - last)
        last = t
        audio(t, dt)
        const lv = S.level, el = S.elec, sp = 0.2 + lv * 0.8, ph = t * sp, calm = clamp((0.42 - lv) / 0.25), k2 = Math.min(1, dt * 1.5)
        const tg = { solo: calm, spot: (1 - calm) * (1 - el * 0.7), par: (1 - calm) * (0.5 + 0.5 * lv), wash: 0.15 + 0.6 * (1 - calm), laser: (1 - calm) * el * clamp((lv - 0.3) * 2) }
        for (const k in Wt) Wt[k] += (tg[k] - Wt[k]) * k2
        const pat = Math.floor(t / 16) % (lv > 0.65 ? 4 : 2), n = S.n, sm = lv > 0.5 ? Math.floor(n / 32) % 6 : 0, gb = lv > 0.5 ? Math.floor(n / 24) % 3 : 0, pt = Math.floor(n / 32) % 2
        GB[1].offset.x = GB[2].offset.x = t * 0.15
        spots.forEach(f => {
            const i = f.i
            let a = spotAim(i, t, ph, pat)
            if (sm > 0 && pt) a = [Math.sin(ph * 0.6) * 4, 0, 2 + Math.cos(ph * 0.4) * 3]
            const kk = Math.min(1, dt * (0.8 + lv * 1.2)); f.ax = f.ax ?? a[0]; f.ay = f.ay ?? a[1]; f.az = f.az ?? a[2]; f.ax += (a[0] - f.ax) * kk; f.ay += (a[1] - f.ay) * kk; f.az += (a[2] - f.az) * kk; f.pv.lookAt(f.ax, f.ay, f.az)
            const bi = n % 10 < 6 ? n % 10 : 10 - n % 10
            const tg1 = sm == 0 ? 1 : sm == 1 ? (Math.floor(Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 6) == i ? 1 : 0) : sm == 2 ? (i == n % 6 ? 1 : 0) : sm == 3 ? (i == bi ? 1 : 0) : sm == 4 ? ((i + n) % 2 ? 0 : 1) : ((i == 2 - n % 3 || i == 3 + n % 3) ? 1 : 0)
            f.on = (f.on || 0) + (tg1 - (f.on || 0)) * Math.min(1, dt * (sm == 0 ? 3 : 6))
            const wd = clamp(1 + Math.sin(ph * 0.3 + i) * 0.4 + S.drop * 0.6 - S.build * 0.3, 0.4, 2.6)
            f.wd = (f.wd || 1) + (wd - (f.wd || 1)) * Math.min(1, dt * 2); f.b.scale.set(f.wd, f.wd, 1)
            f.b.material.alphaMap = GB[gb]
            paint(f, pal[i % 3], clamp(((0.25 + 0.45 * lv + 0.2 * S.beat) * Wt.spot + S.drop * 0.8) * f.on), 0.26, 0.9)
        })
        solo.pv.lookAt(Math.sin(t * 0.15) * 1.5, 0, 0)
        paint(solo, pal[1], clamp((0.7 + 0.3 * Math.sin(t * 0.8)) * Wt.solo), 0.3, 1.2)
        washes.forEach(f => {
            f.pv.lookAt(Math.sin(t * 0.3 + f.i) * 4, 0, 2 + Math.cos(t * 0.2 + f.i) * 2)
            paint(f, pal[(f.i + 1) % 3], clamp((0.3 + 0.4 * S.beat + 0.4 * S.build) * Wt.wash + S.drop * 0.4), 0.12, 1.6)
        })
        const pp = Math.floor(t / 4) % 3
        pars.forEach(f => {
            const on = pp == 0 ? (Math.sin(ph * 3 - f.i * 1.1) > 0.2 ? 1 : 0.15) : pp == 1 ? ((Math.floor(ph * 2) + (f.sd > 0 ? 1 : 0)) % 2 ? 1 : 0.15) : 0.2 + S.beat
            f.pv.lookAt(-f.sd * (1.5 + Math.sin(ph + f.i) * 2), 9, f.pv.position.z + Math.sin(ph * 0.8 + f.i) * 3)
            paint(f, pal[(f.i + (f.sd > 0 ? 1 : 0)) % 3], clamp(on * (0.4 + 0.6 * lv) * Wt.par + S.beat * 0.3 * Wt.par), 0.2, 0.8)
        })
        let st = S.drop > 0.1 ? (Math.floor(t * 10) % 2) * S.drop * 0.6 : 0
        if (S.build > 0.6 && el > 0.5) st = Math.max(st, (Math.floor(t * (6 + S.build * 6)) % 2) * 0.4 * S.build)
        if (getOpts().strobes === false) st = 0
        strobes.forEach(s => { s.material.opacity = st; s.scale.setScalar(3 + st * 9) })
        lAcc += dt * (0.3 + lv * 0.7)
        const lon = getOpts().lasers !== false && (Wt.laser > 0.25 || S.drop > 0.3), m = Math.floor(t / 10) % 4, la = clamp(0.3 + Wt.laser * 0.5 + S.drop * 0.5)
        lasers.forEach((L, j) => L.rays.forEach((l, k) => {
            l.visible = lon && (m != 1 || k == 0)
            if (!l.visible) return
            const d = laserDir(m, k, j, lAcc), nn = 60 / Math.hypot(d[0], d[1], d[2]), p = l.geometry.attributes.position.array
            p[3] = d[0] * nn; p[4] = d[1] * nn; p[5] = d[2] * nn
            l.geometry.attributes.position.needsUpdate = true
            l.material.color.setHex(LC[m]); l.material.opacity = la
        }))
        smoke.forEach(s => {
            s.position.x += s.userData.sx * dt
            if (s.position.x > 18) s.position.x = -18
            if (s.position.x < -18) s.position.x = 18
            s.material.color.copy(pal[s.userData.i % 3]).lerp(WH, 0.5)
            s.material.opacity = 0.03 + 0.05 * lv + 0.06 * S.beat + 0.05 * S.drop
        })
        const a = Math.PI / 2 + Math.sin(t * 0.12) * 1.2
        cam.position.set(22 * Math.cos(a), 4 + Math.sin(t * 0.07), 22 * Math.sin(a))
        cam.lookAt(0, 4.5, 0)
        drawScreen(t)
        ren.render(scene, cam)
        raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return {
        setCover,
        destroy() {
            alive = false
            cancelAnimationFrame(raf)
            ro.disconnect()
            scene.traverse(o => { o.geometry?.dispose?.(); o.material?.dispose?.() })
            ren.dispose()
            ren.domElement.remove()
        },
    }
}
