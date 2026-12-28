import { buildImportPreview, currencyDigits } from '../../packages/data-contracts/reserve-import/src/index.js'

const DB_NAME = 'wealth-os-local'
const DB_VERSION = 1
const STORE = 'reserve-imports'
const $ = id => document.getElementById(id)
let selectedFile = null
let preview = null
let previewBatchId = null

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window))
      return reject(
        new Error(
          'This browser does not support IndexedDB. Use a recent browser with local storage enabled.',
        ),
      )
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Could not open local database.'))
  })
}
async function readBatches() {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const request = tx.objectStore(STORE).getAll()
    request.onsuccess = () => resolve(request.result.sort((a, b) => b.importedAt.localeCompare(a.importedAt)))
    request.onerror = () => reject(request.error)
    tx.oncomplete = () => db.close()
  })
}
async function saveBatch(batch) {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).add(batch)
    tx.oncomplete = () => {
      db.close()
      resolve()
    }
    tx.onerror = () => {
      const error = tx.error
      db.close()
      reject(error ?? new Error('Import transaction failed.'))
    }
    tx.onabort = () => {
      const error = tx.error
      db.close()
      reject(error ?? new Error('Import transaction was rolled back.'))
    }
  })
}
async function digest(text) {
  if (!crypto?.subtle)
    throw new Error('Secure file fingerprinting is unavailable. Open Wealth OS on HTTPS or localhost.')
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('')
}
function formatMoney(minor, currency) {
  const digits = currencyDigits(currency)
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(minor / 10 ** digits)
}
function showError(message) {
  $('error').textContent = message
  $('error').hidden = false
}
function clearError() {
  $('error').hidden = true
  $('error').textContent = ''
}
function renderPreview(data) {
  $('source-meta').textContent =
    `Reserve v${data.source.stateVersion} · App ${data.source.appVersion ?? 'version not provided'} · Currency ${data.currency}`
  const metrics = [
    ['accounts', data.summary.accounts],
    ['transactions to import', data.summary.transactionsToImport],
    ['duplicates skipped', data.summary.duplicateTransactions],
    ['savings pots', data.summary.savingsPots],
    ['monthly snapshots', data.summary.monthlySnapshots],
    ['recurring items', data.summary.recurringCommitments],
    ['transactions in source', data.summary.transactionsInSource],
    ['contract', data.contractVersion],
  ]
  $('summary').innerHTML = metrics
    .map(
      ([label, value]) =>
        `<div class="metric"><b>${escapeHtml(String(value))}</b><span>${escapeHtml(label)}</span></div>`,
    )
    .join('')
  $('accounts').innerHTML = data.accounts.length
    ? data.accounts
        .map(
          account =>
            `<tr><td>${escapeHtml(account.name)}</td><td>${escapeHtml(account.type)}</td><td>${formatMoney(account.openingBalanceMinor, data.currency)}</td></tr>`,
        )
        .join('')
    : '<tr><td colspan="3">No accounts in this backup.</td></tr>'
  $('warnings').innerHTML = data.warnings.map(item => `<li>${escapeHtml(item)}</li>`).join('')
  $('preview-panel').hidden = false
  $('complete-panel').hidden = true
  $('confirm-import').checked = false
  $('save-import').disabled = true
}
function escapeHtml(value) {
  return value.replace(
    /[&<>"']/g,
    char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  )
}
async function prepareFile(file) {
  clearError()
  if (!file) return
  if (!file.name.toLowerCase().endsWith('.json') && file.type !== 'application/json')
    return showError('Please select a Reserve JSON backup.')
  if (file.size > 10 * 1024 * 1024) return showError('This file exceeds the 10 MB import limit.')
  try {
    const text = await file.text()
    const id = await digest(text)
    const existing = await readBatches()
    if (existing.some(batch => batch.id === id))
      throw new Error('This exact backup has already been imported on this device.')
    const existingTransactions = existing.flatMap(batch => batch.transactions ?? [])
    preview = buildImportPreview(text, { transactions: existingTransactions })
    previewBatchId = id
    selectedFile = file
    $('file-status').textContent =
      `${file.name} · ${(file.size / 1024).toFixed(1)} KB · SHA-256 ${id.slice(0, 12)}…`
    renderPreview(preview)
  } catch (error) {
    preview = null
    previewBatchId = null
    selectedFile = null
    $('preview-panel').hidden = true
    showError(error instanceof Error ? error.message : 'Could not read this backup.')
  }
}
async function refreshHistory() {
  try {
    const batches = await readBatches()
    $('history').innerHTML = batches.length
      ? batches
          .map(
            batch =>
              `<div class="history-item"><div><strong>${escapeHtml(batch.fileName)}</strong><small>${new Date(batch.importedAt).toLocaleString()} · ${batch.summary.transactionsToImport} transactions · ${batch.currency}</small></div><b>IMPORTED</b></div>`,
          )
          .join('')
      : '<p class="muted">No imports saved on this device yet.</p>'
  } catch (error) {
    $('history').textContent = error.message
  }
}
$('backup-file').addEventListener('change', event => prepareFile(event.target.files?.[0]))
$('confirm-import').addEventListener('change', event => {
  $('save-import').disabled = !event.target.checked || !preview
})
$('cancel-import').addEventListener('click', () => {
  preview = null
  selectedFile = null
  previewBatchId = null
  $('preview-panel').hidden = true
  $('backup-file').value = ''
  $('file-status').textContent = 'No file selected'
  clearError()
})
$('save-import').addEventListener('click', async () => {
  if (!preview || !selectedFile || !previewBatchId || !$('confirm-import').checked) return
  $('save-import').disabled = true
  try {
    const batch = {
      id: previewBatchId,
      importedAt: new Date().toISOString(),
      fileName: selectedFile.name,
      source: preview.source,
      currency: preview.currency,
      summary: preview.summary,
      accounts: preview.accounts,
      transactions: preview.transactions,
      duplicates: preview.duplicates,
      savingsPots: preview.savingsPots,
      monthlySnapshots: preview.monthlySnapshots,
      recurringCommitments: preview.recurringCommitments,
      warnings: preview.warnings,
    }
    await saveBatch(batch)
    $('preview-panel').hidden = true
    $('complete-panel').hidden = false
    $('complete-meta').textContent =
      `${batch.summary.accounts} accounts · ${batch.summary.transactionsToImport} transactions · Saved ${new Date(batch.importedAt).toLocaleString()}`
    $('file-status').textContent = 'Import saved locally.'
    preview = null
    selectedFile = null
    previewBatchId = null
    $('backup-file').value = ''
    await refreshHistory()
  } catch (error) {
    showError(error instanceof Error ? error.message : 'Could not save this import.')
    $('save-import').disabled = false
  }
})
$('new-import').addEventListener('click', () => {
  $('complete-panel').hidden = true
  $('file-status').textContent = 'No file selected'
  clearError()
})
const dropzone = $('dropzone')
for (const name of ['dragenter', 'dragover'])
  dropzone.addEventListener(name, event => {
    event.preventDefault()
    dropzone.classList.add('drag')
  })
for (const name of ['dragleave', 'drop'])
  dropzone.addEventListener(name, event => {
    event.preventDefault()
    dropzone.classList.remove('drag')
  })
dropzone.addEventListener('drop', event => prepareFile(event.dataTransfer.files?.[0]))
refreshHistory()
