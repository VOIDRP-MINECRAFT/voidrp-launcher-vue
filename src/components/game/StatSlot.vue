<script setup lang="ts">
import ItemIcon from './ItemIcon.vue'

defineProps<{ icon: string; value: string; label: string }>()
</script>

<template>
  <div class="v-card flex min-w-0 items-center gap-3 p-2.5 pr-3.5 transition hover:border-[var(--hairline-strong)]">
    <div class="mc-slot h-[48px] w-[48px] shrink-0">
      <ItemIcon :name="icon" :size="30" />
    </div>
    <div class="min-w-0">
      <p class="font-display truncate text-[17px] font-bold leading-none t-1">{{ value }}</p>
      <p class="mt-1.5 truncate text-[11.5px] t-3">{{ label }}</p>
    </div>
  </div>
</template>
