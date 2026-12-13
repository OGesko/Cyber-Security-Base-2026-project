import { useState, useEffect } from 'react'
import './App.css'

function AdminPanel({ token }) {
  const [users, setUsers] = useState([])
  const headers = { Authorization: `Bearer ${token}` }

  async function load() {
    const response = await fetch('/api/admin/users', { headers })
    setUsers(response.ok ? await response.json() : [])
  }

  async function remove(username) {
    await fetch(`/api/admin/users/${encodeURIComponent(username)}`, { method: 'DELETE', headers })
    load()
  }

  return (
    <section>
      <h2>Admin: users</h2>
      <button onClick={load}>Load users</button>
      <ul>
        {users.map((u) => (
          <li key={u.username}>
            {u.username} ({u.role}) {u.password_hash && <small>{u.password_hash}</small>}{' '}
            <button onClick={() => remove(u.username)}>Delete</button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Notes({ token }) {
  const [notes, setNotes] = useState([])
  const [text, setText] = useState('')
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }

  async function load() {
    const response = await fetch('/api/notes', { headers })
    setNotes(response.ok ? await response.json() : [])
  }

  async function add(event) {
    event.preventDefault()
    await fetch('/api/notes', { method: 'POST', headers, body: JSON.stringify({ text }) })
    setText('')
    load()
  }

  useEffect(() => { load() }, [])

  return (
    <section>
      <h2>My notes</h2>
      <form onSubmit={add}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a note" />
        <button>Save</button>
      </form>
      <ul>{notes.map((n) => <li key={n.id}>{n.text}</li>)}</ul>
    </section>
  )
}

function App() {
  const [mode, setMode] = useState('login')
  const [user, setUser] = useState('')
  const [password, setPassword] = useState('')
  const [signedIn, setSignedIn] = useState('')
  const [role, setRole] = useState('')
  const [token, setToken] = useState('')
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    setError('')

    try {
      const response = await fetch(`/api/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: user, password }),
      })
      const result = await response.json()

      if (!response.ok) {
        setError(result.error)
        return
      }

      setSignedIn(result.username)
      setRole(result.role || 'user')
      setToken(result.token || '')
      setPassword('')
    } catch {
      setError('Cannot reach the server.')
    }
  }

  if (signedIn) {
    return (
      <main className="page">
        <h1>Welcome, {signedIn}</h1>
        <Notes token={token} />
        {role === 'admin' && <AdminPanel token={token} />}
        <button onClick={() => { setSignedIn(''); setRole(''); setToken('') }}>Sign out</button>
      </main>
    )
  }

  return (
    <main className="page">
      <form onSubmit={submit}>
        <h1>{mode === 'login' ? 'Sign in' : 'Create account'}</h1>
        <label>
          Username
          <input required value={user} onChange={(event) => setUser(event.target.value)} />
        </label>
        <label>
          Password
          <input
            type="password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button type="submit">{mode === 'login' ? 'Sign in' : 'Create account'}</button>
        <button
          type="button"
          onClick={() => {
            setMode(mode === 'login' ? 'register' : 'login')
            setError('')
          }}
        >
          {mode === 'login' ? 'Create account' : 'Back to sign in'}
        </button>
      </form>
    </main>
  )
}

export default App