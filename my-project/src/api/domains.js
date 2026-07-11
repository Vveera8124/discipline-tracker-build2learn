import { apiFetch } from './client'

const DOMAIN_DESCRIPTIONS = {
  body: 'Body care, movement, and rest',
  mind: 'Focus, learning, and cognitive growth',
  spiritual: 'Faith, mindfulness, and inner life',
}

let domainsCache = null

export async function fetchDomains() {
  if (domainsCache) {
    return { success: true, data: domainsCache }
  }

  const result = await apiFetch('/domains')
  if (result.success) {
    domainsCache = result.data
  }
  return result
}

export function getDomainById(domainId) {
  return domainsCache?.find((domain) => domain.id === domainId) ?? null
}

export function clearDomainsCache() {
  domainsCache = null
}

export async function getCategories() {
  const result = await fetchDomains()
  if (!result.success) {
    return result
  }

  const categories = result.data.map((domain) => ({
    id: domain.key,
    domainId: domain.id,
    label: domain.name,
    description: DOMAIN_DESCRIPTIONS[domain.key] ?? '',
    habits: domain.subcategories.map((sub) => ({
      id: sub.key,
      label: sub.name,
      subcategoryId: sub.id,
    })),
  }))

  return { success: true, data: categories }
}
