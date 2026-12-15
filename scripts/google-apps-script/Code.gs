const EVENT_NAMES = Object.freeze({
  1: 'Anderson Fest',
  2: 'Novena Bailable',
})

const LAST_REGISTRATION_ID_PROPERTY = 'LAST_REGISTRATION_ID'
const MAX_PAYLOAD_LENGTH = 4096
const MAX_NAME_LENGTH = 80
const MIN_DOCUMENT_LENGTH = 5
const MAX_DOCUMENT_LENGTH = 10
const NAME_PATTERN = /^[\p{L}\p{M} '’.-]+$/u
const DOCUMENT_PATTERN = /^\d+$/
const CONTROL_PATTERN = /[\p{Cc}\p{Cf}]/u
const ENYE_MARKER = '\uE000'

function jsonResponse(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(
    ContentService.MimeType.JSON,
  )
}

function getRegistrationSheet() {
  const properties = PropertiesService.getScriptProperties()
  const spreadsheetId = properties.getProperty('GOOGLE_SHEETS_ID')
  const sheetName = properties.getProperty('REGISTRATIONS_SHEET')

  if (!spreadsheetId || !sheetName) {
    throw new Error('Registration sheet configuration is incomplete.')
  }

  const sheet = SpreadsheetApp.openById(spreadsheetId).getSheetByName(sheetName)
  if (!sheet) {
    throw new Error('Registrations sheet was not found.')
  }

  return sheet
}

function testConnection() {
  const sheet = getRegistrationSheet()
  return {
    success: true,
    sheetName: sheet.getName(),
    spreadsheetName: sheet.getParent().getName(),
  }
}

function doGet() {
  return jsonResponse({
    success: true,
    service: 'Rooftop Experience RSVP API',
    status: 'online',
  })
}

function cleanName(value) {
  return value.normalize('NFC').trim().replace(/\s+/gu, ' ')
}

function normalizeName(value) {
  return cleanName(value)
    .replace(/ñ/giu, ENYE_MARKER)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(new RegExp(ENYE_MARKER, 'gu'), 'ñ')
    .toLocaleLowerCase('es')
}

function validateName(value) {
  if (typeof value !== 'string') return null

  const cleaned = cleanName(value)
  if (
    !cleaned ||
    CONTROL_PATTERN.test(value) ||
    Array.from(cleaned).length > MAX_NAME_LENGTH ||
    !NAME_PATTERN.test(cleaned)
  ) {
    return null
  }

  return cleaned
}

function validateDocumentNumber(value) {
  if (typeof value !== 'string') return null

  const cleaned = value.trim()
  if (
    CONTROL_PATTERN.test(value) ||
    !DOCUMENT_PATTERN.test(cleaned) ||
    cleaned.length < MIN_DOCUMENT_LENGTH ||
    cleaned.length > MAX_DOCUMENT_LENGTH
  ) {
    return null
  }

  return cleaned
}

function parsePayload(e) {
  const contents = e && e.postData && e.postData.contents
  if (
    typeof contents !== 'string' ||
    contents.length === 0 ||
    contents.length > MAX_PAYLOAD_LENGTH
  ) {
    return null
  }

  try {
    const payload = JSON.parse(contents)
    return payload && typeof payload === 'object' && !Array.isArray(payload)
      ? payload
      : null
  } catch (error) {
    return null
  }
}

function getValidRegistration(payload) {
  const firstName = validateName(payload.firstName)
  const lastName = validateName(payload.lastName)
  const documentNumber = validateDocumentNumber(payload.documentNumber)
  const invitedName = validateName(payload.invitedName)
  const eventId = payload.eventId

  if (
    firstName === null ||
    lastName === null ||
    documentNumber === null ||
    invitedName === null
  ) {
    return { code: 'VALIDATION_ERROR' }
  }

  if (typeof eventId !== 'number' || (eventId !== 1 && eventId !== 2)) {
    return { code: 'INVALID_EVENT' }
  }

  if (
    normalizeName(invitedName) !== normalizeName(firstName) &&
    normalizeName(invitedName) !== normalizeName(`${firstName} ${lastName}`)
  ) {
    return { code: 'INVITATION_MISMATCH' }
  }

  return {
    registration: {
      firstName,
      lastName,
      documentNumber,
      eventId,
      eventName: EVENT_NAMES[eventId],
    },
  }
}

function readExistingRows(sheet) {
  const lastRow = sheet.getLastRow()
  if (lastRow < 2) return []

  return sheet
    .getRange(2, 1, lastRow - 1, 6)
    .getValues()
    .filter((row) => row.some((value) => String(value).trim() !== ''))
}

function getMaximumId(rows, properties) {
  const storedValue = Number.parseInt(
    properties.getProperty(LAST_REGISTRATION_ID_PROPERTY) || '0',
    10,
  )
  const storedId =
    Number.isSafeInteger(storedValue) && storedValue > 0 ? storedValue : 0
  const sheetId = rows.reduce((maximum, row) => {
    const value = Number.parseInt(String(row[0]), 10)
    return Number.isSafeInteger(value) && value > maximum ? value : maximum
  }, 0)

  return Math.max(storedId, sheetId)
}

function registrationError(code) {
  const responses = {
    DUPLICATE_REGISTRATION: 'Ya has registrado tus datos',
    INVITATION_MISMATCH: 'Los datos ingresados no corresponden a la persona invitada',
    INVALID_EVENT: 'No pudimos identificar el evento de tu invitación',
    VALIDATION_ERROR: 'Verifica los datos ingresados',
    NAME_REVIEW_REQUIRED:
      'Hay una coincidencia con otra invitación. Contacta a los organizadores para revisar tu registro.',
  }

  return jsonResponse({
    success: false,
    code,
    message: responses[code],
  })
}

function doPost(e) {
  const payload = parsePayload(e)
  if (payload === null) return registrationError('VALIDATION_ERROR')

  const validation = getValidRegistration(payload)
  if (validation.code) return registrationError(validation.code)

  const registration = validation.registration
  const lock = LockService.getScriptLock()
  let lockAcquired = false

  try {
    lockAcquired = lock.tryLock(10000)
    if (!lockAcquired) {
      return jsonResponse({
        success: false,
        code: 'LOCK_TIMEOUT',
        message: 'El registro está ocupado. Inténtalo nuevamente en unos segundos',
      })
    }

    const sheet = getRegistrationSheet()
    const rows = readExistingRows(sheet)
    const normalizedFirstName = normalizeName(registration.firstName)
    const normalizedLastName = normalizeName(registration.lastName)

    for (const row of rows) {
      const savedDocument = String(row[3]).trim()
      if (savedDocument === registration.documentNumber) {
        return registrationError('DUPLICATE_REGISTRATION')
      }

      if (
        normalizeName(String(row[1])) === normalizedFirstName &&
        normalizeName(String(row[2])) === normalizedLastName
      ) {
        return registrationError('NAME_REVIEW_REQUIRED')
      }
    }

    const properties = PropertiesService.getScriptProperties()
    const nextId = getMaximumId(rows, properties) + 1
    const nextRow = sheet.getLastRow() + 1
    const documentCell = sheet.getRange(nextRow, 4, 1, 1)
    documentCell.setNumberFormat('@')
    sheet
      .getRange(nextRow, 1, 1, 6)
      .setValues([
        [
          nextId,
          registration.firstName,
          registration.lastName,
          registration.documentNumber,
          registration.eventId,
          registration.eventName,
        ],
      ])
    SpreadsheetApp.flush()
    properties.setProperty(LAST_REGISTRATION_ID_PROPERTY, String(nextId))

    return jsonResponse({
      success: true,
      code: 'REGISTRATION_SUCCESS',
      id: nextId,
      message: 'Tu asistencia ha sido confirmada correctamente',
    })
  } catch (error) {
    console.error('RSVP registration failed.')
    return jsonResponse({
      success: false,
      code: 'INTERNAL_ERROR',
      message: 'No pudimos completar tu registro. Inténtalo nuevamente',
    })
  } finally {
    if (lockAcquired) lock.releaseLock()
  }
}
