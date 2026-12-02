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
            {
              group: [
                "@/*",
                "**/apps/*",
                "react",
                "react-dom",
                "@supabase/*",
                "node:crypto",
              ],
              message:
                "@rabit/avatar must stay deterministic, runtime-neutral, and independent of React, Supabase, and server secrets.",
            },
          ],
        },
      ],
    },
  },
]
