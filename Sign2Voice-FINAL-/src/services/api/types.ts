export type TranslateResponse = {
  signs: string[]
  sentence: string
}

export type VerificationResponse = {
  sessionId: string
  recordHash: string
  transactionHash: string
  network: string
  verified: boolean
}

export type VerificationStatusResponse = VerificationResponse & {
  onChainTimestamp: number
}
