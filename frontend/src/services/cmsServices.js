import api from './api';

export const cmsService = {
  // Homepage
  getHomepageSections: (companyId) => api.get(`/companies/${companyId}/cms/homepage`),
  saveHomepageSection: (companyId, data) => api.post(`/companies/${companyId}/cms/homepage`, data),
  updateHomepageSection: (companyId, id, data) => api.put(`/companies/${companyId}/cms/homepage/${id}`, data),

  // Banners
  getBanners: (companyId) => api.get(`/companies/${companyId}/cms/banners`),
  saveBanner: (companyId, data) => api.post(`/companies/${companyId}/cms/banners`, data),
  updateBanner: (companyId, id, data) => api.put(`/companies/${companyId}/cms/banners/${id}`, data),
  deleteBanner: (companyId, id) => api.delete(`/companies/${companyId}/cms/banners/${id}`),

  // Featured Management
  getFeaturedProducts: (companyId) => api.get(`/companies/${companyId}/cms/featured-products`),
  saveFeaturedProduct: (companyId, data) => api.post(`/companies/${companyId}/cms/featured-products`, data),
  deleteFeaturedProduct: (companyId, productId) => api.delete(`/companies/${companyId}/cms/featured-products/${productId}`),

  getFeaturedCategories: (companyId) => api.get(`/companies/${companyId}/cms/featured-categories`),
  saveFeaturedCategory: (companyId, data) => api.post(`/companies/${companyId}/cms/featured-categories`, data),
  deleteFeaturedCategory: (companyId, categoryId) => api.delete(`/companies/${companyId}/cms/featured-categories/${categoryId}`),

  // Product Collections
  getProductCollections: (companyId) => api.get(`/companies/${companyId}/cms/collections`),
  saveProductCollection: (companyId, data) => api.post(`/companies/${companyId}/cms/collections`, data),
  updateProductCollection: (companyId, id, data) => api.put(`/companies/${companyId}/cms/collections/${id}`, data),
  deleteProductCollection: (companyId, id) => api.delete(`/companies/${companyId}/cms/collections/${id}`),

  getCollectionProducts: (companyId, collectionId) => api.get(`/companies/${companyId}/cms/collections/${collectionId}/products`),
  saveCollectionProductBulk: (companyId, collectionId, data) => api.post(`/companies/${companyId}/cms/collections/${collectionId}/products/bulk`, data),
  deleteCollectionProduct: (companyId, collectionId, productId) => api.delete(`/companies/${companyId}/cms/collections/${collectionId}/products/${productId}`),

  // Pages
  getPages: (companyId) => api.get(`/companies/${companyId}/cms/pages`),
  savePage: (companyId, data) => api.post(`/companies/${companyId}/cms/pages`, data),
  updatePage: (companyId, id, data) => api.put(`/companies/${companyId}/cms/pages/${id}`, data),
  deletePage: (companyId, id) => api.delete(`/companies/${companyId}/cms/pages/${id}`),

  // Blogs
  getBlogCategories: (companyId) => api.get(`/companies/${companyId}/cms/blogs/categories`),
  saveBlogCategory: (companyId, data) => api.post(`/companies/${companyId}/cms/blogs/categories`, data),
  updateBlogCategory: (companyId, id, data) => api.put(`/companies/${companyId}/cms/blogs/categories/${id}`, data),
  deleteBlogCategory: (companyId, id) => api.delete(`/companies/${companyId}/cms/blogs/categories/${id}`),

  getBlogPosts: (companyId) => api.get(`/companies/${companyId}/cms/blogs`),
  saveBlogPost: (companyId, data) => api.post(`/companies/${companyId}/cms/blogs`, data),
  updateBlogPost: (companyId, id, data) => api.put(`/companies/${companyId}/cms/blogs/${id}`, data),
  deleteBlogPost: (companyId, id) => api.delete(`/companies/${companyId}/cms/blogs/${id}`),

  // Testimonials
  getTestimonials: (companyId) => api.get(`/companies/${companyId}/cms/testimonials`),
  saveTestimonial: (companyId, data) => api.post(`/companies/${companyId}/cms/testimonials`, data),
  updateTestimonial: (companyId, id, data) => api.put(`/companies/${companyId}/cms/testimonials/${id}`, data),
  deleteTestimonial: (companyId, id) => api.delete(`/companies/${companyId}/cms/testimonials/${id}`),

  // FAQs
  getFaqs: (companyId) => api.get(`/companies/${companyId}/cms/faqs`),
  saveFaq: (companyId, data) => api.post(`/companies/${companyId}/cms/faqs`, data),
  updateFaq: (companyId, id, data) => api.put(`/companies/${companyId}/cms/faqs/${id}`, data),
  deleteFaq: (companyId, id) => api.delete(`/companies/${companyId}/cms/faqs/${id}`),

  // Media
  getMediaLibrary: (companyId) => api.get(`/companies/${companyId}/cms/media`),
  uploadMedia: (companyId, formData) => api.post(`/companies/${companyId}/cms/media`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  deleteMedia: (companyId, id) => api.delete(`/companies/${companyId}/cms/media/${id}`),

  // Footer Settings
  getFooterSettings: (companyId) => api.get(`/companies/${companyId}/cms/footer`),
  saveFooterSettings: (companyId, data) => api.post(`/companies/${companyId}/cms/footer`, data),
};
