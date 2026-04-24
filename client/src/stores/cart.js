import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import api from '@/utils/api'
import { ElMessage } from 'element-plus'

export const useCartStore = defineStore('cart', () => {
  const items = ref([])
  const totalAmount = ref(0)
  const totalCount = ref(0)
  const loading = ref(false)

  const validItems = computed(() => {
    return items.value.filter(item => item.dish_status === 1 && item.stock > 0)
  })

  const validTotalAmount = computed(() => {
    return validItems.value.reduce((sum, item) => sum + item.price * item.quantity, 0)
  })

  async function fetchCart() {
    try {
      loading.value = true
      const response = await api.get('/cart')
      items.value = response.data.items || []
      totalAmount.value = response.data.totalAmount || 0
      totalCount.value = response.data.totalCount || 0
    } catch (error) {
      console.error('获取购物车失败:', error)
    } finally {
      loading.value = false
    }
  }

  async function addToCart(dishId, quantity = 1) {
    try {
      await api.post('/cart', { dish_id: dishId, quantity })
      ElMessage.success('已加入购物车')
      await fetchCart()
    } catch (error) {
      ElMessage.error(error.response?.data?.message || '加入购物车失败')
      throw error
    }
  }

  async function updateQuantity(cartId, quantity) {
    try {
      await api.put(`/cart/${cartId}`, { quantity })
      await fetchCart()
    } catch (error) {
      ElMessage.error('更新数量失败')
    }
  }

  async function removeItem(cartId) {
    try {
      await api.delete(`/cart/${cartId}`)
      ElMessage.success('已移除')
      await fetchCart()
    } catch (error) {
      ElMessage.error('移除失败')
    }
  }

  async function clearCart() {
    items.value = []
    totalAmount.value = 0
    totalCount.value = 0
  }

  return {
    items,
    totalAmount,
    totalCount,
    loading,
    validItems,
    validTotalAmount,
    fetchCart,
    addToCart,
    updateQuantity,
    removeItem,
    clearCart
  }
})
