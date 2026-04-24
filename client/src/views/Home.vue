<template>
  <div class="home-page">
    <div class="hero-section">
      <div class="hero-content">
        <h1 class="hero-title">校内订餐</h1>
        <p class="hero-subtitle">美味佳肴，随时送达</p>
        <el-input
          v-model="searchKeyword"
          placeholder="搜索美食..."
          class="search-input"
          :prefix-icon="Search"
          clearable
          @keyup.enter="handleSearch"
          @clear="handleSearch"
        >
          <template #append>
            <el-button type="primary" @click="handleSearch">搜索</el-button>
          </template>
        </el-input>
      </div>
    </div>

    <div class="canteen-section">
      <h2 class="section-title">食堂窗口</h2>
      <div class="canteen-list">
        <div
          v-for="canteen in canteens"
          :key="canteen.id"
          class="canteen-card"
          @click="selectCanteen(canteen)"
        >
          <div class="canteen-name">{{ canteen.name }}</div>
          <div class="canteen-location">{{ canteen.location }}</div>
          <el-tag type="primary" effect="light" size="small">
            {{ canteen.description }}
          </el-tag>
        </div>
      </div>
    </div>

    <div class="recommend-section" v-if="recommendedDishes.length > 0">
      <h2 class="section-title">今日推荐</h2>
      <div class="dish-grid">
        <div
          v-for="dish in recommendedDishes"
          :key="dish.id"
          class="dish-card"
          @click="viewDish(dish)"
        >
          <div class="badge-recommended">推荐</div>
          <div class="dish-image">
            <img :src="dish.image || defaultImage" :alt="dish.name" />
          </div>
          <div class="dish-info">
            <div class="dish-name">{{ dish.name }}</div>
            <div class="dish-desc">{{ dish.canteen_name || '' }}</div>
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
    </div>

    <div class="hot-section" v-if="hotDishes.length > 0">
      <h2 class="section-title">热门套餐</h2>
      <div class="dish-grid">
        <div
          v-for="dish in hotDishes"
          :key="dish.id"
          class="dish-card"
          @click="viewDish(dish)"
        >
          <div class="badge-hot">热销</div>
          <div class="dish-image">
            <img :src="dish.image || defaultImage" :alt="dish.name" />
          </div>
          <div class="dish-info">
            <div class="dish-name">{{ dish.name }}</div>
            <div class="dish-desc">{{ dish.canteen_name || '' }}</div>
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
    </div>

    <div class="combo-section" v-if="comboDishes.length > 0">
      <h2 class="section-title">精选套餐</h2>
      <div class="dish-grid">
        <div
          v-for="dish in comboDishes"
          :key="dish.id"
          class="dish-card"
          @click="viewDish(dish)"
        >
          <div class="dish-image">
            <img :src="dish.image || defaultImage" :alt="dish.name" />
          </div>
          <div class="dish-info">
            <div class="dish-name">{{ dish.name }}</div>
            <div class="dish-desc">{{ dish.description || dish.canteen_name || '' }}</div>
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
          </div>
          <div class="dish-detail-price">
            <span class="current-price">¥{{ selectedDish.price }}</span>
            <span v-if="selectedDish.original_price" class="original-price">
              ¥{{ selectedDish.original_price }}
            </span>
            <span v-if="selectedDish.original_price" class="discount">
              {{ ((selectedDish.price / selectedDish.original_price) * 10).toFixed(1) }}折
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
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Search, Plus } from '@element-plus/icons-vue'
import api from '@/utils/api'
import { useUserStore } from '@/stores/user'
import { useCartStore } from '@/stores/cart'
import { ElMessage } from 'element-plus'

const router = useRouter()
const userStore = useUserStore()
const cartStore = useCartStore()

const searchKeyword = ref('')
const canteens = ref([])
const recommendedDishes = ref([])
const hotDishes = ref([])
const comboDishes = ref([])

const dishDialogVisible = ref(false)
const selectedDish = ref(null)
const dishQuantity = ref(1)

const defaultImage = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2Y1ZjdmYSIvPjx0ZXh0IHg9IjIwMCIgeT0iMTUwIiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIyNCIgZmlsbD0iIzkwOTM5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPuWbvueJh+WKoOi9veWwleafjTwvdGV4dD48L3N2Zz4='

onMounted(async () => {
  await Promise.all([
    fetchCanteens(),
    fetchRecommendedDishes(),
    fetchHotDishes(),
    fetchComboDishes()
  ])
})

const fetchCanteens = async () => {
  try {
    const response = await api.get('/canteens')
    canteens.value = response.data
  } catch (error) {
    console.error('获取食堂列表失败:', error)
  }
}

const fetchRecommendedDishes = async () => {
  try {
    const response = await api.get('/dishes/recommended')
    recommendedDishes.value = response.data.slice(0, 8)
  } catch (error) {
    console.error('获取推荐菜品失败:', error)
  }
}

const fetchHotDishes = async () => {
  try {
    const response = await api.get('/dishes/hot')
    hotDishes.value = response.data.slice(0, 8)
  } catch (error) {
    console.error('获取热门菜品失败:', error)
  }
}

const fetchComboDishes = async () => {
  try {
    const response = await api.get('/dishes/combo')
    comboDishes.value = response.data.slice(0, 8)
  } catch (error) {
    console.error('获取套餐列表失败:', error)
  }
}

const handleSearch = () => {
  if (searchKeyword.value.trim()) {
    router.push({ path: '/dishes', query: { keyword: searchKeyword.value } })
  }
}

const selectCanteen = (canteen) => {
  router.push({ path: '/dishes', query: { canteen_id: canteen.id } })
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
.home-page {
  padding: 0;

  .hero-section {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    padding: 60px 20px;
    text-align: center;

    @media (max-width: 768px) {
      padding: 40px 16px;
    }

    .hero-title {
      font-size: 48px;
      font-weight: 700;
      margin-bottom: 8px;

      @media (max-width: 768px) {
        font-size: 32px;
      }
    }

    .hero-subtitle {
      font-size: 18px;
      opacity: 0.9;
      margin-bottom: 32px;

      @media (max-width: 768px) {
        font-size: 16px;
        margin-bottom: 24px;
      }
    }

    .search-input {
      max-width: 500px;
      margin: 0 auto;

      :deep(.el-input__wrapper) {
        border-radius: 25px 0 0 25px;
      }

      :deep(.el-input-group__append) {
        border-radius: 0 25px 25px 0;
        background: transparent;
        border: none;

        .el-button {
          border-radius: 25px;
          margin-left: -1px;
        }
      }
    }
  }

  .canteen-section {
    padding: 40px 20px;

    @media (max-width: 768px) {
      padding: 24px 16px;
    }

    .canteen-list {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 20px;

      @media (max-width: 768px) {
        grid-template-columns: 1fr;
        gap: 12px;
      }
    }

    .canteen-card {
      background: white;
      padding: 20px;
      border-radius: 12px;
      box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
      cursor: pointer;
      transition: all 0.3s;

      &:hover {
        transform: translateY(-4px);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
      }

      .canteen-name {
        font-size: 18px;
        font-weight: 600;
        margin-bottom: 8px;
        color: #303133;
      }

      .canteen-location {
        font-size: 14px;
        color: #909399;
        margin-bottom: 12px;
      }
    }
  }

  .recommend-section,
  .hot-section,
  .combo-section {
    padding: 40px 20px;
    background: white;

    @media (max-width: 768px) {
      padding: 24px 16px;
    }

    &:nth-child(even) {
      background: #f5f7fa;
    }

    .dish-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
      gap: 20px;

      @media (max-width: 768px) {
        grid-template-columns: repeat(2, 1fr);
        gap: 12px;
      }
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

    .discount {
      font-size: 14px;
      color: #f56c6c;
      background: #fef0f0;
      padding: 2px 8px;
      border-radius: 4px;
      margin-left: 10px;
    }
  }

  .dish-detail-actions {
    display: flex;
    align-items: center;
    gap: 16px;
  }
}
</style>
