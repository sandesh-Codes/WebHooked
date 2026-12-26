import { useEffect, useState } from 'react'

export default function App() {
  const [status, setStatus] = useState<string>('checking...')

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.text())
      .then(setStatus)
      .catch(() => setStatus('API unreachable'))
  }, [])

  return (
    <main>
      <h1>WebHooked</h1>
      <p>API says: {status}</p>
    </main>
  )
}