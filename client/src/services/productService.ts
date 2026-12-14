import { api } from './api';
import { Product } from '../types';

export interface ProductQueryParams {
  search?: string;
  category?: string;
  subcategory?: string;
  tag?: string;
  minPrice?: number;
  maxPrice?: number;
  rating?: number;
  inStock?: boolean;
  sort?: string;
  page?: number;
  limit?: number;
  featured?: boolean;
  bestseller?: boolean;
  combo?: boolean;
  all?: boolean;
  isActive?: boolean;
}

const CACHE_TTL_MS = 60_000;
const categoriesCache = new Map<string, { data: { name: string; count: number }[]; expiresAt: number }>();
const subcategoriesCache = new Map<string, { data: string[]; expiresAt: number }>();

const clearCatalogCaches = () => {
  categoriesCache.clear();
  subcategoriesCache.clear();
};

export const productService = {
  getAll: async (params?: ProductQueryParams) => {
    const res = await api.get('/products', { params });
    return res.data;
  },

  getByIdOrSlug: async (idOrSlug: string): Promise<{ product: Product; relatedProducts: Product[] }> => {
    const res = await api.get(`/products/${idOrSlug}`);
    return res.data.data;
  },

  getCategories: async (all?: boolean): Promise<{ name: string; count: number }[]> => {
    const key = all ? 'all' : 'active';
    const cached = categoriesCache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }
    const res = await api.get('/products/categories', { params: { all } });
    const data = res.data.data;
    categoriesCache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
    return data;
  },

  getSubcategories: async (category?: string, all?: boolean): Promise<string[]> => {
    const key = `${category || 'all'}:${all ? 'all' : 'active'}`;
    const cached = subcategoriesCache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }
    const res = await api.get('/products/subcategories', { params: { category, all } });
    const data = res.data.data;
    subcategoriesCache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
    return data;
  },

  create: async (data: Partial<Product>) => {
    const res = await api.post('/products', data);
    clearCatalogCaches();
    return res.data;
  },

  update: async (id: string, data: Partial<Product>) => {
    const res = await api.put(`/products/${id}`, data);
    clearCatalogCaches();
    return res.data;
  },

  updateStock: async (id: string, stock: number) => {
    const res = await api.put(`/products/${id}`, { stock });
    clearCatalogCaches();
    return res.data;
  },

  delete: async (id: string) => {
    const res = await api.delete(`/products/${id}`);
    clearCatalogCaches();
    return res.data;
  },

  uploadImage: async (file: File): Promise<{ imageUrl: string }> => {
    const formData = new FormData();
    formData.append('image', file);
    const res = await api.post('/products/upload', formData);
    return res.data;
  },

  uploadMultipleImages: async (files: File[]): Promise<{ imageUrls: string[] }> => {
    const formData = new FormData();
    files.forEach((file) => formData.append('images', file));
    const res = await api.post('/products/upload-multiple', formData);
    return res.data;
  },
};
