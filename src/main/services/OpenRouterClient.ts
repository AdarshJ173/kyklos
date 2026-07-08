import { app, safeStorage } from 'electron'
import { join } from 'node:path'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'

const KEY_FILE = join(app.getPath('userData'), '.openrouter_key')

function loadKey(): string {
  try {
    if (!existsSync(KEY_FILE)) return ''
    if (safeStorage.isEncryptionAvailable()) {
      const encrypted = readFileSync(KEY_FILE)
      return safeStorage.decryptString(encrypted)
    }
    return readFileSync(KEY_FILE, 'utf8')
  } catch {
    return ''
  }
}

function saveKey(key: string): void {
  if (safeStorage.isEncryptionAvailable()) {
    const encrypted = safeStorage.encryptString(key)
    writeFileSync(KEY_FILE, encrypted)
  } else {
    writeFileSync(KEY_FILE, key, 'utf8')
  }
}

export class OpenRouterClient {
  private apiKey = ''

  constructor() {
    this.apiKey = loadKey()
  }

  setKey(key: string): void {
    this.apiKey = key
    saveKey(key)
  }

  getKey(): string {
    return this.apiKey
  }

  hasKey(): boolean {
    return this.apiKey.length > 0
  }

  async embed(text: string, model = 'openai/text-embedding-3-small'): Promise<Float32Array> {
    if (!this.apiKey) throw new Error('OpenRouter API key not set. Go to Settings → AI.')

    const res = await fetch('https://openrouter.ai/api/v1/embeddings', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://aura-browser.app',
        'X-Title': 'AURA Browser',
      },
      body: JSON.stringify({ model, input: text }),
    })

    if (!res.ok) {
      const err = await res.text()
      throw new Error(`OpenRouter embedding error ${res.status}: ${err}`)
    }

    const json = (await res.json()) as { data: { embedding: number[] }[] }
    return new Float32Array(json.data[0].embedding)
  }

  async chat(
    messages: { role: 'user' | 'assistant' | 'system'; content: string }[],
    model = 'deepseek/deepseek-v4-0324',
  ): Promise<string> {
    if (!this.apiKey) throw new Error('OpenRouter API key not set.')

    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://aura-browser.app',
        'X-Title': 'AURA Browser',
      },
      body: JSON.stringify({ model, messages, stream: false }),
    })

    if (!res.ok) {
      const err = await res.text()
      throw new Error(`OpenRouter chat error ${res.status}: ${err}`)
    }

    const json = (await res.json()) as { choices: { message: { content: string } }[] }
    return json.choices[0].message.content
  }
}

// Singleton
export const openRouter = new OpenRouterClient()
