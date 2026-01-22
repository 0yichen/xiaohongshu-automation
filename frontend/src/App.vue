<template>
  <div class="app-container">
    <!-- Sidebar -->
    <aside class="sidebar">
      <div class="logo">
        <h1>🍠 小红书运营</h1>
        <span>自动化营销系统</span>
      </div>

      <div class="menu-title">数据管理</div>
      <el-menu
        :default-active="activeMenu"
        router
        background-color="transparent"
        text-color="#fff"
      >
        <el-menu-item index="/">
          <el-icon><DataAnalysis /></el-icon>
          <span>数据概览</span>
        </el-menu-item>
        <el-menu-item index="/commodities">
          <el-icon><Goods /></el-icon>
          <span>商品管理</span>
        </el-menu-item>
        <el-menu-item index="/rewrites">
          <el-icon><Edit /></el-icon>
          <span>AI改写</span>
        </el-menu-item>
      </el-menu>

      <div class="menu-title">发布运营</div>
      <el-menu
        :default-active="activeMenu"
        router
        background-color="transparent"
        text-color="#fff"
      >
        <el-menu-item index="/publish">
          <el-icon><Promotion /></el-icon>
          <span>内容发布</span>
        </el-menu-item>
        <el-menu-item index="/browser">
          <el-icon><Browser /></el-icon>
          <span>浏览器管理</span>
        </el-menu-item>
      </el-menu>

      <div class="menu-title">系统配置</div>
      <el-menu
        :default-active="activeMenu"
        router
        background-color="transparent"
        text-color="#fff"
      >
        <el-menu-item index="/settings">
          <el-icon><Setting /></el-icon>
          <span>系统设置</span>
        </el-menu-item>
      </el-menu>
    </aside>

    <!-- Main Content -->
    <main class="main-content">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const activeMenu = computed(() => route.path)
</script>
