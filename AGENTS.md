<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

<!-- BEGIN:running-command -->
# Do not run build after each task
Do not run build after every task or prompt but just run focused 
and elaborate checks on files touched or affected

## Rule: Keep Simple Code Simple

Do not over-engineer this codebase.

When simple code can solve the problem clearly, use simple code.

Do not replace straightforward logic with advanced, abstract, or “clever” code just because it looks more professional.

### What this means

If a problem can be solved with simple `if/else`, direct checks, clear JSX, or basic TypeScript types, use that approach.

Do not turn simple logic into:

* large config objects
* dynamic `Object.keys` / `Object.entries` loops
* unnecessary `reduce`
* complex generic helpers
* factory functions
* advanced TypeScript type tricks
* custom hooks that are only used once
* abstractions that hide what the code is doing

These patterns are allowed only when they make the code clearly easier to maintain, not when they make simple code harder to understand.

### Preferred approach

Prefer this:

```ts
if (!name) {
  return "Hello, stranger!";
}

if (name.length < 3) {
  return "Hi!";
}

return `Hello, ${name}!`;
```

Do not rewrite simple logic into this kind of style unless there is a real need:

```ts
const rules = Object.keys(NAME_PATTERNS).find((key) =>
  NAME_PATTERNS[key as keyof typeof NAME_PATTERNS].test(name)
);
```

### Bug fix rule

When fixing bugs, make the smallest safe change.

Do not refactor, restructure, or redesign working code unless the task specifically requires it.

### Main instruction

Before adding abstraction, ask:

“Is this simpler and easier to understand than the direct version?”

If the answer is no, use the direct version.

<!-- END:running-command -->