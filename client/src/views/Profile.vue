<template>
  <div class="profile-page">
    <div class="profile-header card">
      <div class="user-info">
        <el-avatar :size="80" class="user-avatar">
          {{ userStore.user?.name?.charAt(0) || '用' }}
        </el-avatar>
        <div class="user-detail">
          <h2 class="user-name">{{ userStore.user?.name }}</h2>
          <p class="user-role">
            <el-tag :type="userStore.user?.role === 'teacher' ? 'primary' : 'success'" size="small">
              {{ userStore.user?.role === 'teacher' ? '教职工' : '学生' }}
            </el-tag>
          </p>
        </div>
      </div>

      <div class="user-stats">
        <div class="stat-item" @click="goToOrders">
          <div class="stat-value">{{ stats.orderCount }}</div>
          <div class="stat-label">订单数</div>
        </div>
        <div class="stat-item">
          <div class="stat-value">¥{{ stats.totalAmount.toFixed(0) }}</div>
          <div class="stat-label">总消费</div>
        </div>
        <div class="stat-item" @click="goToPendingOrders">
          <div class="stat-value" :class="{ 'has-pending': stats.pendingOrderCount > 0 }">
            {{ stats.pendingOrderCount }}
          </div>
          <div class="stat-label">待处理</div>
        </div>
      </div>
    </div>

    <div class="profile-menu card">
      <div class="menu-item" @click="goToOrders">
        <el-icon :size="22"><Document /></el-icon>
        <span class="menu-text">我的订单</span>
        <el-icon><ArrowRight /></el-icon>
      </div>

      <el-divider />

      <div class="menu-item" @click="showEditProfile = true">
        <el-icon :size="22"><Edit /></el-icon>
        <span class="menu-text">编辑资料</span>
        <el-icon><ArrowRight /></el-icon>
      </div>

      <el-divider />

      <div class="menu-item" @click="showChangePassword = true">
        <el-icon :size="22"><Lock /></el-icon>
        <span class="menu-text">修改密码</span>
        <el-icon><ArrowRight /></el-icon>
      </div>

      <el-divider />

      <div class="menu-item" @click="handleLogout">
        <el-icon :size="22"><SwitchButton /></el-icon>
        <span class="menu-text">退出登录</span>
        <el-icon><ArrowRight /></el-icon>
      </div>
    </div>

    <el-dialog v-model="showEditProfile" title="编辑资料" width="500px">
      <el-form :model="editForm" :rules="editRules" ref="editFormRef" label-width="80px">
        <el-form-item label="姓名" prop="name">
          <el-input v-model="editForm.name" placeholder="请输入姓名" />
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="editForm.phone" placeholder="请输入手机号" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showEditProfile = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveProfile">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showChangePassword" title="修改密码" width="500px">
      <el-form :model="passwordForm" :rules="passwordRules" ref="passwordFormRef" label-width="100px">
        <el-form-item label="原密码" prop="oldPassword">
          <el-input
            v-model="passwordForm.oldPassword"
            type="password"
            placeholder="请输入原密码"
            show-password
          />
        </el-form-item>
        <el-form-item label="新密码" prop="newPassword">
          <el-input
            v-model="passwordForm.newPassword"
            type="password"
            placeholder="请输入新密码"
            show-password
          />
        </el-form-item>
        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input
            v-model="passwordForm.confirmPassword"
            type="password"
            placeholder="请再次输入新密码"
            show-password
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showChangePassword = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="changePassword">确认修改</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  Document,
  Edit,
  Lock,
  SwitchButton,
  ArrowRight
} from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'
import api from '@/utils/api'
import { ElMessage, ElMessageBox } from 'element-plus'

const router = useRouter()
const userStore = useUserStore()

const stats = ref({
  orderCount: 0,
  totalAmount: 0,
  pendingOrderCount: 0
})

const showEditProfile = ref(false)
const showChangePassword = ref(false)
const saving = ref(false)

const editForm = reactive({
  name: '',
  phone: ''
})

const editRules = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }]
}

const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const validateConfirmPassword = (rule, value, callback) => {
  if (value !== passwordForm.newPassword) {
    callback(new Error('两次输入的密码不一致'))
  } else {
    callback()
  }
}

const passwordRules = {
  oldPassword: [{ required: true, message: '请输入原密码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, message: '密码长度不能少于6位', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请确认新密码', trigger: 'blur' },
    { validator: validateConfirmPassword, trigger: 'blur' }
  ]
}

const editFormRef = ref(null)
const passwordFormRef = ref(null)

onMounted(() => {
  fetchStats()
  if (userStore.user) {
    editForm.name = userStore.user.name
    editForm.phone = userStore.user.phone || ''
  }
})

const fetchStats = async () => {
  try {
    const response = await api.get('/users/statistics')
    stats.value = response.data
  } catch (error) {
    console.error('获取统计信息失败:', error)
  }
}

const goToOrders = () => {
  router.push('/orders')
}

const goToPendingOrders = () => {
  router.push({ path: '/orders', query: { status: 'pending' } })
}

const saveProfile = async () => {
  if (!editFormRef.value) return

  await editFormRef.value.validate(async (valid) => {
    if (valid) {
      saving.value = true
      try {
        await userStore.updateProfile(editForm)
        ElMessage.success('资料更新成功')
        showEditProfile.value = false
      } catch (error) {
        console.error('更新资料失败:', error)
      } finally {
        saving.value = false
      }
    }
  })
}

const changePassword = async () => {
  if (!passwordFormRef.value) return

  await passwordFormRef.value.validate(async (valid) => {
    if (valid) {
      saving.value = true
      try {
        await userStore.updatePassword({
          oldPassword: passwordForm.oldPassword,
          newPassword: passwordForm.newPassword
        })
        ElMessage.success('密码修改成功')
        showChangePassword.value = false
        passwordForm.oldPassword = ''
        passwordForm.newPassword = ''
        passwordForm.confirmPassword = ''
      } catch (error) {
        console.error('修改密码失败:', error)
      } finally {
        saving.value = false
      }
    }
  })
}

const handleLogout = async () => {
  try {
    await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    userStore.logout()
    router.push('/')
  } catch (error) {
    if (error !== 'cancel') {
      console.error('退出登录失败:', error)
    }
  }
}
</script>

<style lang="scss" scoped>
.profile-page {
  .profile-header {
    padding: 24px;
    margin-bottom: 20px;

    @media (max-width: 768px) {
      padding: 20px 16px;
    }

    .user-info {
      display: flex;
      align-items: center;
      gap: 20px;
      margin-bottom: 24px;

      .user-avatar {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        font-size: 32px;
        color: white;
      }

      .user-detail {
        .user-name {
          font-size: 24px;
          font-weight: 600;
          margin-bottom: 8px;
        }
      }
    }

    .user-stats {
      display: flex;
      justify-content: space-around;
      padding-top: 20px;
      border-top: 1px solid #ebeef5;

      .stat-item {
        text-align: center;
        cursor: pointer;
        transition: transform 0.2s;

        &:hover {
          transform: scale(1.05);
        }

        .stat-value {
          font-size: 28px;
          font-weight: 700;
          color: #667eea;
          margin-bottom: 4px;

          &.has-pending {
            color: #f56c6c;
          }
        }

        .stat-label {
          font-size: 14px;
          color: #909399;
        }
      }
    }
  }

  .profile-menu {
    .menu-item {
      display: flex;
      align-items: center;
      padding: 16px 20px;
      cursor: pointer;
      transition: background-color 0.2s;

      &:hover {
        background-color: #f5f7fa;
      }

      .menu-text {
        flex: 1;
        margin-left: 12px;
        font-size: 15px;
      }
    }
  }
}
</style>
