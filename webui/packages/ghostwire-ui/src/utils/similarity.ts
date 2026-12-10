// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

// Returns the multiset of adjacent character pairs of the specified string.
const bigramsOf = (s: string) => {
    const bigrams = new Map<string, number>()
    for (let idx = 0; idx < s.length - 1; idx++) {
        const bigram = s.slice(idx, idx + 2)
        bigrams.set(bigram, (bigrams.get(bigram) ?? 0) + 1)
    }
    return bigrams
}

/**
 * Returns the similarity of two strings, ignoring any whitespace, from 0 for
 * no similarity to 1 for identical strings. The similarity is the
 * Sørensen–Dice coefficient of the multisets of adjacent character pairs of
 * both strings.
 */
export const similarity = (a: string, b: string) => {
    const [first, second] = [a, b].map(s => s.replace(/\s+/g, ''))
    if (first === second) {
        return 1
    }
    if (first.length < 2 || second.length < 2) {
        return 0
    }
    const firstBigrams = bigramsOf(first)
    let shared = 0
    for (const [bigram, count] of bigramsOf(second)) {
        shared += Math.min(count, firstBigrams.get(bigram) ?? 0)
    }
    return 2 * shared / (first.length + second.length - 2)
}
