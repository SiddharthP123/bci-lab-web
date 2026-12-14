import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import jsxA11y from "eslint-plugin-jsx-a11y";
import regexp from "eslint-plugin-regexp";
import prettier from "eslint-config-prettier/flat";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,

  // Risky regexes (ReDoS) and other regex bugs. See CLAUDE.md "Rules".
  regexp.configs["flat/recommended"],

  {
    rules: {
      // WCAG 2.2 AA: full strict jsx-a11y set. The plugin itself is already
      // registered by eslint-config-next, so only the rules are added here.
      ...jsxA11y.flatConfigs.strict.rules,

      // CLAUDE.md rule 4: no dangerouslySetInnerHTML, ever.
      "react/no-danger": "error",

      // CLAUDE.md rule 5: Math.random is predictable. Banned everywhere,
      // because lint cannot tell a secret from harmless jitter.
      "no-restricted-properties": [
        "error",
        {
          object: "Math",
          property: "random",
          message:
            "Use crypto.getRandomValues() or crypto.randomUUID() instead (CLAUDE.md rule 5).",
        },
      ],

      // No running strings as code.
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-new-func": "error",
    },
  },

  // Must be last: turns off stylistic rules that Prettier owns.
  prettier,

  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;
