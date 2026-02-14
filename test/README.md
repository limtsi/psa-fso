# Test Suite

## Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode (auto-rerun on file changes)
npm test

# Run tests with UI
npm run test:ui

# Run tests with coverage report
npm run test:coverage
```

## Test Structure

```
test/
├── setup.ts                    # Global test configuration
├── components/                 # Component tests
│   ├── ExecutiveDashboard.test.tsx
│   ├── OperationsCommand.test.tsx
│   ├── KpiCard.test.tsx
│   └── AlertModal.test.tsx
├── services/                   # Service/utility tests
│   └── mockData.test.ts
└── utils/                      # Test helper utilities
    └── testHelpers.ts
```

## Testing Philosophy

### What to Test

✅ **Business Logic**
- Alert lifecycle (acknowledge, dismiss, escalate)
- Data transformations in mockData.ts
- State management in App.tsx

✅ **Component Behavior**
- User interactions (clicks, form inputs)
- Conditional rendering
- Props handling

✅ **Critical User Flows**
- Acknowledging critical alerts
- Dismissing warning alerts
- Switching between Executive/Operations views

### What NOT to Test

❌ **Implementation Details**
- Internal component state (test behavior, not state)
- CSS/styling (unless critical to functionality)
- Third-party libraries (Recharts, React internals)

❌ **Trivial Code**
- Simple getters/setters
- Obvious pass-through functions

## Writing Tests

### Example: Testing a Function

```typescript
import { describe, it, expect } from 'vitest';
import { myFunction } from '../path/to/module';

describe('myFunction', () => {
  it('should do something specific', () => {
    const result = myFunction(input);
    expect(result).toBe(expectedOutput);
  });
});
```

### Example: Testing a Component

```typescript
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import MyComponent from '../components/MyComponent';

describe('MyComponent', () => {
  it('should render with correct props', () => {
    render(<MyComponent title="Test" />);
    expect(screen.getByText('Test')).toBeInTheDocument();
  });

  it('should handle user interaction', () => {
    const handleClick = vi.fn();
    render(<MyComponent onClick={handleClick} />);
    
    fireEvent.click(screen.getByRole('button'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});
```

## Test Coverage Goals

- **Critical Paths:** 100% coverage
- **Business Logic:** 90%+ coverage
- **Components:** 80%+ coverage
- **Overall:** 85%+ coverage

## Continuous Integration

Tests run automatically on:
- [ ] Every commit (git hooks - TODO)
- [ ] Pull requests (GitHub Actions - TODO)
- [ ] Pre-deployment (CI/CD pipeline - TODO)

## Troubleshooting

### Tests failing after code changes?
1. Check if test expectations need updating
2. Run `npm test -- --run` to see full error output
3. Check console logs in test output

### Vitest not finding tests?
- Ensure test files match pattern: `**/*.{test,spec}.{ts,tsx}`
- Check they're in the `/test` directory
- Verify vitest.config.ts `include` pattern

### Mock issues?
- localStorage/sessionStorage mocks in `test/setup.ts`
- Use `vi.mock()` for module mocking
- Use `vi.fn()` for function mocking
