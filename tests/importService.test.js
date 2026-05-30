import test from 'node:test'
import assert from 'node:assert/strict'
import { buildTemplateCsv, parseCsv, validateCaseRows } from '../src/importService.js'

test('parses template csv and validates a successful case row', () => {
  const rows = parseCsv(buildTemplateCsv())
  const result = validateCaseRows(rows)

  assert.deepEqual(result.errors, [])
  assert.equal(result.cases.length, 1)
  assert.equal(result.cases[0].caseNo, 'AJ-2026-001')
  assert.equal(result.cases[0].caseName, '合同纠纷案件')
  assert.equal(result.cases[0].status, '待受理')
  assert.equal(result.cases[0].amount, '20000.00')
})

test('reports missing required headers and invalid row values', () => {
  const rows = parseCsv('案件编号,案件名称,立案日期,案件状态,承办人\nAJ-1,,not-date,未知状态,李四')
  const result = validateCaseRows(rows)

  assert.ok(result.errors.includes('缺少必填表头：案件类型'))
  assert.ok(result.errors.includes('第 2 行：案件名称不能为空'))
  assert.ok(result.errors.includes('第 2 行：案件类型不能为空'))
  assert.ok(result.errors.includes('第 2 行：立案日期格式不正确，建议使用 YYYY-MM-DD'))
  assert.ok(result.errors.includes('第 2 行：案件状态需为 待受理、办理中、已办结、已归档 之一'))
})

test('detects duplicate case numbers in the uploaded file', () => {
  const rows = parseCsv([
    '案件编号,案件名称,案件类型,立案日期,案件状态,承办人',
    'AJ-1,案件一,民事,2026-05-30,待受理,王五',
    'AJ-1,案件二,民事,2026-05-31,办理中,赵六'
  ].join('\n'))
  const result = validateCaseRows(rows)

  assert.ok(result.errors.includes('第 3 行：案件编号 AJ-1 重复'))
})
