<template>
  <div class="orders-page">
    <h2 class="page-title">我的订单</h2>

    <div class="order-tabs">
      <el-tabs v-model="activeTab" @tab-change="handleTabChange">
        <el-tab-pane label="全部" name="all" />
        <el-tab-pane label="待处理" name="pending" />
        <el-tab-pane label="已完成" name="completed" />
        <el-tab-pane label="已取消" name="cancelled" />
      </el-tabs>
    </div>

    <div v-loading="loading" class="orders-list">
      <template v-if="orders.length > 0">
        <div
          v-for="order in orders"
          :key="order.id"
          class="order-card card"
          @click="viewOrder(order)"
        >
          <div class="order-header">
            <div class="order-info">
              <span class="order-no">订单号：{{ order.order_no }}</span>
              <span class="order-time">{{ formatTime(order.created_at) }}</span>
            </div>
            <span :class="['status-tag', order.status]">
              {{ getStatusText(order.status) }}
            </span>
          </div>

          <div class="order-items">
            <div
              v-for="(item, index) in order.items"
              :key="item.id"
              class="order-item"
            >
              <span class="item-name">{{ item.dish_name }}</span>
              <span class="item-qty">x{{ item.quantity }}</span>
              <span class="item-price">¥{{ item.subtotal.toFixed(2) }}</span>
            </div>
            <div v-if="order.items && order.items.length > 3" class="more-items">
              共 {{ order.items.length }} 件商品
            </div>
          </div>

          <div class="order-footer">
            <div class="order-summary">
              共 {{ order.items ? order.items.length : 0 }} 件商品，合计
              <span class="total-price">¥{{ order.total_amount.toFixed(2) }}</span>
            </div>
            <div class="order-actions" @click.stop>
              <el-button
                v-if="order.status === 'pending'"
                type="danger"
                size="small"
                @click="cancelOrder(order)"
              >
                取消订单
              </el-button>
              <el-button
                type="primary"
                size="small"
                @click="viewOrder(order)"
              >
                查看详情
              </el-button>
            </div>
          </div>
        </div>
      </template>

      <div v-else class="empty-state">
        <el-icon :size="64"><Document /></el-icon>
        <p>暂无订单</p>
        <p>快去下单吧</p>
        <el-button type="primary" @click="goShopping">去逛逛</el-button>
      </div>
    </div>

    <el-pagination
      v-if="total > 0"
      v-model:current-page="pagination.page"
      v-model:page-size="pagination.pageSize"
      :page-sizes="[5, 10, 20]"
      :total="total"
      layout="total, prev, pager, next"
      class="pagination"
      @size-change="fetchOrders"
      @current-change="fetchOrders"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Document } from '@element-plus/icons-vue'
import api from '@/utils/api'
import { ElMessage, ElMessageBox } from 'element-plus'

const router = useRouter()

const activeTab = ref('all')
const loading = ref(false)
const orders = ref([])
const total = ref(0)
const pagination = ref({
  page: 1,
  pageSize: 10
})

const statusMap = {
  pending: '待处理',
  paid: '已支付',
  preparing: '制作中',
  completed: '已完成',
  cancelled: '已取消'
}

const getStatusText = (status) => statusMap[status] || status

const formatTime = (time) => {
  if (!time) return ''
  return new Date(time).toLocaleString('zh-CN')
}

onMounted(() => {
  fetchOrders()
})

const fetchOrders = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.value.page,
      pageSize: pagination.value.pageSize
    }
    if (activeTab.value !== 'all') {
      params.status = activeTab.value
    }

    const response = await api.get('/orders', { params })
    orders.value = response.data.list
    total.value = response.data.total
  } catch (error) {
    console.error('获取订单列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleTabChange = () => {
  pagination.value.page = 1
  fetchOrders()
}

const viewOrder = (order) => {
  router.push(`/orders/${order.id}`)
}

const cancelOrder = async (order) => {
  try {
    await ElMessageBox.confirm('确定要取消这个订单吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    await api.put(`/orders/${order.id}/cancel`)
    ElMessage.success('订单已取消')
    fetchOrders()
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
.orders-page {
  .page-title {
    font-size: 24px;
    font-weight: 600;
    margin-bottom: 20px;
  }

  .order-tabs {
    margin-bottom: 20px;

    :deep(.el-tabs__header) {
      margin-bottom: 0;
    }
  }

  .orders-list {
    display: flex;
    flex-direction: column;
    gap: 16px;

    @media (max-width: 768px) {
      gap: 12px;
    }

    .order-card {
      padding: 16px;
      cursor: pointer;

      @media (max-width: 768px) {
        padding: 12px;
      }

      .order-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding-bottom: 12px;
        border-bottom: 1px solid #ebeef5;
        margin-bottom: 12px;

        .order-info {
          display: flex;
          flex-direction: column;
          gap: 4px;

          @media (max-width: 768px) {
            .order-no {
              font-size: 12px;
            }
            .order-time {
              font-size: 11px;
            }
          }

          .order-no {
            font-size: 13px;
            color: #606266;
          }

          .order-time {
            font-size: 12px;
            color: #909399;
          }
        }
      }

      .order-items {
        margin-bottom: 12px;

        .order-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 6px 0;

          .item-name {
            flex: 1;
            font-size: 14px;
          }

          .item-qty {
            color: #909399;
            margin: 0 12px;
            font-size: 13px;
          }

          .item-price {
            font-size: 14px;
          }
        }

        .more-items {
          text-align: right;
          font-size: 12px;
          color: #909399;
          padding: 4px 0;
        }
      }

      .order-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding-top: 12px;
        border-top: 1px solid #ebeef5;

        @media (max-width: 768px) {
          flex-direction: column;
          align-items: flex-start;
          gap: 12px;
        }

        .order-summary {
          font-size: 14px;
          color: #606266;

          .total-price {
            font-size: 18px;
            font-weight: 600;
            color: #f56c6c;
          }
        }

        .order-actions {
          display: flex;
          gap: 10px;
        }
      }
    }
  }

  .pagination {
    margin-top: 30px;
    display: flex;
    justify-content: center;
  }
}
</style>
