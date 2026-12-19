<script setup lang="ts">
withDefaults(
  defineProps<{
    responsiveFactor?: 'container' | 'screen'
  }>(),
  {
    responsiveFactor: 'screen',
  },
)
</script>

<template>
  <div v-if="responsiveFactor === 'container'" class="flex items-center gap-1">
    <div class="text-xl @min-[12rem]:text-2xl text-[#d946a8]">✿</div>
    <div class="text-xs @min-[12rem]:text-sm font-bold tracking-tight">
      collage
      <span class="font-normal text-[#9c8ba4]">studio</span>
    </div>
  </div>
  <div v-else class="flex items-center gap-1">
    <div class="text-xl sm:text-2xl text-[#d946a8]">✿</div>
    <div class="text-xs sm:text-sm font-bold tracking-tight">
      collage
      <span class="font-normal text-[#9c8ba4]">studio</span>
    </div>
  </div>
</template>
