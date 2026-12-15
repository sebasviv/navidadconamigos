export const ACCESS_PASS_GUIDE = [
  {
    icon: 'refresh',
    title: '¿Perdiste tu código QR?',
    description:
      'Ingresa nuevamente tus datos para recuperarlo, siempre que aún no hayas ingresado.',
  },
  {
    icon: 'ticket-check',
    title: 'Un QR, un solo ingreso',
    description:
      'Tu QR personal es de un solo uso y queda registrado como utilizado al ingresar.',
  },
  {
    icon: 'fingerprint',
    title: 'Tu entrada es personal',
    description: 'No lo compartas. Solo corresponde al invitado registrado.',
  },
  {
    icon: 'download',
    title: 'Guarda tu entrada',
    description: 'Descarga o captura tu entrada para presentarla sin conexión.',
  },
  {
    icon: 'id-card',
    title: 'Ten tu documento a mano',
    description: 'Podrán solicitarlo para confirmar tu identidad.',
  },
  {
    icon: 'scan-line',
    title: 'Presenta tu acceso al ingresar',
    description: 'Muestra el QR completo y aumenta el brillo de tu pantalla.',
  },
  {
    icon: 'message-circle',
    title: '¿Tienes algún inconveniente?',
    description:
      'Si tus datos no coinciden o no recuperas tu entrada, contacta a los organizadores por WhatsApp.',
  },
] as const

export const COMPANION_ACCESS_INFO = {
  title: '¿Vienes con alguien más?',
  description:
    'Los acompañantes pueden comprar su entrada en puerta por $20.000 COP por persona, sujeto a aforo.',
  steps: [
    'Realiza la transferencia.',
    'Muestra el pantallazo a los organizadores.',
    'Tras verificar el pago, el comprobante será tu entrada.',
  ],
  note: 'No necesitas completar el formulario ni generar un código QR.',
} as const
