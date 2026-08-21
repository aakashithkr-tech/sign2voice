import { Link } from 'react-router-dom'
import { ErrorState } from '../components/ui/ErrorState'
import { Button } from '../components/ui/Button'

export function NotFound() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-24">
      <ErrorState
        title="Page not found"
        message="The page you're looking for doesn't exist or has moved."
        action={
          <Link to="/">
            <Button variant="primary">Back to home</Button>
          </Link>
        }
      />
    </div>
  )
}
