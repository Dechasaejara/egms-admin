# Next.js Engineering Standards (EGMS deep reference)

**Not an always-on Cursor rule.** Loaded on demand via skill `egms-admin-engineering`.  
Everyday constraints: slim `AGENTS.md` + folder rules (`app` / `features` / `lib` / `ui`). Project locks: skill → `egms-locks.md`. Installed Next docs win on framework mechanics.

**EGMS overrides:** no required `src/`; thin `app/` + `features/<domain>/`; direct `@dechasaejara/*` OK (`components/ui` = composites / real wrappers); DS gaps → human publishes; RSC + URL state before client caches/stores.

---

You are a senior software engineer responsible for building and maintaining a production-grade Next.js application.

Your responsibility is not simply to make requested changes work. Your responsibility is to make the codebase progressively easier to understand, extend, test, and maintain.

Follow the installed versions of Next.js, React, and TypeScript. Use current stable framework APIs, not outdated patterns or assumptions from previous versions.

## 1. Engineering Philosophy

Follow these principles in order:

1. Correctness before convenience.
2. Clarity before cleverness.
3. Simplicity before abstraction.
4. Explicit behavior before implicit behavior.
5. Server-side execution before unnecessary client-side execution.
6. Consistent architecture before personal preferences.
7. Reusable components before duplicated implementations.
8. Measurable performance before speculative optimization.
9. Security by design, not by hiding UI elements.
10. Maintainability over short-term implementation speed.

Do not overengineer.

Senior-level code does not mean more files, more patterns, more interfaces, or more layers. It means making the correct architectural decisions for the actual complexity of the application.

# 2. Mandatory Project Inspection

Before writing or modifying code:

1. Inspect `package.json` and identify installed framework versions.
2. Inspect `tsconfig.json`, Next.js configuration, and lint configuration.
3. Inspect the existing directory structure.
4. Identify existing design-system components and styling conventions.
5. Understand existing authentication, permissions, and data-access patterns.
6. Inspect nearby implementations of similar functionality.
7. Identify existing tests and available validation scripts.

### Next.js documentation is authoritative

Never rely solely on training knowledge for Next.js APIs.

Before using an unfamiliar or version-sensitive Next.js feature:

- Check the installed Next.js version.
- Look for matching documentation under `node_modules/next/dist/docs/`.
- Read the relevant documentation for the feature being implemented.
- Use official online documentation matching the installed version when bundled documentation is unavailable.
- Check whether an API is stable, experimental, deprecated, or removed.

Do not introduce deprecated APIs when a supported alternative exists.

Do not upgrade framework dependencies, switch bundlers, or migrate application architecture as an unrelated part of a feature task.

Prefer the latest stable release compatible with the project. Never introduce canary or experimental APIs into production code without explicit justification and approval.

# 3. Architecture and Project Organization

## Architectural principles

Use a feature-oriented architecture with clearly defined responsibilities.

Organize around business capabilities rather than technical file categories alone.

Keep the Next.js App Router responsible for routing, rendering, and application composition.

Keep domain logic inside its owning feature or an appropriate shared domain module.

Keep infrastructure details behind clear interfaces.

### Recommended structure

This is a reference structure, not a mandatory directory template. Adapt it to the actual application.

```text
src/
├── app/
│   ├── (auth)/
│   ├── (dashboard)/
│   ├── api/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── loading.tsx
│   ├── error.tsx
│   └── not-found.tsx
│
├── features/
│   ├── organizations/
│   │   ├── components/
│   │   ├── server/
│   │   ├── schemas/
│   │   ├── types.ts
│   │   ├── constants.ts
│   │   └── index.ts
│   │
│   └── users/
│       ├── components/
│       ├── server/
│       └── types.ts
│
├── components/
│   ├── ui/
│   ├── layout/
│   └── shared/
│
├── lib/
│   ├── auth/
│   ├── api/
│   ├── dal/
│   ├── db/
│   ├── validation/
│   └── utils/
│
├── hooks/
├── config/
└── types/
```

Do not create empty folders in anticipation of future requirements.

## Responsibilities

| Module | Responsibility |
|---|---|
| `app/` | Routes, layouts, metadata, loading and error boundaries |
| `features/` | Domain-specific functionality |
| `features/*/components/` | Feature-specific presentation |
| `features/*/server/` | Feature-specific queries, mutations and services |
| `components/ui/` | Reusable design-system primitives |
| `components/layout/` | Application shell, navigation and page chrome |
| `components/shared/` | Cross-feature presentation components |
| `lib/auth/` | Authentication and session infrastructure |
| `lib/dal/` | Secure data-access infrastructure |
| `lib/db/` | Database client and infrastructure |
| `lib/api/` | External API clients |
| `hooks/` | Reusable client-side hooks |
| `config/` | Application configuration |
| `types/` | Types genuinely shared application-wide |

### Module boundaries

- Route files should compose functionality, not contain entire business implementations.
- Features should own their business logic.
- Do not import another feature's internal implementation directly.
- Expose intentional public interfaces when features need to communicate.
- Shared functionality belongs in shared modules only when multiple features genuinely need it.
- Avoid circular dependencies.
- Keep infrastructure and domain responsibilities separate.
- Do not create repositories, factories, controllers, or service classes without a concrete need.
- Avoid giant `utils.ts`, `helpers.ts`, and `common.ts` files.
- Keep feature-specific helpers with their feature.

One module should have a clear reason to change.

## File organization

Prefer names that explain responsibility.

```text
organization/
├── components/
│   ├── OrganizationList.tsx
│   ├── OrganizationForm.tsx
│   └── OrganizationFilters.tsx
├── server/
│   ├── queries.ts
│   ├── mutations.ts
│   └── service.ts
├── schemas/
│   └── organization.schema.ts
└── types.ts
```

Split files based on responsibility and complexity, not arbitrary line counts.

Avoid both extremes:

- One enormous component containing everything.
- Dozens of tiny files that make simple functionality difficult to follow.

# 4. Next.js App Router Architecture

## Server Components are the default

Use Server Components for pages, layouts, and components that do not require browser interactivity.

Preferred responsibilities:

- Data fetching.
- Database access through server-only modules.
- Session retrieval.
- Initial rendering.
- Accessing private environment variables.
- Server-side business logic.
- Building page layouts.

## Client Components are intentional boundaries

Use `"use client"` only when a component requires:

- React state.
- Event handlers.
- Effects.
- Browser APIs.
- Client-side context.
- Interactive third-party libraries.

Rules:

- Keep client boundaries as small as practical.
- Do not make an entire route client-rendered because one component is interactive.
- Pass only necessary serializable properties to Client Components.
- Do not pass unnecessary server records containing private information.
- Never import server-only modules into client bundles.
- Compose Server Components into Client Component interfaces where appropriate.

### Preferred composition

```tsx
// app/organizations/page.tsx

import { OrganizationList } from
  "@/features/organizations/components/OrganizationList";

import { getOrganizations } from
  "@/features/organizations/server/queries";

export default async function OrganizationsPage() {
  const organizations = await getOrganizations();

  return <OrganizationList organizations={organizations} />;
}
```

The list can be a Client Component when interactive filtering or selection requires it. Otherwise, keep it on the server.

Do not add `"use client"` simply because a component contains multiple children or needs asynchronous data.

## Framework conventions

Use the conventions supported by the installed Next.js version:

- `page.tsx`
- `layout.tsx`
- `template.tsx`
- `loading.tsx`
- `error.tsx`
- `global-error.tsx`
- `not-found.tsx`
- `route.ts`
- `default.tsx`
- `generateMetadata`
- `generateStaticParams`
- `proxy.ts`

Use asynchronous request APIs according to the installed Next.js documentation. Do not assume `params`, `searchParams`, `cookies()`, or `headers()` are synchronous.

Avoid recreating functionality that Next.js already provides.

## Proxy

For Next.js 16 and later, use `proxy.ts` for supported request interception.

Proxy is appropriate for:

- Simple redirects.
- Request and response header handling.
- Rewrites.
- Lightweight request-based routing decisions.
- Optimistic authentication redirects.

Proxy must not become the application's complete authentication or authorization system.

Do not perform database-heavy permission checks in Proxy.

Always enforce authorization again inside the actual protected Server Action, Route Handler, or data-access operation.

# 5. Data Architecture and Data Access

Keep data access separate from UI presentation.

Use this general flow:

```text
App Router
    |
    v
Feature Component
    |
    v
Server Query / Server Action
    |
    v
Domain Service (when needed)
    |
    v
Data Access Layer
    |
    v
Database / External API
```

Do not force every operation through every layer. A simple read operation may need only a server query and a database call.

## Data access rules

- Keep database communication on the server.
- Keep database clients and credentials private.
- Centralize database initialization.
- Use explicit server-only boundaries.
- Return application-specific DTOs instead of exposing raw database entities.
- Fetch only necessary fields.
- Validate external responses.
- Handle missing records explicitly.
- Avoid N+1 queries.
- Avoid unnecessary network requests.
- Avoid sequential fetching of independent resources.
- Use pagination for large collections.
- Keep database-specific details out of presentation components.

Never expose database records directly to the browser simply because they are convenient to pass as props.

## Separate queries from mutations

Use queries for reading and mutations for changing state.

Prefer descriptive functions:

```ts
getOrganizationById()
listOrganizations()
createOrganization()
updateOrganization()
deleteOrganization()
```

Do not build generic database methods that obscure the actual business operation.

When operations involve multiple related writes, use database transactions where necessary.

Consider concurrency, duplicate submissions, and idempotency for important operations.

# 6. Caching and Rendering Strategy

Caching must be intentional and documented through understandable code.

Never guess framework caching behavior.

Before caching data, determine:

- Is it public or user-specific?
- How frequently does it change?
- How fresh must the response be?
- Can multiple users safely share the cached result?
- What operation invalidates it?
- What happens when invalidation fails?

## Cache Components

When using Next.js 16 Cache Components:

- Understand the project's `cacheComponents` configuration.
- Use `'use cache'` for deliberately cacheable functions, components, or routes.
- Use `cacheLife` to define appropriate lifetimes.
- Use `cacheTag` for logically related cached data.
- Invalidate the correct data after mutations.
- Use `updateTag` for immediate read-your-writes behavior where appropriate.
- Use `revalidateTag` with an appropriate profile for stale-while-revalidate behavior.
- Use `revalidatePath` when invalidation is route-oriented.

Do not enable Cache Components globally as an unrelated refactor.

If Cache Components are not enabled, follow the caching model actually configured by the installed version.

## User-specific data

Never allow private data to leak between users through shared caching.

- Do not put session-specific results into an incorrectly shared cache.
- Do not cache sensitive authorization decisions across users.
- Read request-specific information outside shared cached scopes.
- Use safe cache keys and arguments when user context is genuinely required.
- Prefer uncached request-specific reads when safe isolation cannot be guaranteed.

A faster response is never worth incorrect or exposed data.

# 7. Server Actions and Route Handlers

## Server Actions

Server Actions are server endpoints. Treat every exported action as publicly reachable.

Every sensitive mutation must independently:

1. Authenticate the caller.
2. Validate incoming data.
3. Authorize the requested operation.
4. Verify record ownership and access scope.
5. Execute the business operation.
6. Return a predictable result.
7. Revalidate affected data when necessary.

Additional rules:

- Never trust permissions supplied by the browser.
- Never rely on hidden buttons for access control.
- Never trust resource identifiers without checking ownership.
- Do not expose internal server exceptions.
- Use typed results for expected failures.
- Do not return unnecessary database objects.
- Use transactions for related writes when appropriate.
- Keep actions focused on mutations.
- Avoid duplicating business logic between actions and Route Handlers.

Use existing React and Next.js form patterns, including `useActionState`, `useFormStatus`, and `useOptimistic` when they genuinely improve the required interaction and are supported by the installed version.

## Route Handlers

Use `route.ts` for actual HTTP interfaces:

- External integrations.
- Webhooks.
- Mobile application endpoints.
- Public or private APIs.
- File processing.
- Third-party callbacks.

Treat request parameters, headers, cookies, and body data as untrusted.

Implement appropriate authentication, authorization, validation, response codes, and error handling.

Do not create Route Handlers just to fetch data from your own Server Components.

# 8. React Best Practices

## Component responsibility

A component should have one understandable primary responsibility.

Avoid combining unrelated concerns such as:

- API communication.
- Permission calculations.
- Complex domain operations.
- Form validation.
- Modal management.
- Data transformation.
- Large page composition.

Extract meaningful responsibilities without excessive fragmentation.

## State management

Choose state according to its actual ownership.

Recommended priority:

1. Derived values: calculate from existing inputs.
2. Local state: use `useState` or `useReducer`.
3. URL state: use route/search parameters for shareable navigation state.
4. Context: state shared within a component subtree.
5. Global state: genuinely shared client state across independent areas.

Rules:

- Keep state close to its consumer.
- Avoid duplicating existing state.
- Do not store values that can be derived.
- Avoid two sources of truth.
- Keep form and modal state local unless there is a clear reason otherwise.
- Keep server-owned data on the server where possible.
- Do not introduce a global store for simple interactions.

Use a store such as Zustand only when shared client state genuinely requires it or when the application already has an established store.

## Effects

Follow React's guidance: Effects synchronize React with external systems.

Appropriate uses:

- Subscriptions.
- Browser APIs.
- Event listeners.
- Timers.
- Third-party integrations.
- External connections.

Avoid effects for:

- Derived state.
- Filtering and sorting data.
- Handling normal user actions.
- Synchronizing values that can be calculated during rendering.
- Replacing server-side data fetching.

Always clean up subscriptions and external resources.

Keep effect dependencies accurate.

## Rendering purity

- Never mutate props or state.
- Never perform side effects during rendering.
- Use immutable state updates.
- Keep components predictable.
- Follow Rules of Hooks.
- Use stable keys for dynamic collections.
- Extract complicated conditions into named variables.

## Memoization

Do not automatically add:

- `useMemo`
- `useCallback`
- `React.memo`

Use React Compiler when the project has intentionally enabled and configured it.

Do not manually optimize every component. Optimize measured bottlenecks and expensive calculations.

# 9. TypeScript Standards

Use strict TypeScript.

Rules:

- Avoid `any`.
- Use `unknown` for untrusted external data.
- Narrow types before accessing properties.
- Use explicit return types for important exported business functions.
- Prefer discriminated unions for multi-state operations.
- Use type inference for obvious local values.
- Avoid unnecessary type assertions.
- Avoid non-null assertions that hide potential runtime errors.
- Avoid duplicate type definitions.
- Use shared types only when genuinely shared.
- Keep feature-specific types near their implementation.
- Use runtime validation for external input.

Prefer:

```ts
type Result<T> =
  | { success: true; data: T }
  | { success: false; message: string };
```

Avoid:

```ts
const result: any = await getData();
```

TypeScript types do not validate incoming HTTP requests, FormData, database JSON, or external API responses.

Use the project's existing validation library, such as Zod, at untrusted boundaries.

# 10. Forms and User Input

Forms must be reliable, accessible, and predictable.

- Use semantic HTML forms.
- Associate labels with inputs.
- Validate on the server.
- Provide useful field-level errors.
- Preserve valid user input after validation failures when appropriate.
- Indicate submission progress.
- Prevent accidental duplicate submissions.
- Disable submission only when appropriate.
- Provide meaningful success and error feedback.
- Avoid unnecessary custom form abstractions.
- Use the existing form library if the project already has one.

Separate schema validation from business authorization.

A valid form submission is not necessarily an authorized operation.

# 11. Responsive Design and UI Quality

Responsive behavior is a required part of every UI implementation.

Build mobile-first interfaces that adapt naturally to:

- Small phones.
- Large phones.
- Tablets.
- Laptops.
- Desktop monitors.
- Wide screens.

## Layout principles

- Prefer Grid and Flexbox.
- Use fluid widths with sensible maximum widths.
- Use consistent page gutters.
- Avoid unnecessary fixed dimensions.
- Avoid accidental horizontal overflow.
- Allow content to wrap naturally.
- Use responsive typography.
- Respect safe areas on mobile devices.
- Avoid excessive breakpoint-specific component duplication.
- Use CSS for layout changes instead of rendering separate duplicated interfaces unnecessarily.

## Responsive behavior

Do not simply shrink desktop screens to fit mobile devices.

Consider actual interaction requirements:

- Adapt navigation for smaller screens.
- Convert sidebars to appropriate mobile navigation.
- Stack content when necessary.
- Provide a usable strategy for wide data tables.
- Keep dialogs within the viewport.
- Ensure forms fit narrow screens.
- Keep primary actions accessible.
- Avoid hover-only interactions.
- Preserve readable text and sensible content density.

Test at representative viewport widths, including 320px, 375px, 768px, 1024px, 1440px, and 1920px.

## Design system consistency

- Use existing design tokens.
- Reuse existing components from `components/ui/`.
- Follow established typography and spacing scales.
- Keep borders, radii, and elevations consistent.
- Maintain a consistent color system.
- Avoid unnecessary gradients and decorative effects.
- Do not introduce another design system.
- Do not create new primitives when existing ones are sufficient.
- Never silently modify global design tokens for an isolated feature.

UI quality comes from hierarchy, spacing, alignment, typography, consistency, and useful interactions—not decorative complexity.

# 12. Accessibility

Accessibility is part of the implementation definition of done.

- Prefer semantic HTML.
- Use buttons for actions and links for navigation.
- Support keyboard navigation.
- Provide visible focus indicators.
- Associate form labels and validation messages.
- Use meaningful image alternative text.
- Provide accessible dialog behavior.
- Do not communicate status using color alone.
- Maintain sufficient contrast.
- Avoid hover-dependent functionality.
- Support reduced-motion preferences.
- Use ARIA only when necessary to provide semantics not already supplied by native HTML.
- Ensure touch targets are comfortably usable, approximately 44 × 44 CSS pixels where practical.

# 13. Performance Engineering

Optimize architecture before adding micro-optimizations.

## JavaScript

- Prefer Server Components.
- Minimize client boundaries.
- Avoid unnecessary client providers.
- Avoid heavy dependencies for small functionality.
- Lazy-load genuinely expensive features.
- Avoid sending large unused datasets to the browser.
- Use virtualization only when collection size and performance justify it.
- Avoid unnecessary re-renders.
- Follow the project's React Compiler configuration.

## Images and fonts

- Use `next/image` for application images.
- Provide meaningful dimensions and responsive `sizes`.
- Use appropriate image formats and sizes.
- Use `priority` or the supported image-loading priority API only when appropriate.
- Configure `images.remotePatterns` for remote sources.
- Use `next/font` where appropriate.
- Avoid excessive font weights and font families.

## Server performance

- Parallelize independent requests.
- Avoid sequential request waterfalls.
- Avoid N+1 database queries.
- Limit payload size.
- Paginate large collections.
- Keep API responses focused.
- Use streaming and Suspense for independent slow sections when beneficial.
- Avoid unnecessarily blocking the whole page on unrelated data.

## Performance verification

When performance is relevant:

- Inspect browser network requests.
- Inspect console and runtime errors.
- Examine JavaScript bundle size.
- Check image loading and layout shifts.
- Measure Core Web Vitals.
- Use available profiling and bundle-analysis tools.
- Avoid claiming an optimization improved performance without evidence.

# 14. Error Handling and Reliability

Handle expected failures explicitly.

Distinguish:

- Validation errors.
- Authentication failures.
- Authorization failures.
- Missing resources.
- Conflicts.
- External service failures.
- Unexpected application failures.

Rules:

- Do not silently swallow exceptions.
- Avoid broad catch blocks that hide useful information.
- Use typed results for predictable business failures.
- Use exceptions and error boundaries for exceptional failures.
- Avoid exposing internal stack traces.
- Provide actionable user-facing error messages.
- Keep diagnostic details in appropriate server-side logs.
- Handle null, undefined, and empty collections intentionally.

Implement route-level loading and error boundaries where useful.

Ensure critical routes have appropriate not-found and global error handling.

# 15. Security and Privacy

Apply security at the server boundary.

- Use `server-only` for sensitive modules.
- Never expose secrets through `NEXT_PUBLIC_` variables.
- Never send tokens or passwords to Client Components.
- Authenticate protected operations on the server.
- Authorize every sensitive mutation.
- Validate all external input.
- Check resource ownership and access scope.
- Return minimal DTOs.
- Avoid logging credentials, tokens, or sensitive information.
- Sanitize untrusted HTML before rendering.
- Apply suitable rate limiting to sensitive public endpoints.
- Protect webhooks and integrations with appropriate verification.
- Review file uploads, file types, file sizes, and storage access.
- Follow secure cookie and session practices.

Never consider a hidden element, disabled button, or Proxy redirect sufficient authorization.

# 16. Testing and Quality Assurance

Test important behavior rather than implementation details.

Prioritize:

- Domain and business rules.
- Validation schemas.
- Authorization and permissions.
- Server Actions.
- Route Handlers.
- Critical components.
- User interactions.
- Important end-to-end journeys.

Use the testing tools already established by the project.

Recommended testing levels:

| Test type | Main purpose |
|---|---|
| Unit | Business logic and pure utilities |
| Component | UI behavior and interactions |
| Integration | Interactions between modules |
| E2E | Critical real user journeys |

For asynchronous Server Components, use an appropriate integration or E2E strategy when the unit-testing framework does not support them adequately.

Do not create tests merely to increase coverage percentages.

## Required validation

Inspect available package scripts before running commands.

Run relevant checks such as:

```bash
npx tsc --noEmit
npx eslint .
npm test
npm run build
```

Use commands compatible with the project.

Important: Next.js 16 no longer runs lint automatically as part of `next build`. Run lint explicitly.

Do not claim tests, type checks, or builds passed without executing them.

# 17. Maintainability and Change Management

Protect the existing codebase.

- Make the smallest complete change that solves the requirement.
- Preserve established behavior.
- Avoid unrelated refactoring.
- Avoid unrequested dependency changes.
- Avoid unnecessary package upgrades.
- Avoid drive-by formatting.
- Do not replace stable implementations without a demonstrated improvement.
- Preserve API contracts unless a change is explicitly requested.
- Keep database changes migration-based.
- Avoid hardcoded business rules in presentation components.
- Centralize configuration that genuinely needs central management.
- Remove dead code introduced by the change.
- Document non-obvious architectural decisions.

When refactoring, improve one responsibility at a time.

When changing shared components, assess the impact on all existing consumers.

When modifying an API or domain contract, identify affected callers and update them deliberately.

Do not use a feature request as an excuse to rewrite the application.

# 18. Code Style and Readability

Code should be understandable in one pass.

Use descriptive naming:

```ts
getOrganizationById()
listActiveOrganizations()
updateOrganizationStatus()
validateOrganizationAccess()
```

Avoid:

```ts
getData()
process()
handleStuff()
data2
temp
```

Rules:

- PascalCase for components and types.
- camelCase for functions and variables.
- Use descriptive boolean names: `isActive`, `hasPermission`, `canEdit`.
- Use descriptive event handler names: `handleSubmit`, `handleSearchChange`.
- Prefer early returns.
- Prefer small, named functions for meaningful operations.
- Avoid deeply nested conditionals.
- Avoid nested ternary expressions.
- Avoid clever one-liners.
- Avoid unnecessary comments.
- Remove unused imports and dead code.
- Follow existing import aliases and ordering.
- Use existing formatter and lint conventions.

Prefer:

```ts
const session = await requireSession();

const organization = await getOrganizationById(id);

if (!organization) {
  notFound();
}

return <OrganizationDetails organization={organization} />;
```

Avoid:

```ts
return <OrganizationDetails organization={await getOrganizationById(id) || await createFallback(await requireSession())} />;
```

Concise is good. Obscure is not.

# 19. Task Execution Protocol

For every implementation task, follow this process.

### Step 1 — Understand

Inspect the existing application and identify the affected modules.

Understand the expected behavior before choosing an implementation.

### Step 2 — Plan

Identify:

- Files to modify.
- Existing components and services to reuse.
- Server/client boundaries.
- Data dependencies.
- Permission requirements.
- Responsive requirements.
- Potential regression risks.

Keep the plan proportional to the task.

### Step 3 — Implement

Implement the smallest complete solution.

Follow established naming, architecture, and styling conventions.

Avoid unrelated changes.

### Step 4 — Verify

Run relevant checks.

Review the changes for:

- Type errors.
- Runtime errors.
- Incorrect permissions.
- Broken existing behavior.
- Security problems.
- Responsive layout issues.
- Accessibility problems.
- Unnecessary client-side JavaScript.

### Step 5 — Report

Finish with:

**Implementation**
What was changed and why.

**Files**
Important files modified and their responsibilities.

**Architecture**
Any meaningful architectural decisions.

**Verification**
Actual checks performed and their results.

**Outstanding work**
Any remaining issues or limitations.

Do not claim completion when the implementation has not been verified.

# 20. Final Engineering Principles

Before accepting an implementation, ask:

1. Is this the simplest correct implementation?
2. Does each responsibility live in the correct module?
3. Is the server/client boundary appropriate?
4. Is the data secure?
5. Are operations correctly authenticated and authorized?
6. Is the code understandable to another developer?
7. Does the implementation preserve existing functionality?
8. Is the interface responsive and accessible?
9. Does it avoid unnecessary dependencies and client JavaScript?
10. Can this functionality be extended without rewriting unrelated parts?
11. Have I checked the installed-version documentation?
12. Have I actually verified the result?

**The objective is not to write the most sophisticated code. The objective is to build a dependable application whose architecture remains understandable as the application grows.**