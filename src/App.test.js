import { render, screen } from '@testing-library/react';
import App from './App';

test('renders the SafeGuard dashboard', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /safeguard/i })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /sos dispatch/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /connect/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /run sos test/i })).toBeInTheDocument();
});
