<template>
  <!-- eslint-disable vue/no-multiple-template-root -->
  <AppTopbar />
  <AppHeader />
  <router-view />
  <AppFooter />
  <TraceModal />
  <ToastHost />
  <GovBackTop />
  <AiChatSection v-if="showAssistant" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppTopbar from '@/components/layout/AppTopbar.vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import GovBackTop from '@/components/layout/GovBackTop.vue'
import TraceModal from '@/components/common/TraceModal.vue'
import ToastHost from '@/components/common/ToastHost.vue'
import AiChatSection from '@/components/home/AiChatSection.vue'

const route = useRoute()
// 小乡助手全站常驻，登录页不显示
const showAssistant = computed(() => route.name !== 'login')
</script>
