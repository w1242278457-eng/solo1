<template>
  <div class="login-page">
    <div class="login-container">
      <div class="login-header">
        <div class="logo">
          <el-icon :size="40"><Food /></el-icon>
        </div>
        <h1 class="title">校内订餐系统</h1>
        <p class="subtitle">美味佳肴，随时送达</p>
      </div>

      <el-card class="login-card">
        <el-form :model="loginForm" :rules="rules" ref="formRef" label-width="0px" class="login-form">
          <el-form-item prop="username">
            <el-input
              v-model="loginForm.username"
              placeholder="请输入用户名"
              :prefix-icon="User"
              size="large"
            />
          </el-form-item>
          <el-form-item prop="password">
            <el-input
              v-model="loginForm.password"
              type="password"
              placeholder="请输入密码"
              :prefix-icon="Lock"
              :suffix-icon="View"
              show-password
              size="large"
              @keyup.enter="handleLogin"
            />
          </el-form-item>
          <el-form-item>
            <el-button
              type="primary"
              size="large"
              :loading="loading"
              class="login-btn"
              @click="handleLogin"
            >
              登 录
            </el-button>
          </el-form-item>
        </el-form>

        <div class="login-footer">
          <span>还没有账号？</span>
          <router-link to="/register" class="register-link">立即注册</router-link>
        </div>
      </el-card>

      <div class="demo-tip">
        <el-alert
          title="演示账号"
          type="info"
          :closable="false"
          show-icon
        >
          <template #default>
            <p>用户名：student1 / 密码：123456</p>
            <p>用户名：teacher1 / 密码：123456</p>
          </template>
        </el-alert>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Food, User, Lock, View } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'
import { ElMessage } from 'element-plus'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const loginForm = reactive({
  username: '',
  password: ''
})

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

const formRef = ref(null)
const loading = ref(false)

const handleLogin = async () => {
  if (!formRef.value) return

  await formRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        await userStore.login(loginForm)
        ElMessage.success('登录成功')

        const redirect = route.query.redirect || '/'
        router.push(redirect)
      } catch (error) {
        console.error('登录失败:', error)
      } finally {
        loading.value = false
      }
    }
  })
}
</script>

<style lang="scss" scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;

  .login-container {
    width: 100%;
    max-width: 420px;

    .login-header {
      text-align: center;
      color: white;
      margin-bottom: 40px;

      .logo {
        width: 80px;
        height: 80px;
        background: rgba(255, 255, 255, 0.2);
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0 auto 20px;
        backdrop-filter: blur(10px);
      }

      .title {
        font-size: 32px;
        font-weight: 700;
        margin-bottom: 8px;
      }

      .subtitle {
        font-size: 14px;
        opacity: 0.8;
      }
    }

    .login-card {
      border-radius: 16px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.1);

      :deep(.el-card__body) {
        padding: 32px;
      }

      .login-form {
        .login-btn {
          width: 100%;
          border-radius: 8px;
          font-size: 16px;
          font-weight: 500;
        }
      }

      .login-footer {
        text-align: center;
        margin-top: 20px;
        font-size: 14px;
        color: #909399;

        .register-link {
          color: #667eea;
          margin-left: 4px;
          text-decoration: none;

          &:hover {
            text-decoration: underline;
          }
        }
      }
    }

    .demo-tip {
      margin-top: 24px;

      :deep(.el-alert) {
        background: rgba(255, 255, 255, 0.15);
        border: none;
        border-radius: 8px;
        color: rgba(255, 255, 255, 0.9);

        .el-alert__icon {
          color: rgba(255, 255, 255, 0.9);
        }

        .el-alert__title {
          color: rgba(255, 255, 255, 0.9);
          font-weight: 600;
        }

        p {
          margin: 4px 0;
          font-size: 13px;
          opacity: 0.9;
        }
      }
    }
  }
}
</style>
