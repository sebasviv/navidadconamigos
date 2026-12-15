import type { DigitalAccessPass } from '../domain/entities/rsvp'

const CANVAS_WIDTH = 1080
const CANVAS_HEIGHT = 1600
const QR_SIZE = 560
const QR_X = (CANVAS_WIDTH - QR_SIZE) / 2
const QR_Y = 650

interface AccessPassPalette {
  readonly background: string
  readonly border: string
  readonly accent: string
  readonly text: string
  readonly muted: string
}

const PALETTES: Record<1 | 2, AccessPassPalette> = {
  1: {
    background: '#080808',
    border: '#c7ef59',
    accent: '#c7ef59',
    text: '#f8f1e5',
    muted: '#c7bfc0',
  },
  2: {
    background: '#091a14',
    border: '#e8c67a',
    accent: '#e8c67a',
    text: '#f8f1e5',
    muted: '#c7c0b3',
  },
}

function drawSpacedText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tracking: number,
): void {
  const characters = Array.from(text)
  const widths = characters.map((character) => context.measureText(character).width)
  const totalWidth =
    widths.reduce((sum, width) => sum + width, 0) + tracking * (characters.length - 1)
  let cursor = x - totalWidth / 2

  characters.forEach((character, index) => {
    context.fillText(character, cursor, y)
    cursor += (widths[index] ?? 0) + tracking
  })
}

function fitGuestName(
  context: CanvasRenderingContext2D,
  fullName: string,
): { fontSize: number; text: string } {
  let fontSize = 70
  const maxWidth = CANVAS_WIDTH - 180

  do {
    context.font = `italic ${fontSize}px Georgia, serif`
    if (context.measureText(fullName).width <= maxWidth) {
      return { fontSize, text: fullName }
    }
    fontSize -= 2
  } while (fontSize >= 36)

  return {
    fontSize,
    text: fullName,
  }
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob === null) {
        reject(new Error('The access pass image could not be generated.'))
        return
      }
      resolve(blob)
    }, 'image/png')
  })
}

export async function downloadAccessPassImage(
  accessPass: DigitalAccessPass,
  qrCanvas: HTMLCanvasElement,
): Promise<void> {
  const canvas = document.createElement('canvas')
  canvas.width = CANVAS_WIDTH
  canvas.height = CANVAS_HEIGHT
  const context = canvas.getContext('2d')
  if (context === null) {
    throw new Error('Canvas is not available in this browser.')
  }

  const palette = PALETTES[accessPass.eventId]
  const fullName = `${accessPass.firstName} ${accessPass.lastName}`
  const guestName = fitGuestName(context, fullName)

  context.fillStyle = palette.background
  context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
  context.strokeStyle = palette.border
  context.lineWidth = 4
  context.strokeRect(36, 36, CANVAS_WIDTH - 72, CANVAS_HEIGHT - 72)

  context.fillStyle = palette.accent
  context.font = '700 22px Arial, sans-serif'
  drawSpacedText(context, 'CHRISTMAS ROOFTOP EXPERIENCE 2026', CANVAS_WIDTH / 2, 120, 5)

  context.strokeStyle = palette.border
  context.lineWidth = 2
  context.beginPath()
  context.moveTo(150, 172)
  context.lineTo(CANVAS_WIDTH - 150, 172)
  context.stroke()

  context.fillStyle = palette.text
  context.textAlign = 'center'
  context.font = '400 62px Georgia, serif'
  context.fillText(accessPass.eventName, CANVAS_WIDTH / 2, 260)

  context.fillStyle = palette.accent
  context.font = '700 22px Arial, sans-serif'
  context.fillText('ASISTENCIA CONFIRMADA', CANVAS_WIDTH / 2, 332)

  context.fillStyle = palette.text
  context.font = `italic ${guestName.fontSize}px Georgia, serif`
  context.fillText(guestName.text, CANVAS_WIDTH / 2, 445, CANVAS_WIDTH - 180)

  context.fillStyle = palette.muted
  context.font = '400 24px Arial, sans-serif'
  context.fillText('ENTRADA PERSONAL', CANVAS_WIDTH / 2, 505)

  context.fillStyle = '#ffffff'
  context.fillRect(QR_X - 28, QR_Y - 28, QR_SIZE + 56, QR_SIZE + 56)
  context.drawImage(qrCanvas, QR_X, QR_Y, QR_SIZE, QR_SIZE)

  context.strokeStyle = palette.border
  context.beginPath()
  context.moveTo(150, 1270)
  context.lineTo(CANVAS_WIDTH - 150, 1270)
  context.stroke()

  context.fillStyle = palette.accent
  context.font = '700 20px Arial, sans-serif'
  context.fillText(`REGISTRO #${String(accessPass.id).padStart(4, '0')}`, 540, 1330)

  context.fillStyle = palette.text
  context.font = '400 26px Arial, sans-serif'
  context.fillText('Presenta este código al ingresar.', 540, 1395)

  context.fillStyle = palette.muted
  context.font = '400 20px Arial, sans-serif'
  context.fillText('Guarda tu entrada para acceder al evento.', 540, 1445)

  const blob = await canvasToBlob(canvas)
  const imageUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.download = `entrada-rooftop-${String(accessPass.id).padStart(4, '0')}.png`
  link.href = imageUrl
  link.hidden = true
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(imageUrl), 1000)
}
