const EVENT_NAMES = Object.freeze({
  1: 'Anderson Fest',
  2: 'Novena Bailable',
})

const LAST_REGISTRATION_ID_PROPERTY = 'LAST_REGISTRATION_ID'
const VERIFICATION_ENABLED_PROPERTY = 'VERIFICATION_ENABLED'
const MAX_PAYLOAD_LENGTH = 4096
const MAX_RECOVERY_ATTEMPTS = 8
const RECOVERY_ATTEMPT_WINDOW_SECONDS = 600
const MAX_NAME_LENGTH = 80
const MIN_DOCUMENT_LENGTH = 5
const MAX_DOCUMENT_LENGTH = 10
const NAME_PATTERN = /^[\p{L}\p{M} '’.-]+$/u
const DOCUMENT_PATTERN = /^\d+$/
const ACCESS_TOKEN_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const CONTROL_PATTERN = /[\p{Cc}\p{Cf}]/u
const ENYE_MARKER = '\uE000'
const REGISTRATION_KEYS = new Set([
  'action',
  'firstName',
  'lastName',
  'documentNumber',
  'eventId',
  'invitedName',
])
const ACCESS_KEYS = new Set(['action', 'accessToken'])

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

function validateAccessToken(value) {
  if (typeof value !== 'string' || value.length !== 36) return null

  const cleaned = value.trim()
  return ACCESS_TOKEN_PATTERN.test(cleaned) ? cleaned.toLowerCase() : null
}

function hasOnlyKeys(payload, allowedKeys) {
  return Object.keys(payload).every((key) => allowedKeys.has(key))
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
  if (!hasOnlyKeys(payload, REGISTRATION_KEYS)) {
    return { code: 'VALIDATION_ERROR' }
  }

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

  return sheet.getRange(2, 1, lastRow - 1, 9).getValues()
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

function generateUniqueAccessToken(existingTokens) {
  let accessToken
  do {
    accessToken = Utilities.getUuid().toLowerCase()
  } while (!ACCESS_TOKEN_PATTERN.test(accessToken) || existingTokens.has(accessToken))

  return accessToken
}

function isCheckedInValue(value) {
  return value === true || String(value).trim().toLowerCase() === 'true'
}

function recoveryAttemptsExceeded(documentNumber) {
  try {
    const digest = Utilities.computeDigest(
      Utilities.DigestAlgorithm.SHA_256,
      documentNumber,
      Utilities.Charset.UTF_8,
    )
    const cache = CacheService.getScriptCache()
    const key = `recovery:${Utilities.base64EncodeWebSafe(digest)}`
    const attempts = Number.parseInt(cache.get(key) || '0', 10)
    cache.put(key, String(attempts + 1), RECOVERY_ATTEMPT_WINDOW_SECONDS)
    return attempts >= MAX_RECOVERY_ATTEMPTS
  } catch (error) {
    console.error('Recovery rate limiter failed closed.')
    return true
  }
}

function isVerificationEnabled() {
  return (
    PropertiesService.getScriptProperties().getProperty(
      VERIFICATION_ENABLED_PROPERTY,
    ) === 'true'
  )
}

function registrationError(code) {
  const responses = {
    DUPLICATE_REGISTRATION:
      'El número de cédula ya está registrado. Verifica tu nombre y apellido o contacta con los organizadores.',
    REGISTRATION_MISMATCH:
      'No pudimos validar tus datos. Verifica la información ingresada o contacta con los organizadores.',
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

function registerGuest(payload) {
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
    const existingTokens = new Set(
      rows
        .map((row) => String(row[6]).trim().toLowerCase())
        .filter((token) => ACCESS_TOKEN_PATTERN.test(token)),
    )

    let existingRegistration = null
    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index]
      const savedDocument = String(row[3]).trim()
      if (savedDocument === registration.documentNumber) {
        existingRegistration = { row, rowNumber: index + 2 }
        break
      }
    }

    if (existingRegistration !== null) {
      if (recoveryAttemptsExceeded(registration.documentNumber)) {
        return registrationError('DUPLICATE_REGISTRATION')
      }

      const existingRow = existingRegistration.row
      const namesMatch =
        normalizeName(String(existingRow[1])) === normalizedFirstName &&
        normalizeName(String(existingRow[2])) === normalizedLastName
      if (!namesMatch) {
        return registrationError('DUPLICATE_REGISTRATION')
      }

      const checkedIn = isCheckedInValue(existingRow[7])
      const response = {
        success: true,
        id: Number(existingRow[0]),
        firstName: String(existingRow[1]),
        lastName: String(existingRow[2]),
        eventId: Number(existingRow[4]),
        eventName: String(existingRow[5]),
        checkedIn,
      }

      if (checkedIn) {
        return jsonResponse({
          ...response,
          code: 'GUEST_ALREADY_CHECKED_IN',
          message: 'Tu entrada ya fue utilizada',
          checkedInAt: checkedInDateToIso(existingRow[8]),
        })
      }

      let accessToken = String(existingRow[6]).trim().toLowerCase()
      if (accessToken === '') {
        accessToken = generateUniqueAccessToken(existingTokens)
        sheet
          .getRange(existingRegistration.rowNumber, 7, 1, 1)
          .setNumberFormat('@')
          .setValue(accessToken)
        SpreadsheetApp.flush()
      } else if (!ACCESS_TOKEN_PATTERN.test(accessToken)) {
        console.error('Stored access token has an invalid format.')
        return jsonResponse({
          success: false,
          code: 'INTERNAL_ERROR',
          message: 'No pudimos recuperar tu entrada. Inténtalo nuevamente',
        })
      }

      return jsonResponse({
        ...response,
        code: 'REGISTRATION_ALREADY_EXISTS',
        message: 'Ya has registrado tus datos',
        accessToken,
      })
    }

    for (const row of rows) {
      if (
        normalizeName(String(row[1])) === normalizedFirstName &&
        normalizeName(String(row[2])) === normalizedLastName
      ) {
        return registrationError('REGISTRATION_MISMATCH')
      }
    }

    const properties = PropertiesService.getScriptProperties()
    const nextId = getMaximumId(rows, properties) + 1
    const nextRow = sheet.getLastRow() + 1
    const accessToken = generateUniqueAccessToken(existingTokens)

    sheet.getRange(nextRow, 4, 1, 1).setNumberFormat('@')
    sheet.getRange(nextRow, 7, 1, 1).setNumberFormat('@')
    sheet
      .getRange(nextRow, 1, 1, 9)
      .setValues([
        [
          nextId,
          registration.firstName,
          registration.lastName,
          registration.documentNumber,
          registration.eventId,
          registration.eventName,
          accessToken,
          false,
          '',
        ],
      ])
    SpreadsheetApp.flush()
    properties.setProperty(LAST_REGISTRATION_ID_PROPERTY, String(nextId))

    return jsonResponse({
      success: true,
      code: 'REGISTRATION_SUCCESS',
      id: nextId,
      accessToken,
      firstName: registration.firstName,
      lastName: registration.lastName,
      eventId: registration.eventId,
      eventName: registration.eventName,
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

function findRegistrationByToken(rows, accessToken) {
  const normalizedToken = accessToken.toLowerCase()

  for (let index = 0; index < rows.length; index += 1) {
    if (String(rows[index][6]).trim().toLowerCase() === normalizedToken) {
      return { row: rows[index], rowNumber: index + 2 }
    }
  }

  return null
}

function checkedInDateToIso(value) {
  if (
    value !== null &&
    typeof value === 'object' &&
    typeof value.toISOString === 'function'
  ) {
    const isoDate = value.toISOString()
    return typeof isoDate === 'string' ? isoDate : ''
  }

  if (typeof value === 'string' && value.trim() !== '') {
    const date = new Date(value)
    if (!Number.isNaN(date.getTime())) return date.toISOString()
  }

  return ''
}

function verificationError() {
  return jsonResponse({
    success: false,
    code: 'INVALID_ACCESS',
    message: 'La entrada no es válida',
  })
}

function verificationDisabled() {
  return jsonResponse({
    success: false,
    code: 'VERIFICATION_DISABLED',
    message: 'El sistema de verificación no está disponible',
  })
}

function verifyGuest(payload) {
  if (!isVerificationEnabled()) return verificationDisabled()
  if (!hasOnlyKeys(payload, ACCESS_KEYS)) return verificationError()

  const accessToken = validateAccessToken(payload.accessToken)
  if (accessToken === null) return verificationError()

  try {
    const sheet = getRegistrationSheet()
    const result = findRegistrationByToken(readExistingRows(sheet), accessToken)
    if (result === null) return verificationError()

    const row = result.row
    const checkedIn = isCheckedInValue(row[7])
    const guest = {
      firstName: String(row[1]),
      lastName: String(row[2]),
      eventName: String(row[5]),
      checkedIn,
    }

    if (checkedIn) {
      return jsonResponse({
        success: false,
        code: 'ALREADY_CHECKED_IN',
        message: 'Esta entrada ya fue utilizada',
        guest: {
          ...guest,
          checkedInAt: checkedInDateToIso(row[8]),
        },
      })
    }

    return jsonResponse({
      success: true,
      code: 'VALID_ACCESS',
      guest: {
        id: Number(row[0]),
        eventId: Number(row[4]),
        ...guest,
      },
    })
  } catch (error) {
    console.error('Guest verification failed.')
    return jsonResponse({
      success: false,
      code: 'INTERNAL_ERROR',
      message: 'No pudimos verificar la entrada. Inténtalo nuevamente',
    })
  }
}

function checkInGuest(payload) {
  if (!isVerificationEnabled()) return verificationDisabled()
  if (!hasOnlyKeys(payload, ACCESS_KEYS)) return verificationError()

  const accessToken = validateAccessToken(payload.accessToken)
  if (accessToken === null) return verificationError()

  const lock = LockService.getScriptLock()
  let lockAcquired = false

  try {
    lockAcquired = lock.tryLock(10000)
    if (!lockAcquired) {
      return jsonResponse({
        success: false,
        code: 'LOCK_TIMEOUT',
        message: 'La verificación está ocupada. Inténtalo nuevamente en unos segundos',
      })
    }

    const sheet = getRegistrationSheet()
    const result = findRegistrationByToken(readExistingRows(sheet), accessToken)
    if (result === null) return verificationError()

    const row = result.row
    const checkedIn = isCheckedInValue(row[7])
    if (checkedIn) {
      return jsonResponse({
        success: false,
        code: 'ALREADY_CHECKED_IN',
        message: 'Esta entrada ya fue utilizada',
        checkedInAt: checkedInDateToIso(row[8]),
      })
    }

    const checkedInAt = new Date()
    sheet.getRange(result.rowNumber, 8, 1, 2).setValues([[true, checkedInAt]])
    SpreadsheetApp.flush()

    return jsonResponse({
      success: true,
      code: 'CHECK_IN_SUCCESS',
      message: 'Ingreso registrado correctamente',
      checkedInAt: checkedInAt.toISOString(),
    })
  } catch (error) {
    console.error('Guest check-in failed.')
    return jsonResponse({
      success: false,
      code: 'INTERNAL_ERROR',
      message: 'No pudimos registrar el ingreso. Inténtalo nuevamente',
    })
  } finally {
    if (lockAcquired) lock.releaseLock()
  }
}

function doPost(e) {
  const payload = parsePayload(e)
  if (payload === null) return registrationError('VALIDATION_ERROR')

  const action = payload.action
  if (action === undefined || action === 'register') {
    return registerGuest(payload)
  }
  if (action === 'verify') {
    return verifyGuest(payload)
  }
  if (action === 'checkIn') {
    return checkInGuest(payload)
  }

  return registrationError('VALIDATION_ERROR')
}

function migrateExistingRegistrations() {
  const lock = LockService.getScriptLock()
  let lockAcquired = false
  let processed = 0
  let tokensGenerated = 0
  let skipped = 0
  let errors = 0

  try {
    lockAcquired = lock.tryLock(10000)
    if (!lockAcquired) {
      console.log('Migration skipped because the script lock was unavailable.')
      return {
        processed,
        tokensGenerated,
        skipped,
        errors: 1,
      }
    }

    const sheet = getRegistrationSheet()
    const lastRow = sheet.getLastRow()
    if (lastRow < 2) {
      console.log(
        'Migration summary: processed=0, tokensGenerated=0, skipped=0, errors=0.',
      )
      return { processed, tokensGenerated, skipped, errors }
    }

    const rows = sheet.getRange(2, 1, lastRow - 1, 9).getValues()
    const existingTokens = new Set(
      rows
        .map((row) => String(row[6]).trim().toLowerCase())
        .filter((token) => ACCESS_TOKEN_PATTERN.test(token)),
    )

    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index]
      const rowHasData = row.some((value) => String(value).trim() !== '')
      if (!rowHasData) {
        skipped += 1
        continue
      }

      processed += 1
      try {
        const rowNumber = index + 2
        const tokenValue = String(row[6]).trim().toLowerCase()
        const checkedInValue = row[7]
        const changes = []

        if (tokenValue === '') {
          const accessToken = generateUniqueAccessToken(existingTokens)
          existingTokens.add(accessToken)
          sheet.getRange(rowNumber, 7, 1, 1).setNumberFormat('@')
          sheet.getRange(rowNumber, 7, 1, 1).setValue(accessToken)
          tokensGenerated += 1
          changes.push('token')
        } else if (!ACCESS_TOKEN_PATTERN.test(tokenValue)) {
          errors += 1
          continue
        }

        const checkedInIsEmpty =
          checkedInValue === '' ||
          checkedInValue === null ||
          checkedInValue === undefined
        if (checkedInIsEmpty) {
          sheet.getRange(rowNumber, 8, 1, 1).setValue(false)
          changes.push('status')
        }

        if (changes.length === 0) skipped += 1
      } catch (error) {
        errors += 1
      }
    }

    SpreadsheetApp.flush()
    return { processed, tokensGenerated, skipped, errors }
  } catch (error) {
    errors += 1
    return { processed, tokensGenerated, skipped, errors }
  } finally {
    if (lockAcquired) lock.releaseLock()
    console.log(
      `Migration summary: processed=${processed}, tokensGenerated=${tokensGenerated}, ` +
        `skipped=${skipped}, errors=${errors}.`,
    )
  }
}
