import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import { defineConfig } from "eslint/config";
import prettierPlugin from "eslint-plugin-prettier";
import gitignore from "eslint-config-flat-gitignore";
import checkFile from "eslint-plugin-check-file";

export default defineConfig([
  gitignore({
    files: [".gitignore"],
  }),
  {
    files: ["**/*.{js,mjs,cjs,ts,mts,cts}"],
    plugins: { js, prettier: prettierPlugin },
    extends: ["js/recommended"],
  },
  {
    files: ["**/*.{js,mjs,cjs,ts,mts,cts}"],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      ...prettierPlugin.configs.recommended.rules,
    },
  },
  tseslint.configs.recommended,
  {
    files: ["packages/{core,react,ads-stories}/src/**/*.{js,jsx,ts,tsx}"],
    plugins: { "check-file": checkFile },
    rules: {
      "check-file/folder-match-with-fex": [
        "error",
        {
          "*.test.{js,jsx,ts,tsx}": "**/__tests__/",
          "*.mock.{js,jsx,ts,tsx}": "**/__tests__/",
        },
      ],
    },
  },
  {
    rules: {
      "max-len": [
        "error",
        {
          code: 80,
          comments: 80,
          ignoreUrls: true,
          ignoreStrings: true,
          ignoreTemplateLiterals: true,
          ignoreRegExpLiterals: true,
        },
      ],
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_" },
      ],
    },
  },
]);
