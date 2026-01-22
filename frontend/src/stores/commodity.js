import { defineStore } from 'pinia'
import api from '@/api'

export const useCommodityStore = defineStore('commodity', {
  state: () => ({
    commodities: [],
    pagination: {
      page: 1,
      limit: 20,
      total: 0,
      pages: 0
    },
    loading: false,
    error: null
  }),

  actions: {
    async fetchCommodities(options = {}) {
      this.loading = true
      this.error = null
      try {
        const params = {
          page: options.page || this.pagination.page,
          limit: options.limit || this.pagination.limit,
          ...options
        }
        const res = await api.get('/commodities', { params })
        if (res.success) {
          this.commodities = res.data.items
          this.pagination = res.data.pagination
        }
      } catch (error) {
        this.error = error.message
        throw error
      } finally {
        this.loading = false
      }
    },

    async addCommodity(data) {
      const res = await api.post('/commodities/add', data)
      return res
    },

    async batchAddCommodities(urls) {
      const res = await api.post('/commodities/batch-add', { urls })
      return res
    },

    async updateCommodity(id, data) {
      const res = await api.put(`/commodities/${id}`, data)
      return res
    },

    async deleteCommodity(id) {
      const res = await api.delete(`/commodities/${id}`)
      return res
    },

    async syncCommodity(id) {
      const res = await api.post(`/commodities/${id}/sync`)
      return res
    }
  }
})
