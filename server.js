import crypto from 'node:crypto'
import express from 'express'
import bcrypt from 'bcryptjs'
import Database from 'better-sqlite3'

const app = express()
const db = new Database('users.db')
const sessions = new Map() // token -> { username, role }

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user'
  )
`)

// FLAW 2 (A02:2021 Cryptographic Failures)
const hash = (pw) => crypto.createHash('md5').update(pw).digest('hex')
const verify = (pw, h) => hash(pw) === h
// FIX: use bcrypt
// const hash = (pw) => bcrypt.hashSync(pw, 10)
// const verify = (pw, h) => bcrypt.compareSync(pw, h)
// !!!Delete users.db after and rerun server !!!
void bcrypt

// admin account (admin / adminpass1), recreated on every start with the current hash function
db.prepare("DELETE FROM users WHERE username = 'admin'").run()
db.prepare("INSERT INTO users (username, password_hash, role) VALUES ('admin', ?, 'admin')")
  .run(hash('adminpass1'))

app.use(express.json())

function requireAdmin(req, res, next) {
  const session = sessions.get((req.headers.authorization || '').replace('Bearer ', ''))
  if (!session || session.role !== 'admin') {
    return res.status(403).json({ error: 'Admins only.' })
  }
  next()
}

app.post('/api/register', (req, res) => {
  const { username, password } = req.body
  if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password) {
    return res.status(400).json({ error: 'Username and password are required.' })
  }
  // FLAW 4 (A07:2021 Identification and Authentication Failures)
  // FIX: enforce a minimum length:
  // if (password.length < 8) {
  //   return res.status(400).json({ error: 'Password must be at least 8 characters.' })
  // }

  try {
    db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)')
      .run(username.trim(), hash(password))
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'Username is already taken.' })
    }
    throw error
  }
  return res.status(201).json({ username: username.trim(), role: 'user', token: newSession(username.trim(), 'user') })})

app.post('/api/login', (req, res) => {
  const { username, password } = req.body
  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Invalid request.' })
  }

  // FLAW 3 (A03:2021 Injection)
  const user = db.prepare(`SELECT * FROM users WHERE username = '${username}'`).get()
  // FIX: parameterized query:
  // const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username)

  if (!user || !verify(password, user.password_hash)) {
    // FLAW 5 (A09:2021 Security Logging and Monitoring Failures)
    // FIX: log them so they can be monitored:
    // console.warn(`${new Date().toISOString()} LOGIN FAILED user=${username} ip=${req.ip}`)
    return res.status(401).json({ error: 'Invalid username or password.' })
  }

  const token = crypto.randomUUID()
  sessions.set(token, { username: user.username, role: user.role })
  return res.json({ username: user.username, role: user.role, token })
})

// FLAW 1 (A01:2021 Broken Access Control)
// FIX: uncomment requireAdmin on both routes
app.get('/api/admin/users', /* requireAdmin, */ (req, res) => {
  res.json(db.prepare('SELECT * FROM users').all())
})

app.delete('/api/admin/users/:username', /* requireAdmin, */ (req, res) => {
  db.prepare('DELETE FROM users WHERE username = ?').run(req.params.username)
  res.json({ deleted: req.params.username })
})

db.exec('CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY, owner TEXT NOT NULL, text TEXT NOT NULL)')

function newSession(username, role) {
  const token = crypto.randomUUID()
  sessions.set(token, { username, role })
  return token
}

function requireLogin(req, res, next) {
  const session = sessions.get((req.headers.authorization || '').replace('Bearer ', ''))
  if (!session) return res.status(401).json({ error: 'Sign in first.' })
  req.session = session
  next()
}

app.get('/api/notes', requireLogin, (req, res) => {
  res.json(db.prepare('SELECT id, text FROM notes WHERE owner = ?').all(req.session.username))
})

app.post('/api/notes', requireLogin, (req, res) => {
  const text = typeof req.body.text === 'string' ? req.body.text.trim() : ''
  if (!text) return res.status(400).json({ error: 'Note is empty.' })
  db.prepare('INSERT INTO notes (owner, text) VALUES (?, ?)').run(req.session.username, text)
  res.status(201).json({ ok: true })
})

// FLAW 6 (A05:2021 Security misconfiguration)
app.use((err, req, res, next) => {
  res.status(500).send(err.stack)
  // FIX: log the details on the server, don't send anything sensitive to the client:
  // console.error(err)
  // res.status(500).json({ error: 'Server error.' })
})

app.listen(3001, () => {
  console.log('Backend running at http://localhost:3001')
})