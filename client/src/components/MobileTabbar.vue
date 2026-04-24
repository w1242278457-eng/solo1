<template>
  <div class="mobile-tabbar">
    <router-link to="/" class="tab-item">
      <el-icon :size="22"><HomeFilled /></el-icon>
      <span class="tab-text">首页</span>
    </router-link>
    <router-link to="/dishes" class="tab-item">
      <el-icon :size="22"><ShoppingBag /></el-icon>
      <span class="tab-text">美食</span>
    </router-link>
    <router-link to="/cart" class="tab-item">
      <el-badge :value="cartCount" :hidden="cartCount === 0" class="cart-badge">
        <el-icon :size="22"><ShoppingCart /></el-icon>
      </el-badge>
      <span class="tab-text">购物车</span>
    </router-link>
    <router-link to="/profile" class="tab-item">
      <el-icon :size="22"><UserFilled /></el-icon>
      <span class="tab-text">我的</span>
    </router-link>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useCartStore } from '@/stores/cart'
import { HomeFilled, ShoppingBag, ShoppingCart, UserFilled } from '@element-plus/icons-vue'

const cartStore = useCartStore()
const cartCount = computed(() => cartStore.totalCount)
</script>

<style lang="scss" scoped>
.mobile-tabbar {
  display: none;
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: 60px;
  background: white;
  box-shadow: 0 -2px 12px rgba(0, 0, 0, 0.08);
  z-index: 1000;

  @media (max-width: 768px) {
    display: flex;
  }

  .tab-item {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    color: #909399;
    text-decoration: none;
    transition: color 0.3s;

    &.router-link-active {
      color: #667eea;
    }

    .tab-text {
      font-size: 12px;
    }
  }

  .cart-badge {
    :deep(.el-badge__content) {
      top: 2px;
      right: -8px;
    }
  }
}
</style>
