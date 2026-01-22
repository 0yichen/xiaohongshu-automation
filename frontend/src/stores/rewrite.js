import { defineStore } from 'pinia'
import api from '@/api'

export const useRewriteStore = defineStore('rewrite', {
  state: () => ({
    rewrites: [],
    pagination: {
      page: 1,
      limit: 20,
      total: 0,
      pages: 0
    },
    styles: [],
    templates: [],
    loading: false,
    generating: false,
    error: null
  }),

  actions: {
    async fetchRewrites(options = {}) {
      this.loading = true
      this.error = null
      try {
        const params = {
          page: options.page || this.pagination.page,
          limit: options.limit || this.pagination.limit,
          ...options
        }
        const res = await api.get('/ai/rewrites', { params })
        if (res.success) {
          this.rewrites = res.data.items
          this.pagination = res.data.pagination
        }
      } catch (error) {
        this.error = error.message
        throw error
      } finally {
        this.loading = false
      }
    },

    async rewrite(commodityId, options = {}) {
      this.generating = true
      this.error = null
      try {
        const res = await api.post('/ai/rewrite', {
          commodityId,
          ...options
        })
        return res
      } catch (error) {
        this.error = error.message
        throw error
      } finally {
        this.generating = false
      }
    },

    async batchRewrite(commodityIds, options = {}) {
      this.generating = true
      this.error = null
      try {
        const res = await api.post('/ai/rewrite-batch', {
          commodityIds,
          ...options
        })
        return res
      } catch (error) {
        this.error = error.message
        throw error
      } finally {
        this.generating = false
      }
    },

    async generateImages(rewriteId, count = 4) {
      this.generating = true
      try {
        const res = await api.post('/ai/generate-images', {
          rewriteId,
          count
        })
        return res
      } catch (error) {
        this.error = error.message
        throw error
      } finally {
        this.generating = false
      }
    },

    async updateRewrite(id, data) {
      const res = await api.put(`/ai/rewrite/${id}`, data)
      return res
    },

    async deleteRewrite(id) {
      const res = await api.delete(`/ai/rewrite/${id}`)
      return res
    },

    async fetchStyles() {
      const res = await api.get('/ai/styles')
      if (res.success) {
        this.styles = res.data
      }
      return res
    },

    async fetchTemplates() {
      const res = await api.get('/ai/templates')
      if (res.success) {
        this.templates = res.data
      }
      return res
    }
  }
})
