import type { Header } from 'postal-mime'

import { EmailAuthenticationError } from './errors'

const splitAuthenticationResults = (value: string): string[] | undefined => {
  const parts: string[] = []
  let current: string[] = []
  let commentDepth = 0
  let quoted = false
  let escaped = false

  for (const character of value) {
    if (escaped) {
      if (commentDepth === 0) {
        current.push(character)
      }
      escaped = false
      continue
    }

    if (commentDepth > 0) {
      if (character === '\\') {
        escaped = true
      } else if (character === '(') {
        commentDepth += 1
      } else if (character === ')') {
        commentDepth -= 1
      }
      continue
    }

    if (quoted) {
      current.push(character)
      if (character === '\\') {
        escaped = true
      } else if (character === '"') {
        quoted = false
      }
      continue
    }

    if (character === '(') {
      commentDepth = 1
      current.push(' ')
    } else if (character === ')') {
      return undefined
    } else if (character === '"') {
      quoted = true
      current.push(character)
    } else if (character === ';') {
      parts.push(current.join('').trim())
      current = []
    } else if (/[^\S\t ]/u.test(character)) {
      return undefined
    } else {
      current.push(character)
    }
  }

  if (commentDepth !== 0 || quoted || escaped) {
    return undefined
  }

  parts.push(current.join('').trim())
  return parts
}

export const verifyEmailAuthentication = (headers: Header[]): void => {
  // Cloudflare が受信 MX の経路で、先頭の認証結果だけを信頼する。
  const header = headers.find((entry) => entry.key === 'authentication-results')
  if (header === undefined) {
    throw new EmailAuthenticationError('メールの認証結果がありません')
  }

  const parts = splitAuthenticationResults(header.value)
  const authservId = parts?.at(0)
  if (
    parts === undefined ||
    authservId === undefined ||
    !/^mx\.cloudflare\.net(?:[\t ]+1)?$/u.test(authservId)
  ) {
    throw new EmailAuthenticationError('Cloudflare の認証結果を確認できません')
  }

  let dmarcPassed = false
  let dmarcCount = 0
  for (const part of parts.slice(1)) {
    const result =
      /^(?<method>[a-z][a-z0-9_-]*)(?:\/(?<version>\d+))?[\t ]*=[\t ]*(?<result>[a-z][a-z0-9_-]*)(?:[\t ]+(?:reason|[a-z][a-z0-9_-]*\.[a-z][a-z0-9_-]*)[\t ]*=[\t ]*(?:"(?:[^"\\\r\n]|\\[\t\u0020-\u007E])*"|[^\s";=()\\]+))*$/iu.exec(
        part,
      )?.groups
    if (result === undefined) {
      throw new EmailAuthenticationError('メールの認証結果を解析できません')
    }

    if (result['method']?.toLowerCase() === 'dmarc') {
      dmarcCount += 1
      dmarcPassed =
        result['result']?.toLowerCase() === 'pass' &&
        (result['version'] === undefined || result['version'] === '1')
    }
  }

  if (dmarcCount !== 1 || !dmarcPassed) {
    throw new EmailAuthenticationError('メールの DMARC 認証に成功していません')
  }
}
