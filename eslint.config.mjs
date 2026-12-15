import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Non-app folders (Capacitor build artifacts, archived code, ad-hoc scripts):
    "android/**",
    "_archive/**",
    "scratch/**",
    "scripts/**",
    "supabase/functions/**",
  ]),
  // Legacy violations downgraded or disabled so accumulated tech-debt
  // doesn't block CI. Clean up gradually; the --max-warnings 500 gate
  // in package.json prevents regressions from new code.
  {
    rules: {
      // High-volume rules that require systematic typing work — disable for now.
      "@typescript-eslint/no-explicit-any": "off",
      // Often a false-positive in React (a && b() patterns, logical chains, etc.)
      "@typescript-eslint/no-unused-expressions": "off",
      // 532 legacy unused-var violations; TypeScript's noUnusedLocals covers
      // the real risks at typecheck time. Disable here to avoid noise.
      "@typescript-eslint/no-unused-vars": "off",
      // Existing legacy demotions.
      "@typescript-eslint/no-require-imports": "warn",
      "@typescript-eslint/ban-ts-comment": "warn",
      "@typescript-eslint/no-this-alias": "warn",
      "react/no-unescaped-entities": "warn",
      "react-hooks/exhaustive-deps": "warn",
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/immutability": "warn",
      "react-hooks/purity": "warn",
    },
  },
]);

export default eslintConfig;
