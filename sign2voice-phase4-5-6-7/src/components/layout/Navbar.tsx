import { NavLink } from 'react-router-dom'
import { SignalMark } from '../ui/SignalMark'

const links = [
  { to: '/translate', label: 'Translate' },
  { to: '/history', label: 'History' },
  { to: '/verify', label: 'Verify' },
]

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <NavLink to="/" className="flex items-center gap-2.5" aria-label="Sign2Voice home">
          <SignalMark className="h-7 w-7" />
          <span className="font-display text-base font-semibold tracking-tight text-ink">
            Sign2Voice
          </span>
        </NavLink>

        <ul className="flex items-center gap-1">
          {links.map((link) => (
            <li key={link.to}>
              <NavLink
                to={link.to}
                className={({ isActive }) =>
                  `rounded-full px-4 py-2 text-sm font-medium transition-colors duration-150 ${
                    isActive
                      ? 'bg-ink text-paper'
                      : 'text-ink-soft hover:bg-paper-dim hover:text-ink'
                  }`
                }
              >
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
