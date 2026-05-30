export const caseImportColumns = [
  { key: 'caseNo', label: '案件编号', required: true },
  { key: 'caseName', label: '案件名称', required: true },
  { key: 'caseType', label: '案件类型', required: true },
  { key: 'caseSource', label: '案件来源', required: false },
  { key: 'filingDate', label: '立案日期', required: true },
  { key: 'status', label: '案件状态', required: true },
  { key: 'owner', label: '承办人', required: true },
  { key: 'amount', label: '涉案金额', required: false },
  { key: 'remark', label: '备注', required: false }
]

export const requiredHeaders = caseImportColumns
  .filter((column) => column.required)
  .map((column) => column.label)

export const allowedStatuses = ['待受理', '办理中', '已办结', '已归档']

const headerToKey = Object.fromEntries(caseImportColumns.map((column) => [column.label, column.key]))

export function parseCsv(text) {
  const rows = []
  let current = ''
  let row = []
  let inQuotes = false

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]
    const next = text[index + 1]

    if (char === '"' && inQuotes && next === '"') {
      current += '"'
      index += 1
    } else if (char === '"') {
      inQuotes = !inQuotes
    } else if (char === ',' && !inQuotes) {
      row.push(current.trim())
      current = ''
    } else if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && next === '\n') index += 1
      row.push(current.trim())
      if (row.some((cell) => cell !== '')) rows.push(row)
      row = []
      current = ''
    } else {
      current += char
    }
  }

  row.push(current.trim())
  if (row.some((cell) => cell !== '')) rows.push(row)
  return rows
}

export function validateCaseRows(rows) {
  if (!rows.length) {
    return { headers: [], cases: [], errors: ['导入文件为空，请先填写案件数据。'] }
  }

  const headers = rows[0].map((header) => header.replace(/^\uFEFF/, '').trim())
  const missingHeaders = requiredHeaders.filter((header) => !headers.includes(header))
  const errors = missingHeaders.map((header) => `缺少必填表头：${header}`)
  const caseNoSet = new Set()
  const cases = []

  rows.slice(1).forEach((cells, rowIndex) => {
    const displayRow = rowIndex + 2
    const item = {}

    headers.forEach((header, index) => {
      const key = headerToKey[header]
      if (key) item[key] = (cells[index] || '').trim()
    })

    caseImportColumns.forEach((column) => {
      if (column.required && !item[column.key]) {
        errors.push(`第 ${displayRow} 行：${column.label}不能为空`)
      }
    })

    if (item.caseNo) {
      if (caseNoSet.has(item.caseNo)) {
        errors.push(`第 ${displayRow} 行：案件编号 ${item.caseNo} 重复`)
      }
      caseNoSet.add(item.caseNo)
    }

    if (item.filingDate && Number.isNaN(Date.parse(item.filingDate))) {
      errors.push(`第 ${displayRow} 行：立案日期格式不正确，建议使用 YYYY-MM-DD`)
    }

    if (item.status && !allowedStatuses.includes(item.status)) {
      errors.push(`第 ${displayRow} 行：案件状态需为 ${allowedStatuses.join('、')} 之一`)
    }

    if (item.amount) {
      const numericAmount = Number(item.amount)
      if (Number.isNaN(numericAmount) || numericAmount < 0) {
        errors.push(`第 ${displayRow} 行：涉案金额需为非负数字`)
      } else {
        item.amount = numericAmount.toFixed(2)
      }
    }

    item.importedAt = new Date().toISOString()
    cases.push(item)
  })

  return { headers, cases, errors }
}

export function buildTemplateCsv() {
  const headerLine = caseImportColumns.map((column) => column.label).join(',')
  const exampleLine = [
    'AJ-2026-001',
    '合同纠纷案件',
    '民事',
    '窗口登记',
    '2026-05-30',
    '待受理',
    '张三',
    '20000',
    '示例数据，可删除后填写正式数据'
  ].join(',')

  return `${headerLine}\n${exampleLine}\n`
}
