import sharp from 'sharp'

type RGB = { r: number; g: number; b: number }

function rgbToHsv(r: number, g: number, b: number) {
    r /= 255
    g /= 255
    b /= 255
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    const d = max - min

    let h = 0
    const s = max === 0 ? 0 : d / max
    const v = max

    if (d !== 0) {
        switch (max) {
            case r:
                h = (g - b) / d + (g < b ? 6 : 0)
                break
            case g:
                h = (b - r) / d + 2
                break
            case b:
                h = (r - g) / d + 4
                break
        }
        h /= 6
    }

    return { h: h * 360, s, v }
}

function hsvToRgb(h: number, s: number, v: number) {
    h /= 360
    const i = Math.floor(h * 6)
    const f = h * 6 - i
    const p = v * (1 - s)
    const q = v * (1 - f * s)
    const t = v * (1 - (1 - f) * s)

    let r = 0,
        g = 0,
        b = 0
    switch (i % 6) {
        case 0:
            r = v
            g = t
            b = p
            break
        case 1:
            r = q
            g = v
            b = p
            break
        case 2:
            r = p
            g = v
            b = t
            break
        case 3:
            r = p
            g = q
            b = v
            break
        case 4:
            r = t
            g = p
            b = v
            break
        case 5:
            r = v
            g = p
            b = q
            break
    }

    return {
        r: Math.round(r * 255),
        g: Math.round(g * 255),
        b: Math.round(b * 255)
    }
}

async function extractVibrantColor(imagePath: string) {
    const { data } = await sharp(imagePath, { pages: 1 })
        .resize(64, 64, { fit: 'cover', position: 'center' })
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true })

    type ColorData = { r: number; g: number; b: number; h: number; s: number; v: number }
    const colors: ColorData[] = []

    for (let i = 0; i < data.length; i += 4) {
        // Transparent pixels still have a color, but nobody sees it
        if (data[i + 3] < 128) continue

        const r = data[i],
            g = data[i + 1],
            b = data[i + 2]
        const hsv = rgbToHsv(r, g, b)
        colors.push({ r, g, b, ...hsv })
    }

    const vibrant = colors.filter((c) => c.s > 0.25 && c.v > 0.15)

    if (vibrant.length < 10) {
        const flat = await sharp(imagePath, { pages: 1 })
            .flatten({ background: '#808080' })
            .png()
            .toBuffer()
        const { dominant } = await sharp(flat).stats()
        const hsv = rgbToHsv(dominant.r, dominant.g, dominant.b)
        const boosted = hsvToRgb(
            hsv.h,
            Math.min(1, hsv.s * 1.4),
            Math.max(0.4, Math.min(0.8, hsv.v))
        )
        return boosted
    }

    const buckets: ColorData[][] = Array.from({ length: 24 }, () => [])

    for (const c of vibrant) {
        const idx = Math.floor(c.h / 15) % 24
        buckets[idx].push(c)
    }

    let bestIdx = 0
    let bestScore = 0

    for (let i = 0; i < 24; i++) {
        const score = buckets[i].reduce((sum, c) => sum + c.s * c.s * (0.3 + c.v * 0.7), 0)
        if (score > bestScore) {
            bestScore = score
            bestIdx = i
        }
    }

    const candidates = [
        ...buckets[(bestIdx + 23) % 24],
        ...buckets[bestIdx],
        ...buckets[(bestIdx + 1) % 24]
    ]

    candidates.sort((a, b) => b.s - a.s)

    const topN = Math.max(1, Math.ceil(candidates.length * 0.15))
    const top = candidates.slice(0, topN)

    let sinSum = 0,
        cosSum = 0,
        sSum = 0,
        vSum = 0
    for (const c of top) {
        const hRad = (c.h * Math.PI) / 180
        sinSum += Math.sin(hRad)
        cosSum += Math.cos(hRad)
        sSum += c.s
        vSum += c.v
    }

    let avgH = (Math.atan2(sinSum, cosSum) * 180) / Math.PI
    if (avgH < 0) avgH += 360

    const avgS = Math.min(1, (sSum / topN) * 1.25)
    const avgV = Math.max(0.5, Math.min(0.85, vSum / topN))

    return hsvToRgb(avgH, avgS, avgV)
}

function toHex({ r, g, b }: RGB) {
    return '#' + [r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')
}

function lightenIfDark({ r, g, b }: RGB) {
    const brightness = (r * 299 + g * 587 + b * 114) / 1000
    if (brightness >= 75) return { r, g, b }
    return { r: Math.min(255, r + 60), g: Math.min(255, g + 60), b: Math.min(255, b + 60) }
}

/**
 * Picks the site's colors from the avatar.
 * Only the first frame is used, so animated avatars work too.
 */
export async function getAccentColors(imagePath: string) {
    const vibrant = await extractVibrantColor(imagePath)
    return { themeColor: toHex(vibrant), accentColor: toHex(lightenIfDark(vibrant)) }
}
