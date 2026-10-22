// Fictional records for reviewing the case-list layout and filter interactions.
const activeExamples = [
  ['Active', 'Leaseholder Services', 5],
  ['Active', 'Leaseholder Services', 5],
  ['Active', 'Major Works', 5],
  ['Overdue', 'Major Works', 0],
  ['Overdue', 'Keys and Fobs', 0],
  ['Overdue', 'Consultations', 0]
]
const inactiveStatuses = ['Cancelled', 'Cancelled', 'Draft', 'Completed', 'Rejected']

const cases = []
for (let page = 1; page <= 3; page += 1) {
  const examples = [
    ...activeExamples.map(([status, service, daysLeft]) => ({ status, service, daysLeft, active: true })),
    ...inactiveStatuses.map(status => ({ status, service: 'Keys & Fobs', active: false }))
  ]

  for (const [index, example] of examples.entries()) {
    const number = cases.length + 1
    cases.push({
      ...example,
      id: `case-${number}`,
      reference: example.active ? `LS${page}` : `LS${122 + page}`,
      requestId: `IR${String(number).padStart(3, '0')}`,
      dateCreated: '1 January 2026',
      date: '2026-01-01',
      neededDate: example.daysLeft === 5 ? '2026-01-06' : '2026-01-01',
      contact: 'First Last',
      email: 'name@example.com',
      officer: page > 1 && index === 0 ? '(Name)' : 'No one',
      team: 'Housing',
      address: '1 Example Street, Camden',
      propertyReference: `PROP${number}`,
      slaMet: example.status === 'Overdue' ? 'No' : 'Yes',
      fieldNames: [`Field option ${((number - 1) % 20) + 1}`]
    })
  }
}

module.exports = cases
