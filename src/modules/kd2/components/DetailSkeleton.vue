<template>
  <div class="kd2-g kd2-g-main" aria-busy="true" aria-label="Memuat data">
    <div class="ds-card ds-card__body kd2-g">
      <span class="ds-skeleton" style="width: 40%" />
      <span class="ds-skeleton" style="height: 200px; border-radius: 12px" />
    </div>
    <div class="ds-card ds-card__body kd2-g">
      <span v-for="w in [70, 55, 80, 60, 45]" :key="w" class="ds-skeleton" :style="{ width: `${w}%` }" />
    </div>
  </div>
</template>
