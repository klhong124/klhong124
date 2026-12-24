import coreWebVitals from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

/**
 * Flat config. Next 16 removed `next lint`, so ESLint is invoked directly via
 * the `lint` npm script and this replaces the old `.eslintrc.json`.
 */
const config = [
  {
    // content/skills is a copy of another repository, which has its own checks.
    ignores: [".next/**", "node_modules/**", "public/**", "content/skills/**", "next-env.d.ts", "components/skills/stageshow/kit/**"],
  },
  ...coreWebVitals,
  ...typescript,
  {
    rules: {
      // Unused values are usually a leftover from a refactor; surface them as
      // warnings rather than failing the build, but allow the `_`-prefix escape
      // hatch for deliberately ignored positional arguments.
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrors: "all" },
      ],
    },
  },
];

export default config;
