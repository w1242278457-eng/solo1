<template>
  <div class="dish-image-container" :style="containerStyle">
    <svg
      :width="width"
      :height="height"
      viewBox="0 0 400 300"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient :id="gradientId" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" :style="{ stopColor: dishConfig.gradient[0], stopOpacity: 1 }" />
          <stop offset="100%" :style="{ stopColor: dishConfig.gradient[1], stopOpacity: 1 }" />
        </linearGradient>
        <linearGradient :id="circleGradientId" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" :style="{ stopColor: '#ffffff', stopOpacity: 0.15 }" />
          <stop offset="100%" :style="{ stopColor: '#ffffff', stopOpacity: 0.05 }" />
        </linearGradient>
      </defs>

      <rect width="400" height="300" :fill="`url(#${gradientId})`" rx="0" ry="0" />

      <circle cx="200" cy="120" r="90" :fill="`url(#${circleGradientId})`" />

      <circle
        v-for="(decor, index) in decorations"
        :key="index"
        :cx="decor.x"
        :cy="decor.y"
        :r="decor.r"
        :fill="decor.fill"
        :opacity="decor.opacity"
      />

      <text
        x="200"
        y="105"
        :fill="dishConfig.textColor"
        text-anchor="middle"
        font-family="Arial, 'Microsoft YaHei', sans-serif"
        font-size="36"
        font-weight="700"
      >
        {{ dishName }}
      </text>

      <text
        x="200"
        y="140"
        :fill="dishConfig.textColorLight"
        text-anchor="middle"
        font-family="Arial, 'Microsoft YaHei', sans-serif"
        font-size="20"
      >
        {{ dishConfig.category }}
      </text>

      <rect
        x="50"
        y="210"
        width="300"
        height="60"
        rx="30"
        :fill="dishConfig.bannerBg"
        :opacity="0.9"
      />

      <text
        x="200"
        y="248"
        fill="#ffffff"
        text-anchor="middle"
        font-family="Arial, 'Microsoft YaHei', sans-serif"
        font-size="16"
      >
        {{ dishConfig.description }}
      </text>

      <rect
        x="290"
        y="15"
        width="85"
        height="36"
        rx="18"
        :fill="dishConfig.priceBg"
      />

      <text
        x="332"
        y="40"
        fill="#ffffff"
        text-anchor="middle"
        font-family="Arial, sans-serif"
        font-size="18"
        font-weight="600"
      >
        ¥{{ price }}
      </text>
    </svg>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  dishName: {
    type: String,
    required: true
  },
  price: {
    type: [Number, String],
    default: ''
  },
  width: {
    type: String,
    default: '100%'
  },
  height: {
    type: String,
    default: '100%'
  }
})

const gradientId = computed(() => `grad-${props.dishName.replace(/\s/g, '-')}`)
const circleGradientId = computed(() => `circle-${props.dishName.replace(/\s/g, '-')}`)

const dishConfigs = {
  '红烧排骨': {
    gradient: ['#8B0000', '#B22222'],
    textColor: '#ffffff',
    textColorLight: 'rgba(255,255,255,0.8)',
    category: '热菜·肉类',
    description: '精选排骨，肉质鲜嫩',
    bannerBg: 'rgba(0,0,0,0.3)',
    priceBg: '#D32F2F'
  },
  '番茄炒蛋': {
    gradient: ['#FF6B00', '#FFD700'],
    textColor: '#5D2906',
    textColorLight: 'rgba(93,41,6,0.8)',
    category: '家常·蔬菜',
    description: '家常美味，酸甜可口',
    bannerBg: 'rgba(255,255,255,0.7)',
    priceBg: '#FF6B00'
  },
  '宫保鸡丁': {
    gradient: ['#E53935', '#FF5722'],
    textColor: '#ffffff',
    textColorLight: 'rgba(255,255,255,0.8)',
    category: '川菜·经典',
    description: '经典川菜，麻辣鲜香',
    bannerBg: 'rgba(0,0,0,0.3)',
    priceBg: '#E53935'
  },
  '蛋炒饭': {
    gradient: ['#FFE082', '#FFC107'],
    textColor: '#5D4037',
    textColorLight: 'rgba(93,64,55,0.8)',
    category: '主食·米饭',
    description: '粒粒分明，蛋香浓郁',
    bannerBg: 'rgba(255,255,255,0.7)',
    priceBg: '#FF8F00'
  },
  '兰州拉面': {
    gradient: ['#1565C0', '#1976D2'],
    textColor: '#ffffff',
    textColorLight: 'rgba(255,255,255,0.8)',
    category: '面食·面条',
    description: '手工拉制，汤鲜面劲',
    bannerBg: 'rgba(0,0,0,0.3)',
    priceBg: '#1565C0'
  },
  '小笼包': {
    gradient: ['#FFF9C4', '#FFF59D'],
    textColor: '#5D4037',
    textColorLight: 'rgba(93,64,55,0.8)',
    category: '点心·包子',
    description: '皮薄馅大，汤汁鲜美',
    bannerBg: 'rgba(255,255,255,0.8)',
    priceBg: '#FF8F00'
  },
  '麻辣烫': {
    gradient: ['#D32F2F', '#C62828'],
    textColor: '#ffffff',
    textColorLight: 'rgba(255,255,255,0.8)',
    category: '火锅·特色',
    description: '食材丰富，麻辣过瘾',
    bannerBg: 'rgba(0,0,0,0.4)',
    priceBg: '#B71C1C'
  },
  '手抓饼': {
    gradient: ['#FFE0B2', '#FFCC80'],
    textColor: '#5D4037',
    textColorLight: 'rgba(93,64,55,0.8)',
    category: '小吃·面食',
    description: '外酥里嫩，香气四溢',
    bannerBg: 'rgba(255,255,255,0.7)',
    priceBg: '#F57C00'
  },
  '珍珠奶茶': {
    gradient: ['#6A1B9A', '#8E24AA'],
    textColor: '#ffffff',
    textColorLight: 'rgba(255,255,255,0.8)',
    category: '饮料·奶茶',
    description: '香浓奶茶，Q弹珍珠',
    bannerBg: 'rgba(0,0,0,0.3)',
    priceBg: '#6A1B9A'
  },
  '紫菜蛋汤': {
    gradient: ['#4FC3F7', '#81D4FA'],
    textColor: '#01579B',
    textColorLight: 'rgba(1,87,155,0.8)',
    category: '汤品·清淡',
    description: '清淡鲜香，营养丰富',
    bannerBg: 'rgba(255,255,255,0.8)',
    priceBg: '#0288D1'
  },
  '红烧肉套餐': {
    gradient: ['#8B0000', '#D84315'],
    textColor: '#ffffff',
    textColorLight: 'rgba(255,255,255,0.8)',
    category: '套餐·超值',
    description: '红烧肉+米饭+素菜',
    bannerBg: 'rgba(0,0,0,0.4)',
    priceBg: '#BF360C'
  },
  '鱼香肉丝': {
    gradient: ['#FF8F00', '#FF5722'],
    textColor: '#ffffff',
    textColorLight: 'rgba(255,255,255,0.8)',
    category: '川菜·下饭',
    description: '酸甜微辣，下饭神器',
    bannerBg: 'rgba(0,0,0,0.3)',
    priceBg: '#EF6C00'
  },
  '第一食堂': {
    gradient: ['#667eea', '#764ba2'],
    textColor: '#ffffff',
    textColorLight: 'rgba(255,255,255,0.8)',
    category: '学生食堂',
    description: '品种丰富，价格实惠',
    bannerBg: 'rgba(0,0,0,0.3)',
    priceBg: '#667eea'
  },
  '第二食堂': {
    gradient: ['#fa709a', '#fee140'],
    textColor: '#333333',
    textColorLight: 'rgba(51,51,51,0.8)',
    category: '特色食堂',
    description: '特色小吃，口味独特',
    bannerBg: 'rgba(255,255,255,0.7)',
    priceBg: '#fa709a'
  },
  '教师食堂': {
    gradient: ['#11998e', '#38ef7d'],
    textColor: '#ffffff',
    textColorLight: 'rgba(255,255,255,0.8)',
    category: '教师餐厅',
    description: '安静舒适，环境优雅',
    bannerBg: 'rgba(0,0,0,0.3)',
    priceBg: '#11998e'
  }
}

const defaultConfig = {
  gradient: ['#667eea', '#764ba2'],
  textColor: '#ffffff',
  textColorLight: 'rgba(255,255,255,0.8)',
  category: '美食',
  description: '美味佳肴',
  bannerBg: 'rgba(0,0,0,0.3)',
  priceBg: '#667eea'
}

const dishConfig = computed(() => {
  return dishConfigs[props.dishName] || defaultConfig
})

const decorations = computed(() => {
  const config = dishConfig.value
  return [
    { x: 60, y: 50, r: 25, fill: config.gradient[0], opacity: 0.3 },
    { x: 340, y: 70, r: 20, fill: config.gradient[1], opacity: 0.25 },
    { x: 80, y: 250, r: 15, fill: config.gradient[0], opacity: 0.2 },
    { x: 320, y: 240, r: 18, fill: config.gradient[1], opacity: 0.2 }
  ]
})

const containerStyle = computed(() => ({
  width: props.width,
  height: props.height,
  overflow: 'hidden'
}))
</script>

<style lang="scss" scoped>
.dish-image-container {
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f7fa;
}
</style>
