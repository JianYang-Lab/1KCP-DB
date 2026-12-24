declare module '*.vue' {
  import type { defineComponent } from 'vue'

  const component: ReturnType<typeof defineComponent>
  export default component
}

declare module 'virtua/vue' {
  import type { defineComponent } from 'vue'

  const component: ReturnType<typeof defineComponent>
  export const VList = component
}

// declare module 'locuszoom' {
//   const LocusZoom: any; // 如果知道部分 API，可以详细定义类型
//   export default LocusZoom;
// }