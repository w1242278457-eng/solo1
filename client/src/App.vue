<template>
  <el-config-provider :locale="zhCn">
    <div class="app-container">
      <header v-if="!isLoginPage" class="app-header">
        <div class="header-content">
          <div class="logo">
            <el-icon :size="32"><Food /></el-icon>
            <span class="logo-text">校内订餐</span>
          </div>
          <nav class="nav-menu">
            <router-link to="/" class="nav-item">
              <el-icon><HomeFilled /></el-icon>
              <span>首页</span>
            </router-link>
            <router-link to="/dishes" class="nav-item">
              <el-icon><ShoppingBag /></el-icon>
              <span>美食</span>
            </router-link>
            <router-link to="/cart" class="nav-item">
              <el-badge :value="cartCount" :hidden="cartCount === 0" class="cart-badge">
                <el-icon><ShoppingCart /></el-icon>
                <span>购物车</span>
              </el-badge>
            </router-link>
          </nav>
          <div class="header-right">
            <template v-if="isLoggedIn">
              <router-link to="/profile" class="user-info">
                <el-avatar :size="32" class="user-avatar">
                  {{ userStore.user?.name?.charAt(0) || '用' }}
                </el-avatar>
                <span class="user-name">{{ userStore.user?.name }}</span>
              </router-link>
              <el-button type="text" @click="logout" class="logout-btn">退出</el-button>
            </template>
            <template v-else>
              <router-link to="/login">
                <el-button type="primary">登录</el-button>
              </router-link>
            </template>
          </div>
        </div>
      </header>

      <main class="main-content">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </main>

      <mobile-tabbar v-if="!isLoginPage" />
    </div>
  </el-config-provider>
</template>

<script setup>
import { computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { useCartStore } from '@/stores/cart'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import {
  HomeFilled,
  ShoppingBag,
  ShoppingCart,
  Food,
  UserFilled
} from '@element-plus/icons-vue'
import MobileTabbar from '@/components/MobileTabbar.vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const cartStore = useCartStore()

const isLoginPage = computed(() => {
  return route.path === '/login' || route.path === '/register'
})

const isLoggedIn = computed(() => userStore.isLoggedIn)

const cartCount = computed(() => cartStore.totalCount)

watch(() => route.path, () => {
  if (isLoggedIn.value && !isLoginPage.value) {
    cartStore.fetchCart()
  }
}, { immediate: true })

onMounted(() => {
  userStore.initFromStorage()
  if (isLoggedIn.value) {
    cartStore.fetchCart()
  }
})

const logout = () => {
  userStore.logout()
  cartStore.clearCart()
  router.push('/')
}
</script>

<style lang="scss" scoped>
.app-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #f5f7fa;
}

.app-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  position: sticky;
  top: 0;
  z-index: 100;

  .header-content {
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 20px;
    height: 64px;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .logo {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 20px;
    font-weight: 600;

    .logo-text {
      letter-spacing: 1px;
    }
  }

  .nav-menu {
    display: flex;
    gap: 8px;

    @media (max-width: 768px) {
      display: none;
    }

    .nav-item {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 8px 16px;
      color: rgba(255, 255, 255, 0.9);
      text-decoration: none;
      border-radius: 6px;
      transition: all 0.3s;

      &:hover,
      &.router-link-active {
        background-color: rgba(255, 255, 255, 0.2);
        color: white;
      }
    }
  }

  .header-right {
    display: flex;
    align-items: center;
    gap: 16px;

    @media (max-width: 768px) {
      .user-name {
        display: none;
      }
    }

    .user-info {
      display: flex;
      align-items: center;
      gap: 8px;
      color: white;
      text-decoration: none;

      .user-avatar {
        background: linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%);
      }

      .user-name {
        font-size: 14px;
      }
    }

    .logout-btn {
      color: rgba(255, 255, 255, 0.9);
      padding: 0;
      font-size: 14px;

      &:hover {
        color: white;
      }
    }
  }
}

.main-content {
  flex: 1;
  max-width: 1200px;
  width: 100%;
  margin: 0 auto;
  padding: 20px;
  box-sizing: border-box;

  @media (max-width: 768px) {
    padding: 16px;
    padding-bottom: 80px;
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
