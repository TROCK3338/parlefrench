import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const rootDir = resolve(__dirname, '..')
const websiteDir = join(rootDir, 'website')
const parleDir = join(rootDir, 'parle')
const outDir = join(rootDir, 'dist')
const outAppDir = join(outDir, 'app')

const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm'

function run(cmd, args, options = {}) {
  console.log(`\n> [${options.cwd ?? rootDir}] ${cmd} ${args.join(' ')}`)
  const result = spawnSync(cmd, args, {
    cwd: options.cwd ?? rootDir,
    env: options.env ?? process.env,
    stdio: 'inherit'
  })
  if (result.error) {
    throw result.error
  }
  return result.status ?? 1
}

function installDeps(dir, extraEnv = {}) {
  const env = { ...process.env, ...extraEnv }
  const hasLockfile = existsSync(join(dir, 'package-lock.json'))

  if (hasLockfile) {
    const ciStatus = run(npmCmd, ['ci', '--no-audit', '--no-fund'], { cwd: dir, env })
    if (ciStatus === 0) return
    console.warn(`npm ci failed in ${dir} (exit ${ciStatus}); falling back to npm install...`)
  }

  const installStatus = run(npmCmd, ['install', '--no-audit', '--no-fund'], { cwd: dir, env })
  if (installStatus !== 0) {
    throw new Error(`Dependency installation failed in ${dir} with exit code ${installStatus}`)
  }
}

function mustRun(cmd, args, options = {}) {
  const status = run(cmd, args, options)
  if (status !== 0) {
    throw new Error(`Command "${cmd} ${args.join(' ')}" failed in ${options.cwd ?? rootDir} with exit code ${status}`)
  }
}

console.log('=== Building ParleFrench website & web app ===')

// 1. Build marketing website
installDeps(websiteDir)
mustRun(npmCmd, ['run', 'build'], { cwd: websiteDir })

// 2. Build ParleFrench web app (skip Electron binary download)
installDeps(parleDir, { ELECTRON_SKIP_BINARY_DOWNLOAD: '1' })
mustRun(npmCmd, ['run', 'build:web'], {
  cwd: parleDir,
  env: { ...process.env, ELECTRON_SKIP_BINARY_DOWNLOAD: '1' }
})

// 3. Assemble root dist/ (website at /, web app at /app/)
const websiteDist = join(websiteDir, 'dist')
const parleDistWeb = join(parleDir, 'dist-web')

if (!existsSync(join(websiteDist, 'index.html'))) {
  throw new Error(`Missing website build output at ${join(websiteDist, 'index.html')}`)
}
if (!existsSync(join(parleDistWeb, 'index.html'))) {
  throw new Error(`Missing parle web build output at ${join(parleDistWeb, 'index.html')}`)
}

rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })
cpSync(websiteDist, outDir, { recursive: true })
mkdirSync(outAppDir, { recursive: true })
cpSync(parleDistWeb, outAppDir, { recursive: true })

if (!existsSync(join(outDir, 'index.html')) || !existsSync(join(outAppDir, 'index.html'))) {
  throw new Error('Failed to assemble dist/index.html and dist/app/index.html')
}

console.log('\n✓ Built root dist/ successfully (dist/index.html + dist/app/index.html)')
