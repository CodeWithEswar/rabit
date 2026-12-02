import base from "@rabit/eslint-config/base"

export default [
  ...base,
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            "@/*",
            "**/apps/**",
            "@rabit/foundation",
            "@rabit/foundation/*",
            "@rabit/content",
            "@rabit/content/*",
          ],
        },
      ],
    },
  },
]
