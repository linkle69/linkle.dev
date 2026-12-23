import sharp from 'sharp'
import { readdir } from 'fs/promises'

const avatarFile = (await readdir('./src')).find((file) => file.startsWith('avatar.'))

if (!avatarFile) {
    throw new Error('No avatar file found in src/ (expected avatar.png, avatar.gif, avatar.webp, etc.)')
}

// These images are static, so only the first frame of an animated avatar is used
const avatar = sharp(`./src/${avatarFile}`)
const background = '#23272A'

// Small palette PNGs
const png = { palette: true, quality: 90, dither: 0, effort: 10, compressionLevel: 9 }

// Browser tabs and search results
await avatar.clone().resize(48, 48).png(png).toFile('./public/favicon.png')

// Phone home screens, which don't support transparency
await avatar
    .clone()
    .resize(180, 180)
    .flatten({ background })
    .png(png)
    .toFile('./public/apple-touch-icon.png')

// Link previews
await avatar
    .clone()
    .resize(512, 512)
    .flatten({ background })
    .jpeg({ quality: 80, mozjpeg: true })
    .toFile('./public/share.jpg')

// 88x31 button: the darkened avatar with "LINKLE" on top. The text is drawn as a path,
// so it doesn't depend on the fonts installed where the site is built
const overlay = `<svg xmlns="http://www.w3.org/2000/svg" width="88" height="31">
    <path fill="#0c0d0e" fill-opacity=".6" d="M0 0h88v31H0z"/>
    <path fill="#fff" d="M12.2 20.9V20h1.4V9.9h-1.5V9h4.8v1h-1.2v10h4.8v-2.1h1.4V21ZM26 20h1.7v1h-5v-1h1.5V10h-1.5V9h5v1H26Zm3.1 1v-1h1.2V10h-1.2V9h3.2l6.7 9.1V10h-1.7V9h4.4v1H40v11h-1.3l-6.9-9.2V20h1.6v.9Zm14 0v-1h1.3V10h-1.3V9h4.7v1h-1.3v4l4.3-4h-1V9h4.1v1h-1.1l-5.1 4.4 5.6 5.6h1.4v1h-3.3l-4.9-5.2V20h1.3v1Zm11.9-.1V20h1.4V10h-1.3V9h4.7v1h-1.3v10h4.8v-2.1h1.4V21Zm10.6 0V20h1.6V10h-1.5V9h9.9v2.6h-1.5V10H69v4h3.5v-2h1.4v4.3h-1.4V15H69v5h5.2v-1.9h1.5V21Z"/>
</svg>`

await avatar
    .clone()
    .resize(88, 31, { fit: 'fill' })
    .flatten({ background: '#464e54' })
    .composite([{ input: Buffer.from(overlay) }])
    .removeAlpha()
    .png(png)
    .toFile('./public/button.png')
