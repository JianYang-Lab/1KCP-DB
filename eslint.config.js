import antfu from '@antfu/eslint-config'

export default antfu({
  ignorePatterns: [
    '!*.d.ts',
    '!*.cjs',
  ],
})
