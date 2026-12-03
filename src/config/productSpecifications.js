export const SPEC_GROUP_DELIMITER = '::'

export const STANDARD_SPEC_GROUPS = [
  {
    id: 'product-details',
    title: 'Product Details',
    fields: [
      'Product Name',
      'Brand',
      'Model Name',
      'Model Number',
      'Item Type',
      'Product Category',
      'Collection Name',
      'Subject Character',
      'Country of Origin',
    ],
  },
  {
    id: 'style-appearance',
    title: 'Style & Appearance',
    fields: [
      'Theme',
      'Style',
      'Colour',
      'Pattern',
      'Shape',
      'Character / Design',
      'Finish Type',
    ],
  },
  {
    id: 'features-specifications',
    title: 'Features & Specifications',
    fields: [
      'Product Features',
      'Additional Features',
      'Operation Mode',
      'Play Activity Location',
      'Is Assembly Required',
      'Are Batteries Required',
    ],
  },
  {
    id: 'materials-care',
    title: 'Materials & Care',
    fields: [
      'Primary Material',
      'Outer Material',
      'Enclosure Material',
      'Finish / Coating',
      'Care Instructions',
    ],
  },
  {
    id: 'measurements-dimensions',
    title: 'Measurements & Dimensions',
    fields: [
      'Item Dimensions (L × W × H)',
      'Item Weight',
      'Size',
      'Number of Pieces',
      'Number of Items',
      'Unit Count',
    ],
  },
  {
    id: 'included-components',
    title: 'Included Components',
    fields: [
      'Included Components',
      'Accessories',
      'Assembly Guide',
      'Packaging Contents',
    ],
  },
  {
    id: 'manufacturer-packaging',
    title: 'Manufacturer & Packaging Information',
    fields: [
      'Manufacturer',
      'Packer',
      'Importer',
      'Manufacturer Contact Information',
      'Packer Contact Information',
      'Importer Contact Information',
      'Manufacturer Part Number',
    ],
  },
  {
    id: 'safety-age',
    title: 'Safety & Age Information',
    fields: [
      'Recommended Age',
      'Safety Information',
      'Battery Requirements',
    ],
  },
]

export const MULTILINE_SPEC_FIELDS = new Set([
  'Product Features',
  'Additional Features',
  'Care Instructions',
  'Included Components',
  'Accessories',
  'Assembly Guide',
  'Packaging Contents',
  'Manufacturer Contact Information',
  'Packer Contact Information',
  'Importer Contact Information',
  'Safety Information',
  'Battery Requirements',
])

let uidCounter = 0
function nextId(prefix = 'spec') {
  uidCounter += 1
  return `${prefix}-${Date.now().toString(36)}-${uidCounter}`
}

/**
 * Parse flat product_specifications rows into ordered specification groups.
 * Grouped entries use `Group Title::Field Name` in `row.name`.
 * Legacy entries without delimiter go into "General Specifications".
 */
export function parseSpecificationGroups(specs = []) {
  if (!Array.isArray(specs) || specs.length === 0) return []

  const groups = []
  const groupMap = new Map()

  for (const row of specs) {
    const rawName = String(row?.name || '').trim()
    const rawValue = String(row?.value ?? '').trim()
    if (!rawName || !rawValue) continue

    const delimIdx = rawName.indexOf(SPEC_GROUP_DELIMITER)
    const groupTitle = delimIdx > 0 ? rawName.slice(0, delimIdx).trim() : 'General Specifications'
    const fieldName = delimIdx > 0 ? rawName.slice(delimIdx + SPEC_GROUP_DELIMITER.length).trim() : rawName

    if (!fieldName) continue

    const key = groupTitle.toLowerCase()
    let group = groupMap.get(key)
    if (!group) {
      group = {
        id: nextId('grp'),
        title: groupTitle,
        fields: [],
      }
      groupMap.set(key, group)
      groups.push(group)
    }

    group.fields.push({
      id: row?.id || nextId('fld'),
      name: fieldName,
      value: rawValue,
    })
  }

  return groups
}

/**
 * Build initial admin editor groups by merging saved specifications with the 8 standard segments.
 * Preserves saved group/field ordering while ensuring all 8 standard segments & fields are available.
 */
export function buildAdminSpecificationGroups(savedSpecs = []) {
  const parsedSaved = parseSpecificationGroups(savedSpecs)
  const savedByKey = new Map(parsedSaved.map((g) => [g.title.toLowerCase(), g]))
  const consumedKeys = new Set()

  // Build lookup of standard templates
  const standardByKey = new Map(STANDARD_SPEC_GROUPS.map((g) => [g.title.toLowerCase(), g]))

  const buildMergedGroup = (templateGroup, savedGroup) => {
    const templateFieldSet = new Set(templateGroup.fields.map((f) => f.toLowerCase()))
    const savedFieldMap = new Map()
    const extraSavedFields = []

    if (savedGroup) {
      for (const sf of savedGroup.fields) {
        const fk = sf.name.toLowerCase()
        if (templateFieldSet.has(fk) && !savedFieldMap.has(fk)) {
          savedFieldMap.set(fk, sf)
        } else {
          extraSavedFields.push({
            id: sf.id || nextId('fld'),
            name: sf.name,
            value: sf.value,
            isCustom: true,
          })
        }
      }
    }

    const mergedFields = templateGroup.fields.map((fieldName) => {
      const match = savedFieldMap.get(fieldName.toLowerCase())
      return {
        id: match?.id || nextId('fld'),
        name: fieldName,
        value: match?.value || '',
        isCustom: false,
      }
    })

    return {
      id: templateGroup.id,
      title: savedGroup?.title || templateGroup.title,
      isStandard: true,
      fields: [...mergedFields, ...extraSavedFields],
    }
  }

  const result = []

  // First, if the product already has saved grouped specs, respect their saved order
  if (parsedSaved.length > 0) {
    for (const savedGroup of parsedSaved) {
      const key = savedGroup.title.toLowerCase()
      consumedKeys.add(key)
      const template = standardByKey.get(key)
      if (template) {
        result.push(buildMergedGroup(template, savedGroup))
      } else {
        result.push({
          id: savedGroup.id || nextId('grp'),
          title: savedGroup.title,
          isStandard: false,
          fields: savedGroup.fields.map((f) => ({ ...f, isCustom: true })),
        })
      }
    }
  }

  // Append any standard groups not yet present in saved specs
  for (const template of STANDARD_SPEC_GROUPS) {
    const key = template.title.toLowerCase()
    if (!consumedKeys.has(key)) {
      result.push(buildMergedGroup(template, savedByKey.get(key)))
    }
  }

  return result
}

/**
 * Flatten structured admin groups into flat `{ name, value }` rows for persistence.
 * Empty field values and empty groups are omitted cleanly.
 */
export function flattenSpecificationGroups(groups = []) {
  const flat = []
  for (const group of groups) {
    const title = String(group?.title || '').trim()
    if (!title) continue
    for (const field of group?.fields || []) {
      const name = String(field?.name || '').trim()
      const value = String(field?.value ?? '').trim()
      if (!name || !value) continue
      flat.push({
        name: `${title}${SPEC_GROUP_DELIMITER}${name}`,
        value,
      })
    }
  }
  return flat
}
