import { useCallback, useEffect, useState } from 'react'
import { fetchMenuItems } from '../api/menuItemsApi'
import { fetchTables, fetchCategories } from '../api/cmsClient'
import { menuItems as sampleMenuItems, tables as sampleTables } from '../data/sampleMenu'

export function useCafeData() {
  const [remoteMenuItems, setRemoteMenuItems] = useState([])
  const [remoteTables, setRemoteTables] = useState([])
  const [remoteCategories, setRemoteCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [useSampleMenu, setUseSampleMenu] = useState(false)
  const [useSampleTables, setUseSampleTables] = useState(false)
  const [useSampleCategories, setUseSampleCategories] = useState(false)

  const loadCollections = useCallback(async () => {
    setLoading(true); setError(''); setUseSampleMenu(false)
    setUseSampleTables(false); setUseSampleCategories(false)

    const loadOne = async (loader, setter, name) => {
      try {
        const items = await loader()
        if (!items.length) throw new Error(`CMSX returned an empty ${name} collection.`)
        setter(items)
        return ''
      } catch (requestError) {
        setter([])
        return requestError instanceof Error ? requestError.message : `Unable to load CMSX ${name}.`
      }
    }

    const results = await Promise.all([
      loadOne(fetchMenuItems, setRemoteMenuItems, 'menu'),
      loadOne(fetchTables, setRemoteTables, 'tables'),
      loadOne(fetchCategories, setRemoteCategories, 'categories'),
    ])
    const failures = results.filter(Boolean)
    setError(failures.join(' '))
    setLoading(false)
  }, [])
  useEffect(() => {
    const timer = window.setTimeout(loadCollections, 0)
    return () => window.clearTimeout(timer)
  }, [loadCollections])

  const useAllSampleData = () => {
    setUseSampleMenu(true)
    setUseSampleTables(true)
    setUseSampleCategories(true)
  }

  return {
    menuItems: useSampleMenu ? sampleMenuItems : remoteMenuItems,
    tables: useSampleTables ? sampleTables : remoteTables,
    categories: useSampleCategories ? sampleMenuItems.map((item) => item.category_slug).filter((value, index, all) => all.indexOf(value) === index).map((slug, index) => ({ id: `sample-${slug}`, slug, name: slug.replace(/-/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()), sortOrder: index })) : remoteCategories,
    loading, error, retry: loadCollections,
    useSampleMenu, setUseSampleMenu, useSampleTables, setUseSampleTables,
    useSampleCategories, setUseSampleCategories,
    useAllSampleData,
  }
}
