/** The colors come from the tokens, so the picture follows the design. */
const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

const SIZE = 1080
const MARGIN = 96

/** Splits a text into lines that fit. A single word that is too long stays on its own line. */
function wrap(context: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = []
  for (const word of text.split(' ')) {
    const line = lines.length ? lines[lines.length - 1] + ' ' + word : word
    if (lines.length && context.measureText(line).width <= width) lines[lines.length - 1] = line
    else lines.push(word)
  }
  return lines
}

/** Draws the progress of a goal. It carries a name and a percentage and never an amount. */
export async function drawShareCard(texts: {
  heading: string
  name: string
  progress: string
  footer: string
  ratio: number
}): Promise<Blob> {
  await Promise.all([
    document.fonts.load("700 96px 'Funnel Display'"),
    document.fonts.load("500 40px 'Funnel Sans'"),
  ])
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const context = canvas.getContext('2d')
  if (!context) throw new Error('This browser cannot create the picture')
  const width = SIZE - 2 * MARGIN
  context.fillStyle = token('--field')
  context.fillRect(0, 0, SIZE, SIZE)
  context.fillStyle = token('--on-field')
  context.textBaseline = 'alphabetic'
  context.font = "500 40px 'Funnel Sans', sans-serif"
  context.fillText(texts.heading, MARGIN, MARGIN + 40)
  context.font = "700 96px 'Funnel Display', sans-serif"
  wrap(context, texts.name, width)
    .slice(0, 4)
    .forEach((line, index) => context.fillText(line, MARGIN, MARGIN + 170 + index * 104, width))
  context.font = "800 220px 'Funnel Display', sans-serif"
  context.fillText(texts.progress, MARGIN, SIZE - MARGIN - 190, width)
  const barTop = SIZE - MARGIN - 130
  context.globalAlpha = 0.2
  context.fillRect(MARGIN, barTop, width, 28)
  context.globalAlpha = 1
  context.fillRect(MARGIN, barTop, width * Math.min(1, Math.max(0, texts.ratio)), 28)
  context.font = "500 36px 'Funnel Sans', sans-serif"
  context.fillText(texts.footer, MARGIN, SIZE - MARGIN, width)
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      blob => (blob ? resolve(blob) : reject(new Error('This browser cannot create the picture'))),
      'image/png',
    ),
  )
}

/** Opens the share sheet of the device, or downloads the picture where there is none. */
export async function sharePicture(picture: Blob, name: string): Promise<'shared' | 'saved' | 'cancelled'> {
  const file = new File([picture], name, { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
      // Anything else, such as a blocked share, still leaves the download.
    }
  }
  const url = URL.createObjectURL(picture)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
  return 'saved'
}
