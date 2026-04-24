<template>
  <div class="cart-page">
    <h2 class="page-title">购物车</h2>

    <div v-if="cartStore.loading" class="loading-center">
      <el-icon class="is-loading" :size="32"><Loading /></el-icon>
    </div>

    <template v-else>
      <div v-if="cartStore.items.length === 0" class="empty-state">
        <el-icon :size="64"><ShoppingCart /></el-icon>
        <p>购物车是空的</p>
        <p>快去选购美食吧</p>
        <el-button type="primary" @click="goShopping">去逛逛</el-button>
      </div>

      <template v-else>
        <div class="cart-list">
          <div
            v-for="item in cartStore.items"
            :key="item.id"
            class="cart-item card"
            :class="{ 'item-invalid': item.dish_status !== 1 || item.stock < item.quantity }"
          >
            <div class="item-image">
              <img :src="item.image || defaultImage" :alt="item.dish_name" />
            </div>
            <div class="item-info">
              <div class="item-header">
                <h4 class="item-name">{{ item.dish_name }}</h4>
                <span class="item-canteen">{{ item.canteen_name }}</span>
              </div>
              <div class="item-invalid-tip" v-if="item.dish_status !== 1">
                该菜品已下架
              </div>
              <div class="item-invalid-tip" v-else-if="item.stock < item.quantity">
                库存不足，仅剩 {{ item.stock }} 份
              </div>
              <div class="item-bottom">
                <span class="price">¥{{ item.price }}</span>
                <div class="item-actions">
                  <el-input-number
                    v-model="item.quantity"
                    :min="1"
                    :max="item.stock || 99"
                    :disabled="item.dish_status !== 1 || item.stock < 1"
                    size="small"
                    @change="updateQuantity(item)"
                  />
                  <el-button
                    type="danger"
                    size="small"
                    text
                    @click="removeItem(item)"
                  >
                    删除
                  </el-button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="cart-summary card">
          <div class="summary-row">
            <span>商品数量：</span>
            <span>{{ cartStore.validItems.length }} 件</span>
          </div>
          <div class="summary-row total">
            <span>合计：</span>
            <span class="total-price">¥{{ cartStore.validTotalAmount.toFixed(2) }}</span>
          </div>
          <el-button
            type="primary"
            size="large"
            class="checkout-btn"
            :disabled="cartStore.validItems.length === 0"
            @click="handleCheckout"
          >
            去结算 ({{ cartStore.validItems.length }})
          </el-button>
        </div>
      </template>
    </template>

    <el-dialog
      v-model="checkoutDialogVisible"
      title="确认订单"
      width="500px"
      :close-on-click-modal="false"
    >
      <div class="checkout-content">
        <div class="checkout-items">
          <h4>商品清单</h4>
          <div
            v-for="item in cartStore.validItems"
            :key="item.id"
            class="checkout-item"
          >
            <span class="item-name">{{ item.dish_name }}</span>
            <span class="item-qty">x{{ item.quantity }}</span>
            <span class="item-price">¥{{ (item.price * item.quantity).toFixed(2) }}</span>
          </div>
        </div>

        <el-divider />

        <div class="checkout-remark">
          <h4>备注（选填）</h4>
          <el-input
            v-model="remark"
            type="textarea"
            placeholder="如有特殊要求请在此说明"
            :rows="3"
          />
        </div>

        <el-divider />

        <div class="checkout-total">
          <span>应付金额：</span>
          <span class="total-amount">¥{{ cartStore.validTotalAmount.toFixed(2) }}</span>
        </div>
      </div>

      <template #footer>
        <el-button @click="checkoutDialogVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="submitting"
          @click="submitOrder"
        >
          提交订单
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ShoppingCart, Loading } from '@element-plus/icons-vue'
import { useCartStore } from '@/stores/cart'
import api from '@/utils/api'
import { ElMessage } from 'element-plus'

const router = useRouter()
const cartStore = useCartStore()

const checkoutDialogVisible = ref(false)
const remark = ref('')
const submitting = ref(false)

const defaultImage = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2Y1ZjdmYSIvPjx0ZXh0IHg9IjIwMCIgeT0iMTUwIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIyNCIgZmlsbD0iIzkwOTM5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPuWbvueJh+WKoOi9veWwleafjTwvdGV4dD48L3N2Zz4='

onMounted(() => {
  cartStore.fetchCart()
})

const goShopping = () => {
  router.push('/dishes')
}

const updateQuantity = (item) => {
  cartStore.updateQuantity(item.id, item.quantity)
}

const removeItem = (item) => {
  cartStore.removeItem(item.id)
}

const handleCheckout = () => {
  if (cartStore.validItems.length === 0) {
    ElMessage.warning('没有可结算的商品')
    return
  }
  remark.value = ''
  checkoutDialogVisible.value = true
}

const submitOrder = async () => {
  submitting.value = true
  try {
    const response = await api.post('/orders', {
      remark: remark.value
    })
    ElMessage.success('下单成功！')
    checkoutDialogVisible.value = false
    cartStore.fetchCart()
    router.push(`/orders/${response.data.orderId}`)
  } catch (error) {
    console.error('下单失败:', error)
  } finally {
    submitting.value = false
  }
}
</script>

<style lang="scss" scoped>
.cart-page {
  .page-title {
    font-size: 24px;
    font-weight: 600;
    margin-bottom: 20px;
  }

  .cart-list {
    display: flex;
    flex-direction: column;
    gap: 16px;
    margin-bottom: 20px;

    @media (max-width: 768px) {
      gap: 12px;
    }

    .cart-item {
      display: flex;
      padding: 16px;
      gap: 16px;

      @media (max-width: 768px) {
        padding: 12px;
        gap: 12px;
      }

      &.item-invalid {
        opacity: 0.6;
        background: #fafafa;
      }

      .item-image {
        width: 100px;
        height: 100px;
        border-radius: 8px;
        overflow: hidden;
        flex-shrink: 0;

        @media (max-width: 768px) {
          width: 80px;
          height: 80px;
        }

        img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
      }

      .item-info {
        flex: 1;
        display: flex;
        flex-direction: column;
        justify-content: space-between;

        .item-header {
          .item-name {
            font-size: 16px;
            font-weight: 600;
            margin-bottom: 4px;
          }

          .item-canteen {
            font-size: 12px;
            color: #909399;
          }
        }

        .item-invalid-tip {
          font-size: 12px;
          color: #f56c6c;
          margin: 8px 0;
        }

        .item-bottom {
          display: flex;
          justify-content: space-between;
          align-items: center;

          .price {
            font-size: 18px;
            font-weight: 600;
            color: #f56c6c;
          }

          .item-actions {
            display: flex;
            align-items: center;
            gap: 12px;
          }
        }
      }
    }
  }

  .cart-summary {
    position: sticky;
    bottom: 0;
    padding: 20px;
    margin-top: 20px;

    @media (max-width: 768px) {
      padding: 16px;
    }

    .summary-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 12px;

      &.total {
        font-size: 16px;
        font-weight: 600;
        margin-bottom: 16px;

        .total-price {
          color: #f56c6c;
          font-size: 20px;
        }
      }
    }

    .checkout-btn {
      width: 100%;
      border-radius: 8px;
      font-size: 16px;
    }
  }
}

.checkout-content {
  .checkout-items {
    h4 {
      margin-bottom: 12px;
      font-weight: 600;
    }

    .checkout-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 8px 0;
      border-bottom: 1px solid #ebeef5;

      &:last-child {
        border-bottom: none;
      }

      .item-name {
        flex: 1;
      }

      .item-qty {
        color: #909399;
        margin: 0 12px;
      }

      .item-price {
        font-weight: 500;
      }
    }
  }

  .checkout-remark {
    h4 {
      margin-bottom: 12px;
      font-weight: 600;
    }
  }

  .checkout-total {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 18px;
    font-weight: 600;

    .total-amount {
      color: #f56c6c;
      font-size: 24px;
    }
  }
}
</style>
