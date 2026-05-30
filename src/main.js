import {
  buildTemplateCsv,
  caseImportColumns,
  parseCsv,
  validateCaseRows
} from './importService.js'
const STORAGE_KEY = 'case-management-imported-cases'
const state = {
  importedCases: JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'),
  previewCases: [],
  errors: [],
  message: '',
  fileName: ''
}

const elements = {
  caseFile: document.querySelector('#case-file'),
  caseTable: document.querySelector('#case-table'),
  clearCases: document.querySelector('#clear-cases'),
  confirmImport: document.querySelector('#confirm-import'),
  downloadTemplate: document.querySelector('#download-template'),
  emptyState: document.querySelector('#empty-state'),
  errorCount: document.querySelector('#error-count'),
  errorList: document.querySelector('#error-list'),
  errorPanel: document.querySelector('#error-panel'),
  exportCases: document.querySelector('#export-cases'),
  fileName: document.querySelector('#file-name'),
  importedCount: document.querySelector('#imported-count'),
  notice: document.querySelector('#notice'),
  previewCount: document.querySelector('#preview-count'),
  previewPanel: document.querySelector('#preview-panel'),
  previewTable: document.querySelector('#preview-table'),
  totalAmount: document.querySelector('#total-amount')
}

document.querySelector('#cancel-preview').addEventListener('click', () => resetPreview())
elements.caseFile.addEventListener('change', handleFileChange)
elements.clearCases.addEventListener('click', clearImportedCases)
elements.confirmImport.addEventListener('click', confirmImport)
elements.downloadTemplate.addEventListener('click', () => {
  downloadFile('案件导入模板.csv', buildTemplateCsv(), 'text/csv;charset=utf-8')
})
elements.exportCases.addEventListener('click', () => {
  downloadFile('案件导入结果.json', JSON.stringify(state.importedCases, null, 2), 'application/json;charset=utf-8')
})

render()

async function handleFileChange(event) {
  const file = event.target.files?.[0]
  resetPreview()
  if (!file) return

  state.fileName = file.name
  const text = await file.text()
  const result = validateCaseRows(parseCsv(text))
  state.previewCases = result.cases
  state.errors = result.errors
  state.message = state.errors.length
    ? `已解析 ${result.cases.length} 条数据，请修正校验错误后重新上传。`
    : `已解析 ${result.cases.length} 条数据，可确认导入。`
  render()
}

function confirmImport() {
  if (!canSubmit()) return
  const existingNos = new Set(state.importedCases.map((item) => item.caseNo))
  const duplicates = state.previewCases.filter((item) => existingNos.has(item.caseNo))

  if (duplicates.length) {
    state.errors = duplicates.map((item) => `案件编号 ${item.caseNo} 已存在于案件库中`)
    state.message = '导入失败，请处理重复案件编号。'
    render()
    return
  }

  state.importedCases = [...state.previewCases, ...state.importedCases]
  persist()
  state.message = `成功导入 ${state.previewCases.length} 条案件数据。`
  resetPreview(false)
}

function resetPreview(clearMessage = true) {
  state.previewCases = []
  state.errors = []
  state.fileName = ''
  elements.caseFile.value = ''
  if (clearMessage) state.message = ''
  render()
}

function clearImportedCases() {
  state.importedCases = []
  persist()
  state.message = '已清空本地案件库。'
  render()
}

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.importedCases))
}

function canSubmit() {
  return state.previewCases.length > 0 && state.errors.length === 0
}

function render() {
  elements.importedCount.textContent = state.importedCases.length
  elements.previewCount.textContent = state.previewCases.length
  elements.errorCount.textContent = state.errors.length
  elements.totalAmount.textContent = `¥${formatAmount(sumAmount(state.importedCases))}`
  elements.fileName.textContent = state.fileName || '支持 UTF-8 CSV，首行为表头'

  elements.exportCases.disabled = state.importedCases.length === 0
  elements.clearCases.disabled = state.importedCases.length === 0
  elements.confirmImport.disabled = !canSubmit()

  elements.notice.textContent = state.message
  elements.notice.classList.toggle('hidden', !state.message)
  elements.notice.classList.toggle('danger', state.errors.length > 0)

  elements.errorPanel.classList.toggle('hidden', state.errors.length === 0)
  elements.errorList.innerHTML = state.errors.map((error) => `<li>${escapeHtml(error)}</li>`).join('')

  elements.previewPanel.classList.toggle('hidden', state.previewCases.length === 0)
  elements.previewTable.innerHTML = state.previewCases.length ? buildTable(state.previewCases) : ''

  elements.emptyState.classList.toggle('hidden', state.importedCases.length > 0)
  elements.caseTable.classList.toggle('hidden', state.importedCases.length === 0)
  elements.caseTable.innerHTML = state.importedCases.length ? buildTable(state.importedCases) : ''
}

function buildTable(rows) {
  const header = caseImportColumns.map((column) => `<th>${column.label}</th>`).join('')
  const body = rows
    .map((item) => `<tr>${caseImportColumns.map((column) => `<td>${escapeHtml(item[column.key] || '-')}</td>`).join('')}</tr>`)
    .join('')
  return `<table><thead><tr>${header}</tr></thead><tbody>${body}</tbody></table>`
}

function sumAmount(rows) {
  return rows.reduce((sum, item) => sum + Number(item.amount || 0), 0)
}

function formatAmount(amount) {
  return amount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function downloadFile(name, content, type) {
  const blob = new Blob([`\uFEFF${content}`], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}
