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
              group: ["@/*", "**/apps/*", "react", "react-dom"],
              message:
                "Auth domain contracts must remain framework- and UI-neutral.",
            },
          ],
        },
      ],
    },
  },
]
