import base from "@rabit/eslint-config/base"

export default [
  { ignores: ["dist/**", ".generated/**", "coverage/**"] },
  ...base,
]
