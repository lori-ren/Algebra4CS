# Algebra4CS — Interactive Abstract Algebra Course for Programmers

An interactive undergraduate-level abstract algebra course designed for programmers and CS learners. Built with **Vite + React + TypeScript + MDX + Sass + offline KaTeX**.

## Highlights

- **Full Undergraduate Scope:** 15 chapters spanning foundational set theory, monoids, groups, subgroups and Lagrange's theorem, homomorphisms and isomorphism theorems, group actions and Sylow theory, finite group structure (finite abelian groups, semidirect products, solvable groups), rings and ideals, unique factorization (ED/PID/UFD & Gröbner bases), field extensions, finite fields $GF(p^n)$ and cyclotomic extensions, Galois theory, category theory (universal properties, ADTs, functors, Yoneda lemma, adjunctions, monads), algebraic abstractions in functional programming (Haskell with C++/TypeScript comparisons), and CS applications.
- **Rigorous & Interactive:** Formal definitions, collapsible proofs, graded chapter exercises with hidden hints and full solutions, paired with interactive React sandboxes and programming analogies.
- **Offline Ready:** KaTeX fonts and styles are bundled directly into the static build.

## Quick Start

```bash
pnpm install        # Install dependencies
pnpm dev            # Start Vite dev server with HMR
pnpm build          # Type-check and build static bundle to dist/
pnpm preview        # Preview the production dist/ bundle locally
```

## Quality Checks

```bash
pnpm lint           # Run ESLint
pnpm format         # Format files with Prettier
pnpm format:check   # Verify Prettier formatting
```

## Contributing

See [AGENTS.md](./AGENTS.md) for directory placement rules, coding conventions, language policy, and chapter authoring workflow.

## License

This repository is dual-licensed:

- **Code** (site source code, interactive lab components, stylesheets, configuration, and embedded code examples): [Apache License 2.0](./LICENSE).
- **Course Content** (original chapter prose, proofs, examples, and exercises in `src/chapters/**/index.mdx`): [CC BY-NC-SA 4.0](./LICENSE-CONTENT) (Attribution-NonCommercial-ShareAlike 4.0 International).
