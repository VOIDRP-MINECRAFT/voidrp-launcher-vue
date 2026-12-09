<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { localBodyFallback } from '../../services/skinFallback'

const props = defineProps<{ bodyUrl?: string; nickname: string }>()
const bodyFailed = ref(false)
watch(() => props.bodyUrl, () => { bodyFailed.value = false })

const effectiveSrc = computed(() =>
  props.bodyUrl && !bodyFailed.value ? props.bodyUrl : localBodyFallback(props.nickname, 'right'),
)
</script>

<template>
  <div class="relative flex h-full w-full items-end justify-center">
    <div class="pointer-events-none absolute bottom-1 left-1/2 h-6 w-32 -translate-x-1/2 rounded-[50%] bg-black/45 blur-md"></div>
    <img
      :src="effectiveSrc"
      :alt="nickname || 'Player'"
      class="item-icon relative h-full max-h-[264px] w-auto object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.48)]"
      draggable="false"
      @error="bodyFailed = true"
    />
  </div>
</template>
