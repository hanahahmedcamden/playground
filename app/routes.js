const express = require('express')
const lcppCases = require('./data/lcpp-cases')

const router = express.Router()

router.get('/', (req, res) => {
  res.render('index')
})

router.get('/lcpp/start', (req, res) => {
  res.render('lcpp/start')
})

router.get('/lcpp/filters', (req, res) => {
  renderLcppCases(req, res)
})

router.get('/lcpp/filters-2', (req, res) => {
  res.render('lcpp/filters-2', {
    filters: req.session.data.lcppFilters2 || {},
    filtersApplied: req.session.data.lcppFilters2Applied
  })
})

function renderLcppCases(req, res, errors = {}, submittedFilters) {
  const filters = submittedFilters || req.session.data.lcppFilters || {}
  const contains = (value, query) => !query || value.toLowerCase().includes(query.toLowerCase())
  const toDate = value => value ? value.split('/').reverse().join('-') : ''
  const filtered = lcppCases.filter(record => {
    return contains(record.requestId, filters.requestId)
      && contains(record.reference, filters.caseReference)
      && contains(record.team, filters.teamName)
      && (!filters.requestStatus || record.status === filters.requestStatus)
      && (!filters.requestDate || record.date === toDate(filters.requestDate))
      && (!filters.neededFrom || record.neededDate >= toDate(filters.neededFrom))
      && (!filters.neededTo || record.neededDate <= toDate(filters.neededTo))
      && (!filters.slaMet || record.slaMet === filters.slaMet)
      && contains(record.contact, filters.contactName)
      && contains(record.email, filters.contactEmail)
      && contains(record.officer, filters.officerName)
      && contains(record.propertyReference, filters.propertyReferences)
      && contains(record.address, filters.address)
      && (!filters.fieldNames?.length || filters.fieldNames.some(field => record.fieldNames.includes(field)))
  })
  const sortKeys = ['status', 'reference', 'service', 'dateCreated', 'contact', 'officer', 'daysLeft']
  const sort = sortKeys.includes(req.query.sort) ? req.query.sort : ''
  const direction = req.query.direction === 'descending' ? 'descending' : 'ascending'
  const listUrl = (changes, tab = 'all-cases') => {
    const query = new URLSearchParams()
    for (const key of ['sort', 'direction', 'activePage', 'inactivePage']) {
      const value = changes[key] ?? req.query[key]
      if (typeof value === 'string' || typeof value === 'number') query.set(key, value)
    }
    return `/lcpp/filters${query.size ? `?${query}` : ''}#${tab}`
  }
  const paginate = (rows, size, page) => {
    if (sort) rows.sort((a, b) => String(a[sort] ?? '').localeCompare(String(b[sort] ?? ''), 'en', { numeric: true }) * (direction === 'ascending' ? 1 : -1))
    const pages = Math.ceil(rows.length / size)
    const current = Math.min(Math.max(parseInt(page, 10) || 1, 1), pages || 1)
    return { rows: rows.slice((current - 1) * size, current * size), total: rows.length, pages, current }
  }
  const lists = rows => ({
    active: paginate(rows.filter(record => record.active), 6, req.query.activePage),
    inactive: paginate(rows.filter(record => !record.active), 5, req.query.inactivePage)
  })

  res.status(Object.keys(errors).length ? 422 : 200).render('lcpp/filters', {
    filters, errors, sort, direction, listUrl,
    allCases: lists(filtered),
    myCases: lists(filtered.filter(record => record.officer === '(Name)')),
    informationRequests: lists(filtered),
    errorList: Object.entries(errors).map(([field, text]) => ({ href: `#${field}`, text }))
  })
}

function submitLcppFilters(req, res, variant = 1) {
  const filters = {}
  for (const field of ['requestId', 'caseReference', 'teamName', 'requestStatus', 'requestDate', 'neededFrom', 'neededTo', 'slaMet', 'contactName', 'contactEmail', 'officerName', 'propertyReferences', 'address']) {
    filters[field] = typeof req.body[field] === 'string' ? req.body[field].trim() : ''
  }

  const fieldNames = Array.isArray(req.body.fieldNames)
    ? req.body.fieldNames
    : req.body.fieldNames ? [req.body.fieldNames] : []

  filters.fieldNames = [...new Set(fieldNames.filter(value => /^Field option ([1-9]|1[0-9]|20)$/.test(value)))]
  const errors = {}
  for (const [field, label] of [['requestDate', 'date of request'], ['neededFrom', 'request needed from date'], ['neededTo', 'request needed to date']]) {
    if (!filters[field]) continue
    const [day, month, year] = filters[field].split('/').map(Number)
    const date = new Date(Date.UTC(year, month - 1, day))
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(filters[field]) || date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
      errors[field] = `Enter the ${label} as a real date, for example 01/01/2026`
    }
  }
  if (!errors.neededFrom && !errors.neededTo && filters.neededFrom && filters.neededTo && filters.neededFrom.split('/').reverse().join('-') > filters.neededTo.split('/').reverse().join('-')) {
    errors.neededTo = 'Enter a request needed to date that is on or after the from date'
  }
  if (Object.keys(errors).length) {
    if (variant === 1) return renderLcppCases(req, res, errors, filters)
    return res.status(422).render('lcpp/filters-2', {
      filters, errors,
      errorList: Object.entries(errors).map(([field, text]) => ({ href: `#${field}`, text }))
    })
  }
  const dataKey = variant === 2 ? 'lcppFilters2' : 'lcppFilters'
  req.session.data[dataKey] = filters
  req.session.data[`${dataKey}Applied`] = true
  res.redirect(variant === 2 ? '/lcpp/filters-2' : '/lcpp/filters')
}

router.post('/lcpp/filters', (req, res) => {
  submitLcppFilters(req, res)
})

router.post('/lcpp/filters-2', (req, res) => {
  submitLcppFilters(req, res, 2)
})

router.post('/lcpp/filters-2/reset', (req, res) => {
  delete req.session.data.lcppFilters2
  delete req.session.data.lcppFilters2Applied
  res.redirect('/lcpp/filters-2')
})

router.post('/lcpp/filters/reset', (req, res) => {
  delete req.session.data.lcppFilters
  delete req.session.data.lcppFiltersApplied
  res.redirect('/lcpp/filters')
})

router.get('/lcpp/cases/:id', (req, res) => {
  const record = lcppCases.find(record => record.id === req.params.id)
  if (!record) return res.status(404).render('404')
  res.render('lcpp/case-details', { record })
})

router.get('/lcpp/reports', (req, res) => {
  res.render('lcpp/reports')
})

// Fictional branching example. Each screen has its own view and explicit route.
function equipmentErrors(res, page, errors, data) {
  return res.status(422).render(`event-equipment/${page}`, {
    data, errors,
    errorList: Object.entries(errors).map(([field, text]) => ({ href: `#${field}`, text }))
  })
}

router.get('/event-equipment/start', (req, res) => {
  res.render('event-equipment/start')
})
router.get('/event-equipment/eligibility', (req, res) => {
  res.render('event-equipment/eligibility')
})
router.post('/event-equipment/eligibility', (req, res) => {
  const errors = {}
  if (!['Yes', 'No'].includes(req.body.equipmentEligible)) errors.equipmentEligible = 'Select whether your event is in Camden'
  if (Object.keys(errors).length) return equipmentErrors(res, 'eligibility', errors, { ...req.session.data, ...req.body })
  req.session.data.equipmentEligible = req.body.equipmentEligible
  if (req.body.equipmentEligible === 'No') return res.redirect('/event-equipment/not-eligible')
  res.redirect('/event-equipment/fulfilment')
})
router.get('/event-equipment/not-eligible', (req, res) => {
  res.render('event-equipment/not-eligible')
})
router.get('/event-equipment/fulfilment', (req, res) => {
  res.render('event-equipment/fulfilment')
})
router.post('/event-equipment/fulfilment', (req, res) => {
  const errors = {}
  if (!['Collection', 'Delivery'].includes(req.body.equipmentFulfilment)) errors.equipmentFulfilment = 'Select collection or delivery'
  if (Object.keys(errors).length) return equipmentErrors(res, 'fulfilment', errors, { ...req.session.data, ...req.body })
  req.session.data.equipmentFulfilment = req.body.equipmentFulfilment
  if (req.body.equipmentFulfilment === 'Delivery') return res.redirect('/event-equipment/delivery')
  delete req.session.data.equipmentAddress
  res.redirect('/event-equipment/collection')
})
router.get('/event-equipment/delivery', (req, res) => {
  if (req.session.data.equipmentFulfilment !== 'Delivery') return res.redirect('/event-equipment/fulfilment')
  res.render('event-equipment/delivery')
})
router.post('/event-equipment/delivery', (req, res) => {
  if (req.session.data.equipmentFulfilment !== 'Delivery') return res.redirect('/event-equipment/fulfilment')
  const errors = {}
  if (!req.body.equipmentAddress?.trim()) errors.equipmentAddress = 'Enter the delivery address'
  if (Object.keys(errors).length) return equipmentErrors(res, 'delivery', errors, { ...req.session.data, ...req.body })
  req.session.data.equipmentAddress = req.body.equipmentAddress.trim()
  res.redirect('/event-equipment/contact')
})
router.get('/event-equipment/collection', (req, res) => {
  res.render('event-equipment/collection')
})
router.post('/event-equipment/collection', (req, res) => {
  res.redirect('/event-equipment/contact')
})
router.get('/event-equipment/contact', (req, res) => {
  res.render('event-equipment/contact')
})
router.post('/event-equipment/contact', (req, res) => {
  const errors = {}
  if (!['Email', 'Phone'].includes(req.body.equipmentContact)) errors.equipmentContact = 'Select how we should contact you'
  if (req.body.equipmentContact === 'Email') {
    if (!req.body.equipmentEmail?.trim()) errors.equipmentEmail = 'Enter your email address'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(req.body.equipmentEmail)) errors.equipmentEmail = 'Enter an email address in the correct format'
  }
  if (req.body.equipmentContact === 'Phone' && !req.body.equipmentPhone?.trim()) errors.equipmentPhone = 'Enter your phone number'
  if (Object.keys(errors).length) return equipmentErrors(res, 'contact', errors, { ...req.session.data, ...req.body })
  Object.assign(req.session.data, {
    equipmentContact: req.body.equipmentContact,
    equipmentEmail: req.body.equipmentContact === 'Email' ? req.body.equipmentEmail.trim() : '',
    equipmentPhone: req.body.equipmentContact === 'Phone' ? req.body.equipmentPhone.trim() : ''
  })
  res.redirect('/event-equipment/equipment')
})
router.get('/event-equipment/equipment', (req, res) => {
  res.render('event-equipment/equipment')
})
router.post('/event-equipment/equipment', (req, res) => {
  const errors = {}
  if (!['Tables', 'Chairs', 'Gazebo'].includes(req.body.equipment)) errors.equipment = 'Select the equipment you need'
  if (Object.keys(errors).length) return equipmentErrors(res, 'equipment', errors, { ...req.session.data, ...req.body })
  req.session.data.equipment = req.body.equipment
  delete req.session.data.gazeboLocation
  if (req.body.equipment === 'Gazebo') return res.redirect('/event-equipment/gazebo-location')
  res.redirect('/event-equipment/check-answers')
})
router.get('/event-equipment/gazebo-location', (req, res) => {
  if (req.session.data.equipment !== 'Gazebo') return res.redirect('/event-equipment/equipment')
  res.render('event-equipment/gazebo-location')
})
router.post('/event-equipment/gazebo-location', (req, res) => {
  if (req.session.data.equipment !== 'Gazebo') return res.redirect('/event-equipment/equipment')
  const errors = {}
  if (!['Camden park', 'Other outdoor space'].includes(req.body.gazeboLocation)) errors.gazeboLocation = 'Select where you will use the gazebo'
  if (Object.keys(errors).length) return equipmentErrors(res, 'gazebo-location', errors, { ...req.session.data, ...req.body })
  req.session.data.gazeboLocation = req.body.gazeboLocation
  if (req.body.gazeboLocation === 'Camden park') return res.redirect('/event-equipment/park-permission')
  res.redirect('/event-equipment/check-answers')
})
router.get('/event-equipment/park-permission', (req, res) => {
  if (req.session.data.equipment !== 'Gazebo' || req.session.data.gazeboLocation !== 'Camden park') return res.redirect('/event-equipment/equipment')
  res.render('event-equipment/park-permission')
})
router.post('/event-equipment/park-permission', (req, res) => {
  if (req.session.data.equipment !== 'Gazebo' || req.session.data.gazeboLocation !== 'Camden park') return res.redirect('/event-equipment/equipment')
  res.redirect('/event-equipment/check-answers')
})
router.get('/event-equipment/check-answers', (req, res) => {
  res.render('event-equipment/check-answers')
})
router.post('/event-equipment/check-answers', (req, res) => {
  res.redirect('/event-equipment/confirmation')
})
router.get('/event-equipment/confirmation', (req, res) => {
  res.render('event-equipment/confirmation')
})

router.get('/permit/start', (req, res) => {
  res.render('permit/start')
})

router.get('/permit/address', (req, res) => {
  res.render('permit/address')
})

router.post('/permit/address', (req, res) => {
  const { addressLine1, postcode } = req.body
  const errors = {}

  if (!addressLine1 || !addressLine1.trim()) {
    errors.addressLine1 = 'Enter the first line of your address'
  }

  if (!postcode || !postcode.trim()) {
    errors.postcode = 'Enter your postcode'
  }

  if (Object.keys(errors).length) {
    return res.status(422).render('permit/address', {
      errors,
      errorList: Object.entries(errors).map(([field, text]) => ({
        href: `#${field}`,
        text
      }))
    })
  }

  req.session.data.addressLine1 = addressLine1.trim()
  req.session.data.addressLine2 = req.body.addressLine2 && req.body.addressLine2.trim()
  req.session.data.postcode = postcode.trim().toUpperCase()

  res.redirect('/permit/check-answers')
})

router.get('/permit/check-answers', (req, res) => {
  res.render('permit/check-answers')
})

router.post('/permit/check-answers', (req, res) => {
  res.redirect('/permit/confirmation')
})

router.get('/permit/confirmation', (req, res) => {
  res.render('permit/confirmation')
})

router.get('/complaints', (req, res) => {
  res.redirect('/complaints/who-for')
})

router.get('/complaints/who-for', (req, res) => {
  res.render('complaints/who-for')
})

router.post('/complaints/who-for', (req, res) => {
  req.session.data.complaintFor = req.body.complaintFor || 'myself'
  req.session.data.hasPermission = req.body.hasPermission
  req.session.data.permissionDocument = req.body.complaintFor === 'someone-else' ? 'No file chosen' : undefined
  res.redirect('/complaints/service')
})

router.get('/complaints/service', (req, res) => {
  res.render('complaints/service')
})

router.post('/complaints/service', (req, res) => {
  req.session.data.service = req.body.service

  if (req.body.service === 'Community safety') {
    return res.redirect('/complaints/community-safety')
  }

  res.redirect('/complaints/previous-complaint')
})

router.get('/complaints/community-safety', (req, res) => {
  req.session.data.service = req.session.data.service || 'Community safety'
  res.render('complaints/community-safety')
})

router.post('/complaints/community-safety', (req, res) => {
  req.session.data.service = 'Community safety'
  req.session.data.communitySafetyArea = req.body.communitySafetyArea
  req.session.data.communitySafetyOther = req.body.communitySafetyOther
  res.redirect('/complaints/previous-complaint')
})

router.get('/complaints/previous-complaint', (req, res) => {
  res.render('complaints/previous-complaint')
})

router.post('/complaints/previous-complaint', (req, res) => {
  req.session.data.previousComplaint = req.body.previousComplaint || 'no'
  req.session.data.previousComplaintReference = req.body.previousComplaintReference
  res.redirect('/complaints/your-details')
})

router.get('/complaints/your-details', (req, res) => {
  res.render('complaints/your-details')
})

router.post('/complaints/your-details', (req, res) => {
  Object.assign(req.session.data, {
    firstName: req.body.firstName,
    lastName: req.body.lastName,
    addressLine1: req.body.addressLine1,
    addressLine2: req.body.addressLine2,
    townOrCity: req.body.townOrCity,
    county: req.body.county,
    postcode: req.body.postcode,
    email: req.body.email,
    phone: req.body.phone,
    responseMethods: Array.isArray(req.body.responseMethods)
      ? req.body.responseMethods
      : req.body.responseMethods ? [req.body.responseMethods] : []
  })

  res.redirect('/complaints/complaint-details')
})

router.get('/complaints/complaint-details', (req, res) => {
  res.render('complaints/complaint-details')
})

router.post('/complaints/complaint-details', (req, res) => {
  Object.assign(req.session.data, {
    complaintDescription: req.body.complaintDescription,
    incidentDate: req.body.incidentDate,
    impact: req.body.impact,
    desiredOutcome: req.body.desiredOutcome
  })

  res.redirect('/complaints/supporting-documents')
})

router.get('/complaints/supporting-documents', (req, res) => {
  res.render('complaints/supporting-documents')
})

router.post('/complaints/supporting-documents', (req, res) => {
  req.session.data.supportingDocument = 'file.pdf'
  res.redirect('/complaints/reasonable-adjustments')
})

router.get('/complaints/reasonable-adjustments', (req, res) => {
  res.render('complaints/reasonable-adjustments')
})

router.post('/complaints/reasonable-adjustments', (req, res) => {
  req.session.data.needsAdjustments = req.body.needsAdjustments || 'no'
  req.session.data.adjustmentsDetails = req.body.adjustmentsDetails
  res.redirect('/complaints/confirmation')
})

router.get('/complaints/confirmation', (req, res) => {
  res.render('complaints/confirmation')
})

router.post('/clear-data', (req, res) => {
  req.session.data = {}
  res.redirect('/')
})

module.exports = router
