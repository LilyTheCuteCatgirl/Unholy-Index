import stylistic from "@stylistic/eslint-plugin";

const declarations = ["const", "let", "var"];

const blocks = [
  "function",
  "class",
  "if",
  "for",
  "while",
  "do",
  "switch",
  "try",
  "multiline-block-like",
  "multiline-expression",
];

const assignment = {
  selector: "ExpressionStatement[expression.type='AssignmentExpression']",
};

const call = {
  selector: "ExpressionStatement[expression.type='CallExpression']",
};

export default [
  {
    ignores: ["generated/**", "dist/**", "node_modules/**"],
  },
  {
    files: ["**/*.js", "**/*.mjs", "**/*.cjs"],

    plugins: {
      "@stylistic": stylistic,
    },

    rules: {
      "@stylistic/padding-line-between-statements": [
        "error",

        // Separate variable declarations from other code.
        { blankLine: "always", prev: declarations, next: "*" },
        { blankLine: "always", prev: "*", next: declarations },
        { blankLine: "any", prev: declarations, next: declarations },

        // Separate logical blocks.
        { blankLine: "always", prev: blocks, next: "*" },
        { blankLine: "always", prev: "*", next: blocks },

        // Separate imports from the rest of the code.
        { blankLine: "always", prev: "import", next: "*" },
        { blankLine: "any", prev: "import", next: "import" },

        // Separate assignments from function calls.
        { blankLine: "always", prev: assignment, next: call },
        { blankLine: "always", prev: call, next: assignment },

        // Separate return and throw statements.
        { blankLine: "always", prev: "*", next: ["return", "throw"] },

        // Separate switch cases.
        { blankLine: "always", prev: ["case", "default"], next: "*" },
      ],

      // Prevent excessive blank lines.
      "@stylistic/no-multiple-empty-lines": [
        "error",
        {
          max: 1,
          maxBOF: 0,
          maxEOF: 0,
        },
      ],

      // Separate class members.
      "@stylistic/lines-between-class-members": ["error", "always"],

      // Keep variable declarations on individual lines.
      "@stylistic/one-var-declaration-per-line": ["error", "always"],

      // Remove invisible trailing whitespace.
      "@stylistic/no-trailing-spaces": "error",

      // Ensure every file ends with a newline.
      "@stylistic/eol-last": ["error", "always"],

      // Require a space after comment markers.
      "@stylistic/spaced-comment": ["error", "always"],
    },
  },
];
