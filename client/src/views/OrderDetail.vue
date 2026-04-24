<template>
  <div class="order-detail-page">
    <div class="back-nav">
      <el-button type="primary" link @click="goBack">
        <el-icon><ArrowLeft /></el-icon>
        返回订单列表
      </el-button>
    </div>

    <div v-loading="loading" class="order-detail-content">
      <div v-if="order" class="detail-card card">
        <div class="detail-header">
          <div class="status-info">
            <span :class="['status-badge', order.status]">
              {{ getStatusText(order.status) }}
            </span>
            <p class="status-desc">{{ getStatusDesc(order.status) }}</p>
          </div>
        </div>

        <el-divider />

        <div class="detail-section">
          <h3 class="section-title">订单信息</h3>
          <div class="info-row">
            <span class="label">订单号：</span>
            <span class="value">{{ order.order_no }}</span>
          </div>
          <div class="info-row">
            <span class="label">下单时间：</span>
            <span class="value">{{ formatTime(order.created_at) }}</span>
          </div>
          <div class="info-row" v-if="order.remark">
            <span class="label">备注：</span>
            <span class="value">{{ order.remark }}</span>
          </div>
        </div>

        <el-divider />

        <div class="detail-section">
          <h3 class="section-title">商品清单</h3>
          <div class="items-list">
            <div
              v-for="item in order.items"
              :key="item.id"
              class="item-row"
            >
              <div class="item-info">
                <span class="item-name">{{ item.dish_name }}</span>
                <span class="item-price">¥{{ item.price }} x {{ item.quantity }}</span>
              </div>
              <span class="item-subtotal">¥{{ item.subtotal.toFixed(2) }}</span>
            </div>
          </div>
        </div>

        <el-divider />

        <div class="detail-section">
          <h3 class="section-title">订单金额</h3>
          <div class="price-summary">
            <div class="summary-row">
              <span class="label">商品小计：</span>
              <span class="value">¥{{ order.total_amount.toFixed(2) }}</span>
            </div>
            <div class="summary-row total">
              <span class="label">应付金额：</span>
              <span class="value total-price">¥{{ order.total_amount.toFixed(2) }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="detail-actions" v-if="order">
        <el-button
          v-if="order.status === 'pending'"
          type="danger"
          size="large"
          @click="cancelOrder"
        >
          取消订单
        </el-button>
        <el-button
          v-if="order.status === 'pending'"
          type="primary"
          size="large"
        >
          去支付
        </el-button>
        <el-button
          v-else-if="order.status === 'completed'"
          type="primary"
          size="large"
          @click="goShopping"
        >
          再来一单
        </el-button>
      </div>
    </div>

    <div v-else-if="!loading" class="empty-state">
      <el-icon :size="64"><Document /></el-icon>
      <p>订单不存在</p>
      <el-button type="primary" @click="goBack">返回</el-button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Document } from '@element-plus/icons-vue'
import api from '@/utils/api'
import { ElMessage, ElMessageBox } from 'element-plus'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const order = ref(null)

const statusMap = {
  pending: '待处理',
  paid: '已支付',
  preparing: '制作中',
  completed: '已完成',
  cancelled: '已取消'
}

const statusDescMap = {
  pending: '订单已提交，等待处理',
  paid: '支付已确认，准备制作',
  preparing: '正在精心制作中',
  completed: '订单已完成，感谢您的惠顾',
  cancelled: '订单已取消'
}

const getStatusText = (status) => statusMap[status] || status
const getStatusDesc = (status) => statusDescMap[status] || ''

const formatTime = (time) => {
  if (!time) return ''
  return new Date(time).toLocaleString('zh-CN')
}

onMounted(() => {
  fetchOrderDetail()
})

const fetchOrderDetail = async () => {
  loading.value = true
  try {
    const response = await api.get(`/orders/${route.params.id}`)
    order.value = response.data
  } catch (error) {
    console.error('获取订单详情失败:', error)
  } finally {
    loading.value = false
  }
}

const goBack = () => {
  router.back()
}

const cancelOrder = async () => {
  try {
    await ElMessageBox.confirm('确定要取消这个订单吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    await api.put(`/orders/${route.params.id}/cancel`)
    ElMessage.success('订单已取消')
    fetchOrderDetail()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('取消订单失败:', error)
    }
  }
}

const goShopping = () => {
  router.push('/dishes')
}
</script>

<style lang="scss" scoped>
.order-detail-page {
  .back-nav {
    margin-bottom: 20px;
  }

  .order-detail-content {
    .detail-card {
      padding: 24px;
      margin-bottom: 20px;

      @media (max-width: 768px) {
        padding: 16px;
      }

      .detail-header {
        text-align: center;
        padding: 20px 0;

        .status-badge {
          display: inline-block;
          padding: 8px 24px;
          border-radius: 20px;
          font-size: 16px;
          font-weight: 600;
          margin-bottom: 12px;

          &.pending {
            background: #fdf6ec;
            color: #e6a23c;
          }

          &.paid {
            background: #ecf5ff;
            color: #409eff;
          }

          &.preparing {
            background: #f0f9eb;
            color: #67c23a;
          }

          &.completed {
            background: #f4f4f5;
            color: #909399;
          }

          &.cancelled {
            background: #fef0f0;
            color: #f56c6c;
          }
        }

        .status-desc {
          color: #909399;
          font-size: 14px;
        }
      }

      .detail-section {
        .section-title {
          font-size: 16px;
          font-weight: 600;
          margin-bottom: 16px;
          color: #303133;
        }

        .info-row {
          display: flex;
          margin-bottom: 12px;

          .label {
            color: #909399;
            min-width: 80px;
          }

          .value {
            color: #303133;
          }
        }

        .items-list {
          .item-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 12px 0;
            border-bottom: 1px solid #ebeef5;

            &:last-child {
              border-bottom: none;
            }

            .item-info {
              display: flex;
              flex-direction: column;
              gap: 4px;

              .item-name {
                font-weight: 500;
              }

              .item-price {
                font-size: 13px;
                color: #909399;
              }
            }

            .item-subtotal {
              font-weight: 600;
              font-size: 15px;
            }
          }
        }

        .price-summary {
          .summary-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 12px;

            .label {
              color: #606266;
            }

            .value {
              color: #303133;
            }

            &.total {
              margin-top: 16px;
              padding-top: 16px;
              border-top: 1px solid #ebeef5;
              font-size: 16px;
              font-weight: 600;

              .total-price {
                color: #f56c6c;
                font-size: 24px;
              }
            }
          }
        }
      }
    }

    .detail-actions {
      display: flex;
      gap: 16px;
      justify-content: center;
      padding: 20px;

      .el-button {
        min-width: 120px;
      }
    }
  }
}
</style>
