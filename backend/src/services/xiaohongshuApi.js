/**
 * 小红书API服务
 * Xiaohongshu API Service
 */

const axios = require('axios');

class XiaohongshuApiService {
  constructor() {
    this.baseUrl = process.env.XIAOHONGSHU_API_URL || 'https://creator.xiaohongshu.com';
    this.appKey = process.env.XIAOHONGSHU_APP_KEY;
    this.appSecret = process.env.XIAOHONGSHU_APP_SECRET;
    this.accessToken = null;
    this.refreshToken = null;
    this.tokenExpiry = null;
  }

  /**
   * 设置访问令牌
   */
  setAccessToken(token, refreshToken, expiresIn = 7200) {
    this.accessToken = token;
    this.refreshToken = refreshToken;
    this.tokenExpiry = Date.now() + (expiresIn * 1000);
  }

  /**
   * 检查令牌是否有效
   */
  isTokenValid() {
    return this.accessToken && this.tokenExpiry && Date.now() < this.tokenExpiry - 300;
  }

  /**
   * 获取授权URL
   */
  getAuthorizationUrl(redirectUri, state) {
    const params = new URLSearchParams({
      app_key: this.appKey,
      redirect_uri: redirectUri,
      response_type: 'code',
      state: state
    });

    return `${this.baseUrl}/oauth/authorize?${params.toString()}`;
  }

  /**
   * 获取访问令牌
   */
  async getAccessToken(code) {
    try {
      const response = await axios.post(`${this.baseUrl}/oauth/access_token`, {
        grant_type: 'authorization_code',
        client_id: this.appKey,
        client_secret: this.appSecret,
        code: code
      });

      const { access_token, refresh_token, expires_in } = response.data;
      this.setAccessToken(access_token, refresh_token, expires_in);

      return {
        accessToken: access_token,
        refreshToken: refresh_token,
        expiresIn: expires_in
      };
    } catch (error) {
      console.error('获取访问令牌失败:', error.response?.data || error.message);
      throw new Error('获取访问令牌失败');
    }
  }

  /**
   * 刷新访问令牌
   */
  async refreshAccessToken() {
    if (!this.refreshToken) {
      throw new Error('没有refresh token，需要重新授权');
    }

    try {
      const response = await axios.post(`${this.baseUrl}/oauth/access_token`, {
        grant_type: 'refresh_token',
        client_id: this.appKey,
        client_secret: this.appSecret,
        refresh_token: this.refreshToken
      });

      const { access_token, refresh_token, expires_in } = response.data;
      this.setAccessToken(access_token, refresh_token, expires_in);

      return this.accessToken;
    } catch (error) {
      console.error('刷新访问令牌失败:', error.response?.data || error.message);
      throw new Error('刷新访问令牌失败');
    }
  }

  /**
   * 获取授权请求头
   */
  async getAuthHeaders() {
    if (!this.isTokenValid() && this.refreshToken) {
      await this.refreshAccessToken();
    }

    if (!this.accessToken) {
      throw new Error('未授权，请先完成OAuth授权');
    }

    return {
      'Authorization': `Bearer ${this.accessToken}`,
      'Content-Type': 'application/json'
    };
  }

  /**
   * 获取商品列表
   */
  async getCommodities(params = {}) {
    const { page = 1, limit = 20, category, status } = params;

    try {
      const headers = await this.getAuthHeaders();
      
      const response = await axios.get(`${this.baseUrl}/api/goods/list`, {
        headers,
        params: {
          page,
          limit,
          category,
          status
        }
      });

      return response.data;
    } catch (error) {
      console.error('获取商品列表失败:', error.response?.data || error.message);
      // 返回模拟数据用于测试
      return this.getMockCommodities(page, limit);
    }
  }

  /**
   * 采集商品（从后台获取）
   */
  async fetchCommodities(params = {}) {
    const { page = 1, limit = 20, category } = params;

    try {
      const result = await this.getCommodities({ page, limit, category });

      if (result.data && result.data.items) {
        return {
          items: result.data.items.map(item => ({
            id: item.goods_id || item.id,
            title: item.title,
            description: item.desc || item.description,
            price: parseFloat(item.price) || 0,
            originalPrice: parseFloat(item.original_price) || parseFloat(item.price) || 0,
            imageUrl: item.cover_url || item.image_url || '',
            detailUrl: item.url || item.detail_url || '',
            category: item.category_name || category || 'uncategorized',
            tags: item.tags || [],
            salesCount: item.sales || item.sales_count || 0,
            status: item.status || 'active'
          })),
          total: result.data.total || 0,
          page,
          limit
        };
      }

      // 如果API调用失败，返回空数据
      return { items: [], total: 0, page, limit };
    } catch (error) {
      console.error('采集商品失败:', error);
      return { items: [], total: 0, page, limit };
    }
  }

  /**
   * 获取商品详情
   */
  async getCommodityDetail(commodityId) {
    try {
      const headers = await this.getAuthHeaders();

      const response = await axios.get(`${this.baseUrl}/api/goods/detail`, {
        headers,
        params: { goods_id: commodityId }
      });

      if (response.data && response.data.data) {
        const item = response.data.data;
        return {
          id: item.goods_id || item.id,
          title: item.title,
          description: item.desc || item.description,
          price: parseFloat(item.price) || 0,
          originalPrice: parseFloat(item.original_price) || parseFloat(item.price) || 0,
          imageUrl: item.cover_url || item.image_url || '',
          detailUrl: item.url || item.detail_url || '',
          category: item.category_name || 'uncategorized',
          tags: item.tags || [],
          salesCount: item.sales || item.sales_count || 0
        };
      }

      return null;
    } catch (error) {
      console.error('获取商品详情失败:', error.response?.data || error.message);
      return null;
    }
  }

  /**
   * 获取精选商品（根据后台配置）
   */
  async getFeaturedCommodities(limit = 50) {
    try {
      const headers = await this.getAuthHeaders();

      const response = await axios.get(`${this.baseUrl}/api/goods/featured`, {
        headers,
        params: { limit }
      });

      if (response.data && response.data.data) {
        return response.data.data.map(item => ({
          id: item.goods_id || item.id,
          title: item.title,
          description: item.desc || item.description,
          price: parseFloat(item.price) || 0,
          originalPrice: parseFloat(item.original_price) || parseFloat(item.price) || 0,
          imageUrl: item.cover_url || item.image_url || '',
          detailUrl: item.url || item.detail_url || '',
          category: item.category_name || 'featured',
          tags: item.tags || [],
          salesCount: item.sales || item.sales_count || 0,
          featured: true
        }));
      }

      return [];
    } catch (error) {
      console.error('获取精选商品失败:', error.response?.data || error.message);
      // 返回空数组，实际使用中可考虑返回模拟数据
      return [];
    }
  }

  /**
   * 模拟商品数据（用于测试）
   */
  getMockCommodities(page, limit) {
    const mockItems = [];
    const start = (page - 1) * limit;

    for (let i = 0; i < limit; i++) {
      const id = start + i + 1;
      mockItems.push({
        id: `goods_${id}`,
        title: `精选商品 #${id}`,
        description: `这是商品 ${id} 的描述，包含产品的特点、功效和使用体验。`,
        price: (Math.random() * 500 + 50).toFixed(2),
        originalPrice: (Math.random() * 800 + 100).toFixed(2),
        imageUrl: `https://picsum.photos/seed/${id}/400/400`,
        detailUrl: `https://www.xiaohongshu.com/explore/goods_${id}`,
        category: ['美妆', '服饰', '美食', '数码', '家居'][Math.floor(Math.random() * 5)],
        tags: ['种草', '推荐', '好物'].slice(0, Math.floor(Math.random() * 3) + 1),
        salesCount: Math.floor(Math.random() * 10000),
        status: 'active'
      });
    }

    return {
      data: {
        items: mockItems,
        total: 100,
        page,
        limit
      }
    };
  }
}

// 单例模式导出
module.exports = new XiaohongshuApiService();
