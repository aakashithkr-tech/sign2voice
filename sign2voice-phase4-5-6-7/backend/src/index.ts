import { createApp } from './app.js'
import { env } from './utils/env.js'

const app = createApp()

app.listen(env.port, () => {
  console.log(`Sign2Voice backend listening on port ${env.port} (${env.nodeEnv})`)
})
