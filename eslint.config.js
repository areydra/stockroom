import js from "@eslint/js";
import nextPlugin from "@next/eslint-plugin-next";
import prettier from "eslint-config-prettier";
import importX from "eslint-plugin-import-x";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

const restrictedImports = [
  "error",
  {
    patterns: [
      {
        group: ["@/app/*/**/_*"],
        message: "Routes may not import another route's private folders. Promote the code first.",
      },
    ],
  },
];

const tokenSelectors = [
  {
    selector: "JSXAttribute[name.name='className'] Literal[value=/#[0-9a-fA-F]{3,8}\\b/]",
    message: "No hardcoded colors. Use a theme token from globals.css.",
  },
  {
    selector:
      "JSXAttribute[name.name='className'] TemplateElement[value.raw=/#[0-9a-fA-F]{3,8}\\b/]",
    message: "No hardcoded colors. Use a theme token from globals.css.",
  },
];

const skeletonSelectors = [
  {
    selector: "JSXOpeningElement[name.name=/^(img|svg|Image)$/]",
    message: "Skeletons never render images or icons. Use a sized div.",
  },
  ...tokenSelectors,
];

export default [
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "coverage/**",
      "playwright-report/**",
      "test-results/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  nextPlugin.configs["core-web-vitals"],
  jsxA11y.flatConfigs.recommended,
  {
    plugins: { "react-hooks": reactHooks, "import-x": importX },
    settings: { "import-x/resolver": { typescript: { project: "./tsconfig.json" } } },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      "import-x/no-unresolved": "error",
      "import-x/order": [
        "error",
        {
          groups: ["builtin", "external", "internal", "parent", "sibling", "index", "type"],
          pathGroups: [
            { pattern: "react", group: "builtin", position: "before" },
            { pattern: "next/**", group: "builtin", position: "after" },
            { pattern: "@/**", group: "internal", position: "before" },
          ],
          pathGroupsExcludedImportTypes: ["builtin"],
          "newlines-between": "always",
          alphabetize: { order: "asc", caseInsensitive: true },
        },
      ],
      "no-restricted-imports": restrictedImports,
      "no-restricted-syntax": ["error", ...tokenSelectors],
    },
  },
  {
    files: ["**/*Skeleton.tsx"],
    rules: { "no-restricted-syntax": ["error", ...skeletonSelectors] },
  },
  prettier,
];
