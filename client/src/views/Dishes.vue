<template>
  <div class="dishes-page">
    <div class="filter-section card">
      <div class="filter-row">
        <div class="filter-label">食堂：</div>
        <div class="filter-options">
          <el-tag
            v-for="canteen in canteenOptions"
            :key="canteen.id"
            :type="filters.canteen_id === canteen.id ? 'primary' : 'info'"
            effect="plain"
            class="filter-tag"
            @click="selectCanteen(canteen.id)"
          >
            {{ canteen.name }}
          </el-tag>
        </div>
      </div>

      <div class="filter-row" v-if="currentWindows.length > 0">
        <div class="filter-label">窗口：</div>
        <div class="filter-options">
          <el-tag
            v-for="window in currentWindows"
            :key="window.id"
            :type="filters.window_id === window.id ? 'primary' : 'info'"
            effect="plain"
            class="filter-tag"
            @click="filters.window_id = filters.window_id === window.id ? null : window.id"
          >
            {{ window.name }}
          </el-tag>
        </div>
      </div>

      <div class="filter-row">
        <div class="filter-label">分类：</div>
        <div class="filter-options">
          <el-tag
            v-for="category in categoryOptions"
            :key="category.id"
            :type="filters.category_id === category.id ? 'primary' : 'info'"
            effect="plain"
            class="filter-tag"
            @click="filters.category_id = filters.category_id === category.id ? null : category.id"
          >
            {{ category.name }}
          </el-tag>
        </div>
      </div>

      <div class="search-row">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索菜品名称..."
          :prefix-icon="Search"
          clearable
          class="search-input"
          @keyup.enter="handleSearch"
          @clear="handleSearch"
        >
          <template #append>
            <el-button type="primary" @click="handleSearch">
              <el-icon><Search /></el-icon>
            </el-button>
          </template>
        </el-input>
      </div>
    </div>

    <div class="dishes-content">
      <div v-loading="loading" class="dishes-grid">
        <div
          v-for="dish in dishes"
          :key="dish.id"
          class="dish-card"
          @click="viewDish(dish)"
        >
          <div v-if="dish.is_recommended" class="badge-recommended">推荐</div>
          <div v-if="dish.is_hot" class="badge-hot">热销</div>
          <div class="dish-image">
            <img :src="dish.image || defaultImage" :alt="dish.name" />
          </div>
          <div class="dish-info">
            <div class="dish-name">{{ dish.name }}</div>
            <div class="dish-desc">{{ dish.canteen_name }} · {{ dish.category_name || '未分类' }}</div>
            <div class="dish-bottom">
              <span class="price">
                ¥{{ dish.price }}
                <span class="original-price" v-if="dish.original_price">¥{{ dish.original_price }}</span>
              </span>
              <el-button type="primary" size="small" circle @click.stop="addToCart(dish)">
                <el-icon><Plus /></el-icon>
              </el-button>
            </div>
          </div>
        </div>
      </div>

      <div v-if="!loading && dishes.length === 0" class="empty-state">
        <el-icon :size="64"><Box /></el-icon>
        <p>暂无菜品</p>
        <p>试试其他筛选条件吧</p>
      </div>

      <el-pagination
        v-if="total > 0"
        v-model:current-page="pagination.page"
        v-model:page-size="pagination.pageSize"
        :page-sizes="[12, 24, 36]"
        :total="total"
        layout="total, sizes, prev, pager, next"
        class="pagination"
        @size-change="fetchDishes"
        @current-change="fetchDishes"
      />
    </div>

    <el-dialog v-model="dishDialogVisible" :title="selectedDish?.name" width="500px">
      <div class="dish-detail" v-if="selectedDish">
        <el-image
          :src="selectedDish.image || defaultImage"
          :alt="selectedDish.name"
          fit="cover"
          class="dish-detail-image"
        />
        <div class="dish-detail-info">
          <h3 class="dish-detail-name">{{ selectedDish.name }}</h3>
          <p class="dish-detail-desc">{{ selectedDish.description || '暂无描述' }}</p>
          <div class="dish-detail-meta">
            <el-tag type="info" effect="light" size="small">
              {{ selectedDish.canteen_name }}
            </el-tag>
            <el-tag v-if="selectedDish.window_name" type="info" effect="light" size="small">
              {{ selectedDish.window_name }}
            </el-tag>
            <el-tag type="info" effect="light" size="small">
              库存 {{ selectedDish.stock }} 份
            </el-tag>
          </div>
          <div class="dish-detail-price">
            <span class="current-price">¥{{ selectedDish.price }}</span>
            <span v-if="selectedDish.original_price" class="original-price">
              ¥{{ selectedDish.original_price }}
            </span>
          </div>
          <div class="dish-detail-actions">
            <el-input-number
              v-model="dishQuantity"
              :min="1"
              :max="selectedDish.stock || 99"
              size="large"
            />
            <el-button type="primary" size="large" @click="confirmAddToCart">
              加入购物车
            </el-button>
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Search, Plus, Box } from '@element-plus/icons-vue'
import api from '@/utils/api'
import { useUserStore } from '@/stores/user'
import { useCartStore } from '@/stores/cart'
import { ElMessage } from 'element-plus'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const cartStore = useCartStore()

const loading = ref(false)
const dishes = ref([])
const canteens = ref([])
const windows = ref([])
const categories = ref([])
const total = ref(0)

const filters = ref({
  canteen_id: null,
  window_id: null,
  category_id: null
})
const searchKeyword = ref('')

const pagination = ref({
  page: 1,
  pageSize: 12
})

const dishDialogVisible = ref(false)
const selectedDish = ref(null)
const dishQuantity = ref(1)

const defaultImage = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2Y1ZjdmYSIvPjx0ZXh0IHg9IjIwMCIgeT0iMTUwIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIyNCIgZmlsbD0iIzkwOTM5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPuWbvueJh+WKoOi9veWwleafjTwvdGV4dD48L3N2Zz4='

const canteenOptions = computed(() => [{ id: null, name: '全部' }, ...canteens.value])
const categoryOptions = computed(() => [{ id: null, name: '全部' }, ...categories.value])

const currentWindows = computed(() => {
  if (!filters.value.canteen_id) return []
  return windows.value.filter(w => w.canteen_id === filters.value.canteen_id)
})

watch(() => route.query, (query) => {
  if (query.canteen_id) {
    filters.value.canteen_id = parseInt(query.canteen_id)
  }
  if (query.keyword) {
    searchKeyword.value = query.keyword
  }
  fetchDishes()
}, { immediate: true })

onMounted(async () => {
  await Promise.all([
    fetchCanteens(),
    fetchCategories()
  ])
  if (route.query.canteen_id) {
    await fetchWindows(route.query.canteen_id)
  }
})

const fetchCanteens = async () => {
  try {
    const response = await api.get('/canteens')
    canteens.value = response.data
  } catch (error) {
    console.error('获取食堂列表失败:', error)
  }
}

const fetchCategories = async () => {
  try {
    const response = await api.get('/dishes/categories')
    categories.value = response.data
  } catch (error) {
    console.error('获取分类列表失败:', error)
  }
}

const fetchWindows = async (canteenId) => {
  if (!canteenId) {
    windows.value = []
    return
  }
  try {
    const response = await api.get(`/canteens/${canteenId}/windows`)
    windows.value = response.data
  } catch (error) {
    console.error('获取窗口列表失败:', error)
  }
}

const fetchDishes = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.value.page,
      pageSize: pagination.value.pageSize,
      ...filters.value
    }
    if (searchKeyword.value) {
      params.keyword = searchKeyword.value
    }

    const response = await api.get('/dishes', { params })
    dishes.value = response.data.list
    total.value = response.data.total
  } catch (error) {
    console.error('获取菜品列表失败:', error)
  } finally {
    loading.value = false
  }
}

const selectCanteen = async (canteenId) => {
  filters.value.canteen_id = filters.value.canteen_id === canteenId ? null : canteenId
  filters.value.window_id = null
  await fetchWindows(filters.value.canteen_id)
  pagination.value.page = 1
  fetchDishes()
}

const handleSearch = () => {
  pagination.value.page = 1
  fetchDishes()
}

const viewDish = (dish) => {
  selectedDish.value = dish
  dishQuantity.value = 1
  dishDialogVisible.value = true
}

const addToCart = async (dish) => {
  if (!userStore.isLoggedIn) {
    router.push('/login')
    return
  }
  await cartStore.addToCart(dish.id, 1)
}

const confirmAddToCart = async () => {
  if (!userStore.isLoggedIn) {
    router.push('/login')
    dishDialogVisible.value = false
    return
  }
  await cartStore.addToCart(selectedDish.value.id, dishQuantity.value)
  dishDialogVisible.value = false
}
</script>

<style lang="scss" scoped>
.dishes-page {
  .filter-section {
    padding: 20px;
    margin-bottom: 20px;

    @media (max-width: 768px) {
      padding: 16px;
      margin-bottom: 16px;
    }

    .filter-row {
      display: flex;
      align-items: flex-start;
      margin-bottom: 16px;

      @media (max-width: 768px) {
        flex-direction: column;
        gap: 10px;
      }

      &:last-child {
        margin-bottom: 0;
      }

      .filter-label {
        min-width: 60px;
        font-weight: 500;
        color: #303133;
        padding-top: 6px;
      }

      .filter-options {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;

        .filter-tag {
          cursor: pointer;
          transition: all 0.3s;

          &:hover {
            transform: scale(1.05);
          }
        }
      }
    }

    .search-row {
      .search-input {
        max-width: 400px;
      }
    }
  }

  .dishes-content {
    .dishes-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
      gap: 20px;

      @media (max-width: 768px) {
        grid-template-columns: repeat(2, 1fr);
        gap: 12px;
      }
    }

    .pagination {
      margin-top: 30px;
      display: flex;
      justify-content: center;
    }
  }
}

.dish-detail {
  .dish-detail-image {
    width: 100%;
    height: 280px;
    border-radius: 8px;
    overflow: hidden;
    margin-bottom: 20px;
  }

  .dish-detail-name {
    font-size: 22px;
    font-weight: 600;
    margin-bottom: 12px;
  }

  .dish-detail-desc {
    color: #606266;
    margin-bottom: 16px;
    line-height: 1.6;
  }

  .dish-detail-meta {
    display: flex;
    gap: 10px;
    margin-bottom: 20px;
    flex-wrap: wrap;
  }

  .dish-detail-price {
    margin-bottom: 24px;

    .current-price {
      font-size: 28px;
      font-weight: 600;
      color: #f56c6c;
    }

    .original-price {
      font-size: 16px;
      color: #909399;
      text-decoration: line-through;
      margin-left: 12px;
    }
  }

  .dish-detail-actions {
    display: flex;
    align-items: center;
    gap: 16px;
  }
}
</style>
