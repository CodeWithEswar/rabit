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
              group: ["@/*", "**/apps/*", "@supabase/*", "@rabit/content"],
              message:
                "Foundation modules consume shared contracts, not product or provider implementations.",
            },
          ],
        },
      ],
    },
  },
]
